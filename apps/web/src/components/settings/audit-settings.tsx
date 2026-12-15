"use client";

import { useCallback, useEffect, useState } from "react";
import { Button, EmptyState, Input, LoadingDots } from "@kryomrag/ui";

import { useAuthUser } from "@/components/auth/auth-user-provider";
import { ApiError, getAuditLogs, listMembers } from "@/lib/api";
import type { AuditLogEntry, AuthUser } from "@/lib/types";

const actionLabels: Record<string, string> = {
  login: "Login",
  upload: "Upload",
  chat: "Chat",
  chat_blocked: "Chat blocked",
  chat_access_denied: "Access denied",
  collection_share: "Collection share",
  member_invite: "Member invite",
  model_change: "Model change",
  model_provider_added: "Provider added",
};

export function AuditSettings() {
  const user = useAuthUser();
  const canView = user?.role === "owner" || user?.role === "admin";
  const [members, setMembers] = useState<AuthUser[]>([]);
  const [logs, setLogs] = useState<AuditLogEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [userId, setUserId] = useState("");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");

  const load = useCallback(async () => {
    if (!canView) {
      setLoading(false);
      return;
    }

    setLoading(true);
    setError(null);

    try {
      setLogs(
        await getAuditLogs({
          userId: userId || undefined,
          dateFrom: dateFrom || undefined,
          dateTo: dateTo || undefined,
        }),
      );
    } catch (requestError) {
      setError(
        requestError instanceof ApiError
          ? requestError.message
          : "Backend not running on 8000",
      );
    } finally {
      setLoading(false);
    }
  }, [canView, dateFrom, dateTo, userId]);

  useEffect(() => {
    void load();
  }, [load]);

  useEffect(() => {
    if (!canView) {
      return;
    }

    listMembers()
      .then(setMembers)
      .catch(() => setMembers([]));
  }, [canView]);

  return (
    <div className="space-y-3">
      <div>
        <h2 className="text-sm font-semibold">Audit log</h2>
        <p className="mt-0.5 text-[11px] leading-relaxed text-muted">
          Who did what and when. Owner/Admin only, last 100 entries.
        </p>
      </div>

      {!canView ? (
        <p className="rounded-xl border border-border p-3 text-[11px] text-muted">
          Only Owners and Admins can view audit logs.
        </p>
      ) : (
        <>
          <div className="flex flex-wrap items-end gap-2">
            <label>
              <span className="mb-1 block text-[10px] font-medium text-muted">
                User
              </span>
              <select
                aria-label="Filter audit by user"
                className="h-10 rounded-lg border border-border bg-surface px-3 text-sm text-foreground focus-visible:border-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
                onChange={(event) => setUserId(event.target.value)}
                value={userId}
              >
                <option value="">All users</option>
                {members.map((member) => (
                  <option key={member.id} value={member.id}>
                    {member.name} ({member.email})
                  </option>
                ))}
              </select>
            </label>
            <label>
              <span className="mb-1 block text-[10px] font-medium text-muted">
                From
              </span>
              <Input
                aria-label="Audit from date"
                onChange={(event) => setDateFrom(event.target.value)}
                type="date"
                value={dateFrom}
              />
            </label>
            <label>
              <span className="mb-1 block text-[10px] font-medium text-muted">
                To
              </span>
              <Input
                aria-label="Audit to date"
                onChange={(event) => setDateTo(event.target.value)}
                type="date"
                value={dateTo}
              />
            </label>
            <Button onClick={() => void load()} size="sm" variant="secondary">
              Apply
            </Button>
            <Button
              onClick={() => {
                setUserId("");
                setDateFrom("");
                setDateTo("");
              }}
              size="sm"
              variant="ghost"
            >
              Clear
            </Button>
          </div>

          {error ? <p className="text-[10px] text-danger">{error}</p> : null}

          {loading ? (
            <p className="flex items-center gap-2 text-[10px] text-muted">
              <LoadingDots />
              Loading audit logs...
            </p>
          ) : null}

          {!loading && logs.length === 0 ? (
            <EmptyState
              description="No audit entries match the current filters."
              icon="activity"
              title="No audit entries"
            />
          ) : null}

          {logs.length ? (
            <div className="overflow-x-auto rounded-xl border border-border">
              <table className="min-w-full border-collapse text-left text-[11px]">
                <thead className="bg-surface-subtle text-[9px] uppercase tracking-wider text-subtle">
                  <tr>
                    <th className="px-3 py-2 font-semibold">Kaun</th>
                    <th className="px-3 py-2 font-semibold">Kab</th>
                    <th className="px-3 py-2 font-semibold">Kya kiya</th>
                    <th className="px-3 py-2 font-semibold">Detail</th>
                  </tr>
                </thead>
                <tbody>
                  {logs.map((log) => (
                    <tr className="border-t border-border" key={log.id}>
                      <td className="px-3 py-2">
                        <div className="font-medium">
                          {log.email ?? "Unknown user"}
                        </div>
                        <div className="text-[9px] text-subtle">
                          {log.ip ?? "no ip"}
                        </div>
                      </td>
                      <td className="whitespace-nowrap px-3 py-2 text-muted">
                        {new Date(log.timestamp).toLocaleString()}
                      </td>
                      <td className="px-3 py-2">
                        {actionLabels[log.action] ?? log.action}
                      </td>
                      <td className="max-w-56 truncate px-3 py-2 text-muted">
                        {log.question ?? log.collection_id ?? "—"}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : null}
        </>
      )}
    </div>
  );
}
