"use client";

import { useCallback, useEffect, useState } from "react";
import { Badge, Button, Dialog, Icon, LoadingDots } from "@kryomrag/ui";

import {
  ApiError,
  listCollections,
  listMembers,
  shareCollection,
} from "@/lib/api";
import { useAuthUser } from "@/components/auth/auth-user-provider";
import type { AuthUser, CollectionInfo } from "@/lib/types";

export function CollectionsSection() {
  const actor = useAuthUser();
  const canShare =
    actor?.role === "owner" || actor?.role === "admin";
  const [collections, setCollections] = useState<CollectionInfo[]>([]);
  const [members, setMembers] = useState<AuthUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [shareTarget, setShareTarget] = useState<CollectionInfo | null>(null);
  const [selectedUserId, setSelectedUserId] = useState("");
  const [permission, setPermission] = useState<"view" | "chat" | "edit">(
    "view",
  );
  const [sharing, setSharing] = useState(false);
  const [shareError, setShareError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);

    try {
      const nextCollections = await listCollections();
      setCollections(nextCollections);

      if (canShare) {
        setMembers(await listMembers());
      }
    } catch (requestError) {
      setError(
        requestError instanceof ApiError
          ? requestError.message
          : "Backend not running on 8000",
      );
    } finally {
      setLoading(false);
    }
  }, [canShare]);

  useEffect(() => {
    void load();
  }, [load]);

  async function submitShare() {
    if (!shareTarget || !selectedUserId) {
      return;
    }

    setSharing(true);
    setShareError(null);

    try {
      await shareCollection(shareTarget.id, selectedUserId, permission);
      setShareTarget(null);
      setSelectedUserId("");
      setPermission("view");
    } catch (requestError) {
      setShareError(
        requestError instanceof ApiError
          ? requestError.message
          : "Backend not running on 8000",
      );
    } finally {
      setSharing(false);
    }
  }

  return (
    <section className="mt-4 rounded-2xl border border-border bg-surface">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border px-4 py-3">
        <div className="flex items-center gap-2">
          <h2 className="text-sm font-semibold">Collections</h2>
          <Badge variant="outline">{collections.length}</Badge>
        </div>
        <span className="text-[10px] text-subtle">
          Share collections with workspace members
        </span>
      </div>

      <div className="p-3">
        {error ? <p className="mb-2 text-[10px] text-danger">{error}</p> : null}

        {loading ? (
          <p className="flex items-center gap-2 py-3 text-[10px] text-muted">
            <LoadingDots />
            Loading collections...
          </p>
        ) : null}

        {!loading && collections.length === 0 ? (
          <p className="rounded-xl border border-dashed border-border-strong p-4 text-center text-[11px] text-muted">
            No collections yet. Upload a source to create your personal
            collection.
          </p>
        ) : null}

        <div className="grid gap-2 sm:grid-cols-2">
          {collections.map((collection) => (
            <div
              key={collection.id}
              className="rounded-xl border border-border p-3"
            >
              <div className="flex items-center gap-2">
                <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-accent-soft text-accent">
                  <Icon name="layers" size={15} />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-xs font-semibold">
                    {collection.name}
                  </span>
                  <span className="block truncate text-[10px] text-muted">
                    Owner {collection.owner_id.slice(0, 8)} ·{" "}
                    {collection.permission}
                  </span>
                </span>
                {canShare ? (
                  <Button
                    onClick={() => {
                      setShareTarget(collection);
                      setShareError(null);
                    }}
                    size="sm"
                    variant="ghost"
                  >
                    <Icon name="share" size={13} />
                    Share
                  </Button>
                ) : (
                  <Badge variant="outline">{collection.permission}</Badge>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>

      <Dialog
        description={
          shareTarget
            ? `Grant access to ${shareTarget.name}. Backend permission checks still apply.`
            : undefined
        }
        onOpenChange={(open) => {
          if (!open) {
            setShareTarget(null);
            setShareError(null);
          }
        }}
        open={shareTarget !== null}
        title="Share collection"
      >
        <div className="space-y-3">
          <label className="block">
            <span className="mb-1 block text-[10px] font-medium text-muted">
              Member
            </span>
            <select
              aria-label="Member"
              className="h-10 w-full rounded-lg border border-border bg-surface px-3 text-sm text-foreground focus-visible:border-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
              onChange={(event) => setSelectedUserId(event.target.value)}
              value={selectedUserId}
            >
              <option value="">Select a member</option>
              {members.map((member) => (
                <option key={member.id} value={member.id}>
                  {member.name} ({member.email})
                </option>
              ))}
            </select>
          </label>

          <label className="block">
            <span className="mb-1 block text-[10px] font-medium text-muted">
              Permission
            </span>
            <select
              aria-label="Permission"
              className="h-10 w-full rounded-lg border border-border bg-surface px-3 text-sm text-foreground focus-visible:border-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
              onChange={(event) =>
                setPermission(
                  event.target.value as "view" | "chat" | "edit",
                )
              }
              value={permission}
            >
              <option value="view">View</option>
              <option value="chat">Chat</option>
              <option value="edit">Edit</option>
            </select>
          </label>

          {shareError ? (
            <p className="text-[10px] text-danger">{shareError}</p>
          ) : null}

          <div className="flex justify-end gap-2">
            <Button
              onClick={() => setShareTarget(null)}
              size="sm"
              variant="ghost"
            >
              Cancel
            </Button>
            <Button
              disabled={!selectedUserId || sharing}
              onClick={() => void submitShare()}
              size="sm"
            >
              {sharing ? <LoadingDots /> : <Icon name="share" size={14} />}
              Share
            </Button>
          </div>
        </div>
      </Dialog>
    </section>
  );
}
