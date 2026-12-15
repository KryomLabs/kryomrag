"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Badge, Button, Icon, cn } from "@kryomrag/ui";

import { ThemeToggle } from "@/components/theme/theme-toggle";
import { useKnowledgeVault } from "@/hooks/use-knowledge-vault";
import { vaultTypeMeta } from "@/lib/knowledge-vault";
import type { VaultSourceType } from "@/lib/types";

import { AddSourceDialog } from "./add-source-dialog";
import { CollectionsSection } from "./collections-section";

const supportedTypes = Object.keys(vaultTypeMeta) as VaultSourceType[];

export function KnowledgeWorkspace() {
  const router = useRouter();
  const {
    sources,
    enabledCount,
    hydrated,
    backendStatus,
    error,
    toggleSource,
    uploadSource,
  } = useKnowledgeVault();
  const [addSourceOpen, setAddSourceOpen] = useState(false);

  return (
    <div className="h-full overflow-y-auto scrollbar-thin">
      <div className="mx-auto w-full max-w-4xl px-4 py-6 sm:px-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h1 className="text-xl font-semibold tracking-tight">
              My Knowledge
            </h1>
            <p className="mt-1 max-w-xl text-sm leading-relaxed text-muted">
              Choose which sources KryomMind can use in chat.
            </p>
          </div>
          <Button onClick={() => setAddSourceOpen(true)} size="sm">
            <Icon name="plus" size={14} />
            Add source
          </Button>
        </div>

        <p className="mt-2 text-[10px] text-subtle">
          {backendStatus === "online"
            ? "Connected to local backend · source toggles stay in this browser"
            : backendStatus === "checking"
              ? "Checking backend..."
              : (error ?? "Backend not running on 8000")}
        </p>

        <section className="mt-5 rounded-2xl border border-border bg-surface">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border px-4 py-3">
            <div className="flex items-center gap-2">
              <h2 className="text-sm font-semibold">My Knowledge</h2>
              <Badge variant="accent">{enabledCount} enabled</Badge>
            </div>
            <span className="text-[10px] text-subtle">
              Selected sources are available to chat
            </span>
          </div>

          <div className="flex flex-wrap gap-1.5 border-b border-border px-4 py-3">
            {supportedTypes.map((type) => {
              const meta = vaultTypeMeta[type];

              return (
                <span
                  key={type}
                  className="inline-flex items-center gap-1 rounded-full bg-surface-subtle px-2 py-1 text-[10px] text-muted"
                  title={meta.hint}
                >
                  <Icon name={meta.icon} size={11} />
                  {type}
                </span>
              );
            })}
          </div>

          <div className="space-y-1.5 p-3">
            {!hydrated ? (
              <div className="py-6 text-center text-xs text-muted">
                Loading...
              </div>
            ) : null}

            {hydrated && sources.length === 0 ? (
              <div className="py-6 text-center text-xs text-muted">
                No sources yet. Add one to use it in chat.
              </div>
            ) : null}

            {hydrated
              ? sources.map((source) => {
                  const meta = vaultTypeMeta[source.type] ?? {
                    icon: "document" as const,
                    hint: "Source",
                  };

                  return (
                    <div
                      key={source.id}
                      className="flex items-center gap-3 rounded-xl border border-border p-3"
                    >
                      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-surface-subtle text-muted">
                        <Icon name={meta.icon} size={16} />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-xs font-medium">
                          {source.name}
                        </span>
                        <span className="block truncate text-[10px] text-muted">
                          {source.type}
                          {source.detail ? ` · ${source.detail}` : ""}
                        </span>
                      </span>
                      <button
                        aria-checked={source.enabled}
                        aria-label={`${source.enabled ? "Disable" : "Enable"} ${source.name}`}
                        className={cn(
                          "relative h-5 w-9 shrink-0 rounded-full transition-colors",
                          source.enabled
                            ? "bg-accent"
                            : "bg-surface-subtle ring-1 ring-border",
                        )}
                        onClick={() => toggleSource(source.id)}
                        role="switch"
                        type="button"
                      >
                        <span
                          className={cn(
                            "absolute top-0.5 h-4 w-4 rounded-full bg-surface transition-transform",
                            source.enabled
                              ? "translate-x-4"
                              : "translate-x-0.5",
                          )}
                        />
                      </button>
                    </div>
                  );
                })
              : null}
          </div>
        </section>

        <CollectionsSection />

        <section className="mt-4 rounded-2xl border border-border bg-surface p-4">
          <h2 className="text-sm font-semibold">My Account</h2>
          <div className="mt-3 grid gap-2 sm:grid-cols-3">
            <AccountField label="Name" value="Research user" />
            <AccountField label="Email" value="research@example.com" />
            <AccountField label="Plan" value="Enterprise (demo)" />
          </div>
          <div className="mt-4 flex flex-wrap items-center gap-2">
            <Button
              onClick={() => router.push("/settings")}
              size="sm"
              variant="outline"
            >
              <Icon name="settings" size={14} />
              Settings
            </Button>
            <Button disabled size="sm" variant="ghost">
              <Icon name="arrowRight" size={14} />
              Logout
            </Button>
            <ThemeToggle />
          </div>
        </section>
      </div>

      <AddSourceDialog
        onOpenChange={setAddSourceOpen}
        onUpload={uploadSource}
        open={addSourceOpen}
      />
    </div>
  );
}

function AccountField({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl border border-border p-3">
      <div className="text-[10px] uppercase tracking-wider text-subtle">
        {label}
      </div>
      <div className="mt-0.5 truncate text-xs font-medium">{value}</div>
    </div>
  );
}
