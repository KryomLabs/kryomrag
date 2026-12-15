"use client";

import { useMemo, useState } from "react";
import { Badge, Button, EmptyState, Icon, Input } from "@kryomrag/ui";

import { DocumentPreviewDialog } from "@/components/library/document-preview-dialog";
import { collectionDetails } from "@/lib/knowledge-data";
import type { CollectionDetail, KnowledgeDocument } from "@/lib/types";

import { CreateCollectionDialog } from "./create-collection-dialog";

export function CollectionsWorkspace() {
  const [collections, setCollections] =
    useState<CollectionDetail[]>(collectionDetails);
  const [selectedId, setSelectedId] = useState(collections[0]?.id ?? "");
  const [query, setQuery] = useState("");
  const [createOpen, setCreateOpen] = useState(false);
  const [selectedDocument, setSelectedDocument] =
    useState<KnowledgeDocument | null>(null);

  const filteredCollections = useMemo(() => {
    const normalized = query.trim().toLowerCase();

    return collections.filter(
      (collection) =>
        !normalized ||
        `${collection.name} ${collection.description}`
          .toLowerCase()
          .includes(normalized),
    );
  }, [collections, query]);

  const selectedCollection =
    collections.find((collection) => collection.id === selectedId) ??
    collections[0];

  function createCollection(name: string, description: string) {
    const collection: CollectionDetail = {
      id: `collection-${Date.now()}`,
      name,
      description,
      updatedAt: "Just now",
      documents: [],
    };

    setCollections((current) => [collection, ...current]);
    setSelectedId(collection.id);
  }

  return (
    <div className="h-full overflow-y-auto scrollbar-thin">
      <div className="mx-auto w-full max-w-6xl px-4 py-6 sm:px-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h1 className="text-xl font-semibold tracking-tight">
              Collections
            </h1>
            <p className="mt-1 max-w-xl text-sm leading-relaxed text-muted">
              Curate documents into focused knowledge sets for projects and
              research threads.
            </p>
          </div>
          <Button onClick={() => setCreateOpen(true)} size="sm">
            <Icon name="plus" size={14} />
            New collection
          </Button>
        </div>

        <div className="relative mt-5 max-w-md">
          <Icon
            className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-subtle"
            name="search"
            size={15}
          />
          <Input
            aria-label="Search collections"
            className="pl-9"
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search collections..."
            value={query}
          />
        </div>

        {filteredCollections.length ? (
          <div className="mt-4 grid gap-2 sm:grid-cols-2 xl:grid-cols-3">
            {filteredCollections.map((collection) => {
              const active = collection.id === selectedCollection?.id;

              return (
                <button
                  key={collection.id}
                  className={
                    active
                      ? "rounded-2xl border border-accent bg-accent-soft p-4 text-left"
                      : "rounded-2xl border border-border bg-surface p-4 text-left transition-colors hover:bg-surface-subtle"
                  }
                  onClick={() => setSelectedId(collection.id)}
                  type="button"
                >
                  <div className="flex items-center gap-2">
                    <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-surface text-accent ring-1 ring-border">
                      <Icon name="layers" size={16} />
                    </span>
                    <span className="min-w-0 flex-1 truncate text-sm font-semibold">
                      {collection.name}
                    </span>
                    <Badge variant="outline">
                      {collection.documents.length}
                    </Badge>
                  </div>
                  <p className="mt-2 line-clamp-2 text-[11px] leading-relaxed text-muted">
                    {collection.description}
                  </p>
                  <p className="mt-2 text-[10px] text-subtle">
                    Updated {collection.updatedAt}
                  </p>
                </button>
              );
            })}
          </div>
        ) : (
          <EmptyState
            className="mt-6"
            description="No collections match the current search."
            icon="layers"
            title="No matching collections"
          />
        )}

        {selectedCollection ? (
          <section className="mt-6 rounded-2xl border border-border bg-surface p-4">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <div className="flex items-center gap-2">
                  <h2 className="text-base font-semibold">
                    {selectedCollection.name}
                  </h2>
                  <Badge variant="outline">
                    {selectedCollection.documents.length} documents
                  </Badge>
                </div>
                <p className="mt-1 text-xs leading-relaxed text-muted">
                  {selectedCollection.description}
                </p>
              </div>
              <div className="flex gap-2">
                <Button disabled size="sm" variant="outline">
                  <Icon name="upload" size={14} />
                  Add documents
                </Button>
                <Button disabled size="sm" variant="ghost">
                  <Icon name="settings" size={14} />
                  Manage
                </Button>
              </div>
            </div>

            <div className="mt-4 space-y-2">
              {selectedCollection.documents.length ? (
                selectedCollection.documents.map((document) => (
                  <button
                    key={document.id}
                    className="flex w-full items-center gap-3 rounded-xl border border-border p-3 text-left transition-colors hover:bg-surface-subtle"
                    onClick={() => setSelectedDocument(document)}
                    type="button"
                  >
                    <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-surface-subtle text-muted">
                      <Icon name="document" size={15} />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-xs font-medium">
                        {document.name}
                      </span>
                      <span className="block text-[10px] text-muted">
                        {document.type} · {document.size} · Updated{" "}
                        {document.updatedAt}
                      </span>
                    </span>
                    <Badge variant="outline">{document.status}</Badge>
                  </button>
                ))
              ) : (
                <EmptyState
                  description="Add documents to this collection once ingestion is connected."
                  icon="document"
                  title="This collection is empty"
                />
              )}
            </div>
          </section>
        ) : null}
      </div>

      <CreateCollectionDialog
        onCreate={createCollection}
        onOpenChange={setCreateOpen}
        open={createOpen}
      />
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
