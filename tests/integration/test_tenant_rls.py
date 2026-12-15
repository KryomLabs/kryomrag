"""PostgreSQL-backed tenant isolation tests.

These tests are skipped unless both environment variables are configured:

- ``KRYOMRAG_TEST_DATABASE_URL``: a connection that can create a temporary
  schema and tables (the schema owner).
- ``KRYOMRAG_TEST_RLS_DATABASE_URL``: a *non-superuser*, non-owner application
  role used to verify Row-Level Security.

Both URLs must target the same database. The application role must not own the
test tables and must not have ``BYPASSRLS``; otherwise the tests fail rather
than giving a false sense of isolation. The test schema mirrors the production
documents policy and forces RLS for the table owner.
"""

import os
from collections.abc import Iterator
from dataclasses import dataclass
from uuid import UUID, uuid4

import pytest
from sqlalchemy import create_engine, select, text
from sqlalchemy.engine import Engine
from sqlalchemy.exc import DBAPIError
from sqlalchemy.orm import Session

from apps.api.kryomrag_api.db.base import Base
from apps.api.kryomrag_api.db.models.document import Document
from apps.api.kryomrag_api.db.models.organization import Organization
from apps.api.kryomrag_api.db.models.user import User
from apps.api.kryomrag_api.db.tenant import tenant_transaction


@dataclass(frozen=True)
class RlsTestDatabase:
    admin_engine: Engine
    app_engine: Engine
    user_id: UUID
    organization_a_id: UUID
    organization_b_id: UUID
    document_a_id: UUID
    document_b_id: UUID


def _quote_identifier(value: str) -> str:
    return '"' + value.replace('"', '""') + '"'


@pytest.fixture(scope="module")
def rls_database() -> Iterator[RlsTestDatabase]:
    admin_url = os.getenv("KRYOMRAG_TEST_DATABASE_URL")
    app_url = os.getenv("KRYOMRAG_TEST_RLS_DATABASE_URL")

    if not admin_url or not app_url:
        pytest.skip(
            "Set KRYOMRAG_TEST_DATABASE_URL and KRYOMRAG_TEST_RLS_DATABASE_URL "
            "to run PostgreSQL RLS tests."
        )

    assert admin_url is not None
    assert app_url is not None

    schema = f"rls_test_{uuid4().hex}"

    bootstrap_engine = create_engine(admin_url, pool_pre_ping=True)
    probe_engine = create_engine(app_url, pool_pre_ping=True)
    admin_engine: Engine | None = None
    app_engine: Engine | None = None

    try:
        with probe_engine.connect() as connection:
            app_role = connection.scalar(text("SELECT current_user"))
            is_superuser = connection.scalar(
                text("SELECT rolsuper FROM pg_roles WHERE rolname = current_user")
            )
            is_bypassrls = connection.scalar(
                text("SELECT rolbypassrls FROM pg_roles WHERE rolname = current_user")
            )

        assert isinstance(app_role, str)
        assert is_superuser is False
        assert is_bypassrls is False

        with bootstrap_engine.begin() as connection:
            connection.execute(text(f"CREATE SCHEMA {_quote_identifier(schema)}"))

        admin_engine = create_engine(
            admin_url,
            pool_pre_ping=True,
            connect_args={"options": f"-csearch_path={schema}"},
        )
        app_engine = create_engine(
            app_url,
            pool_pre_ping=True,
            connect_args={"options": f"-csearch_path={schema}"},
        )

        with admin_engine.begin() as connection:
            Base.metadata.create_all(connection)
            connection.execute(text("ALTER TABLE documents ENABLE ROW LEVEL SECURITY"))
            connection.execute(
                text(
                    """
                    CREATE POLICY tenant_isolation_documents
                    ON documents
                    USING (
                        organization_id = NULLIF(
                            current_setting('app.current_organization_id', true),
                            ''
                        )::uuid
                    )
                    WITH CHECK (
                        organization_id = NULLIF(
                            current_setting('app.current_organization_id', true),
                            ''
                        )::uuid
                    )
                    """
                )
            )
            connection.execute(
                text(
                    f"GRANT USAGE ON SCHEMA {_quote_identifier(schema)} "
                    f"TO {_quote_identifier(app_role)}"
                )
            )
            connection.execute(
                text(
                    "GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE documents "
                    f"TO {_quote_identifier(app_role)}"
                )
            )

        with Session(admin_engine) as session:
            organization_a = Organization(
                name="Organization A",
                slug=f"org-a-{uuid4()}",
                is_active=True,
            )
            organization_b = Organization(
                name="Organization B",
                slug=f"org-b-{uuid4()}",
                is_active=True,
            )
            user = User(email=f"{uuid4()}@example.com", is_active=True)
            session.add_all([organization_a, organization_b, user])
            session.flush()

            document_a = Document(
                organization_id=organization_a.id,
                created_by_user_id=user.id,
                filename="a.txt",
                storage_key=f"a/{uuid4()}",
                mime_type="text/plain",
                file_size_bytes=1,
                status="uploaded",
            )
            document_b = Document(
                organization_id=organization_b.id,
                created_by_user_id=user.id,
                filename="b.txt",
                storage_key=f"b/{uuid4()}",
                mime_type="text/plain",
                file_size_bytes=1,
                status="uploaded",
            )
            session.add_all([document_a, document_b])
            session.flush()

            ids = (
                organization_a.id,
                organization_b.id,
                document_a.id,
                document_b.id,
                user.id,
            )
            session.commit()

        with admin_engine.begin() as connection:
            connection.execute(text("ALTER TABLE documents FORCE ROW LEVEL SECURITY"))

        assert admin_engine is not None
        assert app_engine is not None

        yield RlsTestDatabase(
            admin_engine=admin_engine,
            app_engine=app_engine,
            user_id=ids[4],
            organization_a_id=ids[0],
            organization_b_id=ids[1],
            document_a_id=ids[2],
            document_b_id=ids[3],
        )
    finally:
        if admin_engine is not None:
            admin_engine.dispose()

        if app_engine is not None:
            app_engine.dispose()

        probe_engine.dispose()

        with bootstrap_engine.begin() as connection:
            connection.execute(text(f"DROP SCHEMA IF EXISTS {_quote_identifier(schema)} CASCADE"))

        bootstrap_engine.dispose()


def test_rls_uses_non_superuser_non_owner_role(
    rls_database: RlsTestDatabase,
) -> None:
    with rls_database.app_engine.connect() as connection:
        app_role = connection.scalar(text("SELECT current_user"))
        is_superuser = connection.scalar(
            text("SELECT rolsuper FROM pg_roles WHERE rolname = current_user")
        )
        bypasses_rls = connection.scalar(
            text("SELECT rolbypassrls FROM pg_roles WHERE rolname = current_user")
        )
        table_owner = connection.scalar(
            text(
                """
                SELECT pg_get_userbyid(relowner)
                FROM pg_class
                WHERE oid = to_regclass('documents')
                """
            )
        )

    assert is_superuser is False
    assert bypasses_rls is False
    assert table_owner is not None
    assert table_owner != app_role


def test_documents_rls_flags_are_enabled(
    rls_database: RlsTestDatabase,
) -> None:
    with rls_database.app_engine.connect() as connection:
        row = connection.execute(
            text(
                """
                SELECT relrowsecurity, relforcerowsecurity
                FROM pg_class
                WHERE oid = to_regclass('documents')
                """
            )
        ).one()

    assert row[0] is True
    assert row[1] is True


def test_missing_tenant_context_denies_access(
    rls_database: RlsTestDatabase,
) -> None:
    with Session(rls_database.app_engine) as session:
        assert session.scalars(select(Document.id)).all() == []


def test_cross_organization_document_reads_are_isolated(
    rls_database: RlsTestDatabase,
) -> None:
    with Session(rls_database.app_engine) as session:
        with tenant_transaction(session, rls_database.organization_a_id):
            document_ids = set(session.scalars(select(Document.id)).all())

            assert document_ids == {rls_database.document_a_id}
            assert session.get(Document, rls_database.document_b_id) is None

    with Session(rls_database.app_engine) as session:
        with tenant_transaction(session, rls_database.organization_b_id):
            document_ids = set(session.scalars(select(Document.id)).all())

            assert document_ids == {rls_database.document_b_id}
            assert session.get(Document, rls_database.document_a_id) is None


def test_cross_organization_insert_is_denied(
    rls_database: RlsTestDatabase,
) -> None:
    with Session(rls_database.app_engine) as session:
        with tenant_transaction(session, rls_database.organization_a_id):
            with pytest.raises(DBAPIError) as exc_info:
                with session.begin_nested():
                    session.add(
                        Document(
                            organization_id=rls_database.organization_b_id,
                            created_by_user_id=rls_database.user_id,
                            filename="forbidden.txt",
                            storage_key=f"forbidden/{uuid4()}",
                            mime_type="text/plain",
                            file_size_bytes=1,
                            status="uploaded",
                        )
                    )
                    session.flush()

            assert "row-level security policy" in str(exc_info.value).lower()


def test_cross_organization_update_is_denied(
    rls_database: RlsTestDatabase,
) -> None:
    with Session(rls_database.app_engine) as session:
        with tenant_transaction(session, rls_database.organization_a_id):
            with pytest.raises(DBAPIError) as exc_info:
                with session.begin_nested():
                    document = session.get(Document, rls_database.document_a_id)
                    assert document is not None
                    document.organization_id = rls_database.organization_b_id
                    session.flush()

            assert "row-level security policy" in str(exc_info.value).lower()


def test_tenant_context_is_transaction_local(
    rls_database: RlsTestDatabase,
) -> None:
    with Session(rls_database.app_engine) as session:
        with tenant_transaction(session, rls_database.organization_a_id):
            current = session.scalar(
                text("SELECT current_setting('app.current_organization_id', true)")
            )

            assert current == str(rls_database.organization_a_id)

        current_after_commit = session.scalar(
            text("SELECT current_setting('app.current_organization_id', true)")
        )

        assert current_after_commit in (None, "")


def test_tenant_context_does_not_leak_across_transactions(
    rls_database: RlsTestDatabase,
) -> None:
    with Session(rls_database.app_engine) as session:
        with tenant_transaction(session, rls_database.organization_a_id):
            assert session.get(Document, rls_database.document_a_id) is not None

        session.expunge_all()

        with tenant_transaction(session, rls_database.organization_b_id):
            assert session.get(Document, rls_database.document_a_id) is None
            assert session.get(Document, rls_database.document_b_id) is not None
