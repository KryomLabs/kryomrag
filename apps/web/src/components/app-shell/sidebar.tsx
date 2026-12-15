"use client";

import { useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { Icon, NavItem, cn } from "@kryomrag/ui";

import { KryomLogo } from "@/components/brand/kryom-logo";
import { recentConversations } from "@/lib/demo-data";

interface SidebarProps {
  collapsed?: boolean;
  className?: string;
  onNavigate?: () => void;
  onOpenSearch?: () => void;
  onToggleCollapsed?: () => void;
}

export function Sidebar({
  collapsed = false,
  className,
  onNavigate,
  onOpenSearch,
  onToggleCollapsed,
}: SidebarProps) {
  const router = useRouter();
  const pathname = usePathname();
  const [activeConversation, setActiveConversation] = useState<string | null>(
    null,
  );

  function navigate(href: string) {
    router.push(href);
    onNavigate?.();
  }

  if (collapsed) {
    return (
      <aside
        className={cn(
          "flex h-full min-h-0 w-full flex-col bg-surface",
          className,
        )}
      >
        <div className="flex flex-col items-center gap-1 px-2 py-3">
          <KryomLogo className="mb-2" size={32} />
          <NavItem
            active={pathname === "/"}
            compact
            icon="plus"
            label="New chat"
            onClick={() => navigate("/")}
          />
          {onToggleCollapsed ? (
            <button
              aria-label="Expand sidebar"
              className="flex h-8 w-8 items-center justify-center rounded-lg text-subtle transition-colors hover:bg-surface-subtle hover:text-foreground"
              onClick={onToggleCollapsed}
              type="button"
            >
              <Icon name="panelLeftOpen" size={16} />
            </button>
          ) : null}
        </div>

        <nav className="flex min-h-0 flex-1 flex-col items-center gap-1 overflow-y-auto px-2 scrollbar-thin">
          <NavItem
            compact
            icon="search"
            label="Search"
            onClick={onOpenSearch}
          />
          <NavItem
            active={pathname.startsWith("/library")}
            compact
            icon="book"
            label="Library"
            onClick={() => navigate("/library")}
          />
          <NavItem
            active={pathname.startsWith("/projects")}
            compact
            icon="folder"
            label="Projects"
            onClick={() => navigate("/projects")}
          />
          <NavItem
            active={pathname.startsWith("/collections")}
            compact
            icon="layers"
            label="Collections"
            onClick={() => navigate("/collections")}
          />
          <NavItem
            active={pathname === "/"}
            compact
            icon="message"
            label="Chats"
            onClick={() => navigate("/")}
          />
        </nav>

        <div className="flex flex-col items-center gap-1 border-t border-border px-2 py-3">
          <NavItem
            active={pathname.startsWith("/settings")}
            compact
            icon="settings"
            label="Settings"
            onClick={() => navigate("/settings")}
          />
          <NavItem
            active={pathname.startsWith("/knowledge")}
            compact
            icon="user"
            label="Profile"
            onClick={() => navigate("/knowledge")}
          />
        </div>
      </aside>
    );
  }

  return (
    <aside
      className={cn(
        "flex h-full min-h-0 w-full flex-col bg-surface",
        className,
      )}
    >
      <div className="flex h-14 shrink-0 items-center gap-2.5 px-4">
        <KryomLogo size={32} />
        <span className="text-sm font-semibold tracking-tight">
          KryomMind
        </span>
      </div>

      <div className="flex shrink-0 gap-2 p-3">
        <button
          className="flex h-10 flex-1 items-center gap-2 rounded-lg bg-accent px-3 text-xs font-semibold text-accent-contrast transition-opacity hover:opacity-90"
          onClick={() => navigate("/")}
          type="button"
        >
          <Icon name="plus" size={15} />
          New chat
        </button>
        {onToggleCollapsed ? (
          <button
            aria-label="Collapse sidebar"
            className="flex h-10 w-9 items-center justify-center rounded-lg text-subtle transition-colors hover:bg-surface-subtle hover:text-foreground"
            onClick={onToggleCollapsed}
            type="button"
          >
            <Icon name="panelLeftClose" size={16} />
          </button>
        ) : null}
      </div>

      <nav className="min-h-0 flex-1 overflow-y-auto px-3 pb-3 scrollbar-thin">
        <div className="space-y-0.5">
          <NavItem
            icon="search"
            label="Search"
            onClick={onOpenSearch}
            trailing={
              <kbd className="rounded border border-border px-1 text-[9px] text-subtle">
                Ctrl K
              </kbd>
            }
          />
          <NavItem
            active={pathname.startsWith("/library")}
            icon="book"
            label="Library"
            onClick={() => navigate("/library")}
          />
          <NavItem
            active={pathname.startsWith("/projects")}
            icon="folder"
            label="Projects"
            onClick={() => navigate("/projects")}
          />
          <NavItem
            active={pathname.startsWith("/collections")}
            icon="layers"
            label="Collections"
            onClick={() => navigate("/collections")}
          />
        </div>

        <div className="my-3 h-px bg-border" />

        <div className="px-2.5 pb-1 text-[10px] font-semibold uppercase tracking-[0.14em] text-subtle">
          Chats
        </div>

        {(["Today", "Previous"] as const).map((group) => (
          <div className="mb-2 last:mb-0" key={group}>
            <div className="px-2.5 pb-1 text-[9px] font-semibold uppercase tracking-[0.14em] text-subtle">
              {group}
            </div>
            {recentConversations
              .filter((conversation) => conversation.group === group)
              .map((conversation) => (
                <NavItem
                  key={conversation.id}
                  active={activeConversation === conversation.id}
                  icon="message"
                  label={conversation.title}
                  onClick={() => {
                    setActiveConversation(conversation.id);
                    navigate("/");
                  }}
                  trailing={
                    <span className="text-[10px] text-subtle">
                      {conversation.updatedAt}
                    </span>
                  }
                />
              ))}
          </div>
        ))}
      </nav>

      <div className="shrink-0 border-t border-border p-3">
        <NavItem
          active={pathname.startsWith("/settings")}
          icon="settings"
          label="Settings"
          onClick={() => navigate("/settings")}
        />
        <button
          className="mt-1 flex w-full items-center gap-2 rounded-xl p-2 text-left transition-colors hover:bg-surface-subtle"
          onClick={() => navigate("/knowledge")}
          type="button"
        >
          <span className="flex h-8 w-8 items-center justify-center rounded-full bg-surface-subtle text-[10px] font-semibold text-muted ring-1 ring-border">
            KR
          </span>
          <span className="min-w-0 flex-1">
            <span className="block truncate text-xs font-medium">
              Research user
            </span>
            <span className="block truncate text-[10px] text-muted">
              Profile · My Knowledge
            </span>
          </span>
          <Icon className="text-subtle" name="chevronRight" size={13} />
        </button>
      </div>
    </aside>
  );
}
