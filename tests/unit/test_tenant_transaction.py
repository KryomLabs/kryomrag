from uuid import uuid4

import pytest
from sqlalchemy import text
from sqlalchemy.orm import Session

from apps.api.kryomrag_api.db.tenant import set_tenant_context, tenant_transaction


def test_set_tenant_context_requires_active_transaction(session: Session) -> None:
    with pytest.raises(RuntimeError, match="active transaction"):
        set_tenant_context(session, uuid4())


def test_tenant_transaction_requires_fresh_session(session: Session) -> None:
    session.execute(text("SELECT 1"))

    with pytest.raises(RuntimeError, match="fresh database session"):
        with tenant_transaction(session, uuid4()):
            pass
