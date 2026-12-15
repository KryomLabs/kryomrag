import hashlib
import os
import re
import secrets
from collections.abc import Iterator
from datetime import UTC, datetime, timedelta
from enum import StrEnum
from typing import Annotated
from uuid import uuid4

import bcrypt
import jwt
from dotenv import load_dotenv
from fastapi import Depends, HTTPException, Request, status
from jwt import InvalidTokenError
from sqlalchemy import (
    Boolean,
    DateTime,
    ForeignKey,
    String,
    create_engine,
    delete,
    event,
    func,
    select,
    text,
)
from sqlalchemy.orm import (
    DeclarativeBase,
    Mapped,
    Session,
    mapped_column,
    sessionmaker,
)

from .config import BASE_DIR, DATA_DIR
from .crypto import (
    decrypt_str,
    email_lookup_hash,
    encrypt_str,
    is_encrypted,
)
from .schemas import (
    AcceptInviteRequest,
    AuthResponse,
    AuthUser,
    CollectionInfo,
    InviteRequest,
    InviteResponse,
    LoginRequest,
    ShareCollectionRequest,
    SignupRequest,
)

load_dotenv(BASE_DIR / ".env")

WORKSPACE_ID = os.getenv("WORKSPACE_ID", "default")
TOKEN_EXPIRY_DAYS = 7
INVITE_EXPIRY_HOURS = 48
USERS_DB_PATH = DATA_DIR / "users.db"
ENVIRONMENT = os.getenv(
    "KRYOMRAG_ENVIRONMENT",
    os.getenv("APP_ENV", "production"),
).lower()
_INSECURE_JWT_SECRETS = {
    "change-me-in-production",
    "generate-strong-random-32-chars-here",
    "changeme",
    "secret",
}
_generated_dev_secret: str | None = None

EMAIL_PATTERN = re.compile(r"^[^@\s]+@[^@\s]+\.[^@\s]+$")


class Role(StrEnum):
    OWNER = "owner"
    ADMIN = "admin"
    MEMBER = "member"
    VIEWER = "viewer"


class Permission(StrEnum):
    VIEW = "view"
    CHAT = "chat"
    EDIT = "edit"


PERMISSION_RANK = {
    Permission.VIEW.value: 1,
    Permission.CHAT.value: 2,
    Permission.EDIT.value: 3,
}


class AuthError(Exception):
    """Raised when a token or auth configuration is invalid."""


class AuthConfigurationError(AuthError):
    """Raised when authentication is not configured."""


class Base(DeclarativeBase):
    pass


class User(Base):
    __tablename__ = "users"

    id: Mapped[str] = mapped_column(String(36), primary_key=True)
    email: Mapped[str] = mapped_column(String(320), unique=True, index=True)
    email_index: Mapped[str | None] = mapped_column(
        String(64),
        unique=True,
        index=True,
        nullable=True,
    )
    name: Mapped[str] = mapped_column(String(200))
    password_hash: Mapped[str] = mapped_column(String(255))
    role: Mapped[str] = mapped_column(String(20), default=Role.MEMBER.value)
    workspace_id: Mapped[str] = mapped_column(String(64), default=WORKSPACE_ID)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        default=lambda: datetime.now(UTC),
    )


class Invite(Base):
    __tablename__ = "invites"

    id: Mapped[str] = mapped_column(String(36), primary_key=True)
    email: Mapped[str] = mapped_column(String(320), index=True)
    role: Mapped[str] = mapped_column(String(20))
    token: Mapped[str] = mapped_column(String(128), unique=True, index=True)
    expires_at: Mapped[datetime] = mapped_column(DateTime(timezone=True))
    accepted: Mapped[bool] = mapped_column(Boolean, default=False)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        default=lambda: datetime.now(UTC),
    )


class Collection(Base):
    __tablename__ = "collections"

    id: Mapped[str] = mapped_column(String(36), primary_key=True)
    name: Mapped[str] = mapped_column(String(200))
    owner_id: Mapped[str] = mapped_column(
        ForeignKey("users.id", ondelete="RESTRICT"),
        index=True,
    )
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        default=lambda: datetime.now(UTC),
    )


class CollectionAccess(Base):
    __tablename__ = "collection_access"

    collection_id: Mapped[str] = mapped_column(
        ForeignKey("collections.id", ondelete="CASCADE"),
        primary_key=True,
    )
    user_id: Mapped[str] = mapped_column(
        ForeignKey("users.id", ondelete="CASCADE"),
        primary_key=True,
    )
    permission: Mapped[str] = mapped_column(String(20))


class WorkspaceSettings(Base):
    __tablename__ = "workspace_settings"

    workspace_id: Mapped[str] = mapped_column(String(64), primary_key=True)
    guard_enabled: Mapped[bool] = mapped_column(Boolean, default=True)
    strict_mode: Mapped[bool] = mapped_column(Boolean, default=False)
    audit_enabled: Mapped[bool] = mapped_column(Boolean, default=True)


DATA_DIR.mkdir(parents=True, exist_ok=True)
engine = create_engine(
    f"sqlite:///{USERS_DB_PATH.as_posix()}",
    connect_args={"check_same_thread": False},
)
SessionLocal = sessionmaker(bind=engine, expire_on_commit=False)


@event.listens_for(engine, "connect")
def _enable_sqlite_foreign_keys(dbapi_connection, _connection_record) -> None:
    cursor = dbapi_connection.cursor()
    cursor.execute("PRAGMA foreign_keys=ON")
    cursor.close()


def init_db() -> None:
    Base.metadata.create_all(engine)
    _migrate_email_encryption()


def _migrate_email_encryption() -> None:
    with engine.begin() as connection:
        tables = {
            str(row[0])
            for row in connection.execute(
                text("SELECT name FROM sqlite_master WHERE type='table'")
            )
        }

        if "users" in tables:
            columns = {
                str(row[1])
                for row in connection.execute(text("PRAGMA table_info(users)"))
            }

            if "email_index" not in columns:
                connection.execute(
                    text(
                        "ALTER TABLE users ADD COLUMN email_index VARCHAR(64)"
                    )
                )

            users = connection.execute(
                text("SELECT id, email FROM users")
            ).fetchall()

            for user_id, stored_email in users:
                if not stored_email:
                    continue

                plaintext = (
                    decrypt_str(str(stored_email))
                    if is_encrypted(str(stored_email))
                    else str(stored_email)
                )
                normalized = normalize_email(plaintext)
                encrypted = (
                    str(stored_email)
                    if is_encrypted(str(stored_email))
                    else encrypt_str(normalized)
                )
                blind_index = email_lookup_hash(normalized)

                connection.execute(
                    text(
                        "UPDATE users SET email=:email, "
                        "email_index=:blind WHERE id=:id"
                    ),
                    {
                        "email": encrypted,
                        "blind": blind_index,
                        "id": user_id,
                    },
                )

            connection.execute(
                text(
                    "CREATE UNIQUE INDEX IF NOT EXISTS "
                    "ix_users_email_index ON users (email_index)"
                )
            )

        for table in ("invites", "audit_logs"):
            if table not in tables:
                continue

            rows = connection.execute(
                text(f"SELECT id, email FROM {table}")
            ).fetchall()

            for row_id, stored_email in rows:
                if not stored_email or is_encrypted(str(stored_email)):
                    continue

                connection.execute(
                    text(f"UPDATE {table} SET email=:email WHERE id=:id"),
                    {
                        "email": encrypt_str(str(stored_email)),
                        "id": row_id,
                    },
                )


def get_db() -> Iterator[Session]:
    with SessionLocal() as session:
        yield session


def normalize_email(email: str) -> str:
    return email.strip().lower()


def encrypt_email(email: str) -> str:
    return encrypt_str(normalize_email(email))


def decrypt_email(value: str) -> str:
    return decrypt_str(value) if is_encrypted(value) else value


def email_index(email: str) -> str:
    return email_lookup_hash(normalize_email(email))


def _valid_email(email: str) -> bool:
    return bool(EMAIL_PATTERN.match(email))


def _as_utc(value: datetime) -> datetime:
    return value.replace(tzinfo=UTC) if value.tzinfo is None else value.astimezone(UTC)


def hash_password(password: str) -> str:
    raw = password.encode("utf-8")

    if len(raw) > 72:
        raise ValueError("Password must be 72 bytes or fewer.")

    return bcrypt.hashpw(raw, bcrypt.gensalt()).decode("utf-8")


def verify_password(password: str, password_hash: str) -> bool:
    try:
        return bcrypt.checkpw(
            password.encode("utf-8"),
            password_hash.encode("utf-8"),
        )
    except ValueError:
        return False


def _jwt_secret() -> str:
    global _generated_dev_secret

    secret = os.getenv("JWT_SECRET")

    if secret and secret not in _INSECURE_JWT_SECRETS:
        return secret

    if ENVIRONMENT == "development":
        if _generated_dev_secret is None:
            _generated_dev_secret = secrets.token_urlsafe(48)
            print(
                "WARNING: JWT_SECRET missing or insecure; using a "
                "one-time in-memory development secret.",
                flush=True,
            )

        return _generated_dev_secret

    raise AuthConfigurationError("JWT_SECRET missing, set in .env")


def get_jwt_secret() -> str:
    return _jwt_secret()


def hash_invite_token(token: str) -> str:
    return hashlib.sha256(token.encode("utf-8")).hexdigest()


def require_auth_configuration() -> None:
    _jwt_secret()


def create_access_token(user_id: str) -> str:
    now = datetime.now(UTC)

    return jwt.encode(
        {
            "sub": user_id,
            "iat": now,
            "exp": now + timedelta(days=TOKEN_EXPIRY_DAYS),
        },
        _jwt_secret(),
        algorithm="HS256",
    )


def decode_access_token(token: str) -> str:
    try:
        payload = jwt.decode(
            token,
            _jwt_secret(),
            algorithms=["HS256"],
            options={"require": ["sub", "exp"]},
        )
        subject = payload["sub"]
    except InvalidTokenError as exc:
        raise AuthError("Invalid or expired token.") from exc

    if not isinstance(subject, str):
        raise AuthError("Invalid or expired token.")

    return subject


def to_auth_user(user: User) -> AuthUser:
    return AuthUser(
        id=user.id,
        email=decrypt_email(user.email),
        name=user.name,
        role=user.role,
        workspace_id=user.workspace_id,
        created_at=_as_utc(user.created_at),
    )


def resolve_token(token: str) -> AuthUser:
    user_id = decode_access_token(token)

    with SessionLocal() as session:
        user = session.get(User, user_id)

        if not user:
            raise AuthError("Invalid or expired token.")

        return to_auth_user(user)


def get_current_user(request: Request) -> AuthUser:
    user = getattr(request.state, "user", None)

    if not isinstance(user, AuthUser):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Authentication required.",
            headers={"WWW-Authenticate": "Bearer"},
        )

    return user


CurrentUser = Annotated[AuthUser, Depends(get_current_user)]


def require_roles(user: AuthUser, roles: set[Role]) -> None:
    if Role(user.role) not in roles:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You do not have permission to perform this action.",
        )


def get_workspace_settings() -> WorkspaceSettings:
    with SessionLocal() as session:
        row = session.get(WorkspaceSettings, WORKSPACE_ID)

        if row:
            return row

        row = WorkspaceSettings(
            workspace_id=WORKSPACE_ID,
            guard_enabled=True,
            strict_mode=False,
            audit_enabled=True,
        )
        session.add(row)
        session.commit()
        session.refresh(row)

        return row


def update_workspace_settings(
    actor: AuthUser,
    *,
    guard_enabled: bool | None = None,
    strict_mode: bool | None = None,
    audit_enabled: bool | None = None,
) -> WorkspaceSettings:
    require_roles(actor, {Role.OWNER, Role.ADMIN})

    with SessionLocal() as session:
        row = session.get(WorkspaceSettings, WORKSPACE_ID)

        if not row:
            row = WorkspaceSettings(
                workspace_id=WORKSPACE_ID,
                guard_enabled=True,
                strict_mode=False,
                audit_enabled=True,
            )
            session.add(row)

        if guard_enabled is not None:
            row.guard_enabled = guard_enabled

        if strict_mode is not None:
            row.strict_mode = strict_mode

        if audit_enabled is not None:
            row.audit_enabled = audit_enabled

        session.commit()
        session.refresh(row)

        return row


def is_guard_enabled() -> bool:
    row = get_workspace_settings()

    return row.guard_enabled or row.strict_mode


def is_strict_mode() -> bool:
    return get_workspace_settings().strict_mode


def is_audit_enabled() -> bool:
    row = get_workspace_settings()

    return row.audit_enabled or row.strict_mode


def collection_permission(
    session: Session,
    user: AuthUser,
    collection_id: str,
) -> str | None:
    if user.role in {Role.OWNER.value, Role.ADMIN.value}:
        return Permission.EDIT.value

    collection = session.get(Collection, collection_id)

    if not collection:
        return None

    if collection.owner_id == user.id:
        return Permission.EDIT.value

    access = session.get(CollectionAccess, (collection_id, user.id))

    return access.permission if access else None


def _permissions_at_least(required: Permission) -> set[str]:
    rank = PERMISSION_RANK[required.value]

    return {
        permission
        for permission, permission_rank in PERMISSION_RANK.items()
        if permission_rank >= rank
    }


def accessible_collection_ids(
    session: Session,
    user: AuthUser,
    permission: Permission | None = None,
) -> set[str]:
    if user.role in {Role.OWNER.value, Role.ADMIN.value}:
        return set(session.scalars(select(Collection.id)).all())

    owned = set(
        session.scalars(
            select(Collection.id).where(Collection.owner_id == user.id)
        ).all()
    )

    access_query = select(CollectionAccess.collection_id).where(
        CollectionAccess.user_id == user.id
    )

    if permission is not None:
        access_query = access_query.where(
            CollectionAccess.permission.in_(
                _permissions_at_least(permission)
            )
        )

    shared = set(session.scalars(access_query).all())

    return owned | shared


def ensure_personal_collection(session: Session, user: AuthUser) -> Collection:
    collection = session.scalar(
        select(Collection)
        .where(Collection.owner_id == user.id)
        .order_by(Collection.created_at)
    )

    if collection:
        return collection

    collection = Collection(
        id=str(uuid4()),
        name="Personal",
        owner_id=user.id,
        created_at=datetime.now(UTC),
    )
    session.add(collection)
    session.commit()
    session.refresh(collection)

    return collection


def collection_user_ids(session: Session, collection: Collection) -> list[str]:
    ids = {collection.owner_id}
    ids.update(
        session.scalars(
            select(CollectionAccess.user_id).where(
                CollectionAccess.collection_id == collection.id
            )
        ).all()
    )

    return sorted(ids)


def signup(payload: SignupRequest) -> AuthResponse:
    require_auth_configuration()
    email = normalize_email(payload.email)

    if not _valid_email(email):
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail="Enter a valid email address.",
        )

    try:
        password_hash = hash_password(payload.password)
    except ValueError as exc:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=str(exc),
        ) from exc

    with SessionLocal() as session:
        if session.scalar(
            select(User).where(User.email_index == email_index(email))
        ):
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail="An account with this email already exists.",
            )

        user_count = session.scalar(select(func.count()).select_from(User)) or 0
        invite: Invite | None = None

        if user_count == 0:
            role = Role.OWNER
        else:
            if not payload.invite_token:
                raise HTTPException(
                    status_code=status.HTTP_403_FORBIDDEN,
                    detail="An invite token is required.",
                )

            invite = session.scalar(
                select(Invite).where(
                    Invite.token == hash_invite_token(payload.invite_token)
                )
            )

            if (
                not invite
                or invite.accepted
                or _as_utc(invite.expires_at) < datetime.now(UTC)
            ):
                raise HTTPException(
                    status_code=status.HTTP_400_BAD_REQUEST,
                    detail="Invite is invalid or expired.",
                )

            if normalize_email(decrypt_email(invite.email)) != email:
                raise HTTPException(
                    status_code=status.HTTP_400_BAD_REQUEST,
                    detail="Invite email does not match.",
                )

            role = Role(invite.role)

        user = User(
            id=str(uuid4()),
            email=encrypt_email(email),
            email_index=email_index(email),
            name=payload.name.strip(),
            password_hash=password_hash,
            role=role.value,
            workspace_id=WORKSPACE_ID,
            created_at=datetime.now(UTC),
        )
        session.add(user)

        if invite:
            session.delete(invite)

        session.commit()
        session.refresh(user)
        public_user = to_auth_user(user)
        ensure_personal_collection(session, public_user)

    return AuthResponse(
        token=create_access_token(public_user.id),
        user=public_user,
    )


def login(payload: LoginRequest) -> AuthResponse:
    require_auth_configuration()
    email = normalize_email(payload.email)

    with SessionLocal() as session:
        user = session.scalar(
            select(User).where(User.email_index == email_index(email))
        )

        if not user or not verify_password(payload.password, user.password_hash):
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Invalid email or password.",
                headers={"WWW-Authenticate": "Bearer"},
            )

        public_user = to_auth_user(user)

    return AuthResponse(
        token=create_access_token(public_user.id),
        user=public_user,
    )


def invite_member(actor: AuthUser, payload: InviteRequest) -> InviteResponse:
    require_roles(actor, {Role.OWNER, Role.ADMIN})
    email = normalize_email(payload.email)

    if not _valid_email(email):
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail="Enter a valid email address.",
        )

    with SessionLocal() as session:
        if session.scalar(
            select(User).where(User.email_index == email_index(email))
        ):
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail="User is already a member.",
            )

        token = secrets.token_urlsafe(32)
        expires_at = datetime.now(UTC) + timedelta(hours=INVITE_EXPIRY_HOURS)
        invite = Invite(
            id=str(uuid4()),
            email=encrypt_email(email),
            role=payload.role,
            token=hash_invite_token(token),
            expires_at=expires_at,
            accepted=False,
            created_at=datetime.now(UTC),
        )
        session.add(invite)
        session.commit()

    return InviteResponse(
        invite_link=f"/api/auth/accept?token={token}",
        token=token,
        email=email,
        role=payload.role,
        expires_at=expires_at,
    )


def accept_invite(payload: AcceptInviteRequest) -> AuthResponse:
    require_auth_configuration()

    try:
        password_hash = hash_password(payload.password)
    except ValueError as exc:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=str(exc),
        ) from exc

    with SessionLocal() as session:
        invite = session.scalar(
            select(Invite).where(
                Invite.token == hash_invite_token(payload.token)
            )
        )

        if (
            not invite
            or invite.accepted
            or _as_utc(invite.expires_at) < datetime.now(UTC)
        ):
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Invite is invalid or expired.",
            )

        email = normalize_email(decrypt_email(invite.email))
        user = session.scalar(
            select(User).where(User.email_index == email_index(email))
        )

        if user is None:
            user = User(
                id=str(uuid4()),
                email=encrypt_email(email),
                email_index=email_index(email),
                name=(payload.name or email.split("@")[0]).strip(),
                password_hash=password_hash,
                role=invite.role,
                workspace_id=WORKSPACE_ID,
                created_at=datetime.now(UTC),
            )
            session.add(user)
        else:
            user.password_hash = password_hash

            if user.role != Role.OWNER.value:
                user.role = invite.role

            if payload.name:
                user.name = payload.name.strip()

        session.delete(invite)
        session.commit()
        session.refresh(user)
        public_user = to_auth_user(user)
        ensure_personal_collection(session, public_user)

    return AuthResponse(
        token=create_access_token(public_user.id),
        user=public_user,
    )


def list_members(actor: AuthUser) -> list[AuthUser]:
    require_roles(actor, {Role.OWNER, Role.ADMIN})

    with SessionLocal() as session:
        users = session.scalars(select(User).order_by(User.created_at)).all()

        return [to_auth_user(user) for user in users]


def remove_member(actor: AuthUser, member_id: str) -> bool:
    require_roles(actor, {Role.OWNER, Role.ADMIN})

    with SessionLocal() as session:
        target = session.get(User, member_id)

        if not target:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Member not found.",
            )

        if target.role == Role.OWNER.value:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="The workspace owner cannot be removed.",
            )

        workspace_owner = session.scalar(
            select(User).where(User.role == Role.OWNER.value)
        )

        if workspace_owner:
            for collection in session.scalars(
                select(Collection).where(Collection.owner_id == target.id)
            ):
                collection.owner_id = workspace_owner.id

        session.execute(
            delete(CollectionAccess).where(CollectionAccess.user_id == target.id)
        )
        session.delete(target)
        session.commit()

    return True


def create_collection(actor: AuthUser, name: str) -> CollectionInfo:
    require_roles(actor, {Role.OWNER, Role.ADMIN, Role.MEMBER})

    with SessionLocal() as session:
        collection = Collection(
            id=str(uuid4()),
            name=name.strip(),
            owner_id=actor.id,
            created_at=datetime.now(UTC),
        )
        session.add(collection)
        session.commit()
        session.refresh(collection)

    return CollectionInfo(
        id=collection.id,
        name=collection.name,
        owner_id=collection.owner_id,
        permission=Permission.EDIT.value,
    )


def list_collections(actor: AuthUser) -> list[CollectionInfo]:
    with SessionLocal() as session:
        collection_ids = accessible_collection_ids(session, actor)
        collections = session.scalars(
            select(Collection)
            .where(Collection.id.in_(collection_ids))
            .order_by(Collection.name)
        ).all()

        return [
            CollectionInfo(
                id=collection.id,
                name=collection.name,
                owner_id=collection.owner_id,
                permission=(
                    collection_permission(session, actor, collection.id)
                    or Permission.VIEW.value
                ),
            )
            for collection in collections
        ]


def share_collection(
    actor: AuthUser,
    collection_id: str,
    payload: ShareCollectionRequest,
) -> CollectionInfo:
    with SessionLocal() as session:
        collection = session.get(Collection, collection_id)

        if not collection:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Collection not found.",
            )

        can_share = (
            actor.role in {Role.OWNER.value, Role.ADMIN.value}
            or (
                actor.role == Role.MEMBER.value
                and collection.owner_id == actor.id
            )
        )

        if not can_share:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="You cannot share this collection.",
            )

        target = session.get(User, payload.user_id)

        if not target:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="User not found.",
            )

        access = session.get(
            CollectionAccess,
            (collection_id, payload.user_id),
        )

        if access:
            access.permission = payload.permission
        else:
            session.add(
                CollectionAccess(
                    collection_id=collection_id,
                    user_id=payload.user_id,
                    permission=payload.permission,
                )
            )

        session.commit()
        collection_name = collection.name
        collection_owner_id = collection.owner_id

    return CollectionInfo(
        id=collection_id,
        name=collection_name,
        owner_id=collection_owner_id,
        permission=Permission.EDIT.value,
    )


def get_collection_for_upload(
    session: Session,
    actor: AuthUser,
    collection_id: str | None,
) -> Collection:
    require_roles(actor, {Role.OWNER, Role.ADMIN, Role.MEMBER})

    if collection_id:
        collection = session.get(Collection, collection_id)

        if not collection:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Collection not found.",
            )

        permission = collection_permission(session, actor, collection.id)

        if permission != Permission.EDIT.value:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="You do not have permission to upload to this collection.",
            )

        return collection

    return ensure_personal_collection(session, actor)
