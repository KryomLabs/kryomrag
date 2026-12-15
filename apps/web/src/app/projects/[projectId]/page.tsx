import { notFound } from "next/navigation";

import { WorkspaceShell } from "@/components/app-shell/workspace-shell";
import { ProjectDetailView } from "@/components/projects/project-detail";
import { projectDetails } from "@/lib/knowledge-data";

export default async function ProjectDetailPage({
  params,
}: {
  params: Promise<{ projectId: string }>;
}) {
  const { projectId } = await params;
  const project = projectDetails.find((item) => item.id === projectId);

  if (!project) {
    notFound();
  }

  return (
    <WorkspaceShell>
      <ProjectDetailView project={project} />
    </WorkspaceShell>
  );
}
