from dataclasses import dataclass
from datetime import UTC, datetime, timedelta
from uuid import UUID

import jwt
from jwt import InvalidTokenError

from apps.api.kryomrag_api.core.config import settings

_REQUIRED_CLAIMS = ("sub", "iat", "exp", "iss", "aud")


class AccessTokenError(Exception):
    """Raised when an access token cannot be trusted."""

    def __init__(self) -> None:
        super().__init__("Invalid access token.")


@dataclass(frozen=True, slots=True)
class AccessToken:
    token: str
    expires_in: int


def create_access_token(subject: UUID, *, now: datetime | None = None) -> AccessToken:
    """Create a signed access token for a user id."""
    issued_at = now or datetime.now(UTC)
    expires_at = issued_at + timedelta(minutes=settings.jwt_access_token_expire_minutes)

    payload = {
        "sub": str(subject),
        "iat": issued_at,
        "exp": expires_at,
        "iss": settings.jwt_issuer,
        "aud": settings.jwt_audience,
    }

    token = jwt.encode(
        payload,
        settings.jwt_secret_key.get_secret_value(),
        algorithm=settings.jwt_algorithm,
    )

    return AccessToken(
        token=token,
        expires_in=int((expires_at - issued_at).total_seconds()),
    )


def decode_access_token(token: str) -> UUID:
    """Validate a token and return its subject user id."""
    try:
        payload = jwt.decode(
            token,
            settings.jwt_secret_key.get_secret_value(),
            algorithms=[settings.jwt_algorithm],
            issuer=settings.jwt_issuer,
            audience=settings.jwt_audience,
            options={"require": list(_REQUIRED_CLAIMS)},
        )

        subject = payload["sub"]

        if not isinstance(subject, str):
            raise AccessTokenError

        return UUID(subject)

    except (InvalidTokenError, KeyError, TypeError, ValueError) as exc:
        raise AccessTokenError from exc
