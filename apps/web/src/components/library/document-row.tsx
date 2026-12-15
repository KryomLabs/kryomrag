"use client";

import {
  Badge,
  Button,
  Dropdown,
  DropdownItem,
  DropdownSeparator,
  Icon,
  type IconName,
} from "@kryomrag/ui";

import type { KnowledgeDocument, ProcessingStatus } from "@/lib/types";

const typeIcon: Record<KnowledgeDocument["type"], IconName> = {
  PDF: "document",
  DOCX: "document",
  HTML: "globe",
  MD: "document",
  CSV: "table",
};

const statusVariant: Record<
  ProcessingStatus,
  { label: string; variant: "neutral" | "accent" | "success" | "danger" }
> = {
  queued: { label: "Queued", variant: "neutral" },
  processing: { label: "Processing", variant: "accent" },
  ready: { label: "Ready", variant: "success" },
  failed: { label: "Failed", variant: "danger" },
};

export function DocumentRow({
  document,
  onPreview,
}: {
  document: KnowledgeDocument;
  onPreview: () => void;
}) {
  const status = statusVariant[document.status];

  return (
    <div className="flex items-center gap-3 rounded-xl border border-border bg-surface p-3 transition-colors hover:bg-surface-subtle">
      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-surface-subtle text-muted">
        <Icon name={typeIcon[document.type]} size={17} />
      </span>

      <button
        className="min-w-0 flex-1 text-left"
        onClick={onPreview}
        type="button"
      >
        <span className="block truncate text-xs font-semibold">
          {document.name}
        </span>
        <span className="mt-0.5 flex flex-wrap items-center gap-1.5 text-[10px] text-muted">
          {document.type}
          <span aria-hidden="true">·</span>
          {document.size}
          {document.pages ? (
            <>
              <span aria-hidden="true">·</span>
              {document.pages} pages
            </>
          ) : null}
          <span aria-hidden="true">·</span>
          Updated {document.updatedAt}
        </span>
      </button>

      <Badge variant={status.variant}>{status.label}</Badge>

      <Button
        aria-label={`Preview ${document.name}`}
        onClick={onPreview}
        size="icon"
        variant="ghost"
      >
        <Icon name="eye" size={15} />
      </Button>

      <Dropdown
        align="end"
        trigger={
          <span className="flex h-8 w-8 items-center justify-center rounded-lg text-muted transition-colors hover:bg-surface-subtle hover:text-foreground">
            <Icon name="more" size={16} />
          </span>
        }
      >
        <DropdownItem onClick={onPreview}>
          <Icon name="eye" size={14} />
          Preview
        </DropdownItem>
        <DropdownItem disabled>
          <Icon name="pin" size={14} />
          Pin (placeholder)
        </DropdownItem>
        <DropdownItem disabled>
          <Icon name="layers" size={14} />
          Move collection (placeholder)
        </DropdownItem>
        <DropdownSeparator />
        <DropdownItem disabled>
          <Icon name="archive" size={14} />
          Archive (placeholder)
        </DropdownItem>
      </Dropdown>
    </div>
  );
}
