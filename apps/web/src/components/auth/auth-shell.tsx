import Link from "next/link";
import type { ReactNode } from "react";

import { KryomLogo } from "@/components/brand/kryom-logo";

export function AuthShell({
  title,
  description,
  children,
  footer,
}: {
  title: string;
  description: string;
  children: ReactNode;
  footer?: ReactNode;
}) {
  return (
    <div className="flex min-h-dvh items-center justify-center bg-canvas px-4 py-8 text-foreground">
      <div className="w-full max-w-sm">
        <Link
          className="mb-6 flex flex-col items-center justify-center gap-2"
          href="/"
        >
          <KryomLogo priority size={64} />
          <span className="text-base font-semibold tracking-tight">
            KryomMind
          </span>
          <span className="max-w-xs text-center text-[11px] leading-relaxed text-muted">
            Your Knowledge. Connected. Understandable. Verifiable.
          </span>
        </Link>

        <div className="rounded-2xl border border-border bg-surface p-5 shadow-panel">
          <h1 className="text-lg font-semibold tracking-tight">{title}</h1>
          <p className="mt-1 text-xs leading-relaxed text-muted">
            {description}
          </p>
          <div className="mt-4">{children}</div>
        </div>

        {footer ? (
          <div className="mt-4 text-center text-[11px] text-muted">
            {footer}
          </div>
        ) : null}
      </div>
    </div>
  );
}
