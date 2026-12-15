import Link from "next/link";
import { Icon } from "@kryomrag/ui";

export default function NotFound() {
  return (
    <div className="flex min-h-dvh items-center justify-center bg-canvas px-4 text-foreground">
      <div className="max-w-md text-center">
        <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-accent-soft text-accent">
          <Icon name="search" size={22} />
        </span>
        <h1 className="mt-4 text-xl font-semibold tracking-tight">
          This workspace area does not exist
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-muted">
          The page may have moved, or the demo resource was not found.
        </p>
        <Link
          className="mt-5 inline-flex h-8 items-center justify-center gap-2 rounded-lg bg-accent px-3 text-xs font-medium text-accent-contrast transition-opacity hover:opacity-90"
          href="/"
        >
          <Icon name="home" size={14} />
          Back to research
        </Link>
      </div>
    </div>
  );
}
