import hmac
from typing import Any, Optional
from fastapi import Header, HTTPException, status
from google.auth.transport import requests as google_requests
from google.oauth2 import id_token
from app.config import settings

_GOOGLE_REQUEST = google_requests.Request()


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
    authorization: Optional[str] = Header(default=None, description="Bearer Google ID token"),
) -> dict[str, Any]:
    """Authenticate admin mutation requests via Google OAuth2 Bearer ID token."""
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

    return verificar_token_google(token)
