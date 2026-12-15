import { Badge, Button, Icon } from "@kryomrag/ui";

import type { Source } from "@/lib/types";

export function SourceCard({
  source,
  onOpenPreview,
}: {
  source: Source;
  onOpenPreview: () => void;
}) {
  const relevance = Math.round(source.relevance * 100);

  return (
    <details className="group rounded-xl border border-border bg-surface open:bg-surface-elevated">
      <summary className="flex cursor-pointer list-none items-start gap-3 p-3 [&::-webkit-details-marker]:hidden">
        <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-accent-soft text-[11px] font-semibold text-accent">
          {source.citation}
        </span>
        <span className="min-w-0 flex-1">
          <span className="flex items-start gap-1.5">
            <span className="line-clamp-2 text-xs font-semibold leading-snug">
              {source.title}
            </span>
            <Badge className="shrink-0 px-1.5 text-[9px]" variant="outline">
              {source.isDemo ? "Demo" : "Indexed"}
            </Badge>
          </span>
          <span className="mt-1 flex flex-wrap items-center gap-1.5 text-[10px] text-muted">
            <Icon name="globe" size={11} />
            {source.domain}
            <span aria-hidden="true">·</span>
            Page {source.page}
            <span aria-hidden="true">·</span>
            {source.kind}
          </span>
          <span className="mt-1.5 line-clamp-2 block text-[11px] leading-relaxed text-muted">
            {source.snippet}
          </span>
          <span className="mt-2 flex items-center gap-2 text-[10px] text-subtle">
            <span className="h-1.5 w-16 overflow-hidden rounded-full bg-surface-subtle">
              <span
                className="block h-full rounded-full bg-accent"
                style={{ width: `${relevance}%` }}
              />
            </span>
            {relevance}% relevance
          </span>
        </span>
        <Icon
          className="mt-1 shrink-0 text-subtle transition-transform group-open:rotate-180"
          name="chevronDown"
          size={14}
        />
      </summary>

      <div className="border-t border-border px-3 pb-3 pt-2">
        <div className="flex flex-wrap items-center gap-1.5">
          <Badge variant="accent">Page {source.page}</Badge>
          <Badge variant="outline">{source.section}</Badge>
        </div>

        <div className="mt-2 rounded-lg bg-surface-subtle p-2.5 text-[11px] leading-relaxed text-muted">
          <span className="mb-1 flex items-center gap-1.5 font-medium text-foreground">
            <Icon name="quote" size={12} />
            Relevant passage
          </span>
          {source.excerpt}
        </div>

        <div className="mt-2 flex flex-wrap gap-1.5">
          {source.metadata.map((item) => (
            <Badge key={item} variant="outline">
              {item}
            </Badge>
          ))}
        </div>

        <div className="mt-2 space-y-1.5 rounded-lg border border-dashed border-border-strong p-2.5">
          <div className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-wider text-subtle">
            <Icon name="shield" size={12} />
            Provenance placeholders
          </div>
          {source.provenance.map((row) => (
            <div
              key={row.label}
              className="flex items-start justify-between gap-3 text-[10px]"
            >
              <span className="text-muted">{row.label}</span>
              <span className="text-right text-subtle">{row.value}</span>
            </div>
          ))}
        </div>

        <Button
          className="mt-2 h-7 px-2 text-[10px]"
          onClick={onOpenPreview}
          size="sm"
          variant="ghost"
        >
          <Icon name="external" size={12} />
          Open source preview
        </Button>
      </div>
    </details>
  );
}
