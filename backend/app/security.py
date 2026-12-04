import base64
from collections import defaultdict
import hashlib
import hmac
import json
import time
from typing import Optional
from fastapi import Header, HTTPException, Request, status
from app.config import settings

_FAILED_ATTEMPTS: dict[str, list[float]] = defaultdict(list)
_RATE_WINDOW_SECONDS = 60
_MAX_FAILED_ATTEMPTS = 5


def _get_signing_key() -> bytes:
    """Derive a deterministic 32-byte HMAC signing key from AUTH_SECRET or ADMIN_KEY."""
    raw = settings.auth_secret or f"{settings.admin_username}:{settings.admin_password or settings.admin_key}"
    return hashlib.sha256(raw.encode("utf-8")).digest()


def _b64url_encode(data: bytes) -> str:
    return base64.urlsafe_b64encode(data).rstrip(b"=").decode("ascii")


def _b64url_decode(data: str) -> bytes:
    padding = "=" * (-len(data) % 4)
    return base64.urlsafe_b64decode(f"{data}{padding}".encode("ascii"))


def verificar_rate_limit(request: Request) -> str:
    """Block IPs exceeding max failed login attempts inside the sliding window."""
    client_ip = (request.headers.get("x-forwarded-for") or "").split(",")[0].strip()
    if not client_ip and request.client:
        client_ip = request.client.host
    client_ip = client_ip or "unknown"

    now = time.time()
    recent = [ts for ts in _FAILED_ATTEMPTS[client_ip] if now - ts < _RATE_WINDOW_SECONDS]
    _FAILED_ATTEMPTS[client_ip] = recent
    if len(recent) >= _MAX_FAILED_ATTEMPTS:
        raise HTTPException(
            status_code=status.HTTP_429_TOO_MANY_REQUESTS,
            detail="Muitas tentativas de login. Aguarde 1 minuto.",
        )
    return client_ip


def registrar_falha_login(client_ip: str) -> None:
    _FAILED_ATTEMPTS[client_ip].append(time.time())


def limpar_falhas_login(client_ip: str) -> None:
    _FAILED_ATTEMPTS.pop(client_ip, None)


def autenticar_admin(username: str, password: str) -> bool:
    """Validate admin credentials using constant-time comparison."""
    expected_user = settings.admin_username
    expected_pass = settings.admin_password or settings.admin_key
    if not expected_user or not expected_pass:
        return False
    user_ok = hmac.compare_digest(username.strip(), expected_user)
    pass_ok = hmac.compare_digest(password, expected_pass)
    return user_ok and pass_ok


def criar_token_admin(username: str) -> str:
    """Create a signed HMAC-SHA256 bearer token with expiration."""
    now = int(time.time())
    payload = {
        "sub": username,
        "iat": now,
        "exp": now + settings.token_ttl_seconds,
    }
    payload_b64 = _b64url_encode(json.dumps(payload, separators=(",", ":")).encode("utf-8"))
    sig = hmac.new(_get_signing_key(), payload_b64.encode("ascii"), hashlib.sha256).digest()
    return f"{payload_b64}.{_b64url_encode(sig)}"


def verificar_token_admin(token: str) -> bool:
    """Verify HMAC-SHA256 signature and expiration of a bearer token."""
    try:
        payload_b64, sig_b64 = token.split(".", 1)
        expected_sig = hmac.new(_get_signing_key(), payload_b64.encode("ascii"), hashlib.sha256).digest()
        if not hmac.compare_digest(_b64url_encode(expected_sig), sig_b64):
            return False
        payload = json.loads(_b64url_decode(payload_b64).decode("utf-8"))
        if int(payload.get("exp", 0)) <= int(time.time()):
            return False
        return hmac.compare_digest(str(payload.get("sub", "")), settings.admin_username)
    except Exception:
        return False


def verificar_admin(
    authorization: Optional[str] = Header(default=None, description="Bearer token de administrador"),
    x_admin_key: Optional[str] = Header(default=None, description="Chave legada de administrador"),
) -> bool:
    """Authenticate admin requests via Bearer token or fallback X-Admin-Key."""
    if authorization and authorization.lower().startswith("bearer "):
        token = authorization[7:].strip()
        if token and verificar_token_admin(token):
            return True

    if settings.admin_key and x_admin_key and hmac.compare_digest(x_admin_key, settings.admin_key):
        return True

    raise HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED,
        detail="Sessão expirada ou credenciais inválidas.",
    )
