import { Icon, LoadingDots } from "@kryomrag/ui";

import type { ChatCitation, ChatMessage } from "@/lib/types";

import { MessageBubble } from "./message-bubble";

interface ConversationProps {
  messages: ChatMessage[];
  isLoading?: boolean;
  onEdit?: (content: string) => void;
  onRegenerate?: () => void;
  onFollowUp?: (prompt: string) => void;
  onCitationClick?: (citation: ChatCitation, index: number) => void;
}

export function Conversation({
  messages,
  isLoading = false,
  onEdit,
  onRegenerate,
  onFollowUp,
  onCitationClick,
}: ConversationProps) {
  const lastAssistantId = [...messages]
    .reverse()
    .find((message) => message.role === "assistant")?.id;

  return (
    <div className="space-y-6">
      {messages.map((message) => (
        <MessageBubble
          key={message.id}
          isLastAssistant={message.id === lastAssistantId}
          message={message}
          onCitationClick={onCitationClick}
          onEdit={onEdit}
          onFollowUp={onFollowUp}
          onRegenerate={onRegenerate}
        />
      ))}

      {isLoading ? (
        <div className="flex items-start gap-3 text-xs text-muted">
          <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-accent text-accent-contrast">
            <Icon name="logo" size={14} />
          </span>
          <span className="flex items-center gap-2 rounded-2xl rounded-tl-md border border-border bg-surface px-3 py-2">
            <LoadingDots />
            Searching your sources…
          </span>
        </div>
      ) : null}
    </div>
  );
}
