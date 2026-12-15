"use client";

import { useCallback, useEffect, useState } from "react";

import {
  ApiError,
  BACKEND_OFFLINE_MESSAGE,
  deleteSource as deleteSourceRequest,
  listSources,
  uploadSource as uploadSourceRequest,
} from "@/lib/api";
import type { ApiSource, VaultSource, VaultSourceType } from "@/lib/types";

const ENABLED_SOURCES_STORAGE_KEY = "kryomind:enabled-source-ids";

export type BackendStatus = "checking" | "online" | "offline";

function sourceType(type: string): VaultSourceType {
  switch (type.toLowerCase()) {
    case "pdf":
      return "PDF";
    case "docx":
      return "DOCX";
    case "md":
    case "markdown":
      return "Markdown";
    case "txt":
    default:
      return "TXT";
  }
}

function readEnabledIds(): Set<string> | null {
  try {
    const raw = window.localStorage.getItem(ENABLED_SOURCES_STORAGE_KEY);

    if (!raw) {
      return null;
    }

    const parsed: unknown = JSON.parse(raw);

    if (!Array.isArray(parsed)) {
      return null;
    }

    return new Set(
      parsed.filter((value): value is string => typeof value === "string"),
    );
  } catch {
    return null;
  }
}

function writeEnabledIds(ids: Set<string>) {
  try {
    window.localStorage.setItem(
      ENABLED_SOURCES_STORAGE_KEY,
      JSON.stringify([...ids]),
    );
  } catch {
    // Storage can be unavailable in private or embedded contexts.
  }
}

export function useKnowledgeVault() {
  const [apiSources, setApiSources] = useState<ApiSource[]>([]);
  const [enabledIds, setEnabledIds] = useState<Set<string>>(new Set());
  const [hydrated, setHydrated] = useState(false);
  const [backendStatus, setBackendStatus] =
    useState<BackendStatus>("checking");
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    setBackendStatus("checking");

    try {
      const nextSources = await listSources();
      const stored = readEnabledIds();
      const nextEnabled = stored
        ? new Set(
            nextSources
              .filter((source) => stored.has(source.id))
              .map((source) => source.id),
          )
        : new Set(nextSources.map((source) => source.id));

      setApiSources(nextSources);
      setEnabledIds(nextEnabled);
      writeEnabledIds(nextEnabled);
      setBackendStatus("online");
      setError(null);
    } catch (requestError) {
      setApiSources([]);
      setBackendStatus("offline");
      setError(
        requestError instanceof ApiError
          ? requestError.message
          : BACKEND_OFFLINE_MESSAGE,
      );
    } finally {
      setHydrated(true);
    }
  }, []);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const sources: VaultSource[] = apiSources.map((source) => ({
    id: source.id,
    name: source.name,
    type: sourceType(source.type),
    enabled: enabledIds.has(source.id),
    detail: `${source.pages} pages · ${source.chunks} chunks`,
  }));

  function toggleSource(sourceId: string) {
    const next = new Set(enabledIds);

    if (next.has(sourceId)) {
      next.delete(sourceId);
    } else {
      next.add(sourceId);
    }

    setEnabledIds(next);
    writeEnabledIds(next);
  }

  async function uploadSource(
    file: File,
    onProgress: (percent: number) => void,
  ): Promise<void> {
    const created = await uploadSourceRequest(file, onProgress);
    const next = new Set(enabledIds);
    next.add(created.id);

    setApiSources((current) => [created, ...current]);
    setEnabledIds(next);
    writeEnabledIds(next);
    setBackendStatus("online");
    setError(null);
  }

  async function removeSource(sourceId: string): Promise<void> {
    await deleteSourceRequest(sourceId);
    const next = new Set(enabledIds);
    next.delete(sourceId);

    setApiSources((current) =>
      current.filter((source) => source.id !== sourceId),
    );
    setEnabledIds(next);
    writeEnabledIds(next);
  }

  const enabledSourceIds = sources
    .filter((source) => source.enabled)
    .map((source) => source.id);

  return {
    sources,
    enabledCount: enabledSourceIds.length,
    enabledSourceIds,
    hydrated,
    backendStatus,
    error,
    refresh,
    toggleSource,
    uploadSource,
    deleteSource: removeSource,
  };
}
