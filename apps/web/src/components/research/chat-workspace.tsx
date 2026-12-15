"use client";

import { useState } from "react";

import { WorkspaceShell } from "@/components/app-shell/workspace-shell";
import { ResearchWorkspace } from "@/components/research/research-workspace";
import { SourcesPanel } from "@/components/sources/sources-panel";
import type { ChatCitation, Source } from "@/lib/types";

function citationToSource(citation: ChatCitation, index: number): Source {
  return {
    id: citation.id,
    citation: index + 1,
    title: citation.source_name,
    domain: "Uploaded source",
    kind: "Document",
    page: citation.page_no,
    section: "Retrieved passage",
    relevance: 1,
    snippet: citation.passage,
    excerpt: citation.passage,
    metadata: [`Page ${citation.page_no}`],
    provenance: [
      { label: "Source", value: citation.source_name },
      { label: "Chunk ID", value: citation.id },
    ],
    isDemo: false,
  };
}

export function ChatWorkspace() {
  const [rightPanelOpen, setRightPanelOpen] = useState(false);
  const [selectedSource, setSelectedSource] = useState<Source | null>(null);

  function handleCitationClick(citation: ChatCitation, index: number) {
    setSelectedSource(citationToSource(citation, index));
    setRightPanelOpen(true);
  }

  return (
    <WorkspaceShell
      onRightPanelOpenChange={setRightPanelOpen}
      rightPanel={
        <SourcesPanel
          onClose={() => setRightPanelOpen(false)}
          selectedSource={selectedSource}
        />
      }
      rightPanelOpen={rightPanelOpen}
      rightPanelTitle="Source"
    >
      <ResearchWorkspace onCitationClick={handleCitationClick} />
    </WorkspaceShell>
  );
}
