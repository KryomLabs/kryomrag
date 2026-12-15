import base64
import json
from datetime import UTC, datetime, timedelta
from uuid import uuid4

import jwt
import pytest

from apps.api.kryomrag_api.core.config import Settings
from apps.api.kryomrag_api.core.tokens import (
    AccessTokenError,
    create_access_token,
    decode_access_token,
)


def _now() -> datetime:
    return datetime.now(UTC)


def _claims(
    *,
    issuer: str,
    audience: str,
    subject: str | None = None,
    issued_at: datetime | None = None,
    expires_at: datetime | None = None,
) -> dict[str, object]:
    current = _now()

    return {
        "sub": subject or str(uuid4()),
        "iat": issued_at or current,
        "exp": expires_at or current + timedelta(minutes=5),
        "iss": issuer,
        "aud": audience,
    }


def _encode(
    claims: dict[str, object],
    *,
    secret: str,
    algorithm: str = "HS256",
) -> str:
    return jwt.encode(claims, secret, algorithm=algorithm)


def _base64url(value: bytes) -> str:
    return base64.urlsafe_b64encode(value).rstrip(b"=").decode("ascii")


def test_valid_token_is_accepted(token_settings: Settings) -> None:
    user_id = uuid4()

    access_token = create_access_token(user_id)

    assert decode_access_token(access_token.token) == user_id


def test_expired_token_is_rejected(token_settings: Settings) -> None:
    access_token = create_access_token(
        uuid4(),
        now=_now() - timedelta(minutes=10),
    )

    with pytest.raises(AccessTokenError):
        decode_access_token(access_token.token)


def test_invalid_signature_is_rejected(token_settings: Settings) -> None:
    token = _encode(
        _claims(
            issuer=token_settings.jwt_issuer,
            audience=token_settings.jwt_audience,
        ),
        secret="a-different-secret-that-is-long-enough-1234567890",
    )

    with pytest.raises(AccessTokenError):
        decode_access_token(token)


def test_wrong_issuer_is_rejected(token_settings: Settings) -> None:
    token = _encode(
        _claims(
            issuer="another-issuer",
            audience=token_settings.jwt_audience,
        ),
        secret=token_settings.jwt_secret_key.get_secret_value(),
    )

    with pytest.raises(AccessTokenError):
        decode_access_token(token)


def test_wrong_audience_is_rejected(token_settings: Settings) -> None:
    token = _encode(
        _claims(
            issuer=token_settings.jwt_issuer,
            audience="another-audience",
        ),
        secret=token_settings.jwt_secret_key.get_secret_value(),
    )

    with pytest.raises(AccessTokenError):
        decode_access_token(token)


@pytest.mark.parametrize("missing_claim", ["sub", "iat", "exp", "iss", "aud"])
def test_missing_required_claim_is_rejected(
    token_settings: Settings,
    missing_claim: str,
) -> None:
    claims = _claims(
        issuer=token_settings.jwt_issuer,
        audience=token_settings.jwt_audience,
    )
    claims.pop(missing_claim)

    token = _encode(
        claims,
        secret=token_settings.jwt_secret_key.get_secret_value(),
    )

    with pytest.raises(AccessTokenError):
        decode_access_token(token)


def test_unsupported_algorithm_is_rejected(token_settings: Settings) -> None:
    token = _encode(
        _claims(
            issuer=token_settings.jwt_issuer,
            audience=token_settings.jwt_audience,
        ),
        secret=token_settings.jwt_secret_key.get_secret_value(),
        algorithm="HS512",
    )

    with pytest.raises(AccessTokenError):
        decode_access_token(token)


def test_unsigned_none_algorithm_is_rejected(token_settings: Settings) -> None:
    current_timestamp = int(_now().timestamp())
    header = {"alg": "none", "typ": "JWT"}
    payload = {
        "sub": str(uuid4()),
        "iat": current_timestamp,
        "exp": current_timestamp + 300,
        "iss": token_settings.jwt_issuer,
        "aud": token_settings.jwt_audience,
    }
    token = f"{_base64url(json.dumps(header).encode())}.{_base64url(json.dumps(payload).encode())}."

    with pytest.raises(AccessTokenError):
        decode_access_token(token)


@pytest.mark.parametrize("token", ["", "not-a-jwt", "a.b", "a.b.c"])
def test_invalid_token_format_is_rejected(
    token_settings: Settings,
    token: str,
) -> None:
    with pytest.raises(AccessTokenError):
        decode_access_token(token)


def test_non_uuid_subject_is_rejected(token_settings: Settings) -> None:
    token = _encode(
        _claims(
            issuer=token_settings.jwt_issuer,
            audience=token_settings.jwt_audience,
            subject="not-a-uuid",
        ),
        secret=token_settings.jwt_secret_key.get_secret_value(),
    )

    with pytest.raises(AccessTokenError):
        decode_access_token(token)
