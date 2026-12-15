from collections.abc import Iterator
from uuid import uuid4

import pytest
from sqlalchemy import create_engine
from sqlalchemy.orm import Session, sessionmaker
from sqlalchemy.pool import StaticPool

from apps.api.kryomrag_api.db.base import Base
from apps.api.kryomrag_api.db.models.organization import Organization
from apps.api.kryomrag_api.db.models.organization_membership import OrganizationMembership
from apps.api.kryomrag_api.db.models.user import User
from apps.api.kryomrag_api.services.organization_authorization import (
    OrganizationAccessDenied,
    authorize_organization_access,
)


@pytest.fixture
def session() -> Iterator[Session]:
    engine = create_engine(
        "sqlite+pysqlite://",
        connect_args={"check_same_thread": False},
        poolclass=StaticPool,
    )
    Base.metadata.create_all(engine)

    factory = sessionmaker(bind=engine, expire_on_commit=False)

    with factory() as db:
        yield db

    Base.metadata.drop_all(engine)
    engine.dispose()


def create_organization(session: Session, *, is_active: bool = True) -> Organization:
    organization = Organization(
        name="Acme",
        slug=f"acme-{uuid4()}",
        is_active=is_active,
    )
    session.add(organization)
    session.flush()

    return organization


def create_user(session: Session, *, is_active: bool = True) -> User:
    user = User(
        email=f"{uuid4()}@example.com",
        is_active=is_active,
    )
    session.add(user)
    session.flush()

    return user


def create_membership(
    session: Session,
    *,
    organization: Organization,
    user: User,
    role: str = "member",
) -> OrganizationMembership:
    membership = OrganizationMembership(
        organization_id=organization.id,
        user_id=user.id,
        role=role,
    )
    session.add(membership)
    session.flush()

    return membership


def test_valid_membership_is_authorized(session: Session) -> None:
    organization = create_organization(session)
    user = create_user(session)
    membership = create_membership(session, organization=organization, user=user)

    access = authorize_organization_access(
        session,
        user_id=user.id,
        organization_id=organization.id,
    )

    assert access.organization.id == organization.id
    assert access.user.id == user.id
    assert access.membership.id == membership.id
    assert access.role == "member"


def test_missing_membership_is_denied(session: Session) -> None:
    organization = create_organization(session)
    user = create_user(session)

    with pytest.raises(OrganizationAccessDenied):
        authorize_organization_access(
            session,
            user_id=user.id,
            organization_id=organization.id,
        )


def test_inactive_user_is_denied(session: Session) -> None:
    organization = create_organization(session)
    user = create_user(session, is_active=False)
    create_membership(session, organization=organization, user=user)

    with pytest.raises(OrganizationAccessDenied):
        authorize_organization_access(
            session,
            user_id=user.id,
            organization_id=organization.id,
        )


def test_inactive_organization_is_denied(session: Session) -> None:
    organization = create_organization(session, is_active=False)
    user = create_user(session)
    create_membership(session, organization=organization, user=user)

    with pytest.raises(OrganizationAccessDenied):
        authorize_organization_access(
            session,
            user_id=user.id,
            organization_id=organization.id,
        )


def test_membership_role_must_be_allowed(session: Session) -> None:
    organization = create_organization(session)
    user = create_user(session)
    create_membership(session, organization=organization, user=user, role="member")

    access = authorize_organization_access(
        session,
        user_id=user.id,
        organization_id=organization.id,
        allowed_roles={"member"},
    )

    assert access.role == "member"

    with pytest.raises(OrganizationAccessDenied):
        authorize_organization_access(
            session,
            user_id=user.id,
            organization_id=organization.id,
            allowed_roles=set(),
        )


def test_allowed_roles_must_be_a_collection(session: Session) -> None:
    organization = create_organization(session)
    user = create_user(session)
    create_membership(session, organization=organization, user=user)

    with pytest.raises(TypeError):
        authorize_organization_access(
            session,
            user_id=user.id,
            organization_id=organization.id,
            allowed_roles="member",
        )


def test_invalid_organization_access_is_denied_generically(session: Session) -> None:
    organization = create_organization(session)
    user = create_user(session)
    create_membership(session, organization=organization, user=user)

    other_organization_id = uuid4()

    with pytest.raises(OrganizationAccessDenied) as exc_info:
        authorize_organization_access(
            session,
            user_id=user.id,
            organization_id=other_organization_id,
        )

    message = str(exc_info.value)

    assert message == "Organization access denied."
    assert str(organization.id) not in message
    assert str(other_organization_id) not in message
