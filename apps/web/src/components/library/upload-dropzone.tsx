"use client";

import { useRef, useState } from "react";
import { Button, Icon } from "@kryomrag/ui";

export function UploadDropzone() {
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);
  const [localFile, setLocalFile] = useState<string | null>(null);

  function handleFiles(files: FileList | null) {
    if (!files?.length) {
      return;
    }

    // TODO: connect to the authenticated document ingestion API.
    setLocalFile(files[0].name);
  }

  return (
    <div
      className={
        dragging
          ? "rounded-2xl border border-dashed border-accent bg-accent-soft p-6 text-center transition-colors"
          : "rounded-2xl border border-dashed border-border-strong bg-surface p-6 text-center transition-colors hover:bg-surface-subtle"
      }
      onDragEnter={(event) => {
        event.preventDefault();
        setDragging(true);
      }}
      onDragLeave={() => setDragging(false)}
      onDragOver={(event) => event.preventDefault()}
      onDrop={(event) => {
        event.preventDefault();
        setDragging(false);
        handleFiles(event.dataTransfer.files);
      }}
    >
      <input
        ref={inputRef}
        className="sr-only"
        onChange={(event) => handleFiles(event.target.files)}
        type="file"
      />
      <span className="mx-auto flex h-11 w-11 items-center justify-center rounded-full bg-accent-soft text-accent">
        <Icon name="upload" size={20} />
      </span>
      <h2 className="mt-3 text-sm font-semibold">Upload knowledge</h2>
      <p className="mx-auto mt-1 max-w-md text-xs leading-relaxed text-muted">
        Drag and drop documents here, or browse from your computer. This is a
        visual preview; files are not uploaded yet.
      </p>
      <Button
        className="mt-3"
        onClick={() => inputRef.current?.click()}
        size="sm"
        variant="secondary"
      >
        <Icon name="plus" size={14} />
        Browse files
      </Button>
      <p className="mt-2 text-[10px] text-subtle">
        PDF, DOCX, HTML, MD, CSV · UI preview only
      </p>
      {localFile ? (
        <p className="mt-2 rounded-full bg-surface px-2.5 py-1 text-[10px] text-muted ring-1 ring-border">
          Selected locally: {localFile} · not uploaded
        </p>
      ) : null}
    </div>
  );
}
