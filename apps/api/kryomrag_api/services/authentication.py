import secrets

from sqlalchemy import func, select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from apps.api.kryomrag_api.core.passwords import hash_password, verify_password
from apps.api.kryomrag_api.db.models.user import User

# A valid Argon2id hash used to keep failed logins for unknown emails
# computationally equivalent to failed logins for known emails.
_DUMMY_PASSWORD_HASH = hash_password(secrets.token_urlsafe(32))


class RegistrationError(Exception):
    """Raised when registration cannot be completed."""

    def __init__(self) -> None:
        super().__init__("Registration could not be completed.")


class AuthenticationError(Exception):
    """Raised when credentials are invalid."""

    def __init__(self) -> None:
        super().__init__("Invalid email or password.")


def normalize_email(email: str) -> str:
    return email.strip().lower()


def register_user(
    session: Session,
    *,
    email: str,
    password: str,
    full_name: str | None = None,
) -> User:
    """Register a user, storing only an Argon2id password hash.

    The caller owns the transaction.
    """
    password_hash = hash_password(password)
    normalized_email = normalize_email(email)

    existing_user_id = session.scalar(
        select(User.id).where(func.lower(User.email) == normalized_email)
    )

    if existing_user_id is not None:
        raise RegistrationError

    cleaned_full_name = full_name.strip() if full_name else None
    if not cleaned_full_name:
        cleaned_full_name = None

    user = User(
        email=normalized_email,
        full_name=cleaned_full_name,
        is_active=True,
        password_hash=password_hash,
    )

    try:
        with session.begin_nested():
            session.add(user)
            session.flush()
    except IntegrityError:
        raise RegistrationError from None

    return user


def authenticate_user(
    session: Session,
    *,
    email: str,
    password: str,
) -> User:
    """Authenticate credentials or raise a generic error."""
    normalized_email = normalize_email(email)

    user = session.scalar(select(User).where(func.lower(User.email) == normalized_email))
    password_hash = user.password_hash if user is not None else None

    if user is None or password_hash is None:
        verify_password(password, _DUMMY_PASSWORD_HASH)
        raise AuthenticationError

    if not verify_password(password, password_hash):
        raise AuthenticationError

    if not user.is_active:
        raise AuthenticationError

    return user
