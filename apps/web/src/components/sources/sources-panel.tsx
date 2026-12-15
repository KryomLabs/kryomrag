"use client";

import { useState } from "react";
import { Badge, Button, EmptyState, Icon } from "@kryomrag/ui";

import type { Source } from "@/lib/types";

import { SourcePreviewDialog } from "./source-preview-dialog";

interface SourcesPanelProps {
  selectedSource: Source | null;
  onClose?: () => void;
}

export function SourcesPanel({
  selectedSource,
  onClose,
}: SourcesPanelProps) {
  const [previewOpen, setPreviewOpen] = useState(false);

  return (
    <>
      <aside className="flex h-full min-h-0 w-full flex-col bg-surface">
        <div className="flex shrink-0 items-center justify-between border-b border-border px-4 py-3">
          <div className="flex items-center gap-2">
            <h2 className="text-sm font-semibold">Source</h2>
            {selectedSource ? (
              <Badge variant="outline">[{selectedSource.citation}]</Badge>
            ) : null}
          </div>
          {onClose ? (
            <Button
              aria-label="Close source panel"
              onClick={onClose}
              size="icon"
              variant="ghost"
            >
              <Icon name="close" size={16} />
            </Button>
          ) : null}
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto p-4 scrollbar-thin">
          {selectedSource ? (
            <div>
              <h3 className="text-sm font-semibold leading-snug">
                {selectedSource.title}
              </h3>

              <div className="mt-2 flex flex-wrap items-center gap-1.5 text-[10px] text-muted">
                <Badge variant="outline">Page {selectedSource.page}</Badge>
                <Badge variant="outline">{selectedSource.kind}</Badge>
                <span className="inline-flex items-center gap-1">
                  <Icon name="globe" size={11} />
                  {selectedSource.domain}
                </span>
              </div>

              <div className="mt-4">
                <div className="mb-1.5 text-[10px] font-semibold uppercase tracking-wider text-subtle">
                  Relevant passage
                </div>
                <blockquote className="rounded-xl border-l-2 border-accent bg-surface-subtle p-3 text-xs leading-relaxed text-muted">
                  {selectedSource.excerpt}
                </blockquote>
              </div>

              <Button
                className="mt-4"
                onClick={() => setPreviewOpen(true)}
                size="sm"
                variant="secondary"
              >
                <Icon name="external" size={14} />
                Open source
              </Button>
            </div>
          ) : (
            <EmptyState
              description="Citations in chat will open their source here."
              icon="document"
              title="No source selected"
            />
          )}
        </div>
      </aside>

      <SourcePreviewDialog
        onOpenChange={setPreviewOpen}
        source={previewOpen ? selectedSource : null}
      />
    </>
  );
}
