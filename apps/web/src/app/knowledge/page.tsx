import { WorkspaceShell } from "@/components/app-shell/workspace-shell";
import { KnowledgeWorkspace } from "@/components/knowledge/knowledge-workspace";

export default function KnowledgePage() {
  return (
    <WorkspaceShell>
      <KnowledgeWorkspace />
    </WorkspaceShell>
  );
}
