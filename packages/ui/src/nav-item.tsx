import type { ButtonHTMLAttributes, ReactNode } from "react";

import { cn } from "./cn";
import { Icon, type IconName } from "./icons";

export interface NavItemProps
  extends ButtonHTMLAttributes<HTMLButtonElement> {
  icon: IconName;
  label: string;
  active?: boolean;
  trailing?: ReactNode;
  compact?: boolean;
}

export function NavItem({
  icon,
  label,
  active = false,
  trailing,
  compact = false,
  className,
  ...props
}: NavItemProps) {
  return (
    <button
      type="button"
      aria-current={active ? "page" : undefined}
      aria-label={compact ? label : undefined}
      title={compact ? label : undefined}
      className={cn(
        "group flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-sm transition-colors",
        active
          ? "bg-accent-soft text-accent"
          : "text-muted hover:bg-surface-subtle hover:text-foreground",
        compact && "justify-center px-0",
        className,
      )}
      {...props}
    >
      <Icon className="shrink-0" name={icon} size={17} />
      {compact ? null : (
        <>
          <span className="min-w-0 flex-1 truncate">{label}</span>
          {trailing}
        </>
      )}
    </button>
  );
}
