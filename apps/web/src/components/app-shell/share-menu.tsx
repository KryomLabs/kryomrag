"use client";

import { useState } from "react";
import {
  Dropdown,
  DropdownItem,
  DropdownLabel,
  DropdownSeparator,
  Icon,
} from "@kryomrag/ui";

export function ShareMenu() {
  const [copied, setCopied] = useState(false);

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1500);
    } catch {
      // Clipboard access can be unavailable in insecure or embedded contexts.
    }
  }

  return (
    <Dropdown
      align="end"
      trigger={
        <span className="flex h-9 w-9 items-center justify-center rounded-lg text-muted transition-colors hover:bg-surface-subtle hover:text-foreground">
          <span className="sr-only">Share</span>
          <Icon name="share" size={18} />
        </span>
      }
    >
      <DropdownLabel>Share workspace</DropdownLabel>
      <DropdownItem onClick={copyLink}>
        <Icon name={copied ? "check" : "link"} size={14} />
        {copied ? "Link copied" : "Copy link"}
      </DropdownItem>
      <DropdownItem disabled>
        <Icon name="users" size={14} />
        Invite people (placeholder)
      </DropdownItem>
      <DropdownSeparator />
      <DropdownItem disabled>Permissions are not connected</DropdownItem>
    </Dropdown>
  );
}
