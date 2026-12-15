"use client";

import { Badge, Button, Dialog, Icon } from "@kryomrag/ui";

import type { KnowledgeDocument } from "@/lib/types";

export function DocumentPreviewDialog({
  document,
  onOpenChange,
}: {
  document: KnowledgeDocument | null;
  onOpenChange: (open: boolean) => void;
}) {
  return (
    <Dialog
      description={document ? `${document.type} · ${document.size}` : undefined}
      onOpenChange={onOpenChange}
      open={document !== null}
      title={document?.name ?? "Document preview"}
    >
      {document ? (
        <div className="space-y-3">
          <div className="flex flex-wrap items-center gap-1.5">
            <Badge variant="outline">Collection: {document.collectionId}</Badge>
            {document.projectId ? (
              <Badge variant="outline">Project: {document.projectId}</Badge>
            ) : null}
            <Badge
              variant={
                document.status === "ready"
                  ? "success"
                  : document.status === "failed"
                    ? "danger"
                    : "accent"
              }
            >
              {document.status}
            </Badge>
          </div>

          <div className="flex min-h-44 items-center justify-center rounded-xl border border-dashed border-border-strong bg-surface-subtle p-5 text-center">
            <div>
              <Icon
                className="mx-auto text-subtle"
                name="document"
                size={28}
              />
              <p className="mt-2 text-xs font-medium">Document preview</p>
              <p className="mx-auto mt-1 max-w-sm text-[11px] leading-relaxed text-muted">
                Page rendering, extracted text, and chunk inspection will appear
                here after the document service is connected.
              </p>
            </div>
          </div>

          {document.status === "failed" ? (
            <div className="rounded-lg border border-danger bg-danger-soft p-2.5 text-[11px] text-danger">
              Processing failed for this demo document. Retry is not connected.
            </div>
          ) : (
            <p className="text-[11px] leading-relaxed text-subtle">
              Status is local demo data. No file was uploaded or processed.
            </p>
          )}

          <div className="flex justify-end gap-2">
            <Button variant="ghost" onClick={() => onOpenChange(false)}>
              Close
            </Button>
            <Button disabled title="Document ingestion is not connected">
              <Icon name="upload" size={14} />
              Re-process
            </Button>
          </div>
        </div>
      ) : null}
    </Dialog>
  );
}
