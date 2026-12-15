"use client";

import { Badge, Button, Dialog, Icon } from "@kryomrag/ui";

import type { Source } from "@/lib/types";

interface SourcePreviewDialogProps {
  source: Source | null;
  onOpenChange: (open: boolean) => void;
}

export function SourcePreviewDialog({
  source,
  onOpenChange,
}: SourcePreviewDialogProps) {
  return (
    <Dialog
      description={
        source ? `Page ${source.page} · ${source.section}` : undefined
      }
      onOpenChange={onOpenChange}
      open={source !== null}
      title={source?.title ?? "Source preview"}
    >
      {source ? (
        <div className="space-y-3">
          <div className="flex flex-wrap items-center gap-1.5">
            <Badge variant="accent">Citation [{source.citation}]</Badge>
            <Badge variant="outline">{source.kind}</Badge>
            <Badge variant="outline">Page {source.page}</Badge>
            {source.isDemo ? (
              <Badge variant="warning">Demo source</Badge>
            ) : null}
          </div>

          <div className="rounded-xl border border-border bg-surface-subtle p-3 text-xs leading-relaxed text-muted">
            <div className="mb-1.5 flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-wider text-subtle">
              <Icon name="document" size={13} />
              Page / section
            </div>
            {source.excerpt}
          </div>

          <div className="grid gap-2 sm:grid-cols-2">
            {source.provenance.map((row) => (
              <div
                key={row.label}
                className="rounded-lg border border-border p-2.5 text-[11px]"
              >
                <div className="text-[10px] uppercase tracking-wider text-subtle">
                  {row.label}
                </div>
                <div className="mt-0.5 text-muted">{row.value}</div>
              </div>
            ))}
          </div>

          <p className="text-[11px] leading-relaxed text-subtle">
            This preview shows the retrieved passage returned by the backend.
            A full document viewer is not connected yet.
          </p>

          <div className="flex justify-end gap-2">
            <Button variant="ghost" onClick={() => onOpenChange(false)}>
              Close
            </Button>
            <Button disabled title="Document viewer is not connected">
              <Icon name="external" size={14} />
              Open document
            </Button>
          </div>
        </div>
      ) : null}
    </Dialog>
  );
}
