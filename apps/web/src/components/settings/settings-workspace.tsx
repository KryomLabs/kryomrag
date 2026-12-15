"use client";

import Link from "next/link";
import { useState } from "react";
import { Badge, Button, Input, Tabs } from "@kryomrag/ui";

import { useAuthUser } from "@/components/auth/auth-user-provider";
import { ThemeToggle } from "@/components/theme/theme-toggle";
import { userInitials } from "@/lib/auth";

import { ApiKeysSettings } from "./api-keys-settings";
import { AuditSettings } from "./audit-settings";
import { EvalSettings } from "./eval-settings";
import { GuardSettings } from "./guard-settings";
import { MembersSettings } from "./members-settings";
import { ModelsSettings } from "./models-settings";

const tabs = [
  { value: "profile", label: "Profile" },
  { value: "workspace", label: "Workspace" },
  { value: "members", label: "Members" },
  { value: "api-keys", label: "API Keys" },
  { value: "models", label: "Models" },
  { value: "guard", label: "Guard" },
  { value: "audit", label: "Audit" },
  { value: "eval", label: "Eval" },
  { value: "appearance", label: "Appearance" },
  { value: "security", label: "Security" },
];

export function SettingsWorkspace() {
  const [tab, setTab] = useState("profile");
  const user = useAuthUser();
  const canAdmin = user?.role === "owner" || user?.role === "admin";
  const canEval = user?.role === "owner";
  const visibleTabs = tabs.filter((item) => {
    if (item.value === "audit") {
      return canAdmin;
    }

    if (item.value === "eval") {
      return canEval;
    }

    return true;
  });

  return (
    <div className="h-full overflow-y-auto scrollbar-thin">
      <div className="mx-auto w-full max-w-4xl px-4 py-6 sm:px-6">
        <h1 className="text-xl font-semibold tracking-tight">Settings</h1>
        <p className="mt-1 text-sm leading-relaxed text-muted">
          Workspace preferences, profile details, and security placeholders.
        </p>
        <p className="mt-1 text-[11px] text-subtle">
          Only sources you have access to are used in chat.
        </p>

        <Tabs
          ariaLabel="Settings sections"
          className="mt-5 max-w-full overflow-x-auto"
          items={visibleTabs}
          onValueChange={setTab}
          value={tab}
        />

        <div className="mt-4 rounded-2xl border border-border bg-surface p-4">
          {tab === "profile" ? (
            <div className="space-y-4">
              <SectionHeading
                description="Profile editing is a placeholder until authentication is connected."
                title="Profile"
              />
              <div className="grid gap-3 sm:grid-cols-2">
                <Field label="Display name" value={user?.name ?? "Research user"} />
                <Field label="Email" value={user?.email ?? "research@example.com"} />
                <Field label="Role" value={user?.role ?? "Workspace member"} />
                <Field label="Avatar" value={userInitials(user)} />
              </div>
              <Button disabled size="sm">
                Save profile
              </Button>
            </div>
          ) : null}

          {tab === "appearance" ? (
            <div className="space-y-4">
              <SectionHeading
                description="Theme preference is stored locally in the browser."
                title="Appearance"
              />
              <div className="rounded-xl border border-border bg-surface-subtle p-3 text-xs text-muted">
                Use the theme control below to switch between light and dark
                themes.
              </div>
              <div className="flex items-center justify-between rounded-xl border border-border p-3">
                <div>
                  <div className="text-xs font-semibold">Theme</div>
                  <p className="mt-1 text-[11px] text-muted">
                    Stored locally in this browser.
                  </p>
                </div>
                <ThemeToggle />
              </div>
              <div className="grid gap-2 sm:grid-cols-2">
                <div className="rounded-xl border border-border p-3">
                  <div className="text-xs font-semibold">Density</div>
                  <p className="mt-1 text-[11px] text-muted">
                    Comfortable is the default. Compact density is planned.
                  </p>
                  <Badge className="mt-2" variant="outline">
                    Comfortable
                  </Badge>
                </div>
                <div className="rounded-xl border border-border p-3">
                  <div className="text-xs font-semibold">Motion</div>
                  <p className="mt-1 text-[11px] text-muted">
                    Respects the operating system reduced-motion preference.
                  </p>
                  <Badge className="mt-2" variant="outline">
                    System
                  </Badge>
                </div>
              </div>
            </div>
          ) : null}

          {tab === "workspace" ? (
            <div className="space-y-4">
              <SectionHeading
                description="Workspace management is a UI placeholder."
                title="Workspace"
              />
              <div className="grid gap-3 sm:grid-cols-2">
                <Field label="Workspace" value="Kryom Labs" />
                <Field label="Plan" value="Enterprise (demo)" />
                <Field label="Members" value="4 members" />
                <Field label="Default mode" value="Research" />
              </div>
              <div className="flex flex-wrap gap-2">
                <Button disabled size="sm" variant="outline">
                  Manage members
                </Button>
                <Button disabled size="sm" variant="outline">
                  Billing
                </Button>
              </div>
            </div>
          ) : null}

          {tab === "members" ? <MembersSettings /> : null}

          {tab === "api-keys" ? <ApiKeysSettings /> : null}

          {tab === "models" ? <ModelsSettings /> : null}

          {tab === "guard" ? <GuardSettings /> : null}

          {tab === "audit" ? <AuditSettings /> : null}

          {tab === "eval" ? <EvalSettings /> : null}

          {tab === "security" ? (
            <div className="space-y-4">
              <SectionHeading
                description="Authentication, sessions, and permissions are not connected in this frontend foundation."
                title="Security"
              />
              <p className="text-[11px] leading-relaxed text-subtle">
                This UI is not an access-control boundary. Workspace, document,
                and source visibility must be enforced by the backend.
              </p>
              <div className="grid gap-2 sm:grid-cols-2">
                <div className="rounded-xl border border-border p-3">
                  <div className="text-xs font-semibold">Sessions</div>
                  <p className="mt-1 text-[11px] text-muted">
                    Session management is a placeholder.
                  </p>
                </div>
                <div className="rounded-xl border border-border p-3">
                  <div className="text-xs font-semibold">Permissions</div>
                  <p className="mt-1 text-[11px] text-muted">
                    Role and resource access UI is a placeholder.
                  </p>
                </div>
              </div>
              <Link
                className="inline-flex text-xs font-medium text-accent underline underline-offset-2"
                href="/onboarding"
              >
                Preview the onboarding flow
              </Link>
            </div>
          ) : null}
        </div>
      </div>
    </div>
  );
}

function SectionHeading({
  title,
  description,
}: {
  title: string;
  description: string;
}) {
  return (
    <div>
      <h2 className="text-sm font-semibold">{title}</h2>
      <p className="mt-0.5 text-[11px] leading-relaxed text-muted">
        {description}
      </p>
    </div>
  );
}

function Field({ label, value }: { label: string; value: string }) {
  return (
    <label className="block">
      <span className="mb-1 block text-[11px] font-medium text-muted">
        {label}
      </span>
      <Input disabled value={value} />
    </label>
  );
}
