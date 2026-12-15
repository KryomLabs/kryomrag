from uuid import uuid4

import pytest
from sqlalchemy import select
from sqlalchemy.orm import Session

from apps.api.kryomrag_api.core.passwords import verify_password
from apps.api.kryomrag_api.db.models.user import User
from apps.api.kryomrag_api.services.authentication import (
    AuthenticationError,
    RegistrationError,
    authenticate_user,
    register_user,
)

PASSWORD = "correct horse battery staple"


def _create_legacy_user(
    session: Session,
    *,
    email: str | None = None,
    is_active: bool = True,
    password_hash: str | None = None,
) -> User:
    user = User(
        email=email or f"{uuid4()}@example.com",
        is_active=is_active,
        password_hash=password_hash,
    )
    session.add(user)
    session.flush()

    return user


def test_successful_registration_stores_hash_not_plaintext(session: Session) -> None:
    user = register_user(
        session,
        email="User@Example.COM",
        password=PASSWORD,
        full_name="  Ada Lovelace  ",
    )

    assert user.email == "user@example.com"
    assert user.full_name == "Ada Lovelace"
    assert user.is_active is True
    assert user.password_hash is not None
    assert user.password_hash != PASSWORD
    assert PASSWORD not in user.password_hash
    assert verify_password(PASSWORD, user.password_hash) is True

    stored_hash = session.scalar(select(User.password_hash).where(User.id == user.id))

    assert stored_hash is not None
    assert stored_hash != PASSWORD
    assert PASSWORD not in stored_hash


def test_duplicate_email_is_rejected_case_insensitively(session: Session) -> None:
    register_user(session, email="user@example.com", password=PASSWORD)

    with pytest.raises(RegistrationError):
        register_user(session, email="USER@example.com", password=PASSWORD)


def test_email_is_normalized(session: Session) -> None:
    user = register_user(
        session,
        email="  Mixed.Case@Example.COM ",
        password=PASSWORD,
    )

    assert user.email == "mixed.case@example.com"


def test_successful_login(session: Session) -> None:
    user = register_user(session, email="user@example.com", password=PASSWORD)

    authenticated = authenticate_user(
        session,
        email="USER@EXAMPLE.COM",
        password=PASSWORD,
    )

    assert authenticated.id == user.id


def test_incorrect_password_is_rejected(session: Session) -> None:
    register_user(session, email="user@example.com", password=PASSWORD)

    with pytest.raises(AuthenticationError):
        authenticate_user(
            session,
            email="user@example.com",
            password="incorrect password",
        )


def test_unknown_email_returns_generic_failure(session: Session) -> None:
    user = register_user(session, email="user@example.com", password=PASSWORD)

    with pytest.raises(AuthenticationError) as unknown_email:
        authenticate_user(
            session,
            email="unknown@example.com",
            password=PASSWORD,
        )

    with pytest.raises(AuthenticationError) as wrong_password:
        authenticate_user(
            session,
            email=user.email,
            password="incorrect password",
        )

    assert str(unknown_email.value) == str(wrong_password.value)
    assert str(unknown_email.value) == "Invalid email or password."


def test_inactive_user_is_rejected(session: Session) -> None:
    user = register_user(session, email="user@example.com", password=PASSWORD)
    user.is_active = False
    session.flush()

    with pytest.raises(AuthenticationError):
        authenticate_user(
            session,
            email=user.email,
            password=PASSWORD,
        )


def test_user_without_password_hash_is_rejected(session: Session) -> None:
    user = _create_legacy_user(session, email="legacy@example.com")

    with pytest.raises(AuthenticationError):
        authenticate_user(
            session,
            email=user.email,
            password=PASSWORD,
        )
