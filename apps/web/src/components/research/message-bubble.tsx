"use client";

import { useState } from "react";
import { Badge, Button, Icon, LoadingDots } from "@kryomrag/ui";

import type { ChatCitation, ChatMessage } from "@/lib/types";

import { MarkdownMessage } from "./markdown-message";

interface MessageBubbleProps {
  message: ChatMessage;
  isLastAssistant?: boolean;
  onEdit?: (content: string) => void;
  onRegenerate?: () => void;
  onFollowUp?: (prompt: string) => void;
  onCitationClick?: (citation: ChatCitation, index: number) => void;
}

export function MessageBubble({
  message,
  isLastAssistant = false,
  onEdit,
  onRegenerate,
  onFollowUp,
  onCitationClick,
}: MessageBubbleProps) {
  const [copied, setCopied] = useState(false);
  const isUser = message.role === "user";
  const isStreaming = message.status === "streaming";
  const followUps = message.followUps ?? [];

  async function copyMessage() {
    try {
      await navigator.clipboard.writeText(message.content);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1500);
    } catch {
      // Clipboard access can be unavailable in insecure or embedded contexts.
    }
  }

  return (
    <article className={isUser ? "ml-auto max-w-[85%]" : "max-w-3xl"}>
      <div className="mb-1.5 flex items-center gap-2 text-[10px] uppercase tracking-wider text-subtle">
        {isUser ? (
          <>
            <span>You</span>
            <span aria-hidden="true">·</span>
            <span>{message.createdAt}</span>
          </>
        ) : (
          <>
            <span className="flex h-5 w-5 items-center justify-center rounded-md bg-accent text-accent-contrast">
              <Icon name="logo" size={12} />
            </span>
            <span>KryomMind</span>
            {message.isDemo ? <Badge variant="warning">Demo</Badge> : null}
            <span aria-hidden="true">·</span>
            <span>{message.createdAt}</span>
          </>
        )}
      </div>

      <div
        className={
          isUser
            ? "whitespace-pre-wrap rounded-2xl rounded-tr-md bg-accent px-4 py-3 text-sm leading-relaxed text-accent-contrast"
            : "rounded-2xl rounded-tl-md border border-border bg-surface px-4 py-3"
        }
      >
        {isUser ? (
          message.content
        ) : isStreaming && !message.content ? (
          <span className="flex items-center gap-2 text-xs text-muted">
            <LoadingDots />
            Searching your sources…
          </span>
        ) : (
          <>
            <MarkdownMessage content={message.content} />
            {isStreaming ? (
              <span className="ml-0.5 inline-block h-4 w-1 animate-pulse rounded-full bg-accent align-text-bottom" />
            ) : null}
          </>
        )}
      </div>

      {!isUser && !isStreaming ? (
        message.verified ? (
          <span
            className="mt-1.5 inline-flex items-center gap-1 text-[10px] text-success"
            title={message.verificationNote ?? undefined}
          >
            <Icon name="checkCircle" size={11} />
            Verified
          </span>
        ) : (
          <p className="mt-1.5 text-[10px] text-subtle">
            Extractive answer - LLM se verify nahi hua
          </p>
        )
      ) : null}

      {message.citations?.length ? (
        <div
          aria-label="Citations"
          className="mt-1.5 flex flex-wrap items-center gap-0.5"
        >
          {message.citations.map((citation, index) => (
            <button
              key={citation.id}
              className="rounded px-1 text-[10px] font-medium text-accent transition-colors hover:bg-accent-soft"
              onClick={() => onCitationClick?.(citation, index)}
              title={`Open source ${index + 1}`}
              type="button"
            >
              [{index + 1}]
            </button>
          ))}
        </div>
      ) : null}

      {!isStreaming ? (
        <div className="mt-1.5 flex flex-wrap items-center gap-1">
          {isUser ? (
            onEdit ? (
              <Button
                className="h-7 px-2 text-[10px]"
                onClick={() => onEdit(message.content)}
                size="sm"
                variant="ghost"
              >
                <Icon name="edit" size={12} />
                Edit prompt
              </Button>
            ) : null
          ) : (
            <>
              <Button
                className="h-7 px-2 text-[10px]"
                onClick={copyMessage}
                size="sm"
                variant="ghost"
              >
                <Icon name={copied ? "check" : "copy"} size={12} />
                {copied ? "Copied" : "Copy"}
              </Button>
              {isLastAssistant && onRegenerate ? (
                <Button
                  className="h-7 px-2 text-[10px]"
                  onClick={onRegenerate}
                  size="sm"
                  variant="ghost"
                >
                  <Icon name="refresh" size={12} />
                  Regenerate
                </Button>
              ) : null}
              <Button
                className="h-7 px-2 text-[10px]"
                disabled
                size="sm"
                title="Sharing is not connected yet"
                variant="ghost"
              >
                <Icon name="share" size={12} />
                Share
              </Button>
              <Button
                className="h-7 px-2 text-[10px]"
                disabled
                size="sm"
                title="Export is not connected yet"
                variant="ghost"
              >
                <Icon name="download" size={12} />
                Export
              </Button>
            </>
          )}
        </div>
      ) : null}

      {followUps.length > 0 && !isStreaming ? (
        <div className="mt-2 flex flex-wrap gap-1.5">
          {followUps.map((followUp) => (
            <button
              key={followUp}
              className="rounded-full border border-border bg-surface px-2.5 py-1 text-[10px] text-muted transition-colors hover:bg-surface-subtle hover:text-foreground"
              onClick={() => onFollowUp?.(followUp)}
              type="button"
            >
              {followUp}
            </button>
          ))}
        </div>
      ) : null}
    </article>
  );
}
