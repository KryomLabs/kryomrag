from collections.abc import Iterator
from contextlib import contextmanager
from uuid import UUID

from sqlalchemy import text
from sqlalchemy.orm import Session


def set_tenant_context(
    session: Session,
    organization_id: UUID,
) -> None:
    """
    Set the organization context for the active transaction.

    The context is transaction-local and is automatically cleared
    when the transaction commits or rolls back.
    """
    if not session.in_transaction():
        raise RuntimeError(
            "Tenant context must be set inside an active transaction."
        )

    session.execute(
        text(
            """
            SELECT set_config(
                'app.current_organization_id',
                :organization_id,
                true
            )
            """
        ),
        {"organization_id": str(organization_id)},
    )


@contextmanager
def tenant_transaction(
    session: Session,
    organization_id: UUID,
) -> Iterator[Session]:
    """
    Execute database operations within a tenant-scoped transaction.

    A fresh SQLAlchemy session is required. The caller must verify
    the authenticated user's organization membership before accessing
    tenant-protected resources.
    """
    if session.in_transaction():
        raise RuntimeError(
            "A fresh database session is required for a tenant transaction."
        )

    with session.begin():
        set_tenant_context(session, organization_id)
        yield session