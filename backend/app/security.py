import hashlib
import hmac
from datetime import datetime, timedelta, timezone
from typing import Any, Optional
import jwt
from fastapi import Header, HTTPException, status
from google.auth.transport import requests as google_requests
from google.oauth2 import id_token
from app.config import settings

_GOOGLE_REQUEST = google_requests.Request()
_SESSION_EXPIRE_DAYS = 365
_JWT_ALGORITHM = "HS256"


def _get_jwt_secret() -> str:
    """Return the signing secret for self-issued session JWTs."""
    if settings.jwt_secret:
        return settings.jwt_secret
    if settings.google_client_id:
        return hashlib.sha256(
            f"vasco-session:{settings.google_client_id}".encode("utf-8")
        ).hexdigest()
    raise HTTPException(
        status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
        detail="Segredo JWT não configurado no servidor.",
    )


def criar_token_sessao(admin_data: dict[str, Any]) -> str:
    """Issue a signed 365-day session JWT for the authenticated admin."""
    now = datetime.now(timezone.utc)
    payload = {
        "sub": admin_data["email"],
        "email": admin_data["email"],
        "name": admin_data.get("name"),
        "picture": admin_data.get("picture"),
        "iat": now,
        "exp": now + timedelta(days=_SESSION_EXPIRE_DAYS),
    }
    return jwt.encode(payload, _get_jwt_secret(), algorithm=_JWT_ALGORITHM)


def verificar_token_sessao(token: str) -> dict[str, Any]:
    """Validate a self-issued session JWT and confirm it belongs to ADMIN_EMAIL."""
    if not settings.admin_email:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Autenticação não configurada no servidor.",
        )

    try:
        payload = jwt.decode(
            token,
            _get_jwt_secret(),
            algorithms=[_JWT_ALGORITHM],
        )
    except jwt.ExpiredSignatureError as exc:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Sessão expirada. Faça login novamente.",
        ) from exc
    except jwt.InvalidTokenError as exc:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Token de sessão inválido.",
        ) from exc

    token_email = (payload.get("email") or "").strip().lower()
    expected_email = settings.admin_email.strip().lower()
    if not token_email or not hmac.compare_digest(token_email, expected_email):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Acesso restrito ao administrador.",
        )

    return {
        "email": token_email,
        "name": payload.get("name"),
        "picture": payload.get("picture"),
    }


def verificar_token_google(token: str) -> dict[str, Any]:
    """Validate a Google OAuth2 ID token and ensure the email matches ADMIN_EMAIL."""
    if not settings.google_client_id or not settings.admin_email:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Autenticação Google não configurada no servidor.",
        )

    try:
        idinfo = id_token.verify_oauth2_token(
            token,
            _GOOGLE_REQUEST,
            settings.google_client_id,
        )
    except ValueError as exc:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Token Google inválido ou expirado.",
        ) from exc

    if not idinfo.get("email_verified"):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="E-mail da conta Google não verificado.",
        )

    token_email = (idinfo.get("email") or "").strip().lower()
    expected_email = settings.admin_email.strip().lower()
    if not token_email or not hmac.compare_digest(token_email, expected_email):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Acesso restrito ao administrador.",
        )

    return {
        "email": token_email,
        "name": idinfo.get("name"),
        "picture": idinfo.get("picture"),
    }


def verificar_admin(
    authorization: Optional[str] = Header(default=None, description="Bearer session JWT"),
) -> dict[str, Any]:
    """Authenticate admin mutation requests via self-issued Bearer session JWT."""
    if not authorization or not authorization.lower().startswith("bearer "):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Autenticação necessária.",
        )

    token = authorization[7:].strip()
    if not token:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Token de autenticação ausente.",
        )

    return verificar_token_sessao(token)
