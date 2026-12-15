"use client";

import {
  Dropdown,
  DropdownItem,
  DropdownLabel,
  DropdownSeparator,
  Icon,
} from "@kryomrag/ui";

import { demoWorkspaces } from "@/lib/demo-data";
import type { Workspace } from "@/lib/types";

interface WorkspaceSwitcherProps {
  activeWorkspace: Workspace;
  onWorkspaceChange: (workspace: Workspace) => void;
}

export function WorkspaceSwitcher({
  activeWorkspace,
  onWorkspaceChange,
}: WorkspaceSwitcherProps) {
  return (
    <Dropdown
      align="start"
      trigger={
        <span className="flex items-center gap-2 rounded-xl border border-border bg-surface px-2.5 py-2 text-left transition-colors hover:bg-surface-subtle">
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-accent text-[11px] font-semibold text-accent-contrast">
            {activeWorkspace.initials}
          </span>
          <span className="min-w-0 flex-1">
            <span className="block truncate text-xs font-semibold">
              {activeWorkspace.name}
            </span>
            <span className="block truncate text-[11px] text-muted">
              {activeWorkspace.plan} workspace
            </span>
          </span>
          <Icon className="shrink-0 text-subtle" name="chevronDown" size={14} />
        </span>
      }
    >
      <DropdownLabel>Workspaces</DropdownLabel>
      {demoWorkspaces.map((workspace) => (
        <DropdownItem
          key={workspace.id}
          onClick={() => onWorkspaceChange(workspace)}
        >
          <span className="flex h-6 w-6 items-center justify-center rounded-md bg-surface-subtle text-[10px] font-semibold">
            {workspace.initials}
          </span>
          <span className="min-w-0 flex-1">
            <span className="block truncate text-xs font-medium text-foreground">
              {workspace.name}
            </span>
            <span className="block truncate text-[10px] text-subtle">
              {workspace.plan}
            </span>
          </span>
          {activeWorkspace.id === workspace.id ? (
            <Icon className="text-accent" name="check" size={14} />
          ) : null}
        </DropdownItem>
      ))}
      <DropdownSeparator />
      <DropdownItem disabled>
        <Icon name="plus" size={14} />
        Create workspace (placeholder)
      </DropdownItem>
    </Dropdown>
  );
}
