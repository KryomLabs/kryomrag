"""Organization membership authorization.

This module answers one question: may an authenticated user access an
organization, and with which role?

It deliberately does not know how the user was authenticated. Callers must
pass the user id taken from a verified authentication context (for example a
JWT subject), never a value supplied directly by an unauthenticated client.

Authorization must happen before opening a tenant-scoped transaction. The
tenant transaction in ``db.tenant`` sets the PostgreSQL session variable used
by Row-Level Security; it is not an authorization mechanism by itself.
"""

from collections.abc import Collection
from dataclasses import dataclass
from uuid import UUID

from sqlalchemy import select
from sqlalchemy.orm import Session

from apps.api.kryomrag_api.db.models.organization import Organization
from apps.api.kryomrag_api.db.models.organization_membership import OrganizationMembership
from apps.api.kryomrag_api.db.models.user import User


class OrganizationAccessDenied(Exception):
    """Raised when organization access is not allowed.

    The message is intentionally generic so callers cannot distinguish a
    missing organization, a missing membership, an inactive user or an
    inactive organization.
    """

    def __init__(self) -> None:
        super().__init__("Organization access denied.")


@dataclass(frozen=True, slots=True)
class OrganizationAccess:
    """The verified context for an authorized organization request."""

    organization: Organization
    membership: OrganizationMembership
    user: User

    @property
    def role(self) -> str:
        return self.membership.role


def authorize_organization_access(
    session: Session,
    *,
    user_id: UUID,
    organization_id: UUID,
    allowed_roles: Collection[str] | None = None,
) -> OrganizationAccess:
    """Authorize a user's access to an organization.

    Access requires an existing membership, an active user and an active
    organization. When ``allowed_roles`` is supplied, the membership role must
    be one of those roles. An empty collection denies every role.

    Raises:
        OrganizationAccessDenied: if any check fails.
        TypeError: if ``allowed_roles`` is a single string instead of a
            collection of roles.
    """
    if isinstance(allowed_roles, str):
        raise TypeError("allowed_roles must be a collection of roles, not a single string")

    statement = (
        select(OrganizationMembership, Organization, User)
        .join(Organization, Organization.id == OrganizationMembership.organization_id)
        .join(User, User.id == OrganizationMembership.user_id)
        .where(
            OrganizationMembership.organization_id == organization_id,
            OrganizationMembership.user_id == user_id,
        )
    )

    row = session.execute(statement).one_or_none()

    if row is None:
        raise OrganizationAccessDenied

    membership, organization, user = row

    if not user.is_active or not organization.is_active:
        raise OrganizationAccessDenied

    if allowed_roles is not None and membership.role not in allowed_roles:
        raise OrganizationAccessDenied

    return OrganizationAccess(
        organization=organization,
        membership=membership,
        user=user,
    )
