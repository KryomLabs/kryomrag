import type { ModeTemplate } from "./types";

export const researchModes: ModeTemplate[] = [
  {
    id: "general",
    label: "General",
    description: "Flexible research across any connected knowledge.",
    icon: "sparkles",
    starterPrompts: [
      "What are the key claims in this material?",
      "Summarize the evidence and open questions.",
      "What should I read first?",
    ],
    controls: [
      {
        id: "source-scope",
        label: "Source scope",
        options: ["All sources", "Selected collections", "Current project"],
        defaultValue: "All sources",
      },
      {
        id: "answer-style",
        label: "Answer style",
        options: ["Balanced", "Concise", "Detailed"],
        defaultValue: "Balanced",
      },
    ],
    tools: [],
  },
  {
    id: "study",
    label: "Study",
    description: "Explain, summarize, quiz, and build flashcards.",
    icon: "graduation",
    starterPrompts: [
      "Explain this topic at an intermediate level.",
      "Summarize these notes into study points.",
      "Create a 10-question quiz from this material.",
      "Turn these concepts into flashcards.",
    ],
    controls: [
      {
        id: "explain-level",
        label: "Explain level",
        options: ["Beginner", "Intermediate", "Advanced"],
        defaultValue: "Intermediate",
      },
      {
        id: "study-output",
        label: "Output",
        options: ["Explain", "Summary", "Quiz", "Flashcards"],
        defaultValue: "Explain",
      },
    ],
    tools: [
      { label: "Explain", description: "Turn dense material into a clear walkthrough." },
      { label: "Summarise", description: "Extract the essential points and definitions." },
      { label: "Quiz", description: "Generate questions with answer notes." },
      { label: "Flashcards", description: "Create prompt-and-answer study cards." },
    ],
  },
  {
    id: "research",
    label: "Research",
    description: "Literature review, paper comparison, and evidence extraction.",
    icon: "microscope",
    starterPrompts: [
      "Draft a literature review from this evidence.",
      "Compare these papers by method and findings.",
      "Extract evidence for and against this claim.",
    ],
    controls: [
      {
        id: "citation-style",
        label: "Citation style",
        options: ["Inline numeric", "Author-year", "Quoted evidence"],
        defaultValue: "Inline numeric",
      },
      {
        id: "evidence-strictness",
        label: "Evidence",
        options: ["Strict", "Balanced", "Exploratory"],
        defaultValue: "Strict",
      },
    ],
    tools: [
      { label: "Literature review", description: "Synthesize themes across a corpus." },
      { label: "Compare papers", description: "Align methods, data, and conclusions." },
      { label: "Evidence extraction", description: "Pull claims with page-level provenance." },
    ],
  },
  {
    id: "business",
    label: "Business",
    description: "Policies, contracts, and operating procedures.",
    icon: "briefcase",
    starterPrompts: [
      "Summarize the obligations in this contract.",
      "Compare these policies and flag conflicts.",
      "Turn this procedure into a checklist.",
    ],
    controls: [
      {
        id: "document-type",
        label: "Document type",
        options: ["Policy", "Contract", "Procedure"],
        defaultValue: "Policy",
      },
      {
        id: "risk-lens",
        label: "Risk lens",
        options: ["Compliance", "Operational", "Legal review"],
        defaultValue: "Compliance",
      },
    ],
    tools: [
      { label: "Policies", description: "Compare rules, exceptions, and owners." },
      { label: "Contracts", description: "Extract obligations, dates, and risk clauses." },
      { label: "Procedures", description: "Convert process documents into checklists." },
    ],
  },
  {
    id: "developer",
    label: "Developer",
    description: "Repository indexing, code search, and API documentation.",
    icon: "code",
    starterPrompts: [
      "Explain this repository's architecture.",
      "Find the code path that handles authentication.",
      "Generate API docs for this module.",
    ],
    controls: [
      {
        id: "repo-scope",
        label: "Repo scope",
        options: ["Current repository", "Selected packages", "Docs only"],
        defaultValue: "Current repository",
      },
      {
        id: "language",
        label: "Language",
        options: ["Auto", "TypeScript", "Python", "SQL", "Go"],
        defaultValue: "Auto",
      },
    ],
    tools: [
      { label: "Repo indexing", description: "Map files, symbols, and ownership." },
      { label: "Code search", description: "Find implementations across the codebase." },
      { label: "API docs", description: "Draft endpoint and module references." },
    ],
  },
  {
    id: "enterprise-admin",
    label: "Enterprise Admin",
    description: "Users, permissions, and audit review placeholders.",
    icon: "users",
    starterPrompts: [
      "Show me users who may need access review.",
      "Explain the current permission model.",
      "Summarize recent audit events.",
    ],
    controls: [
      {
        id: "admin-scope",
        label: "Scope",
        options: ["Current workspace", "All projects", "Selected collections"],
        defaultValue: "Current workspace",
      },
      {
        id: "audit-window",
        label: "Audit window",
        options: ["24 hours", "7 days", "30 days"],
        defaultValue: "7 days",
      },
    ],
    tools: [
      { label: "Users", description: "Members and invitations." },
      { label: "Permissions", description: "Role and resource access." },
      { label: "Audit", description: "Placeholder for an audit log view." },
    ],
  },
];

export const defaultModeId = "general";

export function getMode(modeId: string): ModeTemplate {
  return researchModes.find((mode) => mode.id === modeId) ?? researchModes[0];
}
