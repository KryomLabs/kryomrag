# Copyright (c) KryomLabs - AGPL v3
import logging
import os
from contextlib import asynccontextmanager
from datetime import date
from typing import Annotated

from fastapi import (
    FastAPI,
    File,
    Form,
    HTTPException,
    Request,
    UploadFile,
    status,
)
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from rag_service.audit import list_audit_logs, log_event
from rag_service.auth import (
    AuthConfigurationError,
    AuthError,
    CurrentUser,
    Permission,
    Role,
    SessionLocal,
    WorkspaceSettings,
    accessible_collection_ids,
    collection_user_ids,
    create_collection,
    get_collection_for_upload,
    get_workspace_settings,
    init_db,
    invite_member,
    is_guard_enabled,
    is_strict_mode,
    list_collections,
    list_members,
    remove_member,
    require_auth_configuration,
    require_roles,
    resolve_token,
    share_collection,
    update_workspace_settings,
)
from rag_service.auth import accept_invite as accept_invite_user
from rag_service.auth import login as login_user
from rag_service.auth import signup as signup_user
from rag_service.crypto import get_encryption_key
from rag_service.developer_api import router as developer_router
from rag_service.eval import run_eval
from rag_service.generation import generate_answer
from rag_service.guard import BLOCKED_MESSAGE, evaluate_guard, redact_pii
from rag_service.ingest import (
    DocumentTooLargeError,
    EmptyDocumentError,
    UnsupportedFileTypeError,
    ingest_document,
)
from rag_service.model_config import (
    get_active_model_id,
    load_models,
    ollama_status,
    resolve_model,
    save_provider,
    set_active_model,
    to_model_info,
)
from rag_service.providers import ProviderError, create_provider
from rag_service.rate_limit import (
    check_login_allowed,
    clear_login_failures,
    record_login_failure,
)
from rag_service.retrieve import (
    answer_question,
    delete_source,
    get_source_collection_ids,
    list_sources,
)
from rag_service.schemas import (
    AcceptInviteRequest,
    AuditLogInfo,
    AuthResponse,
    AuthUser,
    ChatRequest,
    ChatResponse,
    CollectionInfo,
    CreateCollectionRequest,
    DeleteMemberResponse,
    GuardTestRequest,
    GuardTestResponse,
    InviteRequest,
    InviteResponse,
    LoginRequest,
    ModelInfo,
    ModelSelectRequest,
    ModelsResponse,
    ProviderCreateRequest,
    ProviderCreateResponse,
    ProviderTestRequest,
    ProviderTestResponse,
    ShareCollectionRequest,
    SignupRequest,
    SourceInfo,
    WorkspaceSettingsInfo,
    WorkspaceSettingsUpdate,
)
from rag_service.verify import NOT_VERIFIED_NOTE
from starlette.concurrency import run_in_threadpool

logger = logging.getLogger(__name__)

PUBLIC_AUTH_PATHS = {
    "/api/auth/signup",
    "/api/auth/login",
    "/api/auth/accept",
}
PROTECTED_PREFIXES = (
    "/api/auth",
    "/api/chat",
    "/api/sources",
    "/api/models",
    "/api/members",
    "/api/collections",
    "/api/guard",
    "/api/audit",
    "/api/eval",
    "/api/workspace",
    "/api/api-keys",
)


@asynccontextmanager
async def lifespan(_app: FastAPI):
    require_auth_configuration()
    get_encryption_key()
    init_db()
    yield


app = FastAPI(
    title="KryomMind RAG API",
    description="Local-first retrieval augmented generation for KryomMind.",
    version="0.1.0",
    lifespan=lifespan,
)


def _unauthorized(detail: str) -> JSONResponse:
    return JSONResponse(
        content={"detail": detail},
        headers={"WWW-Authenticate": "Bearer"},
        status_code=status.HTTP_401_UNAUTHORIZED,
    )


def _workspace_settings_info(row: WorkspaceSettings) -> WorkspaceSettingsInfo:
    return WorkspaceSettingsInfo(
        guard_enabled=row.guard_enabled,
        strict_mode=row.strict_mode,
        audit_enabled=row.audit_enabled,
        effective_guard=row.guard_enabled or row.strict_mode,
        effective_audit=row.audit_enabled or row.strict_mode,
    )


def _safe_extractive_response(response: ChatResponse) -> ChatResponse:
    answer, _ = redact_pii(response.answer)

    return ChatResponse(
        answer=answer,
        citations=[
            citation.model_copy(
                update={"passage": redact_pii(citation.passage)[0]}
            )
            for citation in response.citations
        ],
        verified=False,
        verification_note=response.verification_note or NOT_VERIFIED_NOTE,
    )


@app.middleware("http")
async def authenticate_request(request: Request, call_next):
    path = request.url.path

    if (
        request.method == "OPTIONS"
        or path in PUBLIC_AUTH_PATHS
        or not path.startswith(PROTECTED_PREFIXES)
    ):
        return await call_next(request)

    authorization = request.headers.get("Authorization", "")
    scheme, _, token = authorization.partition(" ")

    if scheme.lower() != "bearer" or not token:
        return _unauthorized("Authentication required.")

    try:
        request.state.user = resolve_token(token)
    except AuthConfigurationError:
        return JSONResponse(
            content={"detail": "Authentication is not configured."},
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
        )
    except AuthError:
        return _unauthorized("Invalid or expired token.")

    return await call_next(request)


def _allowed_origins() -> list[str]:
    origins = [
        origin.strip()
        for origin in os.getenv(
            "ALLOWED_ORIGINS",
            "http://localhost:3000",
        ).split(",")
        if origin.strip()
    ]
    frontend_url = os.getenv("FRONTEND_URL")

    if frontend_url and frontend_url not in origins:
        origins.append(frontend_url)

    return origins


app.add_middleware(
    CORSMiddleware,
    allow_origins=_allowed_origins(),
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(developer_router)


@app.get("/")
def root() -> dict[str, str]:
    return {
        "service": "KryomMind RAG API",
        "status": "running",
        "docs": "/docs",
    }


@app.get("/health")
def health() -> dict[str, str]:
    return {"status": "ok"}


@app.get("/api/health")
def api_health() -> dict[str, str]:
    return health()


@app.post("/api/auth/signup", response_model=AuthResponse)
def signup(payload: SignupRequest) -> AuthResponse:
    try:
        return signup_user(payload)
    except AuthConfigurationError as exc:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Authentication is not configured.",
        ) from exc


@app.post("/api/auth/login", response_model=AuthResponse)
def login(payload: LoginRequest, request: Request) -> AuthResponse:
    ip = request.client.host if request.client else "unknown"
    check_login_allowed(ip)

    try:
        response = login_user(payload)
    except AuthConfigurationError as exc:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Authentication is not configured.",
        ) from exc
    except HTTPException as exc:
        if exc.status_code == status.HTTP_401_UNAUTHORIZED:
            record_login_failure(ip)

        raise

    clear_login_failures(ip)
    log_event(user=response.user, action="login", request=request)

    return response


@app.get("/api/auth/me", response_model=AuthUser)
def me(user: CurrentUser) -> AuthUser:
    return user


@app.post("/api/auth/invite", response_model=InviteResponse)
def invite(
    payload: InviteRequest,
    user: CurrentUser,
    request: Request,
) -> InviteResponse:
    response = invite_member(user, payload)
    log_event(
        user=user,
        action="member_invite",
        request=request,
        question=response.email,
    )

    return response


@app.post("/api/auth/accept", response_model=AuthResponse)
def accept_invite(payload: AcceptInviteRequest) -> AuthResponse:
    try:
        return accept_invite_user(payload)
    except AuthConfigurationError as exc:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Authentication is not configured.",
        ) from exc


@app.get("/api/members", response_model=list[AuthUser])
def members(user: CurrentUser) -> list[AuthUser]:
    return list_members(user)


@app.delete("/api/members/{member_id}", response_model=DeleteMemberResponse)
def delete_member(member_id: str, user: CurrentUser) -> DeleteMemberResponse:
    remove_member(user, member_id)

    return DeleteMemberResponse(deleted=True)


@app.get("/api/collections", response_model=list[CollectionInfo])
def collections(user: CurrentUser) -> list[CollectionInfo]:
    return list_collections(user)


@app.post(
    "/api/collections",
    response_model=CollectionInfo,
    status_code=status.HTTP_201_CREATED,
)
def create_collection_endpoint(
    payload: CreateCollectionRequest,
    user: CurrentUser,
) -> CollectionInfo:
    return create_collection(user, payload.name)


@app.post(
    "/api/collections/{collection_id}/share",
    response_model=CollectionInfo,
)
def share_collection_endpoint(
    collection_id: str,
    payload: ShareCollectionRequest,
    user: CurrentUser,
    request: Request,
) -> CollectionInfo:
    response = share_collection(user, collection_id, payload)
    log_event(
        user=user,
        action="collection_share",
        request=request,
        collection_id=collection_id,
        question=payload.permission,
    )

    return response


@app.post(
    "/api/sources/upload",
    response_model=SourceInfo,
    status_code=status.HTTP_201_CREATED,
)
def upload_source(
    user: CurrentUser,
    request: Request,
    file: Annotated[UploadFile, File()],
    collection_id: Annotated[str | None, Form()] = None,
) -> SourceInfo:
    with SessionLocal() as session:
        collection = get_collection_for_upload(session, user, collection_id)
        target_collection_id = collection.id
        owner_id = collection.owner_id
        allowed_user_ids = collection_user_ids(session, collection)

    try:
        source = ingest_document(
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
    except Exception as exc:
        logger.exception("Source ingestion failed")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Source ingestion failed.",
        ) from exc

    log_event(
        user=user,
        action="upload",
        request=request,
        collection_id=target_collection_id,
        question=source.name,
    )

    return source


@app.get("/api/sources", response_model=list[SourceInfo])
def get_sources(user: CurrentUser) -> list[SourceInfo]:
    with SessionLocal() as session:
        allowed = accessible_collection_ids(session, user, Permission.VIEW)

    return list_sources(allowed)


@app.delete("/api/sources/{source_id}")
def remove_source(source_id: str, user: CurrentUser) -> dict[str, bool]:
    require_roles(user, {Role.OWNER, Role.ADMIN, Role.MEMBER})

    with SessionLocal() as session:
        allowed = accessible_collection_ids(session, user, Permission.EDIT)

    if not delete_source(source_id, allowed):
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Source not found.",
        )

    return {"deleted": True}


@app.get("/api/models", response_model=ModelsResponse)
async def get_models() -> ModelsResponse:
    models = load_models()
    active_id = get_active_model_id()
    ollama_base = next(
        (model.base_url for model in models if model.provider == "ollama"),
        None,
    )
    ollama_state = await ollama_status(ollama_base)

    return ModelsResponse(
        models=[to_model_info(model, active_id) for model in models],
        active_model_id=active_id,
        ollama_status=ollama_state,
    )


@app.post("/api/models/select", response_model=ModelInfo)
def select_model(
    payload: ModelSelectRequest,
    user: CurrentUser,
    http_request: Request,
) -> ModelInfo:
    if is_strict_mode():
        candidate = next(
            (model for model in load_models() if model.id == payload.model_id),
            None,
        )

        if candidate and not candidate.is_local:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Strict Mode allows local models only.",
            )

    try:
        selected = set_active_model(payload.model_id)
    except ValueError as exc:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Model not found.",
        ) from exc

    log_event(
        user=user,
        action="model_change",
        request=http_request,
        question=selected.model_name,
    )

    return to_model_info(selected, selected.id)


@app.post("/api/models/provider", response_model=ProviderCreateResponse)
def add_provider(
    request: ProviderCreateRequest,
    user: CurrentUser,
    http_request: Request,
) -> ProviderCreateResponse:
    require_roles(user, {Role.OWNER, Role.ADMIN})

    try:
        entry = save_provider(
            provider=request.provider,
            api_key=(
                request.api_key.get_secret_value()
                if request.api_key
                else None
            ),
            base_url=request.base_url,
            model_name=request.model_name,
        )
    except ValueError as exc:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=str(exc),
        ) from exc

    active_id = get_active_model_id()
    log_event(
        user=user,
        action="model_provider_added",
        request=http_request,
        question=entry.model_name,
    )

    return ProviderCreateResponse(
        model=to_model_info(entry, active_id),
        message="Provider saved.",
    )


@app.post("/api/models/test", response_model=ProviderTestResponse)
async def test_provider(
    request: ProviderTestRequest,
    user: CurrentUser,
) -> ProviderTestResponse:
    require_roles(user, {Role.OWNER, Role.ADMIN})

    if is_strict_mode() and request.provider != "ollama":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Strict Mode allows local Ollama providers only.",
        )

    provider = create_provider(
        request.provider,
        base_url=request.base_url,
        api_key=(
            request.api_key.get_secret_value()
            if request.api_key
            else None
        ),
        model=request.model_name,
    )

    if provider is None:
        return ProviderTestResponse(
            ok=False,
            message="Provider is missing an API key or base URL.",
        )

    try:
        answer = await provider.chat(
            [{"role": "user", "content": "Reply with the single word OK."}],
            request.model_name,
            0.0,
        )
    except ProviderError as exc:
        return ProviderTestResponse(ok=False, message=str(exc))

    return ProviderTestResponse(
        ok=True,
        message=f"Connection succeeded: {answer.strip()[:80]}",
    )


@app.get("/api/workspace/settings", response_model=WorkspaceSettingsInfo)
def workspace_settings(user: CurrentUser) -> WorkspaceSettingsInfo:
    return _workspace_settings_info(get_workspace_settings())


@app.patch("/api/workspace/settings", response_model=WorkspaceSettingsInfo)
def update_settings(
    payload: WorkspaceSettingsUpdate,
    user: CurrentUser,
) -> WorkspaceSettingsInfo:
    row = update_workspace_settings(
        user,
        guard_enabled=payload.guard_enabled,
        strict_mode=payload.strict_mode,
        audit_enabled=payload.audit_enabled,
    )

    return _workspace_settings_info(row)


@app.post("/api/guard/test", response_model=GuardTestResponse)
def guard_test(payload: GuardTestRequest) -> GuardTestResponse:
    result = evaluate_guard(payload.text)

    return GuardTestResponse(
        redacted_text=result.redacted_text,
        blocked=not result.allowed,
        reason=result.reason,
        pii_types=list(result.pii_types),
    )


@app.get("/api/audit", response_model=list[AuditLogInfo])
def audit_logs(
    user: CurrentUser,
    user_id: str | None = None,
    date_from: date | None = None,
    date_to: date | None = None,
) -> list[AuditLogInfo]:
    return list_audit_logs(
        user,
        user_id=user_id,
        date_from=date_from,
        date_to=date_to,
    )


@app.get("/api/eval/run")
def eval_run(user: CurrentUser):
    require_roles(user, {Role.OWNER})

    return run_eval(user)


@app.post("/api/chat", response_model=ChatResponse)
async def chat(
    payload: ChatRequest,
    user: CurrentUser,
    http_request: Request,
) -> ChatResponse:
    with SessionLocal() as session:
        allowed = accessible_collection_ids(session, user, Permission.VIEW)

    guard_enabled = is_guard_enabled()
    guard_result = evaluate_guard(payload.question) if guard_enabled else None
    audit_question = redact_pii(payload.question)[0]

    if guard_result and not guard_result.allowed:
        log_event(
            user=user,
            action="chat_blocked",
            request=http_request,
            question=audit_question,
        )

        return ChatResponse(
            answer=BLOCKED_MESSAGE,
            citations=[],
            verified=False,
            verification_note="Blocked by guard.",
        )

    prompt_question = (
        guard_result.redacted_text if guard_result else payload.question
    )

    if payload.source_ids:
        source_collections = get_source_collection_ids(payload.source_ids)

        if any(
            source_id not in source_collections
            for source_id in payload.source_ids
        ) or any(
            collection_id is None
            or collection_id not in allowed
            for collection_id in source_collections.values()
        ):
            log_event(
                user=user,
                action="chat_access_denied",
                request=http_request,
                question=audit_question,
            )

            return ChatResponse(
                answer="Aapko is collection ka access nahi hai",
                citations=[],
                verified=False,
                verification_note=NOT_VERIFIED_NOTE,
            )

    model = resolve_model(payload.model_id)

    if model is not None and is_strict_mode() and not model.is_local:
        model = None

    if model is None:
        response = await run_in_threadpool(
            answer_question,
            payload.question,
            payload.source_ids,
            allowed,
        )

        if guard_enabled:
            response = _safe_extractive_response(response)
        else:
            response = response.model_copy(
                update={
                    "verification_note": (
                        response.verification_note or NOT_VERIFIED_NOTE
                    )
                }
            )
    else:
        response = await generate_answer(
            payload.question,
            payload.source_ids,
            model,
            allowed,
            prompt_question=prompt_question,
            redact_sensitive=guard_enabled,
        )

    log_event(
        user=user,
        action="chat",
        request=http_request,
        question=audit_question,
    )

    return response
