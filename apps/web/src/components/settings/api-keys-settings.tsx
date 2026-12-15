"use client";

import { useCallback, useEffect, useState } from "react";
import {
  Badge,
  Button,
  Dialog,
  Icon,
  Input,
  LoadingDots,
} from "@kryomrag/ui";

import {
  ApiError,
  createApiKey,
  deleteApiKey,
  listApiKeys,
} from "@/lib/api";
import type { ApiKeyInfo } from "@/lib/types";

export function ApiKeysSettings() {
  const [keys, setKeys] = useState<ApiKeyInfo[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [name, setName] = useState("");
  const [creating, setCreating] = useState(false);
  const [createdKey, setCreatedKey] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);

    try {
      setKeys(await listApiKeys());
    } catch (requestError) {
      setError(
        requestError instanceof ApiError
          ? requestError.message
          : "Backend not running on 8000",
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  async function create() {
    if (!name.trim()) {
      return;
    }

    setCreating(true);
    setError(null);

    try {
      const response = await createApiKey(name.trim());
      setKeys((current) => [response.key, ...current]);
      setCreatedKey(response.api_key);
      setName("");
      setFormOpen(false);
    } catch (requestError) {
      setError(
        requestError instanceof ApiError
          ? requestError.message
          : "Backend not running on 8000",
      );
    } finally {
      setCreating(false);
    }
  }

  async function remove(key: ApiKeyInfo) {
    setError(null);

    try {
      await deleteApiKey(key.id);
      setKeys((current) => current.filter((item) => item.id !== key.id));
    } catch (requestError) {
      setError(
        requestError instanceof ApiError
          ? requestError.message
          : "Backend not running on 8000",
      );
    }
  }

  async function copyCreatedKey() {
    if (!createdKey) {
      return;
    }

    try {
      await navigator.clipboard.writeText(createdKey);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1500);
    } catch {
      // Clipboard access can be unavailable in insecure contexts.
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <h2 className="text-sm font-semibold">API Keys</h2>
          <p className="mt-0.5 text-[11px] leading-relaxed text-muted">
            Keys for the OpenAI-compatible developer API. Each key is limited to
            60 requests per minute.
          </p>
        </div>
        <Button onClick={() => setFormOpen((current) => !current)} size="sm">
          <Icon name="plus" size={14} />
          Create Key
        </Button>
      </div>

      {formOpen ? (
        <div className="flex flex-wrap items-end gap-2 rounded-xl border border-border bg-surface-subtle p-3">
          <label className="min-w-48 flex-1">
            <span className="mb-1 block text-[10px] font-medium text-muted">
              Key name
            </span>
            <Input
              onChange={(event) => setName(event.target.value)}
              placeholder="Local development"
              value={name}
            />
          </label>
          <Button
            disabled={!name.trim() || creating}
            onClick={() => void create()}
            size="sm"
          >
            {creating ? <LoadingDots /> : <Icon name="key" size={14} />}
            Create
          </Button>
          <Button onClick={() => setFormOpen(false)} size="sm" variant="ghost">
            Cancel
          </Button>
        </div>
      ) : null}

      {error ? <p className="text-[10px] text-danger">{error}</p> : null}

      {loading ? (
        <p className="flex items-center gap-2 text-[10px] text-muted">
          <LoadingDots />
          Loading API keys...
        </p>
      ) : null}

      {!loading && keys.length === 0 ? (
        <p className="rounded-xl border border-dashed border-border-strong p-4 text-center text-[11px] text-muted">
          No API keys yet.
        </p>
      ) : null}

      <div className="space-y-1.5">
        {keys.map((key) => (
          <div
            key={key.id}
            className="flex flex-wrap items-center gap-3 rounded-xl border border-border p-3"
          >
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-surface-subtle text-muted">
              <Icon name="key" size={15} />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block truncate text-xs font-medium">
                {key.name}
              </span>
              <span className="block text-[10px] text-muted">
                ••••{key.last4} · Created{" "}
                {new Date(key.created_at).toLocaleDateString()}
                {key.last_used
                  ? ` · Last used ${new Date(key.last_used).toLocaleDateString()}`
                  : " · Never used"}
              </span>
            </span>
            <Badge variant="outline">••••{key.last4}</Badge>
            <Button
              aria-label={`Delete ${key.name}`}
              onClick={() => void remove(key)}
              size="icon"
              variant="ghost"
            >
              <Icon name="trash" size={14} />
            </Button>
          </div>
        ))}
      </div>

      <Dialog
        description="Copy this key now. It is stored hashed and cannot be shown again."
        onOpenChange={(open) => {
          if (!open) {
            setCreatedKey(null);
            setCopied(false);
          }
        }}
        open={createdKey !== null}
        title="API key created"
      >
        <div className="flex items-center gap-2 rounded-xl border border-border bg-surface-subtle p-3">
          <code className="min-w-0 flex-1 break-all text-[11px]">
            {createdKey}
          </code>
          <Button onClick={() => void copyCreatedKey()} size="sm" variant="secondary">
            <Icon name={copied ? "check" : "copy"} size={13} />
            {copied ? "Copied" : "Copy"}
          </Button>
        </div>
        <p className="mt-3 text-[11px] leading-relaxed text-subtle">
          Use this key in the <code>X-API-Key</code> header for{" "}
          <code>/v1/chat/completions</code>, <code>/v1/search</code>, and{" "}
          <code>/v1/ingest</code>.
        </p>
      </Dialog>
    </div>
  );
}
