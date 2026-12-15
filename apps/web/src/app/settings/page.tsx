import { WorkspaceShell } from "@/components/app-shell/workspace-shell";
import { SettingsWorkspace } from "@/components/settings/settings-workspace";

export default function SettingsPage() {
  return (
    <WorkspaceShell>
      <SettingsWorkspace />
    </WorkspaceShell>
  );
}
