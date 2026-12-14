from uuid import UUID

from sqlalchemy import text
from sqlalchemy.orm import Session


def set_tenant_context(
    session: Session,
    organization_id: UUID,
) -> None:
    """
    Set the organization context for the current transaction.

    PostgreSQL SET LOCAL semantics ensure the context is automatically
    cleared when the transaction ends.
    """
    if not session.in_transaction():
        raise RuntimeError("Tenant context must be set inside an active transaction.")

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
