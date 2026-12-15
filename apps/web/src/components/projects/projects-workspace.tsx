import Link from "next/link";
import { Badge, Button, Icon } from "@kryomrag/ui";

import { projectDetails } from "@/lib/knowledge-data";
import { getMode } from "@/lib/modes";

export function ProjectsWorkspace() {
  return (
    <div className="h-full overflow-y-auto scrollbar-thin">
      <div className="mx-auto w-full max-w-6xl px-4 py-6 sm:px-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h1 className="text-xl font-semibold tracking-tight">Projects</h1>
            <p className="mt-1 max-w-xl text-sm leading-relaxed text-muted">
              Keep chats, collections, and documents together around a research
              program.
            </p>
          </div>
          <Button disabled size="sm">
            <Icon name="plus" size={14} />
            New project
          </Button>
        </div>

        <div className="mt-5 grid gap-2 md:grid-cols-2 xl:grid-cols-3">
          {projectDetails.map((project) => {
            const mode = getMode(project.modeId);

            return (
              <Link
                key={project.id}
                className="group rounded-2xl border border-border bg-surface p-4 transition-colors hover:bg-surface-subtle"
                href={`/projects/${project.id}`}
              >
                <div className="flex items-start gap-2">
                  <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-accent-soft text-accent">
                    <Icon name={mode.icon} size={17} />
                  </span>
                  <div className="min-w-0 flex-1">
                    <h2 className="truncate text-sm font-semibold">
                      {project.name}
                    </h2>
                    <p className="mt-0.5 text-[10px] text-muted">
                      {mode.label} mode · {project.members} members
                    </p>
                  </div>
                  <Icon
                    className="text-subtle transition-transform group-hover:translate-x-0.5"
                    name="arrowUpRight"
                    size={14}
                  />
                </div>
                <p className="mt-3 line-clamp-2 text-[11px] leading-relaxed text-muted">
                  {project.description}
                </p>
                <div className="mt-3 flex flex-wrap gap-1.5">
                  <Badge variant="outline">
                    {project.chats.length} chats
                  </Badge>
                  <Badge variant="outline">
                    {project.collectionIds.length} collections
                  </Badge>
                  <Badge variant="outline">Updated {project.updatedAt}</Badge>
                </div>
              </Link>
            );
          })}
        </div>
      </div>
    </div>
  );
}
