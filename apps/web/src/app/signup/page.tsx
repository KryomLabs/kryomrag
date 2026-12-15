import { AuthShell } from "@/components/auth/auth-shell";
import { SignupForm } from "@/components/auth/signup-form";

export default function SignupPage() {
  return (
    <AuthShell
      description="Create a local workspace. No credit card or enterprise setup required."
      title="Create your workspace"
    >
      <SignupForm />
    </AuthShell>
  );
}
