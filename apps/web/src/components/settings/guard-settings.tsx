"use client";

import { useEffect, useState } from "react";
import { Icon, LoadingDots, cn } from "@kryomrag/ui";

import { useAuthUser } from "@/components/auth/auth-user-provider";
import {
  ApiError,
  getWorkspaceSettings,
  updateWorkspaceSettings,
} from "@/lib/api";
import type { WorkspaceSettings as WorkspaceSettingsType } from "@/lib/types";

type SettingKey = "guard_enabled" | "strict_mode" | "audit_enabled";

export function GuardSettings() {
  const user = useAuthUser();
  const canManage = user?.role === "owner" || user?.role === "admin";
  const [settings, setSettings] = useState<WorkspaceSettingsType | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    getWorkspaceSettings()
      .then((response) => {
        if (!cancelled) {
          setSettings(response);
        }
      })
      .catch((requestError: unknown) => {
        if (!cancelled) {
          setError(
            requestError instanceof ApiError
              ? requestError.message
              : "Backend not running on 8000",
          );
        }
      })
      .finally(() => {
        if (!cancelled) {
          setLoading(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, []);

  async function change(key: SettingKey, value: boolean) {
    setSaving(true);
    setError(null);

    try {
      const payload =
        key === "guard_enabled"
          ? { guard_enabled: value }
          : key === "strict_mode"
            ? { strict_mode: value }
            : { audit_enabled: value };
      setSettings(await updateWorkspaceSettings(payload));
    } catch (requestError) {
      setError(
        requestError instanceof ApiError
          ? requestError.message
          : "Backend not running on 8000",
      );
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-3">
      <div>
        <h2 className="text-sm font-semibold">Guard &amp; strict mode</h2>
        <p className="mt-0.5 text-[11px] leading-relaxed text-muted">
          Controls prompt-injection blocking, PII redaction, audit logging, and
          whether external models may be used.
        </p>
      </div>

      {!canManage ? (
        <p className="text-[10px] text-subtle">
          Only Owners and Admins can change these settings.
        </p>
      ) : null}

      {error ? <p className="text-[10px] text-danger">{error}</p> : null}

      {loading ? (
        <p className="flex items-center gap-2 text-[10px] text-muted">
          <LoadingDots />
          Loading guard settings...
        </p>
      ) : null}

      {settings ? (
        <div className="space-y-2">
          <SettingSwitch
            checked={settings.guard_enabled || settings.strict_mode}
            description="Blocks prompt injection and abusive prompts, and redacts supported PII before model calls."
            disabled={!canManage || saving || settings.strict_mode}
            label="Guard"
            onChange={(value) => void change("guard_enabled", value)}
          />
          <SettingSwitch
            checked={settings.strict_mode}
            description="Forces guard and audit on, and prevents external model selection."
            disabled={!canManage || saving}
            label="Strict Mode"
            onChange={(value) => void change("strict_mode", value)}
          />
          <SettingSwitch
            checked={settings.audit_enabled || settings.strict_mode}
            description="Records login, upload, chat, sharing, invites, and model changes."
            disabled={!canManage || saving || settings.strict_mode}
            label="Audit log"
            onChange={(value) => void change("audit_enabled", value)}
          />

          {settings.strict_mode ? (
            <p className="flex items-center gap-1.5 text-[11px] font-medium text-warning">
              <Icon name="lock" size={13} />
              Strict Mode ON - Data bahar nahi jayega
            </p>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}

function SettingSwitch({
  label,
  description,
  checked,
  disabled,
  onChange,
}: {
  label: string;
  description: string;
  checked: boolean;
  disabled?: boolean;
  onChange: (value: boolean) => void;
}) {
  return (
    <div className="flex items-center justify-between gap-4 rounded-xl border border-border p-3">
      <div className="min-w-0">
        <div className="text-xs font-semibold">{label}</div>
        <p className="mt-0.5 text-[10px] leading-relaxed text-muted">
          {description}
        </p>
      </div>
      <button
        aria-checked={checked}
        aria-label={label}
        className={cn(
          "relative h-5 w-9 shrink-0 rounded-full transition-colors",
          checked ? "bg-accent" : "bg-surface-subtle ring-1 ring-border",
          disabled && "opacity-60",
        )}
        disabled={disabled}
        onClick={() => onChange(!checked)}
        role="switch"
        type="button"
      >
        <span
          className={cn(
            "absolute top-0.5 h-4 w-4 rounded-full bg-surface transition-transform",
            checked ? "translate-x-4" : "translate-x-0.5",
          )}
        />
      </button>
    </div>
  );
}
