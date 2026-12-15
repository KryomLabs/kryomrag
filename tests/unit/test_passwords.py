import pytest

from apps.api.kryomrag_api.core.passwords import (
    MAX_PASSWORD_BYTES,
    InvalidPasswordError,
    hash_password,
    verify_password,
)

PASSWORD = "correct horse battery staple"


def test_valid_password_hashing_produces_argon2id_hash() -> None:
    password_hash = hash_password(PASSWORD)

    assert password_hash.startswith("$argon2id$")
    assert password_hash != PASSWORD
    assert PASSWORD not in password_hash


def test_correct_password_is_verified() -> None:
    password_hash = hash_password(PASSWORD)

    assert verify_password(PASSWORD, password_hash) is True


def test_incorrect_password_is_rejected() -> None:
    password_hash = hash_password(PASSWORD)

    assert verify_password("incorrect password", password_hash) is False


@pytest.mark.parametrize(
    "malformed_hash",
    [
        "",
        "not-a-hash",
        "$argon2id$broken",
        "$argon2id$v=19$m=65536,t=3,p=4$invalid-salt$invalid-hash",
        "$argon2xx$v=19$m=65536,t=3,p=4$c2FsdA$aGFzaA",
        "$argon2id$v=19$m=65536,t=3,p=4$c2FsdA$aGFzaA",
    ],
)
def test_malformed_hash_is_handled(malformed_hash: str) -> None:
    assert verify_password(PASSWORD, malformed_hash) is False


def test_excessive_password_length_is_rejected_for_hashing() -> None:
    with pytest.raises(InvalidPasswordError):
        hash_password("a" * (MAX_PASSWORD_BYTES + 1))


def test_excessive_password_length_is_rejected_for_verification() -> None:
    password_hash = hash_password(PASSWORD)

    assert verify_password("a" * (MAX_PASSWORD_BYTES + 1), password_hash) is False


def test_short_password_is_rejected_for_hashing() -> None:
    with pytest.raises(InvalidPasswordError):
        hash_password("short")


def test_hashing_is_salted() -> None:
    assert hash_password(PASSWORD) != hash_password(PASSWORD)
