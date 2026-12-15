from argon2 import PasswordHasher, Type
from argon2.exceptions import InvalidHashError, VerificationError

MIN_PASSWORD_LENGTH = 8
MAX_PASSWORD_BYTES = 1024

_password_hasher = PasswordHasher(type=Type.ID)


class InvalidPasswordError(ValueError):
    """Raised when a password cannot be accepted for hashing."""

    def __init__(self) -> None:
        super().__init__("Password does not meet requirements.")


def hash_password(password: str) -> str:
    """Hash a password with Argon2id."""
    if len(password) < MIN_PASSWORD_LENGTH:
        raise InvalidPasswordError

    if len(password.encode("utf-8")) > MAX_PASSWORD_BYTES:
        raise InvalidPasswordError

    return _password_hasher.hash(password)


def verify_password(password: str, password_hash: str | None) -> bool:
    """Verify a password, returning False for bad input or malformed hashes."""
    if not password or not password_hash:
        return False

    if len(password.encode("utf-8")) > MAX_PASSWORD_BYTES:
        return False

    try:
        return _password_hasher.verify(password_hash, password)
    except (InvalidHashError, VerificationError):
        return False
