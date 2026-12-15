import { AUTH_EXPIRED_EVENT, getToken } from "./auth";
import type {
  ApiKeyCreateResponse,
  ApiKeyInfo,
  ApiSource,
  AuditLogEntry,
  AuthResponse,
  AuthUser,
  ChatResponse,
  CollectionInfo,
  EvalMetrics,
  InviteResponse,
  ModelInfo,
  ModelsResponse,
  ProviderInput,
  ProviderSaveResponse,
  ProviderTestResponse,
  WorkspaceSettings,
} from "./types";

export const BACKEND_OFFLINE_MESSAGE = "Backend not running";

const API_BASE = (process.env.NEXT_PUBLIC_API_URL ?? "").replace(/\/$/, "");

export class ApiError extends Error {
  status?: number;

  constructor(message: string, status?: number) {
    super(message);
    this.name = "ApiError";
    this.status = status;
  }
}

function endpoint(path: string): string {
  // An empty base is intentional: the browser calls the same origin and
  // Next.js proxies /api and /v1 to the backend.
  return `${API_BASE}${path}`;
}

function authHeaders(): Record<string, string> {
  const token = getToken();

  return token ? { Authorization: `Bearer ${token}` } : {};
}

async function parseResponse<T>(response: Response): Promise<T> {
  if (!response.ok) {
    let message = `Request failed with status ${response.status}`;

    try {
      const body: unknown = await response.json();

      if (
        body &&
        typeof body === "object" &&
        "detail" in body &&
        typeof body.detail === "string"
      ) {
        message = body.detail;
      }
    } catch {
      // Keep the status-based fallback when the body is not JSON.
    }

    throw new ApiError(message, response.status);
  }

  return (await response.json()) as T;
}

function networkError(error: unknown): ApiError {
  if (error instanceof ApiError) {
    return error;
  }

  return new ApiError(BACKEND_OFFLINE_MESSAGE);
}

async function request<T>(
  path: string,
  init: RequestInit = {},
): Promise<T> {
  try {
    const response = await fetch(endpoint(path), {
      ...init,
      headers: {
        ...authHeaders(),
        ...(init.headers as Record<string, string> | undefined),
      },
    });

    return await parseResponse<T>(response);
  } catch (error) {
    if (
      error instanceof ApiError &&
      error.status === 401 &&
      typeof window !== "undefined"
    ) {
      window.dispatchEvent(new Event(AUTH_EXPIRED_EVENT));
    }

    throw networkError(error);
  }
}

export async function signup(input: {
  email: string;
  name: string;
  password: string;
  invite_token?: string;
}): Promise<AuthResponse> {
  return request<AuthResponse>("/api/auth/signup", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(input),
  });
}

export async function login(input: {
  email: string;
  password: string;
}): Promise<AuthResponse> {
  return request<AuthResponse>("/api/auth/login", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(input),
  });
}

export async function acceptInvite(input: {
  token: string;
  name?: string;
  password: string;
}): Promise<AuthResponse> {
  return request<AuthResponse>("/api/auth/accept", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(input),
  });
}

export async function getCurrentUser(): Promise<AuthUser> {
  return request<AuthUser>("/api/auth/me");
}

export async function listMembers(): Promise<AuthUser[]> {
  return request<AuthUser[]>("/api/members");
}

export async function inviteMember(
  email: string,
  role: string,
): Promise<InviteResponse> {
  return request<InviteResponse>("/api/auth/invite", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email, role }),
  });
}

export async function removeMember(memberId: string): Promise<void> {
  await request<{ deleted: boolean }>(
    `/api/members/${encodeURIComponent(memberId)}`,
    { method: "DELETE" },
  );
}

export async function listCollections(): Promise<CollectionInfo[]> {
  return request<CollectionInfo[]>("/api/collections");
}

export async function createCollection(
  name: string,
): Promise<CollectionInfo> {
  return request<CollectionInfo>("/api/collections", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ name }),
  });
}

export async function shareCollection(
  collectionId: string,
  userId: string,
  permission: "view" | "chat" | "edit",
): Promise<CollectionInfo> {
  return request<CollectionInfo>(
    `/api/collections/${encodeURIComponent(collectionId)}/share`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ user_id: userId, permission }),
    },
  );
}

export async function listSources(): Promise<ApiSource[]> {
  return request<ApiSource[]>("/api/sources");
}

export async function chatWithSources(
  question: string,
  sourceIds: string[],
): Promise<ChatResponse> {
  return request<ChatResponse>("/api/chat", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ question, source_ids: sourceIds }),
  });
}

export async function deleteSource(sourceId: string): Promise<void> {
  await request<{ deleted: boolean }>(
    `/api/sources/${encodeURIComponent(sourceId)}`,
    { method: "DELETE" },
  );
}

export async function listModels(): Promise<ModelsResponse> {
  return request<ModelsResponse>("/api/models");
}

export async function selectModel(modelId: string): Promise<ModelInfo> {
  return request<ModelInfo>("/api/models/select", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ model_id: modelId }),
  });
}

export async function addProvider(
  input: ProviderInput,
): Promise<ProviderSaveResponse> {
  return request<ProviderSaveResponse>("/api/models/provider", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(input),
  });
}

export async function testProvider(
  input: ProviderInput,
): Promise<ProviderTestResponse> {
  return request<ProviderTestResponse>("/api/models/test", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(input),
  });
}

export async function listApiKeys(): Promise<ApiKeyInfo[]> {
  return request<ApiKeyInfo[]>("/api/api-keys");
}

export async function createApiKey(
  name: string,
): Promise<ApiKeyCreateResponse> {
  return request<ApiKeyCreateResponse>("/api/api-keys", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ name }),
  });
}

export async function deleteApiKey(keyId: string): Promise<void> {
  await request<{ deleted: boolean }>(
    `/api/api-keys/${encodeURIComponent(keyId)}`,
    { method: "DELETE" },
  );
}

export async function getWorkspaceSettings(): Promise<WorkspaceSettings> {
  return request<WorkspaceSettings>("/api/workspace/settings");
}

export async function updateWorkspaceSettings(
  input: Partial<
    Pick<
      WorkspaceSettings,
      "guard_enabled" | "strict_mode" | "audit_enabled"
    >
  >,
): Promise<WorkspaceSettings> {
  return request<WorkspaceSettings>("/api/workspace/settings", {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(input),
  });
}

export async function getAuditLogs(filters?: {
  userId?: string;
  dateFrom?: string;
  dateTo?: string;
}): Promise<AuditLogEntry[]> {
  const params = new URLSearchParams();

  if (filters?.userId) {
    params.set("user_id", filters.userId);
  }

  if (filters?.dateFrom) {
    params.set("date_from", filters.dateFrom);
  }

  if (filters?.dateTo) {
    params.set("date_to", filters.dateTo);
  }

  const query = params.toString();

  return request<AuditLogEntry[]>(
    `/api/audit${query ? `?${query}` : ""}`,
  );
}

export async function runEval(): Promise<
  EvalMetrics | { error: string; results: unknown[] }
> {
  return request<EvalMetrics | { error: string; results: unknown[] }>(
    "/api/eval/run",
  );
}

export function uploadSource(
  file: File,
  onProgress: (percent: number) => void,
): Promise<ApiSource> {
  return new Promise((resolve, reject) => {
    let uploadUrl: string;

    try {
      uploadUrl = endpoint("/api/sources/upload");
    } catch (error) {
      reject(networkError(error));
      return;
    }

    const request = new XMLHttpRequest();
    request.open("POST", uploadUrl);

    const token = getToken();

    if (token) {
      request.setRequestHeader("Authorization", `Bearer ${token}`);
    }

    request.upload.onprogress = (event) => {
      if (event.lengthComputable) {
        onProgress(Math.round((event.loaded / event.total) * 100));
      }
    };

    request.onload = () => {
      if (request.status >= 200 && request.status < 300) {
        try {
          resolve(JSON.parse(request.responseText) as ApiSource);
        } catch {
          reject(new ApiError("The backend returned an invalid response."));
        }

        return;
      }

      let message = `Upload failed with status ${request.status}`;

      try {
        const body: unknown = JSON.parse(request.responseText);

        if (
          body &&
          typeof body === "object" &&
          "detail" in body &&
          typeof body.detail === "string"
        ) {
          message = body.detail;
        }
      } catch {
        // Keep the status-based fallback.
      }

      reject(new ApiError(message, request.status));

      if (request.status === 401 && typeof window !== "undefined") {
        window.dispatchEvent(new Event(AUTH_EXPIRED_EVENT));
      }
    };

    request.onerror = () => reject(new ApiError(BACKEND_OFFLINE_MESSAGE));

    const formData = new FormData();
    formData.append("file", file);
    request.send(formData);
  });
}
