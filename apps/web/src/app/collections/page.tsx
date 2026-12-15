import { WorkspaceShell } from "@/components/app-shell/workspace-shell";
import { CollectionsWorkspace } from "@/components/collections/collections-workspace";

export default function CollectionsPage() {
  return (
    <WorkspaceShell>
      <CollectionsWorkspace />
    </WorkspaceShell>
  );
}
