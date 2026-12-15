"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import { Badge, Button, Icon, Input, LoadingDots } from "@kryomrag/ui";

import { ApiError, inviteMember, listMembers, removeMember } from "@/lib/api";
import { useAuthUser } from "@/components/auth/auth-user-provider";
import type { AuthUser, InviteResponse } from "@/lib/types";

export function MembersSettings() {
  const actor = useAuthUser();
  const canManage = actor?.role === "owner" || actor?.role === "admin";
  const [members, setMembers] = useState<AuthUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [inviteOpen, setInviteOpen] = useState(false);
  const [email, setEmail] = useState("");
  const [role, setRole] = useState("member");
  const [inviting, setInviting] = useState(false);
  const [inviteResult, setInviteResult] = useState<InviteResponse | null>(null);
  const [copied, setCopied] = useState(false);

  const loadMembers = useCallback(async () => {
    if (!canManage) {
      setLoading(false);
      return;
    }

    setLoading(true);
    setError(null);

    try {
      setMembers(await listMembers());
    } catch (requestError) {
      setError(
        requestError instanceof ApiError
          ? requestError.message
          : "Backend not running on 8000",
      );
    } finally {
      setLoading(false);
    }
  }, [canManage]);

  useEffect(() => {
    void loadMembers();
  }, [loadMembers]);

  async function submitInvite(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setInviting(true);
    setError(null);

    try {
      const response = await inviteMember(email, role);
      setInviteResult(response);
      setEmail("");
    } catch (requestError) {
      setError(
        requestError instanceof ApiError
          ? requestError.message
          : "Backend not running on 8000",
      );
    } finally {
      setInviting(false);
    }
  }

  async function copyInvite() {
    if (!inviteResult) {
      return;
    }

    const link = `${window.location.origin}/signup?invite=${inviteResult.token}`;

    try {
      await navigator.clipboard.writeText(link);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1500);
    } catch {
      // Clipboard access can be unavailable in insecure contexts.
    }
  }

  async function handleRemove(member: AuthUser) {
    setError(null);

    try {
      await removeMember(member.id);
      await loadMembers();
    } catch (requestError) {
      setError(
        requestError instanceof ApiError
          ? requestError.message
          : "Backend not running on 8000",
      );
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <h2 className="text-sm font-semibold">Members</h2>
          <p className="mt-0.5 text-[11px] leading-relaxed text-muted">
            Single-workspace membership. Roles are Owner, Admin, Member, and
            Viewer.
          </p>
        </div>
        {canManage ? (
          <Button
            onClick={() => {
              setInviteOpen((current) => !current);
              setInviteResult(null);
            }}
            size="sm"
          >
            <Icon name="plus" size={14} />
            Invite
          </Button>
        ) : null}
      </div>

      {!canManage ? (
        <p className="rounded-xl border border-border p-3 text-[11px] text-muted">
          Only Owners and Admins can manage members.
        </p>
      ) : null}

      {inviteOpen && canManage ? (
        <div className="rounded-xl border border-border bg-surface-subtle p-3">
          <form className="flex flex-wrap items-end gap-2" onSubmit={submitInvite}>
            <label className="min-w-48 flex-1">
              <span className="mb-1 block text-[10px] font-medium text-muted">
                Email
              </span>
              <Input
                onChange={(event) => setEmail(event.target.value)}
                placeholder="teammate@example.com"
                required
                type="email"
                value={email}
              />
            </label>
            <label>
              <span className="mb-1 block text-[10px] font-medium text-muted">
                Role
              </span>
              <select
                aria-label="Invite role"
                className="h-10 rounded-lg border border-border bg-surface px-3 text-sm text-foreground focus-visible:border-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
                onChange={(event) => setRole(event.target.value)}
                value={role}
              >
                <option value="admin">Admin</option>
                <option value="member">Member</option>
                <option value="viewer">Viewer</option>
              </select>
            </label>
            <Button disabled={inviting} size="sm" type="submit">
              {inviting ? <LoadingDots /> : <Icon name="send" size={14} />}
              Send invite
            </Button>
          </form>

          {inviteResult ? (
            <div className="mt-3 flex flex-wrap items-center gap-2 rounded-lg border border-border bg-surface p-2.5">
              <span className="min-w-0 flex-1 truncate text-[10px] text-muted">
                /signup?invite={inviteResult.token}
              </span>
              <Button onClick={() => void copyInvite()} size="sm" variant="secondary">
                <Icon name={copied ? "check" : "copy"} size={13} />
                {copied ? "Copied" : "Copy link"}
              </Button>
            </div>
          ) : null}
        </div>
      ) : null}

      {error ? <p className="text-[10px] text-danger">{error}</p> : null}

      <div className="space-y-1.5">
        {loading ? (
          <p className="flex items-center gap-2 text-[10px] text-muted">
            <LoadingDots />
            Loading members...
          </p>
        ) : null}

        {!loading && canManage && members.length === 0 ? (
          <p className="rounded-xl border border-dashed border-border-strong p-4 text-center text-[11px] text-muted">
            No members loaded.
          </p>
        ) : null}

        {!loading
          ? members.map((member) => (
              <div
                key={member.id}
                className="flex flex-wrap items-center gap-3 rounded-xl border border-border p-3"
              >
                <span className="flex h-8 w-8 items-center justify-center rounded-full bg-surface-subtle text-[10px] font-semibold text-muted ring-1 ring-border">
                  {member.name.slice(0, 2).toUpperCase()}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-xs font-medium">
                    {member.name}
                    {member.id === actor?.id ? " (you)" : ""}
                  </span>
                  <span className="block truncate text-[10px] text-muted">
                    {member.email}
                  </span>
                </span>
                <Badge variant={member.role === "owner" ? "accent" : "outline"}>
                  {member.role}
                </Badge>
                <Button
                  aria-label={`Remove ${member.name}`}
                  disabled={member.role === "owner" || member.id === actor?.id}
                  onClick={() => void handleRemove(member)}
                  size="icon"
                  variant="ghost"
                >
                  <Icon name="trash" size={14} />
                </Button>
              </div>
            ))
          : null}
      </div>
    </div>
  );
}
