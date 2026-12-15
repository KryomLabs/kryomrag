"use client";

import {
  useRef,
  type ButtonHTMLAttributes,
  type ReactNode,
} from "react";

import { cn } from "./cn";

export interface DropdownProps {
  trigger: ReactNode;
  children: ReactNode;
  align?: "start" | "end";
  className?: string;
  contentClassName?: string;
  closeOnContentClick?: boolean;
}

export function Dropdown({
  trigger,
  children,
  align = "start",
  className,
  contentClassName,
  closeOnContentClick = true,
}: DropdownProps) {
  const detailsRef = useRef<HTMLDetailsElement>(null);

  return (
    <details
      ref={detailsRef}
      className={cn("group relative", className)}
      onKeyDown={(event) => {
        if (event.key === "Escape") {
          detailsRef.current?.removeAttribute("open");
        }
      }}
    >
      <summary className="list-none cursor-pointer rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-canvas [&::-webkit-details-marker]:hidden">
        {trigger}
      </summary>
      <div
        className={cn(
          "absolute z-50 mt-2 min-w-52 animate-fade-in rounded-xl border border-border bg-surface-elevated p-1.5 shadow-popover",
          align === "end" ? "right-0" : "left-0",
          contentClassName,
        )}
        onClick={() => {
          if (closeOnContentClick) {
            detailsRef.current?.removeAttribute("open");
          }
        }}
        role="menu"
      >
        {children}
      </div>
    </details>
  );
}

export function DropdownItem({
  className,
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      type="button"
      role="menuitem"
      className={cn(
        "flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-left text-sm text-muted transition-colors hover:bg-surface-subtle hover:text-foreground disabled:pointer-events-none disabled:opacity-50",
        className,
      )}
      {...props}
    />
  );
}

export function DropdownLabel({ children }: { children: ReactNode }) {
  return (
    <div className="px-2.5 py-1.5 text-[11px] font-semibold uppercase tracking-wider text-subtle">
      {children}
    </div>
  );
}

export function DropdownSeparator() {
  return <div className="my-1 h-px bg-border" role="separator" />;
}
