import type { ReactNode } from "react";

import { cn } from "./cn";

const positions = {
  top: "bottom-full left-1/2 mb-1.5 -translate-x-1/2",
  bottom: "top-full left-1/2 mt-1.5 -translate-x-1/2",
  left: "right-full top-1/2 mr-1.5 -translate-y-1/2",
  right: "left-full top-1/2 ml-1.5 -translate-y-1/2",
} as const;

export interface TooltipProps {
  label: string;
  children: ReactNode;
  side?: keyof typeof positions;
  className?: string;
}

export function Tooltip({
  label,
  children,
  side = "top",
  className,
}: TooltipProps) {
  return (
    <span className="group relative inline-flex">
      {children}
      <span
        role="tooltip"
        className={cn(
          "pointer-events-none absolute z-50 whitespace-nowrap rounded-md bg-foreground px-2 py-1 text-[10px] font-medium text-canvas opacity-0 shadow-sm transition-opacity group-hover:opacity-100 group-focus-within:opacity-100",
          positions[side],
          className,
        )}
      >
        {label}
      </span>
    </span>
  );
}
