"use client";

import { usePathname, useRouter } from "next/navigation";
import { Icon, cn, type IconName } from "@kryomrag/ui";

interface MobileNavItem {
  label: string;
  href: string;
  icon: IconName;
}

const items: MobileNavItem[] = [
  { label: "Research", href: "/", icon: "message" },
  { label: "Library", href: "/library", icon: "book" },
  { label: "Collections", href: "/collections", icon: "layers" },
  { label: "Projects", href: "/projects", icon: "folder" },
  { label: "Settings", href: "/settings", icon: "settings" },
];

export function MobileNav() {
  const pathname = usePathname();
  const router = useRouter();

  return (
    <nav
      aria-label="Mobile navigation"
      className="flex shrink-0 items-center justify-around border-t border-border bg-surface px-1 py-1.5 md:hidden"
    >
      {items.map((item) => {
        const active =
          item.href === "/"
            ? pathname === "/"
            : pathname.startsWith(item.href);

        return (
          <button
            key={item.href}
            aria-current={active ? "page" : undefined}
            className={cn(
              "flex min-w-14 flex-col items-center gap-1 rounded-lg px-2 py-1.5 text-[10px] font-medium transition-colors",
              active
                ? "text-accent"
                : "text-muted hover:bg-surface-subtle hover:text-foreground",
            )}
            onClick={() => router.push(item.href)}
            type="button"
          >
            <Icon name={item.icon} size={17} />
            {item.label}
          </button>
        );
      })}
    </nav>
  );
}
