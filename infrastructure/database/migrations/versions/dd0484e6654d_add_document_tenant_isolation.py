"""add document tenant isolation

Revision ID: dd0484e6654d
Revises: 79ba1a9b917d
Create Date: 2026-12-14 14:31:55.120408

"""

from collections.abc import Sequence

from alembic import op

# revision identifiers, used by Alembic.
revision: str = "dd0484e6654d"
down_revision: str | Sequence[str] | None = "79ba1a9b917d"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    op.execute(
        """
        ALTER TABLE documents
        ENABLE ROW LEVEL SECURITY;
        """
    )

    op.execute(
        """
        CREATE POLICY tenant_isolation_documents
        ON documents
        USING (
            organization_id =
            NULLIF(
                current_setting('app.current_organization_id', true),
                ''
            )::uuid
        )
        WITH CHECK (
            organization_id =
            NULLIF(
                current_setting('app.current_organization_id', true),
                ''
            )::uuid
        );
        """
    )


def downgrade() -> None:
    op.execute(
        """
        DROP POLICY IF EXISTS tenant_isolation_documents
        ON documents;
        """
    )

    op.execute(
        """
        ALTER TABLE documents
        DISABLE ROW LEVEL SECURITY;
        """
    )
