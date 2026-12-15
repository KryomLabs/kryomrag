"use client";

import { useEffect, useState } from "react";
import {
  Dropdown,
  DropdownItem,
  DropdownLabel,
  DropdownSeparator,
  Icon,
} from "@kryomrag/ui";

import { listModels, selectModel } from "@/lib/api";
import type { ModelInfo } from "@/lib/types";

type ModelStatus = "loading" | "ready" | "offline";

export function ModelSelector() {
  const [models, setModels] = useState<ModelInfo[]>([]);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [ollamaStatus, setOllamaStatus] = useState("unknown");
  const [status, setStatus] = useState<ModelStatus>("loading");

  useEffect(() => {
    let cancelled = false;

    async function load() {
      try {
        const response = await listModels();

        if (cancelled) {
          return;
        }

        setModels(response.models);
        setActiveId(response.active_model_id);
        setOllamaStatus(response.ollama_status);
        setStatus("ready");
      } catch {
        if (!cancelled) {
          setStatus("offline");
        }
      }
    }

    void load();

    function handleModelsChanged() {
      void load();
    }

    window.addEventListener("kryomrag:models-changed", handleModelsChanged);

    return () => {
      cancelled = true;
      window.removeEventListener(
        "kryomrag:models-changed",
        handleModelsChanged,
      );
    };
  }, []);

  const activeModel = models.find((model) => model.id === activeId);
  const activeUsable =
    Boolean(activeModel?.configured) &&
    (!activeModel?.is_local || ollamaStatus === "running");
  const label =
    status === "loading"
      ? "Loading model..."
      : status === "offline" || !activeModel || !activeUsable
        ? "Local extractive mode"
        : activeModel.model_name;

  async function choose(model: ModelInfo) {
    try {
      await selectModel(model.id);
      setActiveId(model.id);
      setStatus("ready");
    } catch {
      try {
        const response = await listModels();
        setModels(response.models);
        setActiveId(response.active_model_id);
        setOllamaStatus(response.ollama_status);
        setStatus("ready");
      } catch {
        setStatus("offline");
      }
    }
  }

  return (
    <Dropdown
      align="end"
      trigger={
        <span className="flex max-w-[10rem] items-center gap-1.5 rounded-lg px-2 py-1.5 text-[11px] text-muted transition-colors hover:bg-surface-subtle hover:text-foreground">
          <Icon name="sparkles" size={13} />
          <span className="truncate">{label}</span>
          <Icon name="chevronDown" size={11} />
        </span>
      }
    >
      <DropdownLabel>Model gateway</DropdownLabel>
      {models.length ? (
        models.map((model) => (
          <DropdownItem
            key={model.id}
            onClick={() => void choose(model)}
          >
            <span className="min-w-0 flex-1">
              <span className="block truncate text-xs text-foreground">
                {model.model_name}
              </span>
              <span className="block truncate text-[10px] text-subtle">
                {model.provider}
                {model.is_local ? " · local" : ""}
                {model.configured ? "" : " · key missing"}
              </span>
            </span>
            {model.id === activeId ? (
              <Icon className="text-accent" name="check" size={13} />
            ) : null}
          </DropdownItem>
        ))
      ) : (
        <DropdownItem disabled>No models configured</DropdownItem>
      )}
      <DropdownSeparator />
      <DropdownItem disabled>Manage models in Settings</DropdownItem>
    </Dropdown>
  );
}
