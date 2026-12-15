"use client";

import { useMemo, useState } from "react";
import {
  Badge,
  Button,
  EmptyState,
  Icon,
  Input,
  Tabs,
} from "@kryomrag/ui";

import { knowledgeDocuments } from "@/lib/knowledge-data";
import type { KnowledgeDocument } from "@/lib/types";

import { DocumentPreviewDialog } from "./document-preview-dialog";
import { DocumentRow } from "./document-row";
import { UploadDropzone } from "./upload-dropzone";

const typeTabs = [
  { value: "all", label: "All" },
  { value: "PDF", label: "PDF" },
  { value: "MD", label: "Notes" },
  { value: "DOCX", label: "Docs" },
  { value: "CSV", label: "Data" },
];

export function LibraryWorkspace() {
  const [query, setQuery] = useState("");
  const [typeFilter, setTypeFilter] = useState("all");
  const [selectedDocument, setSelectedDocument] =
    useState<KnowledgeDocument | null>(null);

  const filteredDocuments = useMemo(() => {
    const normalized = query.trim().toLowerCase();

    return knowledgeDocuments.filter((document) => {
      const matchesType =
        typeFilter === "all" || document.type === typeFilter;
      const matchesQuery =
        !normalized ||
        `${document.name} ${document.status} ${document.type}`
          .toLowerCase()
          .includes(normalized);

      return matchesType && matchesQuery;
    });
  }, [query, typeFilter]);

  const readyCount = knowledgeDocuments.filter(
    (document) => document.status === "ready",
  ).length;
  const activeCount = knowledgeDocuments.filter(
    (document) =>
      document.status === "processing" || document.status === "queued",
  ).length;
  const failedCount = knowledgeDocuments.filter(
    (document) => document.status === "failed",
  ).length;

  return (
    <div className="h-full overflow-y-auto scrollbar-thin">
      <div className="mx-auto w-full max-w-6xl px-4 py-6 sm:px-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h1 className="text-xl font-semibold tracking-tight">
              Document Library
            </h1>
            <p className="mt-1 max-w-xl text-sm leading-relaxed text-muted">
              Upload, organize, and inspect the knowledge available to your
              workspace.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <Badge variant="success">{readyCount} ready</Badge>
            <Badge variant="accent">{activeCount} in progress</Badge>
            {failedCount ? (
              <Badge variant="danger">{failedCount} failed</Badge>
            ) : null}
          </div>
        </div>

        <div className="mt-5">
          <UploadDropzone />
        </div>

        <div className="mt-6 flex flex-wrap items-center gap-2">
          <div className="relative min-w-52 flex-1">
            <Icon
              className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-subtle"
              name="search"
              size={15}
            />
            <Input
              aria-label="Search documents"
              className="pl-9"
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search documents, types, or status..."
              value={query}
            />
          </div>
          <Tabs
            ariaLabel="Filter documents by type"
            items={typeTabs}
            onValueChange={setTypeFilter}
            value={typeFilter}
          />
          <Button disabled size="sm" variant="outline">
            <Icon name="sort" size={14} />
            Sort
          </Button>
        </div>

        <div className="mt-3 space-y-2">
          {filteredDocuments.length ? (
            filteredDocuments.map((document) => (
              <DocumentRow
                key={document.id}
                document={document}
                onPreview={() => setSelectedDocument(document)}
              />
            ))
          ) : (
            <EmptyState
              action={
                <Button
                  onClick={() => {
                    setQuery("");
                    setTypeFilter("all");
                  }}
                  size="sm"
                  variant="secondary"
                >
                  Clear filters
                </Button>
              }
              description="No documents match the current search and type filter."
              icon="search"
              title="No matching documents"
            />
          )}
        </div>
      </div>

      <DocumentPreviewDialog
        document={selectedDocument}
        onOpenChange={(open) => {
          if (!open) {
            setSelectedDocument(null);
          }
        }}
      />
    </div>
  );
}
