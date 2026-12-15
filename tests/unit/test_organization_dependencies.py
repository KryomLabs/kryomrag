from collections.abc import Iterator
from typing import Annotated
from uuid import uuid4

import pytest
from fastapi import Depends, FastAPI
from fastapi.testclient import TestClient
from sqlalchemy.orm import Session

from apps.api.kryomrag_api.api.dependencies import organization as organization_dependencies
from apps.api.kryomrag_api.api.dependencies.organization import (
    get_organization_access,
    get_tenant_session,
    require_organization_roles,
)
from apps.api.kryomrag_api.core.tokens import create_access_token
from apps.api.kryomrag_api.db.models.organization import Organization
from apps.api.kryomrag_api.db.models.organization_membership import OrganizationMembership
from apps.api.kryomrag_api.db.models.user import User
from apps.api.kryomrag_api.db.session import get_db
from apps.api.kryomrag_api.services.organization_authorization import OrganizationAccess


@pytest.fixture
def security_app() -> FastAPI:
    app = FastAPI()

    @app.get("/organizations/{organization_id}")
    def organization_scoped(
        access: Annotated[OrganizationAccess, Depends(get_organization_access)],
    ) -> dict[str, str]:
        return {
            "organization_id": str(access.organization.id),
            "role": access.role,
        }

    @app.get("/organizations/{organization_id}/member")
    def organization_member(
        access: Annotated[
            OrganizationAccess,
            Depends(require_organization_roles({"member"})),
        ],
    ) -> dict[str, str]:
        return {
            "organization_id": str(access.organization.id),
            "role": access.role,
        }

    @app.get("/organizations/{organization_id}/restricted")
    def organization_restricted(
        access: Annotated[
            OrganizationAccess,
            Depends(require_organization_roles({"required-test-role"})),
        ],
    ) -> dict[str, str]:
        return {
            "organization_id": str(access.organization.id),
            "role": access.role,
        }

    return app


@pytest.fixture
def client(
    security_app: FastAPI,
    session: Session,
    token_settings,
) -> Iterator[TestClient]:
    def override_get_db() -> Iterator[Session]:
        yield session

    security_app.dependency_overrides[get_db] = override_get_db

    with TestClient(security_app) as test_client:
        yield test_client

    security_app.dependency_overrides.clear()


def _create_user(session: Session, *, is_active: bool = True) -> User:
    user = User(
        email=f"{uuid4()}@example.com",
        is_active=is_active,
    )
    session.add(user)
    session.flush()

    return user


def _create_organization(session: Session, *, is_active: bool = True) -> Organization:
    organization = Organization(
        name="Acme",
        slug=f"acme-{uuid4()}",
        is_active=is_active,
    )
    session.add(organization)
    session.flush()

    return organization


def _create_membership(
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


def _authorization_header(user: User) -> dict[str, str]:
    access_token = create_access_token(user.id)

    return {"Authorization": f"Bearer {access_token.token}"}


def test_valid_membership_is_accepted(
    client: TestClient,
    session: Session,
) -> None:
    user = _create_user(session)
    organization = _create_organization(session)
    _create_membership(session, organization=organization, user=user)

    response = client.get(
        f"/organizations/{organization.id}",
        headers=_authorization_header(user),
    )

    assert response.status_code == 200
    assert response.json() == {
        "organization_id": str(organization.id),
        "role": "member",
    }


def test_allowed_role_is_accepted(
    client: TestClient,
    session: Session,
) -> None:
    user = _create_user(session)
    organization = _create_organization(session)
    _create_membership(session, organization=organization, user=user, role="member")

    response = client.get(
        f"/organizations/{organization.id}/member",
        headers=_authorization_header(user),
    )

    assert response.status_code == 200
    assert response.json()["role"] == "member"


def test_missing_membership_is_denied(
    client: TestClient,
    session: Session,
) -> None:
    user = _create_user(session)
    organization = _create_organization(session)

    response = client.get(
        f"/organizations/{organization.id}",
        headers=_authorization_header(user),
    )

    assert response.status_code == 403
    assert response.json()["detail"] == {
        "code": "organization_access_denied",
        "message": "Organization access denied.",
    }


def test_wrong_role_is_denied(
    client: TestClient,
    session: Session,
) -> None:
    user = _create_user(session)
    organization = _create_organization(session)
    _create_membership(session, organization=organization, user=user, role="member")

    response = client.get(
        f"/organizations/{organization.id}/restricted",
        headers=_authorization_header(user),
    )

    assert response.status_code == 403
    assert response.json()["detail"]["code"] == "organization_access_denied"


def test_inactive_organization_is_denied(
    client: TestClient,
    session: Session,
) -> None:
    user = _create_user(session)
    organization = _create_organization(session, is_active=False)
    _create_membership(session, organization=organization, user=user)

    response = client.get(
        f"/organizations/{organization.id}",
        headers=_authorization_header(user),
    )

    assert response.status_code == 403
    assert response.json()["detail"]["code"] == "organization_access_denied"


def test_inactive_user_is_denied(
    client: TestClient,
    session: Session,
) -> None:
    user = _create_user(session, is_active=False)
    organization = _create_organization(session)
    _create_membership(session, organization=organization, user=user)

    response = client.get(
        f"/organizations/{organization.id}",
        headers=_authorization_header(user),
    )

    assert response.status_code == 401
    assert response.json()["detail"]["code"] == "invalid_credentials"


def test_authorization_error_is_generic(
    client: TestClient,
    session: Session,
) -> None:
    user = _create_user(session)
    organization = _create_organization(session)

    response = client.get(
        f"/organizations/{organization.id}",
        headers=_authorization_header(user),
    )

    body = response.text

    assert response.status_code == 403
    assert "Organization access denied." in body
    assert str(user.id) not in body
    assert str(organization.id) not in body


def test_authorization_happens_before_tenant_session_creation(
    monkeypatch: pytest.MonkeyPatch,
    session: Session,
    token_settings,
) -> None:
    user = _create_user(session)
    organization = _create_organization(session)
    created_sessions: list[bool] = []

    def fail_session_factory():
        created_sessions.append(True)
        raise AssertionError("Tenant session was created before authorization")

    monkeypatch.setattr(
        organization_dependencies,
        "SessionLocal",
        fail_session_factory,
    )

    app = FastAPI()

    @app.get("/organizations/{organization_id}/tenant")
    def tenant_endpoint(
        tenant_session: Annotated[Session, Depends(get_tenant_session)],
    ) -> dict[str, str]:
        return {"status": "authorized"}

    def override_get_db() -> Iterator[Session]:
        yield session

    app.dependency_overrides[get_db] = override_get_db

    with TestClient(app) as client:
        response = client.get(
            f"/organizations/{organization.id}/tenant",
            headers=_authorization_header(user),
        )

    assert response.status_code == 403
    assert created_sessions == []
