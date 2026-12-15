"use client";

import { useMemo, useState } from "react";
import { Dialog, Icon, Input } from "@kryomrag/ui";

import { demoSearchItems } from "@/lib/demo-data";

interface SearchDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function SearchDialog({ open, onOpenChange }: SearchDialogProps) {
  const [query, setQuery] = useState("");

  const results = useMemo(() => {
    const normalized = query.trim().toLowerCase();

    if (!normalized) {
      return demoSearchItems;
    }

    return demoSearchItems.filter((item) =>
      `${item.label} ${item.hint} ${item.group}`
        .toLowerCase()
        .includes(normalized),
    );
  }, [query]);

  function handleOpenChange(nextOpen: boolean) {
    if (!nextOpen) {
      setQuery("");
    }

    onOpenChange(nextOpen);
  }

  return (
    <Dialog
      description="Jump to a workspace area or start a new research thread."
      onOpenChange={handleOpenChange}
      open={open}
      title="Search KryomRAG"
    >
      <div className="relative">
        <Icon
          className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-subtle"
          name="search"
          size={16}
        />
        <Input
          aria-label="Search actions, projects, and documents"
          className="pl-9"
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Search actions, projects, documents..."
          value={query}
        />
      </div>

      <div className="mt-3 max-h-72 overflow-y-auto">
        {results.length ? (
          results.map((item) => (
            <button
              key={item.id}
              className="flex w-full items-center gap-3 rounded-lg px-2.5 py-2 text-left transition-colors hover:bg-surface-subtle"
              onClick={() => onOpenChange(false)}
              type="button"
            >
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-surface-subtle text-muted">
                <Icon name={item.icon} size={15} />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-sm">{item.label}</span>
                <span className="block truncate text-[11px] text-muted">
                  {item.hint}
                </span>
              </span>
              <span className="shrink-0 text-[10px] uppercase tracking-wide text-subtle">
                {item.group}
              </span>
            </button>
          ))
        ) : (
          <p className="px-3 py-6 text-center text-sm text-muted">
            No matching actions. This search is a UI preview.
          </p>
        )}
      </div>

      <p className="mt-3 border-t border-border pt-3 text-[11px] leading-relaxed text-subtle">
        Search is a local UI preview. It is not connected to document
        retrieval, authentication, or workspace permissions.
      </p>
    </Dialog>
  );
}
