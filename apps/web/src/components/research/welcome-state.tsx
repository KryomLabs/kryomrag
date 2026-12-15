import type { ReactNode } from "react";

import { KryomLogo } from "@/components/brand/kryom-logo";

import { SuggestedActions } from "./suggested-actions";

const quickActions = [
  { label: "Summarise", prompt: "Summarise the selected sources." },
  { label: "Explain", prompt: "Explain the key ideas in the selected sources." },
  { label: "Compare", prompt: "Compare the selected sources and their findings." },
];

interface WelcomeStateProps {
  composer: ReactNode;
  onSelectPrompt: (prompt: string) => void;
}

export function WelcomeState({
  composer,
  onSelectPrompt,
}: WelcomeStateProps) {
  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col justify-center px-4 py-10 sm:px-6 lg:py-16">
      <div className="mb-5">
        <KryomLogo size={48} />
      </div>
      <h1 className="text-balance text-2xl font-semibold tracking-tight sm:text-3xl">
        What do you want to know from your documents?
      </h1>
      <p className="mt-2 max-w-xl text-sm leading-relaxed text-muted">
        Ask questions across your trusted knowledge.
      </p>

      <div className="mt-6">{composer}</div>

      <div className="mt-3">
        <SuggestedActions actions={quickActions} onSelect={onSelectPrompt} />
      </div>
    </div>
  );
}
