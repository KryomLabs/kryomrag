"use client";

import { useEffect, type ReactNode, type RefObject } from "react";
import {
  Button,
  Icon,
  Textarea,
} from "@kryomrag/ui";

interface ResearchComposerProps {
  value: string;
  onChange: (value: string) => void;
  onSubmit: () => void;
  isLoading?: boolean;
  inputRef?: RefObject<HTMLTextAreaElement | null>;
  placeholder?: string;
  sourceCount?: number;
  sourcesLoading?: boolean;
  onSourcesClick?: () => void;
  advancedControls?: ReactNode;
}

export function ResearchComposer({
  value,
  onChange,
  onSubmit,
  isLoading = false,
  inputRef,
  placeholder = "Ask KryomMind anything...",
  sourceCount = 0,
  sourcesLoading = false,
  onSourcesClick,
  advancedControls,
}: ResearchComposerProps) {
  useEffect(() => {
    const element = inputRef?.current;

    if (!element) {
      return;
    }

    element.style.height = "0px";
    element.style.height = `${Math.min(element.scrollHeight, 180)}px`;
  }, [inputRef, value]);

  return (
    <div className="rounded-2xl border border-border-strong bg-surface p-2 shadow-panel transition-shadow focus-within:border-accent focus-within:ring-2 focus-within:ring-accent-soft">
      <Textarea
        aria-label="Research question"
        className="min-h-12 resize-none border-0 bg-transparent px-2 py-1.5 text-sm shadow-none focus-visible:ring-0"
        disabled={isLoading}
        onChange={(event) => onChange(event.target.value)}
        onKeyDown={(event) => {
          if (
            event.key === "Enter" &&
            !event.shiftKey &&
            !event.nativeEvent.isComposing
          ) {
            event.preventDefault();
            onSubmit();
          }
        }}
        placeholder={placeholder}
        ref={inputRef}
        rows={1}
        value={value}
      />

      <div className="flex items-center gap-1 px-1 pb-0.5 pt-1">
        <Button
          aria-label="Attach document"
          disabled
          size="icon"
          title="Document attachment is not connected yet"
          variant="ghost"
        >
          <Icon name="paperclip" size={16} />
        </Button>

        <Button
          aria-label={
            sourcesLoading
              ? "Loading sources"
              : `Sources, ${sourceCount} enabled`
          }
          className="h-8 gap-1.5 px-2 text-[11px]"
          onClick={onSourcesClick}
          size="sm"
          variant="ghost"
        >
          <Icon name="database" size={14} />
          {sourcesLoading ? "Loading..." : `Sources (${sourceCount})`}
        </Button>

        <details
          className="group relative"
          onKeyDown={(event) => {
            if (event.key === "Escape") {
              event.currentTarget.removeAttribute("open");
            }
          }}
        >
          <summary className="flex h-8 w-8 cursor-pointer list-none items-center justify-center rounded-lg text-muted transition-colors hover:bg-surface-subtle hover:text-foreground [&::-webkit-details-marker]:hidden">
            <span className="sr-only">Advanced controls</span>
            <Icon name="more" size={16} />
          </summary>
          <div className="absolute bottom-full left-0 z-50 mb-2 max-h-[60vh] w-[min(88vw,22rem)] overflow-y-auto rounded-xl border border-border bg-surface-elevated p-3 shadow-popover">
            <div className="pb-2 text-[10px] font-semibold uppercase tracking-wider text-subtle">
              Advanced controls
            </div>
            {advancedControls}
          </div>
        </details>

        <Button
          aria-label="Send research question"
          className="ml-auto"
          disabled={!value.trim() || isLoading}
          onClick={onSubmit}
          size="icon"
        >
          <Icon name="send" size={16} />
        </Button>
      </div>
    </div>
  );
}
