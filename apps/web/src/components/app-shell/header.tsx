"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Button,
  Dropdown,
  DropdownItem,
  DropdownLabel,
  DropdownSeparator,
  Icon,
} from "@kryomrag/ui";

import { userInitials } from "@/lib/auth";
import type { AuthUser } from "@/lib/types";

import { KryomLogo } from "@/components/brand/kryom-logo";

import { ModelSelector } from "./model-selector";
import { ShareMenu } from "./share-menu";

interface HeaderProps {
  user: AuthUser | null;
  onLogout: () => void;
  onOpenSearch: () => void;
  onOpenSidebar: () => void;
}

function LogoMark({ size = 28 }: { size?: number }) {
  return (
    <>
      <KryomLogo size={size} />
      <span className="hidden text-sm font-semibold tracking-tight sm:inline">
        KryomMind
      </span>
    </>
  );
}

export function Header({
  user,
  onLogout,
  onOpenSearch,
  onOpenSidebar,
}: HeaderProps) {
  const router = useRouter();

  return (
    <header className="flex h-14 shrink-0 items-center gap-2 border-b border-border bg-canvas px-3 sm:px-4">
      <button
        aria-label="Open navigation"
        className="flex items-center gap-2 rounded-lg lg:hidden"
        onClick={onOpenSidebar}
        type="button"
      >
        <LogoMark size={28} />
      </button>

      <Link
        aria-label="KryomMind home"
        className="hidden items-center gap-2 rounded-lg lg:flex"
        href="/"
      >
        <LogoMark size={32} />
      </Link>

      <div className="ml-auto flex items-center gap-1">
        <ModelSelector />
        <Button
          aria-label="Search"
          onClick={onOpenSearch}
          size="icon"
          variant="ghost"
        >
          <Icon name="search" size={18} />
        </Button>

        <ShareMenu />

        <Dropdown
          align="end"
          trigger={
            <span className="ml-1 flex items-center gap-2 rounded-full py-0.5 pl-0.5 pr-1.5 transition-colors hover:bg-surface-subtle">
              <span className="flex h-8 w-8 items-center justify-center rounded-full bg-surface-subtle text-[10px] font-semibold text-muted ring-1 ring-border">
                {userInitials(user)}
              </span>
              <span className="hidden max-w-24 truncate text-xs font-medium sm:inline">
                {user?.name ?? "Workspace user"}
              </span>
              <Icon className="text-subtle" name="chevronDown" size={11} />
            </span>
          }
        >
          <DropdownLabel>{user?.email ?? "Profile placeholder"}</DropdownLabel>
          <DropdownItem onClick={() => router.push("/knowledge")}>
            <Icon name="user" size={14} />
            My Knowledge
          </DropdownItem>
          <DropdownItem onClick={() => router.push("/settings")}>
            <Icon name="settings" size={14} />
            Settings
          </DropdownItem>
          <DropdownSeparator />
          <DropdownItem onClick={onLogout}>
            <Icon name="arrowRight" size={14} />
            Logout
          </DropdownItem>
        </Dropdown>
      </div>
    </header>
  );
}
