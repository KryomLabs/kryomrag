from collections.abc import Callable, Collection, Iterator
from typing import Annotated
from uuid import UUID

from fastapi import Depends, HTTPException, Path, status
from sqlalchemy.orm import Session

from apps.api.kryomrag_api.api.dependencies.auth import CurrentUser
from apps.api.kryomrag_api.db.session import SessionLocal, get_db
from apps.api.kryomrag_api.db.tenant import tenant_transaction
from apps.api.kryomrag_api.services.organization_authorization import (
    OrganizationAccess,
    OrganizationAccessDenied,
    authorize_organization_access,
)


def _organization_forbidden() -> HTTPException:
    return HTTPException(
        status_code=status.HTTP_403_FORBIDDEN,
        detail={
            "code": "organization_access_denied",
            "message": "Organization access denied.",
        },
    )


def get_organization_access(
    organization_id: Annotated[UUID, Path(description="Organization identifier")],
    current_user: CurrentUser,
    session: Annotated[Session, Depends(get_db)],
) -> OrganizationAccess:
    """Authorize the current user for the organization in the request path."""
    try:
        return authorize_organization_access(
            session,
            user_id=current_user.id,
            organization_id=organization_id,
        )
    except OrganizationAccessDenied:
        raise _organization_forbidden() from None


def require_organization_roles(
    allowed_roles: Collection[str],
) -> Callable[..., OrganizationAccess]:
    """Build a dependency requiring one of the supplied membership roles."""
    if isinstance(allowed_roles, str):
        raise TypeError("allowed_roles must be a collection of roles, not a single string")

    roles = frozenset(allowed_roles)

    def dependency(
        organization_id: Annotated[UUID, Path(description="Organization identifier")],
        current_user: CurrentUser,
        session: Annotated[Session, Depends(get_db)],
    ) -> OrganizationAccess:
        try:
            return authorize_organization_access(
                session,
                user_id=current_user.id,
                organization_id=organization_id,
                allowed_roles=roles,
            )
        except OrganizationAccessDenied:
            raise _organization_forbidden() from None

    return dependency


def get_tenant_session(
    access: Annotated[OrganizationAccess, Depends(get_organization_access)],
) -> Iterator[Session]:
    """Yield a fresh tenant-scoped session after organization authorization.

    ``tenant_transaction`` requires a fresh session, so this dependency opens
    a separate session from the one used for the authorization query. The
    organization id comes from the authorized membership, never from the
    client.
    """
    session = SessionLocal()

    try:
        with tenant_transaction(session, access.organization.id) as tenant_session:
            yield tenant_session
    finally:
        session.close()
