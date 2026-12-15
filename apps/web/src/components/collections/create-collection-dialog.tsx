"use client";

import { useEffect, useState } from "react";
import { Button, Dialog, Input, Textarea } from "@kryomrag/ui";

interface CreateCollectionDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onCreate: (name: string, description: string) => void;
}

export function CreateCollectionDialog({
  open,
  onOpenChange,
  onCreate,
}: CreateCollectionDialogProps) {
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");

  useEffect(() => {
    if (!open) {
      setName("");
      setDescription("");
    }
  }, [open]);

  function submit() {
    const trimmedName = name.trim();

    if (!trimmedName) {
      return;
    }

    // TODO: connect to the authenticated collection API.
    onCreate(trimmedName, description.trim());
    onOpenChange(false);
  }

  return (
    <Dialog
      description="Group related documents for a project, team, or research thread."
      onOpenChange={onOpenChange}
      open={open}
      title="Create collection"
    >
      <form
        className="space-y-3"
        onSubmit={(event) => {
          event.preventDefault();
          submit();
        }}
      >
        <label className="block">
          <span className="mb-1 block text-[11px] font-medium text-muted">
            Collection name
          </span>
          <Input
            onChange={(event) => setName(event.target.value)}
            placeholder="e.g. Benchmark papers"
            value={name}
          />
        </label>
        <label className="block">
          <span className="mb-1 block text-[11px] font-medium text-muted">
            Description
          </span>
          <Textarea
            onChange={(event) => setDescription(event.target.value)}
            placeholder="What belongs in this collection?"
            value={description}
          />
        </label>
        <div className="rounded-lg border border-dashed border-border-strong p-2.5 text-[11px] leading-relaxed text-subtle">
          This dialog updates local demo state only. Collection persistence is
          not connected.
        </div>
        <div className="flex justify-end gap-2">
          <Button variant="ghost" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button disabled={!name.trim()} type="submit">
            Create collection
          </Button>
        </div>
      </form>
    </Dialog>
  );
}
