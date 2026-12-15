import type { IconName } from "@kryomrag/ui";

export interface Workspace {
  id: string;
  name: string;
  plan: string;
  initials: string;
}

export interface ConversationSummary {
  id: string;
  title: string;
  updatedAt: string;
  group: "Today" | "Previous";
}

export interface ProjectSummary {
  id: string;
  name: string;
  documentCount: number;
}

export interface CollectionSummary {
  id: string;
  name: string;
  itemCount: number;
}

export interface SourceProvenance {
  label: string;
  value: string;
}

export interface Source {
  id: string;
  citation: number;
  title: string;
  domain: string;
  kind: "PDF" | "Web" | "Note" | "Dataset" | "Document";
  page: number;
  section: string;
  relevance: number;
  snippet: string;
  excerpt: string;
  metadata: string[];
  provenance: SourceProvenance[];
  isDemo: boolean;
}

export type MessageRole = "user" | "assistant" | "system";
export type MessageStatus = "streaming" | "complete";

export interface ChatMessage {
  id: string;
  role: MessageRole;
  content: string;
  createdAt: string;
  isDemo?: boolean;
  status?: MessageStatus;
  followUps?: string[];
  citations?: ChatCitation[];
  verified?: boolean;
  verificationNote?: string | null;
}

export interface SuggestedAction {
  id: string;
  title: string;
  description: string;
  prompt: string;
  icon: IconName;
}

export interface SearchItem {
  id: string;
  label: string;
  hint: string;
  group: string;
  icon: IconName;
}

export type ProcessingStatus = "queued" | "processing" | "ready" | "failed";

export interface KnowledgeDocument {
  id: string;
  name: string;
  type: "PDF" | "DOCX" | "HTML" | "MD" | "CSV";
  size: string;
  pages?: number;
  status: ProcessingStatus;
  updatedAt: string;
  collectionId: string;
  projectId?: string;
}

export interface CollectionDetail {
  id: string;
  name: string;
  description: string;
  updatedAt: string;
  documents: KnowledgeDocument[];
}

export interface ProjectDetail {
  id: string;
  name: string;
  description: string;
  modeId: string;
  updatedAt: string;
  members: number;
  chats: ConversationSummary[];
  collectionIds: string[];
}

export interface ModeControl {
  id: string;
  label: string;
  options: string[];
  defaultValue: string;
}

export interface ModeTemplate {
  id: string;
  label: string;
  description: string;
  icon: IconName;
  starterPrompts: string[];
  controls: ModeControl[];
  tools: {
    label: string;
    description: string;
  }[];
}

export interface ModelOption {
  id: string;
  name: string;
  description: string;
  badge?: string;
}

export type VaultSourceType =
  | "PDF"
  | "DOCX"
  | "TXT"
  | "Markdown"
  | "Notes"
  | "Video Link"
  | "Website Link"
  | "Code Repo Link";

export interface VaultSource {
  id: string;
  name: string;
  type: VaultSourceType;
  enabled: boolean;
  detail?: string;
}

export interface ApiSource {
  id: string;
  name: string;
  type: string;
  pages: number;
  chunks: number;
  collection_id?: string | null;
}

export interface ChatCitation {
  id: string;
  source_name: string;
  page_no: number;
  passage: string;
}

export interface ChatResponse {
  answer: string;
  citations: ChatCitation[];
  verified?: boolean;
  verification_note?: string | null;
}

export interface ModelInfo {
  id: string;
  provider: string;
  model_name: string;
  base_url: string | null;
  is_local: boolean;
  configured: boolean;
  key_last4: string | null;
  active: boolean;
}

export interface ModelsResponse {
  models: ModelInfo[];
  active_model_id: string | null;
  ollama_status: string;
}

export interface ProviderInput {
  provider: string;
  api_key?: string;
  base_url?: string;
  model_name: string;
}

export interface ProviderSaveResponse {
  model: ModelInfo;
  message: string;
}

export interface ProviderTestResponse {
  ok: boolean;
  message: string;
}

export type WorkspaceRole = "owner" | "admin" | "member" | "viewer";

export interface AuthUser {
  id: string;
  email: string;
  name: string;
  role: WorkspaceRole | string;
  workspace_id: string;
  created_at: string;
}

export interface AuthResponse {
  token: string;
  user: AuthUser;
}

export interface InviteResponse {
  invite_link: string;
  token: string;
  email: string;
  role: string;
  expires_at: string;
}

export interface CollectionInfo {
  id: string;
  name: string;
  owner_id: string;
  permission: "view" | "chat" | "edit";
}

export interface WorkspaceSettings {
  guard_enabled: boolean;
  strict_mode: boolean;
  audit_enabled: boolean;
  effective_guard: boolean;
  effective_audit: boolean;
}

export interface AuditLogEntry {
  id: string;
  user_id: string | null;
  email: string | null;
  action: string;
  collection_id: string | null;
  question: string | null;
  timestamp: string;
  ip: string | null;
}

export interface EvalMetrics {
  "recall@5": number;
  citation_accuracy: number;
  hallucination_rate: number;
  pii_leak_count: number;
}

export interface ApiKeyInfo {
  id: string;
  name: string;
  last4: string;
  created_at: string;
  last_used: string | null;
}

export interface ApiKeyCreateResponse {
  api_key: string;
  key: ApiKeyInfo;
}
