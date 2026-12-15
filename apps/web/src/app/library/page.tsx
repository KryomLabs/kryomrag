import { WorkspaceShell } from "@/components/app-shell/workspace-shell";
import { LibraryWorkspace } from "@/components/library/library-workspace";

export default function LibraryPage() {
  return (
    <WorkspaceShell>
      <LibraryWorkspace />
    </WorkspaceShell>
  );
}
