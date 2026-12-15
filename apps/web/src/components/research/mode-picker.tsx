"use client";

import { useEffect, useState } from "react";
import { Badge, Button, Dialog, Icon, cn } from "@kryomrag/ui";

import { researchModes } from "@/lib/modes";

interface ModePickerProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  selectedModeId: string;
  onSelect: (modeId: string) => void;
}

export function ModePicker({
  open,
  onOpenChange,
  selectedModeId,
  onSelect,
}: ModePickerProps) {
  const [draftModeId, setDraftModeId] = useState(selectedModeId);

  useEffect(() => {
    if (open) {
      setDraftModeId(selectedModeId);
    }
  }, [open, selectedModeId]);

  const draftMode =
    researchModes.find((mode) => mode.id === draftModeId) ?? researchModes[0];

  return (
    <Dialog
      description="Modes are workspace templates: the same shell with different starter prompts, controls, and tools."
      onOpenChange={onOpenChange}
      open={open}
      title="Research mode"
    >
      <div className="grid gap-2 sm:grid-cols-2">
        {researchModes.map((mode) => {
          const active = mode.id === draftMode.id;

          return (
            <button
              key={mode.id}
              className={cn(
                "flex items-start gap-2.5 rounded-xl border p-3 text-left transition-colors",
                active
                  ? "border-accent bg-accent-soft"
                  : "border-border bg-surface hover:bg-surface-subtle",
              )}
              onClick={() => setDraftModeId(mode.id)}
              type="button"
            >
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-surface text-accent ring-1 ring-border">
                <Icon name={mode.icon} size={16} />
              </span>
              <span className="min-w-0">
                <span className="block text-xs font-semibold">{mode.label}</span>
                <span className="mt-0.5 block text-[11px] leading-relaxed text-muted">
                  {mode.description}
                </span>
              </span>
              {active ? (
                <Icon className="ml-auto text-accent" name="check" size={14} />
              ) : null}
            </button>
          );
        })}
      </div>

      <div className="mt-4 rounded-xl border border-border bg-surface-subtle p-3">
        <div className="flex flex-wrap items-center gap-2">
          <Icon className="text-accent" name={draftMode.icon} size={16} />
          <h3 className="text-sm font-semibold">{draftMode.label}</h3>
          <Badge variant="outline">{draftMode.tools.length} tools</Badge>
        </div>

        {draftMode.tools.length ? (
          <div className="mt-3 grid gap-2 sm:grid-cols-2">
            {draftMode.tools.map((tool) => (
              <div
                key={tool.label}
                className="rounded-lg border border-border bg-surface p-2.5"
              >
                <div className="text-[11px] font-semibold">{tool.label}</div>
                <p className="mt-0.5 text-[10px] leading-relaxed text-muted">
                  {tool.description}
                </p>
              </div>
            ))}
          </div>
        ) : null}

        <div className="mt-3 flex flex-wrap gap-1.5">
          {draftMode.controls.map((control) => (
            <Badge key={control.id} variant="outline">
              {control.label}: {control.defaultValue}
            </Badge>
          ))}
        </div>
      </div>

      <div className="mt-4 flex justify-end gap-2">
        <Button variant="ghost" onClick={() => onOpenChange(false)}>
          Cancel
        </Button>
        <Button
          onClick={() => {
            onSelect(draftMode.id);
            onOpenChange(false);
          }}
        >
          Use {draftMode.label}
        </Button>
      </div>
    </Dialog>
  );
}
