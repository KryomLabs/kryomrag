import hashlib
import hmac
import secrets
import time
from collections import deque
from datetime import UTC, datetime, timedelta
from threading import Lock
from typing import Annotated
from uuid import uuid4

from fastapi import (
    APIRouter,
    Depends,
    File,
    Form,
    Header,
    HTTPException,
    Request,
    UploadFile,
    status,
)
from pydantic import BaseModel, Field
from sqlalchemy import DateTime, ForeignKey, String, select
from sqlalchemy.orm import Mapped, mapped_column

from .audit import log_event
from .auth import (
    AuthUser,
    Base,
    CurrentUser,
    Permission,
    SessionLocal,
    User,
    accessible_collection_ids,
    collection_user_ids,
    get_collection_for_upload,
    get_jwt_secret,
    is_guard_enabled,
    is_strict_mode,
    to_auth_user,
)
from .generation import generate_answer
from .guard import BLOCKED_MESSAGE, evaluate_guard, redact_pii
from .ingest import (
    DocumentTooLargeError,
    EmptyDocumentError,
    UnsupportedFileTypeError,
    ingest_document,
)
from .model_config import load_models, resolve_model
from .retrieve import answer_question, retrieve_evidence
from .schemas import Citation, SourceInfo
from .verify import NOT_VERIFIED_NOTE

router = APIRouter()

API_KEY_RATE_LIMIT = 60
API_KEY_RATE_WINDOW = timedelta(minutes=1)

_rate_lock = Lock()
_rate_buckets: dict[str, deque[datetime]] = {}


class ApiKey(Base):
    __tablename__ = "api_keys"

    id: Mapped[str] = mapped_column(String(36), primary_key=True)
    user_id: Mapped[str] = mapped_column(
        ForeignKey("users.id", ondelete="CASCADE"),
        index=True,
    )
    key_hash: Mapped[str] = mapped_column(String(64), unique=True, index=True)
    name: Mapped[str] = mapped_column(String(120))
    last4: Mapped[str] = mapped_column(String(4))
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        default=lambda: datetime.now(UTC),
    )
    last_used: Mapped[datetime | None] = mapped_column(
        DateTime(timezone=True),
        nullable=True,
    )


class ChatMessageInput(BaseModel):
    role: str
    content: str


class DeveloperChatRequest(BaseModel):
    messages: list[ChatMessageInput]
    model: str | None = None
    collection_ids: list[str] | None = None


class DeveloperMessage(BaseModel):
    role: str = "assistant"
    content: str
    citations: list[Citation] = Field(default_factory=list)


class DeveloperChoice(BaseModel):
    index: int = 0
    message: DeveloperMessage
    finish_reason: str = "stop"


class DeveloperChatResponse(BaseModel):
    id: str
    object: str = "chat.completion"
    created: int
    model: str
    choices: list[DeveloperChoice]


class DeveloperSearchRequest(BaseModel):
    query: str = Field(min_length=1, max_length=4000)
    collection_ids: list[str] | None = None


class DeveloperSearchResult(BaseModel):
    id: str
    source_name: str
    page_no: int
    passage: str
    distance: float


class DeveloperSearchResponse(BaseModel):
    results: list[DeveloperSearchResult]


class ApiKeyInfo(BaseModel):
    id: str
    name: str
    last4: str
    created_at: datetime
    last_used: datetime | None


class ApiKeyCreateRequest(BaseModel):
    name: str = Field(min_length=1, max_length=120)


class ApiKeyCreateResponse(BaseModel):
    api_key: str
    key: ApiKeyInfo


def hash_api_key(key: str) -> str:
    return hmac.new(
        get_jwt_secret().encode("utf-8"),
        key.encode("utf-8"),
        hashlib.sha256,
    ).hexdigest()


def _to_api_key_info(key: ApiKey) -> ApiKeyInfo:
    return ApiKeyInfo(
        id=key.id,
        name=key.name,
        last4=key.last4,
        created_at=key.created_at,
        last_used=key.last_used,
    )


def create_api_key(user: AuthUser, name: str) -> tuple[str, ApiKey]:
    raw_key = f"km_{secrets.token_urlsafe(32)}"

    with SessionLocal() as session:
        record = ApiKey(
            id=str(uuid4()),
            user_id=user.id,
            key_hash=hash_api_key(raw_key),
            name=name.strip(),
            last4=raw_key[-4:],
            created_at=datetime.now(UTC),
        )
        session.add(record)
        session.commit()
        session.refresh(record)

        return raw_key, record


def list_api_keys(user: AuthUser) -> list[ApiKey]:
    with SessionLocal() as session:
        return list(
            session.scalars(
                select(ApiKey)
                .where(ApiKey.user_id == user.id)
                .order_by(ApiKey.created_at.desc())
            ).all()
        )


def delete_api_key(user: AuthUser, key_id: str) -> bool:
    with SessionLocal() as session:
        record = session.get(ApiKey, key_id)

        if not record or record.user_id != user.id:
            return False

        session.delete(record)
        session.commit()

        return True


def _check_api_rate_limit(key_id: str) -> None:
    with _rate_lock:
        now = datetime.now(UTC)
        bucket = _rate_buckets.setdefault(key_id, deque())

        while bucket and now - bucket[0] > API_KEY_RATE_WINDOW:
            bucket.popleft()

        if len(bucket) >= API_KEY_RATE_LIMIT:
            retry_after = max(
                1,
                int((bucket[0] + API_KEY_RATE_WINDOW - now).total_seconds()),
            )
            raise HTTPException(
                status_code=status.HTTP_429_TOO_MANY_REQUESTS,
                detail="API key rate limit exceeded.",
                headers={"Retry-After": str(retry_after)},
            )

        bucket.append(now)


def authenticate_api_key(
    x_api_key: Annotated[
        str | None,
        Header(alias="X-API-Key"),
    ] = None,
) -> AuthUser:
    if not x_api_key:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="X-API-Key is required.",
        )

    key_hash = hash_api_key(x_api_key)

    with SessionLocal() as session:
        record = session.scalar(
            select(ApiKey).where(ApiKey.key_hash == key_hash)
        )

        if not record:
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Invalid API key.",
            )

        user = session.get(User, record.user_id)

        if not user:
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Invalid API key.",
            )

        _check_api_rate_limit(record.id)
        record.last_used = datetime.now(UTC)
        session.commit()

        return to_auth_user(user)


RequireApiKey = Annotated[AuthUser, Depends(authenticate_api_key)]


def _allowed_collections(
    user: AuthUser,
    collection_ids: list[str] | None,
) -> set[str]:
    with SessionLocal() as session:
        allowed = accessible_collection_ids(session, user, Permission.VIEW)

    if collection_ids:
        requested = set(collection_ids)

        if not requested.issubset(allowed):
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Aapko is collection ka access nahi hai",
            )

        return requested

    return allowed


def _question_from_messages(messages: list[ChatMessageInput]) -> str:
    for message in reversed(messages):
        if message.role == "user" and message.content.strip():
            return message.content.strip()

    raise HTTPException(
        status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
        detail="A user message is required.",
    )


def _resolve_model(model_name: str | None):
    if model_name:
        match = next(
            (
                model
                for model in load_models()
                if model.id == model_name or model.model_name == model_name
            ),
            None,
        )

        if match:
            return match

    return resolve_model(None)


@router.post("/v1/chat/completions", response_model=DeveloperChatResponse)
async def developer_chat(
    request: DeveloperChatRequest,
    user: RequireApiKey,
    http_request: Request,
) -> DeveloperChatResponse:
    allowed = _allowed_collections(user, request.collection_ids)
    question = _question_from_messages(request.messages)
    guard_enabled = is_guard_enabled()
    guard = evaluate_guard(question) if guard_enabled else None
    audit_question = redact_pii(question)[0]

    if guard and not guard.allowed:
        log_event(
            user=user,
            action="developer_chat_blocked",
            request=http_request,
            question=audit_question,
        )

        return DeveloperChatResponse(
            id=f"chatcmpl-{uuid4().hex}",
            created=int(time.time()),
            model="kryomind-guard",
            choices=[
                DeveloperChoice(
                    message=DeveloperMessage(content=BLOCKED_MESSAGE),
                )
            ],
        )

    prompt_question = guard.redacted_text if guard else question
    model = _resolve_model(request.model)

    if model is not None and is_strict_mode() and not model.is_local:
        model = None

    if model is None:
        response = answer_question(question, None, allowed)

        if guard_enabled:
            safe_answer, _ = redact_pii(response.answer)
            response = response.model_copy(
                update={
                    "answer": safe_answer,
                    "citations": [
                        citation.model_copy(
                            update={
                                "passage": redact_pii(citation.passage)[0]
                            }
                        )
                        for citation in response.citations
                    ],
                    "verified": False,
                    "verification_note": NOT_VERIFIED_NOTE,
                }
            )
        else:
            response = response.model_copy(
                update={
                    "verification_note": (
                        response.verification_note or NOT_VERIFIED_NOTE
                    )
                }
            )

        model_label = "kryomind-extractive"
    else:
        response = await generate_answer(
            question,
            None,
            model,
            allowed,
            prompt_question=prompt_question,
            redact_sensitive=guard_enabled,
        )
        model_label = model.model_name

    log_event(
        user=user,
        action="developer_chat",
        request=http_request,
        question=audit_question,
    )

    return DeveloperChatResponse(
        id=f"chatcmpl-{uuid4().hex}",
        created=int(time.time()),
        model=model_label,
        choices=[
            DeveloperChoice(
                message=DeveloperMessage(
                    content=response.answer,
                    citations=response.citations,
                )
            )
        ],
    )


@router.post("/v1/search", response_model=DeveloperSearchResponse)
def developer_search(
    request: DeveloperSearchRequest,
    user: RequireApiKey,
) -> DeveloperSearchResponse:
    allowed = _allowed_collections(user, request.collection_ids)
    evidence = retrieve_evidence(request.query, None, allowed)

    return DeveloperSearchResponse(
        results=[
            DeveloperSearchResult(
                id=item.id,
                source_name=item.source_name,
                page_no=item.page_no,
                passage=item.passage,
                distance=item.distance,
            )
            for item in evidence
        ]
    )


@router.post(
    "/v1/ingest",
    response_model=SourceInfo,
    status_code=status.HTTP_201_CREATED,
)
def developer_ingest(
    user: RequireApiKey,
    file: Annotated[UploadFile, File()],
    collection_id: Annotated[str | None, Form()] = None,
) -> SourceInfo:
    with SessionLocal() as session:
        collection = get_collection_for_upload(session, user, collection_id)
        target_collection_id = collection.id
        owner_id = collection.owner_id
        allowed_user_ids = collection_user_ids(session, collection)

    try:
        return ingest_document(
            file.filename or "document",
            file.file,
            collection_id=target_collection_id,
            owner_id=owner_id,
            allowed_user_ids=allowed_user_ids,
        )
    except DocumentTooLargeError as exc:
        raise HTTPException(
            status_code=status.HTTP_413_REQUEST_ENTITY_TOO_LARGE,
            detail=str(exc),
        ) from exc
    except UnsupportedFileTypeError as exc:
        raise HTTPException(
            status_code=status.HTTP_415_UNSUPPORTED_MEDIA_TYPE,
            detail=str(exc),
        ) from exc
    except EmptyDocumentError as exc:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail=str(exc),
        ) from exc


@router.get("/api/api-keys", response_model=list[ApiKeyInfo])
def get_api_keys(user: CurrentUser) -> list[ApiKeyInfo]:
    return [_to_api_key_info(key) for key in list_api_keys(user)]


@router.post(
    "/api/api-keys",
    response_model=ApiKeyCreateResponse,
    status_code=status.HTTP_201_CREATED,
)
def create_api_key_endpoint(
    payload: ApiKeyCreateRequest,
    user: CurrentUser,
) -> ApiKeyCreateResponse:
    raw_key, record = create_api_key(user, payload.name)

    return ApiKeyCreateResponse(
        api_key=raw_key,
        key=_to_api_key_info(record),
    )


@router.delete("/api/api-keys/{key_id}")
def delete_api_key_endpoint(
    key_id: str,
    user: CurrentUser,
) -> dict[str, bool]:
    if not delete_api_key(user, key_id):
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="API key not found.",
        )

    return {"deleted": True}
