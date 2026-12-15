export function SuggestedActions({
  actions,
  onSelect,
}: {
  actions: { label: string; prompt: string }[];
  onSelect: (prompt: string) => void;
}) {
  return (
    <div className="flex flex-wrap gap-1.5">
      {actions.map((action) => (
        <button
          key={action.label}
          className="rounded-full border border-border bg-surface px-3 py-1 text-[11px] font-medium text-muted transition-colors hover:bg-surface-subtle hover:text-foreground"
          onClick={() => onSelect(action.prompt)}
          type="button"
        >
          {action.label}
        </button>
      ))}
    </div>
  );
}
