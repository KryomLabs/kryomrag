import { Icon } from "@kryomrag/ui";

export default function Loading() {
  return (
    <div className="flex min-h-dvh items-center justify-center bg-canvas text-foreground">
      <div className="flex items-center gap-2 text-sm text-muted">
        <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-accent text-accent-contrast">
          <Icon name="logo" size={17} />
        </span>
        Loading...
      </div>
    </div>
  );
}
