"use client";

import {
  useEffect,
  useId,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { createPortal } from "react-dom";

import { cn } from "./cn";
import { Icon } from "./icons";

export interface DrawerProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  side?: "left" | "right" | "bottom";
  headerless?: boolean;
  children: ReactNode;
  className?: string;
}

export function Drawer({
  open,
  onOpenChange,
  title,
  side = "left",
  headerless = false,
  children,
  className,
}: DrawerProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [mounted, setMounted] = useState(false);
  const titleId = useId();

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    const dialog = dialogRef.current;

    if (!dialog) {
      return;
    }

    if (open && !dialog.open) {
      dialog.showModal();
    }

    if (!open && dialog.open) {
      dialog.close();
    }
  }, [open, mounted]);

  useEffect(() => {
    const dialog = dialogRef.current;

    if (!dialog) {
      return;
    }

    const handleClose = () => onOpenChange(false);
    dialog.addEventListener("close", handleClose);

    return () => dialog.removeEventListener("close", handleClose);
  }, [onOpenChange, mounted]);

  if (!mounted) {
    return null;
  }

  return createPortal(
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      className={cn(
        "fixed m-0 max-w-none bg-surface-elevated p-0 text-foreground shadow-popover",
        side === "left" &&
          "inset-y-0 left-0 right-auto h-dvh max-h-none w-[min(88vw,22rem)] border-r border-border",
        side === "right" &&
          "inset-y-0 right-0 left-auto h-dvh max-h-none w-[min(88vw,22rem)] border-l border-border",
        side === "bottom" &&
          "inset-x-0 bottom-0 top-auto h-auto max-h-[80dvh] w-full rounded-t-2xl border-t border-border",
        className,
      )}
      onClick={(event) => {
        if (event.target === dialogRef.current) {
          onOpenChange(false);
        }
      }}
    >
      <div
        className={cn(
          "flex flex-col",
          side === "bottom" ? "max-h-[80dvh]" : "h-full",
        )}
      >
        {headerless ? (
          <>
            <h2 className="sr-only" id={titleId}>
              {title}
            </h2>
            <div className="min-h-0 flex-1 overflow-hidden">{children}</div>
          </>
        ) : (
          <>
            <div className="flex shrink-0 items-center justify-between border-b border-border px-4 py-3">
              <h2 className="text-sm font-semibold tracking-tight" id={titleId}>
                {title}
              </h2>
              <button
                aria-label="Close panel"
                className="flex h-8 w-8 items-center justify-center rounded-lg text-muted transition-colors hover:bg-surface-subtle hover:text-foreground"
                onClick={() => onOpenChange(false)}
                type="button"
              >
                <Icon name="close" size={16} />
              </button>
            </div>
            <div className="min-h-0 flex-1 overflow-hidden">{children}</div>
          </>
        )}
      </div>
    </dialog>,
    document.body,
  );
}
