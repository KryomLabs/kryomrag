"use client";

import { useEffect, useState, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { Drawer, cn } from "@kryomrag/ui";

import { SearchDialog } from "@/components/search/search-dialog";
import { AuthUserProvider } from "@/components/auth/auth-user-provider";
import { ApiError, getCurrentUser } from "@/lib/api";
import {
  AUTH_EXPIRED_EVENT,
  clearAuth,
  getStoredUser,
  getToken,
  setStoredUser,
} from "@/lib/auth";
import type { AuthUser } from "@/lib/types";

import { Header } from "./header";
import { Sidebar } from "./sidebar";
import { WorkspaceErrorBoundary } from "./workspace-error-boundary";

interface WorkspaceShellProps {
  children: ReactNode;
  rightPanel?: ReactNode;
  rightPanelOpen?: boolean;
  onRightPanelOpenChange?: (open: boolean) => void;
  rightPanelTitle?: string;
}

export function WorkspaceShell({
  children,
  rightPanel,
  rightPanelOpen,
  onRightPanelOpenChange,
  rightPanelTitle = "Panel",
}: WorkspaceShellProps) {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [internalRightOpen, setInternalRightOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [isDesktop, setIsDesktop] = useState(false);
  const [isMobile, setIsMobile] = useState(false);
  const [currentUser, setCurrentUser] = useState<AuthUser | null>(null);
  const [authChecked, setAuthChecked] = useState(false);
  const router = useRouter();

  const rightOpen = rightPanelOpen ?? internalRightOpen;
  const setRightOpen = onRightPanelOpenChange ?? setInternalRightOpen;

  useEffect(() => {
    const token = getToken();

    if (!token) {
      router.replace("/login");
      return;
    }

    let cancelled = false;

    getCurrentUser()
      .then((user) => {
        if (cancelled) {
          return;
        }

        setStoredUser(user);
        setCurrentUser(user);
        setAuthChecked(true);
      })
      .catch((error: unknown) => {
        if (cancelled) {
          return;
        }

        if (error instanceof ApiError && error.status === 401) {
          clearAuth();
          router.replace("/login");
          return;
        }

        setCurrentUser(getStoredUser());
        setAuthChecked(true);
      });

    return () => {
      cancelled = true;
    };
  }, [router]);

  useEffect(() => {
    function handleExpired() {
      clearAuth();
      router.replace("/login");
    }

    window.addEventListener(AUTH_EXPIRED_EVENT, handleExpired);

    return () => window.removeEventListener(AUTH_EXPIRED_EVENT, handleExpired);
  }, [router]);

  useEffect(() => {
    const query = window.matchMedia("(min-width: 1280px)");
    const mobileQuery = window.matchMedia("(max-width: 767px)");

    function update(event: MediaQueryList | MediaQueryListEvent) {
      setIsDesktop(event.matches);
    }

    function updateMobile(event: MediaQueryList | MediaQueryListEvent) {
      setIsMobile(event.matches);
    }

    update(query);
    updateMobile(mobileQuery);
    query.addEventListener("change", update);
    mobileQuery.addEventListener("change", updateMobile);

    return () => {
      query.removeEventListener("change", update);
      mobileQuery.removeEventListener("change", updateMobile);
    };
  }, []);

  useEffect(() => {
    function handleShortcut(event: KeyboardEvent) {
      if (
        (event.metaKey || event.ctrlKey) &&
        event.key.toLowerCase() === "k"
      ) {
        event.preventDefault();
        setSearchOpen(true);
      }
    }

    window.addEventListener("keydown", handleShortcut);

    return () => window.removeEventListener("keydown", handleShortcut);
  }, []);

  function handleLogout() {
    clearAuth();
    router.replace("/login");
  }

  if (!authChecked) {
    return (
      <div className="flex h-dvh items-center justify-center bg-canvas text-sm text-muted">
        Loading workspace...
      </div>
    );
  }

  return (
    <AuthUserProvider user={currentUser}>
      <div className="flex h-dvh overflow-hidden bg-canvas text-foreground">
      <Sidebar
        className={cn(
          "hidden shrink-0 border-r border-border lg:flex",
          sidebarCollapsed ? "w-[76px]" : "w-[280px]",
        )}
        collapsed={sidebarCollapsed}
        onOpenSearch={() => setSearchOpen(true)}
        onToggleCollapsed={() => setSidebarCollapsed((current) => !current)}
      />

      <div className="flex min-w-0 flex-1 flex-col">
        <Header
          onLogout={handleLogout}
          onOpenSearch={() => setSearchOpen(true)}
          onOpenSidebar={() => setSidebarOpen(true)}
          user={currentUser}
        />

        <div className="flex min-h-0 flex-1">
          <main className="min-w-0 flex-1 overflow-hidden">
            <WorkspaceErrorBoundary>{children}</WorkspaceErrorBoundary>
          </main>

          {rightPanel && rightOpen && isDesktop ? (
            <div className="hidden w-[360px] shrink-0 border-l border-border xl:block">
              {rightPanel}
            </div>
          ) : null}
        </div>
      </div>

      <Drawer
        onOpenChange={setSidebarOpen}
        open={sidebarOpen}
        side="left"
        title="Navigation"
      >
        <Sidebar
          onNavigate={() => setSidebarOpen(false)}
          onOpenSearch={() => {
            setSidebarOpen(false);
            setSearchOpen(true);
          }}
        />
      </Drawer>

      {rightPanel ? (
        <Drawer
          headerless
          onOpenChange={setRightOpen}
          open={rightOpen && !isDesktop}
          side={isMobile ? "bottom" : "right"}
          title={rightPanelTitle}
        >
          {rightOpen && !isDesktop ? rightPanel : null}
        </Drawer>
      ) : null}

      <SearchDialog onOpenChange={setSearchOpen} open={searchOpen} />
      </div>
    </AuthUserProvider>
  );
}
