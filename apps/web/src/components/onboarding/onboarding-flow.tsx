"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Badge, Button, Icon, cn } from "@kryomrag/ui";

import { onboardingSteps } from "@/lib/onboarding";

import {
  FirstQuestionStep,
  SourceStep,
  UseCaseStep,
  WelcomeStep,
  WorkspaceTypeStep,
} from "./onboarding-steps";

export function OnboardingFlow() {
  const router = useRouter();
  const [step, setStep] = useState(0);
  const [workspaceType, setWorkspaceType] = useState("personal");
  const [useCase, setUseCase] = useState("research");
  const [question, setQuestion] = useState("");

  const isLastStep = step === onboardingSteps.length - 1;

  function next() {
    if (isLastStep) {
      // TODO: persist onboarding choices when the account API exists.
      router.push("/");
      return;
    }

    setStep((current) => current + 1);
  }

  return (
    <div className="min-h-dvh bg-canvas text-foreground">
      <div className="mx-auto flex min-h-dvh w-full max-w-3xl flex-col px-4 py-6 sm:px-6">
        <header className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-accent text-accent-contrast">
              <Icon name="logo" size={17} />
            </span>
            <div>
              <div className="text-sm font-semibold tracking-tight">
                KryomRAG
              </div>
              <div className="text-[10px] uppercase tracking-[0.16em] text-subtle">
                Onboarding preview
              </div>
            </div>
          </div>
          <Button onClick={() => router.push("/")} size="sm" variant="ghost">
            Skip for now
          </Button>
        </header>

        <div className="mt-5 flex gap-1.5" aria-label="Onboarding progress">
          {onboardingSteps.map((label, index) => (
            <div
              key={label}
              className={cn(
                "h-1 flex-1 rounded-full transition-colors",
                index <= step ? "bg-accent" : "bg-surface-subtle",
              )}
            />
          ))}
        </div>

        <main className="flex flex-1 items-center py-8">
          <div className="w-full animate-fade-in rounded-3xl border border-border bg-surface p-5 shadow-panel sm:p-8">
            <div className="mb-4 flex items-center justify-between gap-2">
              <Badge variant="outline">
                Step {step + 1} of {onboardingSteps.length}
              </Badge>
              <span className="text-[10px] text-subtle">
                {onboardingSteps[step]}
              </span>
            </div>

            {step === 0 ? <WelcomeStep /> : null}
            {step === 1 ? (
              <WorkspaceTypeStep
                onChange={setWorkspaceType}
                value={workspaceType}
              />
            ) : null}
            {step === 2 ? (
              <UseCaseStep onChange={setUseCase} value={useCase} />
            ) : null}
            {step === 3 ? <SourceStep /> : null}
            {step === 4 ? (
              <FirstQuestionStep
                onChange={setQuestion}
                onExample={setQuestion}
                value={question}
              />
            ) : null}
          </div>
        </main>

        <footer className="flex items-center justify-between gap-3">
          <Button
            disabled={step === 0}
            onClick={() => setStep((current) => Math.max(0, current - 1))}
            size="sm"
            variant="ghost"
          >
            <Icon name="arrowLeft" size={14} />
            Back
          </Button>
          <span className="hidden text-[10px] text-subtle sm:block">
            UI preview only · choices are not persisted
          </span>
          <Button onClick={next} size="sm">
            {isLastStep ? "Enter workspace" : "Continue"}
            <Icon name="arrowRight" size={14} />
          </Button>
        </footer>
      </div>
    </div>
  );
}
