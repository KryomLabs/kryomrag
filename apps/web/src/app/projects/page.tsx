import { WorkspaceShell } from "@/components/app-shell/workspace-shell";
import { ProjectsWorkspace } from "@/components/projects/projects-workspace";

export default function ProjectsPage() {
  return (
    <WorkspaceShell>
      <ProjectsWorkspace />
    </WorkspaceShell>
  );
}
