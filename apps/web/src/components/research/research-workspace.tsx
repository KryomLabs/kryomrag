"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";

import { useKnowledgeVault } from "@/hooks/use-knowledge-vault";
import {
  ApiError,
  BACKEND_OFFLINE_MESSAGE,
  chatWithSources,
} from "@/lib/api";
import { defaultModeId, getMode } from "@/lib/modes";
import type { ChatCitation, ChatMessage } from "@/lib/types";

import { ComposerControls } from "./composer-controls";
import { Conversation } from "./conversation";
import { ModePicker } from "./mode-picker";
import { ResearchComposer } from "./research-composer";
import { WelcomeState } from "./welcome-state";

let messageCounter = 0;

function nextMessageId(role: string): string {
  messageCounter += 1;

  return `${role}-${Date.now()}-${messageCounter}`;
}

export function ResearchWorkspace({
  onCitationClick,
}: {
  onCitationClick?: (citation: ChatCitation, index: number) => void;
}) {
  const router = useRouter();
  const { enabledCount, enabledSourceIds, hydrated, backendStatus, error: vaultError } =
    useKnowledgeVault();
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState("");
  const [modeId, setModeId] = useState(defaultModeId);
  const [modePickerOpen, setModePickerOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [backendError, setBackendError] = useState<string | null>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);

  const mode = getMode(modeId);
  const hasConversation = messages.length > 0;
  const connectionError =
    backendError ??
    (backendStatus === "offline"
      ? (vaultError ?? BACKEND_OFFLINE_MESSAGE)
      : null);

  useEffect(() => {
    const element = scrollRef.current;

    if (element) {
      element.scrollTo({ top: element.scrollHeight });
    }
  }, [messages, isLoading]);

  async function runChat(prompt: string) {
    setIsLoading(true);
    setBackendError(null);

    try {
      const response = await chatWithSources(prompt, enabledSourceIds);

      setMessages((current) => [
        ...current,
        {
          id: nextMessageId("assistant"),
          role: "assistant",
          content: response.answer,
          createdAt: "Just now",
          status: "complete",
          citations: response.citations,
          verified: response.verified ?? false,
          verificationNote: response.verification_note ?? null,
        },
      ]);
    } catch (error) {
      const message =
        error instanceof ApiError ? error.message : BACKEND_OFFLINE_MESSAGE;

      setBackendError(message);
    } finally {
      setIsLoading(false);
    }
  }

  function handleSubmit() {
    const prompt = input.trim();

    if (!prompt || isLoading) {
      return;
    }

    setMessages((current) => [
      ...current,
      {
        id: nextMessageId("user"),
        role: "user",
        content: prompt,
        createdAt: "Just now",
      },
    ]);
    setInput("");
    void runChat(prompt);
  }

  function handlePrompt(prompt: string) {
    setInput(prompt);
    window.requestAnimationFrame(() => inputRef.current?.focus());
  }

  function handleRegenerate() {
    if (isLoading) {
      return;
    }

    const lastUserIndex = messages
      .map((message) => message.role)
      .lastIndexOf("user");

    if (lastUserIndex < 0) {
      return;
    }

    const prompt = messages[lastUserIndex].content;
    setMessages((current) => current.slice(0, lastUserIndex + 1));
    void runChat(prompt);
  }

  const composer = (
    <div>
      <ResearchComposer
        advancedControls={
          <ComposerControls
            mode={mode}
            onOpenModePicker={() => setModePickerOpen(true)}
          />
        }
        inputRef={inputRef}
        isLoading={isLoading}
        onChange={setInput}
        onSubmit={handleSubmit}
        onSourcesClick={() => router.push("/knowledge")}
        placeholder="Ask KryomMind anything..."
        sourceCount={enabledCount}
        sourcesLoading={!hydrated}
        value={input}
      />
      {connectionError ? (
        <p className="mt-2 text-[10px] text-danger" role="status">
          {connectionError}
        </p>
      ) : null}
    </div>
  );

  return (
    <div className="flex h-full min-h-0 flex-col">
      <div
        className="min-h-0 flex-1 overflow-y-auto scrollbar-thin"
        ref={scrollRef}
      >
        {hasConversation ? (
          <div className="mx-auto w-full max-w-3xl px-4 py-6 sm:px-6">
            <div className="mb-5 border-b border-border pb-3">
              <h1 className="text-sm font-semibold">Untitled research</h1>
            </div>
            <Conversation
              isLoading={isLoading}
              messages={messages}
              onCitationClick={onCitationClick}
              onEdit={handlePrompt}
              onFollowUp={handlePrompt}
              onRegenerate={handleRegenerate}
            />
          </div>
        ) : (
          <WelcomeState
            composer={composer}
            onSelectPrompt={handlePrompt}
          />
        )}
      </div>

      {hasConversation ? (
        <div className="shrink-0 border-t border-border bg-canvas px-3 py-3 sm:px-4">
          <div className="mx-auto w-full max-w-3xl">{composer}</div>
        </div>
      ) : null}

      <ModePicker
        onOpenChange={setModePickerOpen}
        onSelect={setModeId}
        open={modePickerOpen}
        selectedModeId={modeId}
      />
    </div>
  );
}
