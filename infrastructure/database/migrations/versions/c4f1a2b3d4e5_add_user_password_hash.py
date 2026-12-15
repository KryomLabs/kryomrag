"""add user password hash

Revision ID: c4f1a2b3d4e5
Revises: dd0484e6654d
Create Date: 2026-12-14

Passwords must never be stored in plaintext. Authentication requires a
password hash on the users table, so this migration adds a nullable column.
It is nullable so existing user rows remain valid; users without a hash
simply cannot authenticate until a password is set.
"""

from collections.abc import Sequence

import sqlalchemy as sa
from alembic import op

# revision identifiers, used by Alembic.
revision: str = "c4f1a2b3d4e5"
down_revision: str | Sequence[str] | None = "dd0484e6654d"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    op.add_column(
        "users",
        sa.Column("password_hash", sa.String(length=255), nullable=True),
    )


def downgrade() -> None:
    op.drop_column("users", "password_hash")
