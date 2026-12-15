"use client";

import Link from "next/link";
import { useState } from "react";
import { Badge, Button, EmptyState, Icon, Tabs } from "@kryomrag/ui";

import { collectionDetails, knowledgeDocuments } from "@/lib/knowledge-data";
import { getMode } from "@/lib/modes";
import type { ProjectDetail } from "@/lib/types";

const tabs = [
  { value: "chats", label: "Chats" },
  { value: "collections", label: "Collections" },
  { value: "documents", label: "Documents" },
];

export function ProjectDetailView({ project }: { project: ProjectDetail }) {
  const [tab, setTab] = useState("chats");
  const mode = getMode(project.modeId);
  const projectCollections = collectionDetails.filter((collection) =>
    project.collectionIds.includes(collection.id),
  );
  const projectDocuments = knowledgeDocuments.filter(
    (document) => document.projectId === project.id,
  );

  return (
    <div className="h-full overflow-y-auto scrollbar-thin">
      <div className="mx-auto w-full max-w-5xl px-4 py-6 sm:px-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <Link
                className="text-[10px] uppercase tracking-wider text-subtle hover:text-foreground"
                href="/projects"
              >
                Projects
              </Link>
              <Icon name="chevronRight" size={11} />
              <span className="text-[10px] uppercase tracking-wider text-subtle">
                Detail
              </span>
            </div>
            <h1 className="mt-1 text-xl font-semibold tracking-tight">
              {project.name}
            </h1>
            <p className="mt-1 max-w-xl text-sm leading-relaxed text-muted">
              {project.description}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <Badge variant="accent">
              <Icon name={mode.icon} size={11} />
              {mode.label}
            </Badge>
            <Badge variant="outline">{project.members} members</Badge>
            <Button disabled size="sm" variant="outline">
              <Icon name="settings" size={14} />
              Manage
            </Button>
          </div>
        </div>

        <div className="mt-5 rounded-2xl border border-border bg-surface p-4">
          <div className="flex flex-wrap items-center gap-2">
            <Tabs
              ariaLabel="Project sections"
              items={tabs.map((item) => ({
                ...item,
                count:
                  item.value === "chats"
                    ? project.chats.length
                    : item.value === "collections"
                      ? projectCollections.length
                      : projectDocuments.length,
              }))}
              onValueChange={setTab}
              value={tab}
            />
            <div className="ml-auto flex gap-2">
              <Button disabled size="sm" variant="outline">
                <Icon name="share" size={14} />
                Share
              </Button>
              <Button disabled size="sm">
                <Icon name="plus" size={14} />
                Add
              </Button>
            </div>
          </div>

          <div className="mt-4">
            {tab === "chats" ? (
              project.chats.length ? (
                <div className="space-y-2">
                  {project.chats.map((chat) => (
                    <button
                      key={chat.id}
                      className="flex w-full items-center gap-3 rounded-xl border border-border p-3 text-left transition-colors hover:bg-surface-subtle"
                      type="button"
                    >
                      <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-surface-subtle text-muted">
                        <Icon name="message" size={15} />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-xs font-medium">
                          {chat.title}
                        </span>
                        <span className="block text-[10px] text-muted">
                          {chat.group} · {chat.updatedAt}
                        </span>
                      </span>
                      <Icon name="chevronRight" size={14} />
                    </button>
                  ))}
                </div>
              ) : (
                <EmptyState
                  description="Chats created in this project will appear here."
                  icon="message"
                  title="No project chats yet"
                />
              )
            ) : null}

            {tab === "collections" ? (
              projectCollections.length ? (
                <div className="grid gap-2 sm:grid-cols-2">
                  {projectCollections.map((collection) => (
                    <div
                      key={collection.id}
                      className="rounded-xl border border-border p-3"
                    >
                      <div className="flex items-center gap-2">
                        <Icon className="text-accent" name="layers" size={15} />
                        <span className="min-w-0 flex-1 truncate text-xs font-semibold">
                          {collection.name}
                        </span>
                        <Badge variant="outline">
                          {collection.documents.length}
                        </Badge>
                      </div>
                      <p className="mt-1.5 line-clamp-2 text-[10px] leading-relaxed text-muted">
                        {collection.description}
                      </p>
                    </div>
                  ))}
                </div>
              ) : (
                <EmptyState
                  description="Attach a collection to make its documents available here."
                  icon="layers"
                  title="No collections attached"
                />
              )
            ) : null}

            {tab === "documents" ? (
              projectDocuments.length ? (
                <div className="space-y-2">
                  {projectDocuments.map((document) => (
                    <div
                      key={document.id}
                      className="flex items-center gap-3 rounded-xl border border-border p-3"
                    >
                      <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-surface-subtle text-muted">
                        <Icon name="document" size={15} />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-xs font-medium">
                          {document.name}
                        </span>
                        <span className="block text-[10px] text-muted">
                          {document.type} · {document.size}
                        </span>
                      </span>
                      <Badge variant="outline">{document.status}</Badge>
                    </div>
                  ))}
                </div>
              ) : (
                <EmptyState
                  description="Documents assigned to this project will appear here."
                  icon="document"
                  title="No project documents"
                />
              )
            ) : null}
          </div>
        </div>
      </div>
    </div>
  );
}
