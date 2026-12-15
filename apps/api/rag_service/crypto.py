import hashlib
import hmac
import os

from cryptography.fernet import Fernet, InvalidToken

ENVIRONMENT = os.getenv(
    "KRYOMRAG_ENVIRONMENT",
    os.getenv("APP_ENV", "production"),
).lower()

_PLACEHOLDER_KEY = "generate-32-byte-base64-here"
_generated_dev_key: bytes | None = None


class EncryptionError(Exception):
    """Raised when encrypted data cannot be decrypted."""


class EncryptionConfigurationError(EncryptionError):
    """Raised when the encryption key is missing or invalid."""


def get_encryption_key() -> bytes:
    """Return the configured Fernet key without ever logging it."""
    global _generated_dev_key

    value = os.getenv("ENCRYPTION_KEY")

    if value and value != _PLACEHOLDER_KEY:
        encoded = value.encode("ascii", errors="strict")

        try:
            Fernet(encoded)
        except (TypeError, ValueError) as exc:
            raise EncryptionConfigurationError(
                "ENCRYPTION_KEY is invalid, set a Fernet key in .env"
            ) from exc

        return encoded

    if ENVIRONMENT == "development":
        if _generated_dev_key is None:
            _generated_dev_key = Fernet.generate_key()
            print(
                "ENCRYPTION_KEY missing, using in-memory key, "
                "data will not survive restart",
                flush=True,
            )

        return _generated_dev_key

    raise EncryptionConfigurationError("ENCRYPTION_KEY missing, set in .env")


def is_encryption_key_configured() -> bool:
    value = os.getenv("ENCRYPTION_KEY")

    return bool(value and value != _PLACEHOLDER_KEY)


def _fernet() -> Fernet:
    return Fernet(get_encryption_key())


def encrypt_str(plaintext: str) -> str:
    return _fernet().encrypt(plaintext.encode("utf-8")).decode("ascii")


def decrypt_str(ciphertext: str) -> str:
    try:
        return _fernet().decrypt(ciphertext.encode("ascii")).decode("utf-8")
    except (InvalidToken, ValueError) as exc:
        raise EncryptionError(
            "Unable to decrypt data with the configured ENCRYPTION_KEY."
        ) from exc


def is_encrypted(value: str) -> bool:
    return value.startswith("gAAAAA")


def email_lookup_hash(email: str) -> str:
    """Deterministic blind index used to look up encrypted emails."""
    return hmac.new(
        get_encryption_key(),
        email.strip().lower().encode("utf-8"),
        hashlib.sha256,
    ).hexdigest()
