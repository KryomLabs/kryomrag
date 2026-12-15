"""force document tenant isolation for table owners

Revision ID: f7a8b9c0d1e2
Revises: c4f1a2b3d4e5
Create Date: 2026-12-14

The documents table already has RLS enabled, but PostgreSQL table owners
bypass RLS unless it is forced. FORCE ROW LEVEL SECURITY makes the existing
tenant policy apply to the owner as well.

Runtime application roles should still be separate from the migration owner
and must not be superusers or have BYPASSRLS. This migration does not change
roles, grants, or policies.
"""

from collections.abc import Sequence

from alembic import op

# revision identifiers, used by Alembic.
revision: str = "f7a8b9c0d1e2"
down_revision: str | Sequence[str] | None = "c4f1a2b3d4e5"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    op.execute(
        """
        ALTER TABLE documents
        FORCE ROW LEVEL SECURITY;
        """
    )


def downgrade() -> None:
    op.execute(
        """
        ALTER TABLE documents
        NO FORCE ROW LEVEL SECURITY;
        """
    )
