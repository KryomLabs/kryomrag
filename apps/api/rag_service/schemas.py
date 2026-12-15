from datetime import datetime
from typing import Literal

from pydantic import BaseModel, ConfigDict, Field, SecretStr


class ChatRequest(BaseModel):
    question: str = Field(min_length=1, max_length=4000)
    source_ids: list[str] | None = None
    model_id: str | None = None


class Citation(BaseModel):
    id: str
    source_name: str
    page_no: int
    passage: str


class ChatResponse(BaseModel):
    answer: str
    citations: list[Citation]
    verified: bool = False
    verification_note: str | None = None


class SourceInfo(BaseModel):
    id: str
    name: str
    type: str
    pages: int
    chunks: int
    collection_id: str | None = None


class ModelInfo(BaseModel):
    id: str
    provider: str
    model_name: str
    base_url: str | None
    is_local: bool
    configured: bool
    key_last4: str | None = None
    active: bool = False


class ModelsResponse(BaseModel):
    models: list[ModelInfo]
    active_model_id: str | None
    ollama_status: str


class ModelSelectRequest(BaseModel):
    model_id: str


class ProviderCreateRequest(BaseModel):
    provider: str
    api_key: SecretStr | None = None
    base_url: str | None = None
    model_name: str


class ProviderCreateResponse(BaseModel):
    model: ModelInfo
    message: str


class ProviderTestRequest(BaseModel):
    provider: str
    api_key: SecretStr | None = None
    base_url: str | None = None
    model_name: str


class ProviderTestResponse(BaseModel):
    ok: bool
    message: str


class SignupRequest(BaseModel):
    email: str = Field(min_length=3, max_length=320)
    name: str = Field(min_length=1, max_length=200)
    password: str = Field(min_length=8, max_length=128)
    invite_token: str | None = None


class LoginRequest(BaseModel):
    email: str = Field(min_length=3, max_length=320)
    password: str = Field(min_length=1, max_length=128)


class AuthUser(BaseModel):
    id: str
    email: str
    name: str
    role: str
    workspace_id: str
    created_at: datetime


class AuthResponse(BaseModel):
    token: str
    user: AuthUser


class InviteRequest(BaseModel):
    email: str = Field(min_length=3, max_length=320)
    role: Literal["admin", "member", "viewer"]


class InviteResponse(BaseModel):
    invite_link: str
    token: str
    email: str
    role: str
    expires_at: datetime


class AcceptInviteRequest(BaseModel):
    token: str = Field(min_length=10)
    name: str | None = Field(default=None, max_length=200)
    password: str = Field(min_length=8, max_length=128)


class CreateCollectionRequest(BaseModel):
    name: str = Field(min_length=1, max_length=200)


class ShareCollectionRequest(BaseModel):
    user_id: str
    permission: Literal["view", "chat", "edit"]


class CollectionInfo(BaseModel):
    id: str
    name: str
    owner_id: str
    permission: str


class DeleteMemberResponse(BaseModel):
    deleted: bool


class GuardTestRequest(BaseModel):
    text: str = Field(min_length=1, max_length=4000)


class GuardTestResponse(BaseModel):
    redacted_text: str
    blocked: bool
    reason: str | None = None
    pii_types: list[str] = []


class WorkspaceSettingsInfo(BaseModel):
    guard_enabled: bool
    strict_mode: bool
    audit_enabled: bool
    effective_guard: bool
    effective_audit: bool


class WorkspaceSettingsUpdate(BaseModel):
    guard_enabled: bool | None = None
    strict_mode: bool | None = None
    audit_enabled: bool | None = None


class AuditLogInfo(BaseModel):
    id: str
    user_id: str | None
    email: str | None
    action: str
    collection_id: str | None
    question: str | None
    timestamp: datetime
    ip: str | None


class EvalMetrics(BaseModel):
    model_config = ConfigDict(populate_by_name=True)

    recall_at_5: float = Field(alias="recall@5")
    citation_accuracy: float
    hallucination_rate: float
    pii_leak_count: int
