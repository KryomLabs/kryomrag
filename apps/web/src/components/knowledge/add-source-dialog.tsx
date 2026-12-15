"use client";

import { useEffect, useRef, useState } from "react";
import {
  Button,
  Dialog,
  Icon,
  Input,
  Tabs,
  Textarea,
} from "@kryomrag/ui";

interface AddSourceDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onUpload: (
    file: File,
    onProgress: (percent: number) => void,
  ) => Promise<void>;
}

const tabs = [
  { value: "upload", label: "Upload File" },
  { value: "note", label: "Add Note" },
  { value: "video", label: "Add Video Link" },
  { value: "website", label: "Add Website Link" },
];

export function AddSourceDialog({
  open,
  onOpenChange,
  onUpload,
}: AddSourceDialogProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [tab, setTab] = useState("upload");
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [noteTitle, setNoteTitle] = useState("");
  const [noteBody, setNoteBody] = useState("");
  const [videoUrl, setVideoUrl] = useState("");
  const [websiteUrl, setWebsiteUrl] = useState("");
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [uploadError, setUploadError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) {
      setTab("upload");
      setSelectedFile(null);
      setNoteTitle("");
      setNoteBody("");
      setVideoUrl("");
      setWebsiteUrl("");
      setUploading(false);
      setProgress(0);
      setUploadError(null);
    }
  }, [open]);

  const canSubmit =
    tab === "upload" && Boolean(selectedFile) && !uploading;

  async function submit() {
    if (tab !== "upload" || !selectedFile) {
      return;
    }

    setUploading(true);
    setProgress(0);
    setUploadError(null);

    try {
      await onUpload(selectedFile, setProgress);
      onOpenChange(false);
    } catch (error) {
      setUploadError(
        error instanceof Error ? error.message : "Upload failed.",
      );
    } finally {
      setUploading(false);
    }
  }

  return (
    <Dialog
      description="Upload a source to the local KryomMind backend. Only PDF, TXT, and Markdown are indexed today."
      onOpenChange={onOpenChange}
      open={open}
      title="Add source"
    >
      <Tabs
        ariaLabel="Source type"
        items={tabs}
        onValueChange={setTab}
        value={tab}
      />

      <div className="mt-4">
        {tab === "upload" ? (
          <div className="rounded-xl border border-dashed border-border-strong bg-surface-subtle p-4 text-center">
            <input
              ref={fileInputRef}
              accept=".pdf,.txt,.md"
              className="sr-only"
              onChange={(event) => {
                setSelectedFile(event.target.files?.[0] ?? null);
                setUploadError(null);
              }}
              type="file"
            />
            <Icon className="mx-auto text-subtle" name="upload" size={24} />
            <div className="mt-2 text-xs font-medium">
              {selectedFile?.name ?? "Choose a document"}
            </div>
            <p className="mt-1 text-[10px] text-muted">PDF, TXT, or Markdown</p>
            <Button
              className="mt-3"
              disabled={uploading}
              onClick={() => fileInputRef.current?.click()}
              size="sm"
              variant="secondary"
            >
              Browse files
            </Button>

            {uploading ? (
              <div className="mt-3">
                <div className="h-1.5 overflow-hidden rounded-full bg-surface">
                  <div
                    className="h-full rounded-full bg-accent transition-[width]"
                    style={{ width: `${progress}%` }}
                  />
                </div>
                <p className="mt-1 text-[10px] text-muted">
                  Uploading {progress}%
                </p>
              </div>
            ) : null}

            {uploadError ? (
              <p className="mt-2 text-[10px] text-danger">{uploadError}</p>
            ) : null}
          </div>
        ) : null}

        {tab === "note" ? (
          <div className="space-y-3">
            <Input
              aria-label="Note title"
              onChange={(event) => setNoteTitle(event.target.value)}
              placeholder="Note title"
              value={noteTitle}
            />
            <Textarea
              aria-label="Note content"
              onChange={(event) => setNoteBody(event.target.value)}
              placeholder="Write or paste a note..."
              value={noteBody}
            />
          </div>
        ) : null}

        {tab === "video" ? (
          <Input
            aria-label="Video URL"
            onChange={(event) => setVideoUrl(event.target.value)}
            placeholder="https://video.example/watch"
            value={videoUrl}
          />
        ) : null}

        {tab === "website" ? (
          <Input
            aria-label="Website URL"
            onChange={(event) => setWebsiteUrl(event.target.value)}
            placeholder="https://example.com/article"
            value={websiteUrl}
          />
        ) : null}
      </div>

      <p className="mt-3 text-[10px] leading-relaxed text-subtle">
        {tab === "upload"
          ? "The file is parsed, chunked, embedded, and stored by the local backend."
          : "This source type is UI-only until its backend endpoint exists."}
      </p>

      <div className="mt-4 flex justify-end gap-2">
        <Button variant="ghost" onClick={() => onOpenChange(false)}>
          Cancel
        </Button>
        <Button disabled={!canSubmit} onClick={submit}>
          {uploading ? "Uploading..." : "Add source"}
        </Button>
      </div>
    </Dialog>
  );
}
