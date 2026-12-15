import {
  Badge,
  Button,
  Icon,
  Textarea,
  cn,
} from "@kryomrag/ui";

import {
  useCaseOptions,
  workspaceTypeOptions,
} from "@/lib/onboarding";

export function WelcomeStep() {
  return (
    <div>
      <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-accent text-accent-contrast shadow-sm">
        <Icon name="logo" size={24} />
      </span>
      <h1 className="mt-5 text-2xl font-semibold tracking-tight">
        Welcome to KryomRAG
      </h1>
      <p className="mt-2 max-w-lg text-sm leading-relaxed text-muted">
        Your knowledge, connected. Understandable. Verifiable. Let&apos;s set up
        a workspace that fits how you work.
      </p>
      <div className="mt-5 flex flex-wrap gap-2">
        <Badge variant="accent">Private knowledge</Badge>
        <Badge variant="outline">Evidence-first answers</Badge>
        <Badge variant="outline">Permission aware</Badge>
      </div>
    </div>
  );
}

export function WorkspaceTypeStep({
  value,
  onChange,
}: {
  value: string;
  onChange: (value: string) => void;
}) {
  return (
    <div>
      <h1 className="text-xl font-semibold tracking-tight">
        How will you use KryomRAG?
      </h1>
      <p className="mt-1 text-sm leading-relaxed text-muted">
        Start personal, or create a shared organisation workspace. You can
        change this later.
      </p>
      <div className="mt-5 grid gap-2 sm:grid-cols-2">
        {workspaceTypeOptions.map((option) => {
          const active = option.id === value;

          return (
            <button
              key={option.id}
              className={cn(
                "rounded-2xl border p-4 text-left transition-colors",
                active
                  ? "border-accent bg-accent-soft"
                  : "border-border bg-surface hover:bg-surface-subtle",
              )}
              onClick={() => onChange(option.id)}
              type="button"
            >
              <div className="flex items-center gap-2">
                <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-surface text-accent ring-1 ring-border">
                  <Icon name={option.icon} size={17} />
                </span>
                <span className="text-sm font-semibold">{option.title}</span>
                {option.badge ? (
                  <Badge className="ml-auto" variant="outline">
                    {option.badge}
                  </Badge>
                ) : null}
              </div>
              <p className="mt-3 text-[11px] leading-relaxed text-muted">
                {option.description}
              </p>
            </button>
          );
        })}
      </div>
      <p className="mt-3 text-[11px] text-subtle">
        Organisation setup does not force enterprise configuration. Invitations,
        roles, and billing are deferred.
      </p>
    </div>
  );
}

export function UseCaseStep({
  value,
  onChange,
}: {
  value: string;
  onChange: (value: string) => void;
}) {
  return (
    <div>
      <h1 className="text-xl font-semibold tracking-tight">
        What do you want to do first?
      </h1>
      <p className="mt-1 text-sm leading-relaxed text-muted">
        This selects a starter template. Every mode uses the same workspace
        shell.
      </p>
      <div className="mt-5 grid gap-2 sm:grid-cols-2">
        {useCaseOptions.map((option) => {
          const active = option.id === value;

          return (
            <button
              key={option.id}
              className={cn(
                "flex items-start gap-3 rounded-xl border p-3 text-left transition-colors",
                active
                  ? "border-accent bg-accent-soft"
                  : "border-border bg-surface hover:bg-surface-subtle",
              )}
              onClick={() => onChange(option.id)}
              type="button"
            >
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-surface text-accent ring-1 ring-border">
                <Icon name={option.icon} size={16} />
              </span>
              <span className="min-w-0">
                <span className="block text-xs font-semibold">
                  {option.title}
                </span>
                <span className="mt-0.5 block text-[10px] leading-relaxed text-muted">
                  {option.description}
                </span>
              </span>
              {active ? (
                <Icon className="ml-auto text-accent" name="check" size={14} />
              ) : null}
            </button>
          );
        })}
      </div>
    </div>
  );
}

export function SourceStep() {
  return (
    <div>
      <h1 className="text-xl font-semibold tracking-tight">
        Bring in your first knowledge
      </h1>
      <p className="mt-1 text-sm leading-relaxed text-muted">
        Upload a document or connect a source. This is a visual preview; no file
        is uploaded in the frontend foundation.
      </p>

      <div className="mt-5 rounded-2xl border border-dashed border-border-strong bg-surface p-6 text-center">
        <span className="mx-auto flex h-11 w-11 items-center justify-center rounded-full bg-accent-soft text-accent">
          <Icon name="upload" size={20} />
        </span>
        <div className="mt-3 text-sm font-semibold">Drop a document here</div>
        <p className="mt-1 text-[11px] text-muted">
          PDF, DOCX, HTML, Markdown, or CSV
        </p>
        <div className="mt-3 flex flex-wrap justify-center gap-2">
          <Button disabled size="sm" variant="secondary">
            <Icon name="plus" size={14} />
            Browse files
          </Button>
          <Button disabled size="sm" variant="outline">
            <Icon name="globe" size={14} />
            Connect website
          </Button>
          <Button disabled size="sm" variant="outline">
            <Icon name="database" size={14} />
            Connect source
          </Button>
        </div>
      </div>

      <div className="mt-3 rounded-xl border border-warning bg-warning-soft p-3 text-[11px] leading-relaxed text-warning">
        Ingestion, virus scanning, parsing, and permission checks are backend
        responsibilities and are not connected here.
      </div>
    </div>
  );
}

export function FirstQuestionStep({
  value,
  onChange,
  onExample,
}: {
  value: string;
  onChange: (value: string) => void;
  onExample: (value: string) => void;
}) {
  const examples = [
    "Summarize the main findings in my sources.",
    "Compare the methods used in these papers.",
    "Create a study guide from this material.",
  ];

  return (
    <div>
      <h1 className="text-xl font-semibold tracking-tight">
        Ask your first question
      </h1>
      <p className="mt-1 text-sm leading-relaxed text-muted">
        You can refine this in the workspace. The research backend is not
        connected in this preview.
      </p>
      <Textarea
        aria-label="First research question"
        className="mt-5 min-h-28"
        onChange={(event) => onChange(event.target.value)}
        placeholder="What would you like to understand?"
        value={value}
      />
      <div className="mt-3 flex flex-wrap gap-1.5">
        {examples.map((example) => (
          <button
            key={example}
            className="rounded-full border border-border px-2.5 py-1 text-[10px] text-muted transition-colors hover:bg-surface-subtle hover:text-foreground"
            onClick={() => onExample(example)}
            type="button"
          >
            {example}
          </button>
        ))}
      </div>
    </div>
  );
}
