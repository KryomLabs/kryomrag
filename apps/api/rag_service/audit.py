import logging
from datetime import UTC, date, datetime, time
from uuid import uuid4

from fastapi import Request
from sqlalchemy import DateTime, String, select
from sqlalchemy.orm import Mapped, mapped_column

from .auth import (
    AuthUser,
    Base,
    Role,
    SessionLocal,
    is_audit_enabled,
    require_roles,
)
from .crypto import decrypt_str, encrypt_str, is_encrypted
from .schemas import AuditLogInfo

logger = logging.getLogger(__name__)


class AuditLog(Base):
    __tablename__ = "audit_logs"

    id: Mapped[str] = mapped_column(String(36), primary_key=True)
    user_id: Mapped[str | None] = mapped_column(String(36), nullable=True)
    email: Mapped[str | None] = mapped_column(String(320), nullable=True)
    action: Mapped[str] = mapped_column(String(80), index=True)
    collection_id: Mapped[str | None] = mapped_column(String(36), nullable=True)
    question: Mapped[str | None] = mapped_column(String(4000), nullable=True)
    timestamp: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        default=lambda: datetime.now(UTC),
        index=True,
    )
    ip: Mapped[str | None] = mapped_column(String(64), nullable=True)


def _as_utc(value: datetime) -> datetime:
    return value.replace(tzinfo=UTC) if value.tzinfo is None else value.astimezone(UTC)


def log_event(
    *,
    user: AuthUser | None,
    action: str,
    request: Request | None = None,
    collection_id: str | None = None,
    question: str | None = None,
) -> None:
    if not is_audit_enabled():
        return

    ip = request.client.host if request and request.client else None

    try:
        with SessionLocal() as session:
            session.add(
                AuditLog(
                    id=str(uuid4()),
                    user_id=user.id if user else None,
                    email=(
                        encrypt_str(user.email) if user else None
                    ),
                    action=action,
                    collection_id=collection_id,
                    question=question[:4000] if question else None,
                    timestamp=datetime.now(UTC),
                    ip=ip,
                )
            )
            session.commit()
    except Exception:
        logger.exception("Audit log write failed")


def list_audit_logs(
    actor: AuthUser,
    *,
    user_id: str | None = None,
    date_from: date | None = None,
    date_to: date | None = None,
) -> list[AuditLogInfo]:
    require_roles(actor, {Role.OWNER, Role.ADMIN})

    with SessionLocal() as session:
        query = select(AuditLog).order_by(AuditLog.timestamp.desc()).limit(500)

        if user_id:
            query = query.where(AuditLog.user_id == user_id)

        logs = session.scalars(query).all()

    if date_from:
        start = datetime.combine(date_from, time.min, tzinfo=UTC)
        logs = [log for log in logs if _as_utc(log.timestamp) >= start]

    if date_to:
        end = datetime.combine(date_to, time.max, tzinfo=UTC)
        logs = [log for log in logs if _as_utc(log.timestamp) <= end]

    return [
        AuditLogInfo(
            id=log.id,
            user_id=log.user_id,
            email=(
                decrypt_str(log.email)
                if log.email and is_encrypted(log.email)
                else log.email
            ),
            action=log.action,
            collection_id=log.collection_id,
            question=log.question,
            timestamp=_as_utc(log.timestamp),
            ip=log.ip,
        )
        for log in logs[:100]
    ]
