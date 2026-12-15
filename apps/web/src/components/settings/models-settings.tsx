"use client";

import { useCallback, useEffect, useState } from "react";
import {
  Badge,
  Button,
  Icon,
  Input,
  LoadingDots,
} from "@kryomrag/ui";

import {
  ApiError,
  addProvider,
  listModels,
  selectModel,
  testProvider,
} from "@/lib/api";
import { useAuthUser } from "@/components/auth/auth-user-provider";
import type { ModelInfo } from "@/lib/types";

type BackendStatus = "loading" | "ready" | "offline";

const providerOptions = [
  "openai",
  "anthropic",
  "gemini",
  "deepseek",
  "groq",
  "mistral",
  "ollama",
];

export function ModelsSettings() {
  const actor = useAuthUser();
  const canManage =
    actor?.role === "owner" || actor?.role === "admin";
  const [models, setModels] = useState<ModelInfo[]>([]);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [ollamaStatus, setOllamaStatus] = useState("unknown");
  const [backendStatus, setBackendStatus] =
    useState<BackendStatus>("loading");
  const [formOpen, setFormOpen] = useState(false);
  const [provider, setProvider] = useState("openai");
  const [apiKey, setApiKey] = useState("");
  const [baseUrl, setBaseUrl] = useState("");
  const [modelName, setModelName] = useState("");
  const [testing, setTesting] = useState(false);
  const [saving, setSaving] = useState(false);
  const [testResult, setTestResult] = useState<{
    ok: boolean;
    message: string;
  } | null>(null);
  const [formError, setFormError] = useState<string | null>(null);

  const loadModels = useCallback(async () => {
    setBackendStatus("loading");

    try {
      const response = await listModels();
      setModels(response.models);
      setActiveId(response.active_model_id);
      setOllamaStatus(response.ollama_status);
      setBackendStatus("ready");
    } catch {
      setBackendStatus("offline");
    }
  }, []);

  useEffect(() => {
    void loadModels();
  }, [loadModels]);

  function resetForm() {
    setProvider("openai");
    setApiKey("");
    setBaseUrl("");
    setModelName("");
    setTestResult(null);
    setFormError(null);
  }

  async function handleTest() {
    setTesting(true);
    setTestResult(null);
    setFormError(null);

    try {
      const result = await testProvider({
        provider,
        api_key: apiKey || undefined,
        base_url: baseUrl || undefined,
        model_name: modelName,
      });
      setTestResult(result);
    } catch (error) {
      setTestResult({
        ok: false,
        message:
          error instanceof ApiError
            ? error.message
            : "Backend not running on 8000",
      });
    } finally {
      setTesting(false);
    }
  }

  async function handleSave() {
    setSaving(true);
    setFormError(null);

    try {
      const response = await addProvider({
        provider,
        api_key: apiKey || undefined,
        base_url: baseUrl || undefined,
        model_name: modelName,
      });
      await selectModel(response.model.id);
      await loadModels();
      window.dispatchEvent(new Event("kryomrag:models-changed"));
      resetForm();
      setFormOpen(false);
    } catch (error) {
      setFormError(
        error instanceof ApiError
          ? error.message
          : "Backend not running on 8000",
      );
    } finally {
      setSaving(false);
    }
  }

  const canSave = Boolean(modelName.trim()) && !saving;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <h2 className="text-sm font-semibold">Models</h2>
          <p className="mt-0.5 text-[11px] leading-relaxed text-muted">
            Provider credentials stay on the backend. The browser only receives
            the masked key suffix.
          </p>
        </div>
        <Button
          disabled={!canManage}
          onClick={() => {
            resetForm();
            setFormOpen((current) => !current);
          }}
          size="sm"
          title={canManage ? undefined : "Owner or Admin role required"}
        >
          <Icon name="plus" size={14} />
          Add Provider
        </Button>
      </div>

      {!canManage ? (
        <p className="text-[10px] text-subtle">
          Only Owners and Admins can add or test providers. You can still switch
          between configured models.
        </p>
      ) : null}

      {backendStatus === "offline" ? (
        <p className="text-[10px] text-danger">Backend not running on 8000</p>
      ) : null}

      {backendStatus === "loading" ? (
        <p className="flex items-center gap-2 text-[10px] text-muted">
          <LoadingDots />
          Loading models...
        </p>
      ) : null}

      {backendStatus === "ready" ? (
        <div className="flex flex-wrap items-center gap-2 text-[10px] text-subtle">
          <span>Ollama: {ollamaStatus}</span>
          <span aria-hidden="true">·</span>
          <span>
            Active:{" "}
            {models.find((model) => model.id === activeId)?.model_name ??
              "Local extractive mode"}
          </span>
        </div>
      ) : null}

      {formOpen && canManage ? (
        <div className="rounded-xl border border-border bg-surface-subtle p-3">
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="block">
              <span className="mb-1 block text-[10px] font-medium text-muted">
                Provider
              </span>
              <select
                aria-label="Provider"
                className="h-10 w-full rounded-lg border border-border bg-surface px-3 text-sm text-foreground focus-visible:border-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
                onChange={(event) => setProvider(event.target.value)}
                value={provider}
              >
                {providerOptions.map((option) => (
                  <option key={option} value={option}>
                    {option}
                  </option>
                ))}
              </select>
            </label>
            <label className="block">
              <span className="mb-1 block text-[10px] font-medium text-muted">
                Model name
              </span>
              <Input
                onChange={(event) => setModelName(event.target.value)}
                placeholder="gpt-4o-mini"
                value={modelName}
              />
            </label>
            <label className="block">
              <span className="mb-1 block text-[10px] font-medium text-muted">
                API key
              </span>
              <Input
                autoComplete="off"
                onChange={(event) => setApiKey(event.target.value)}
                placeholder={provider === "ollama" ? "Not required for Ollama" : "sk-..."}
                type="password"
                value={apiKey}
              />
            </label>
            <label className="block">
              <span className="mb-1 block text-[10px] font-medium text-muted">
                Base URL
              </span>
              <Input
                onChange={(event) => setBaseUrl(event.target.value)}
                placeholder="https://api.openai.com/v1"
                value={baseUrl}
              />
            </label>
          </div>

          {testResult ? (
            <p
              className={
                testResult.ok
                  ? "mt-3 text-[10px] text-success"
                  : "mt-3 text-[10px] text-danger"
              }
            >
              {testResult.message}
            </p>
          ) : null}

          {formError ? (
            <p className="mt-3 text-[10px] text-danger">{formError}</p>
          ) : null}

          <div className="mt-3 flex flex-wrap justify-end gap-2">
            <Button
              onClick={() => {
                resetForm();
                setFormOpen(false);
              }}
              size="sm"
              variant="ghost"
            >
              Cancel
            </Button>
            <Button
              disabled={!canSave || testing}
              onClick={() => void handleTest()}
              size="sm"
              variant="outline"
            >
              {testing ? <LoadingDots /> : <Icon name="activity" size={14} />}
              Test Connection
            </Button>
            <Button
              disabled={!canSave}
              onClick={() => void handleSave()}
              size="sm"
            >
              {saving ? "Saving..." : "Save Provider"}
            </Button>
          </div>
        </div>
      ) : null}

      <div className="space-y-1.5">
        {models.length ? (
          models.map((model) => (
            <div
              key={model.id}
              className="flex flex-wrap items-center gap-3 rounded-xl border border-border p-3"
            >
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-surface-subtle text-muted">
                <Icon
                  name={model.is_local ? "terminal" : "sparkles"}
                  size={15}
                />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-xs font-medium">
                  {model.model_name}
                </span>
                <span className="block truncate text-[10px] text-muted">
                  {model.provider}
                  {model.base_url ? ` · ${model.base_url}` : ""}
                </span>
              </span>
              <span className="text-[10px] text-subtle">
                {model.is_local
                  ? "local"
                  : model.key_last4
                    ? `key ${model.key_last4}`
                    : "key missing"}
              </span>
              {model.id === activeId ? (
                <Badge variant="accent">Active</Badge>
              ) : (
                <Badge variant="outline">Available</Badge>
              )}
              <Button
                disabled={model.id === activeId}
                onClick={() => {
                  void selectModel(model.id)
                    .then(() => {
                      setActiveId(model.id);
                      window.dispatchEvent(
                        new Event("kryomrag:models-changed"),
                      );
                    })
                    .catch(() => undefined);
                }}
                size="sm"
                variant="ghost"
              >
                Use
              </Button>
            </div>
          ))
        ) : (
          <p className="rounded-xl border border-dashed border-border-strong p-4 text-center text-[11px] text-muted">
            No models configured. Add a provider or start Ollama.
          </p>
        )}
      </div>
    </div>
  );
}
