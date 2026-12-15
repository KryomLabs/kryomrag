import type {
  CollectionSummary,
  ConversationSummary,
  ModelOption,
  ProjectSummary,
  SearchItem,
  Source,
  SuggestedAction,
  Workspace,
} from "./types";

export const demoWorkspaces: Workspace[] = [
  { id: "kryom-labs", name: "Kryom Labs", plan: "Enterprise", initials: "KL" },
  { id: "northstar", name: "Northstar Research", plan: "Team", initials: "NR" },
  { id: "sandbox", name: "Personal Sandbox", plan: "Individual", initials: "PS" },
];

export const recentConversations: ConversationSummary[] = [
  {
    id: "conv-1",
    title: "Transformer efficiency review",
    updatedAt: "12m",
    group: "Today",
  },
  {
    id: "conv-2",
    title: "RLS threat modeling notes",
    updatedAt: "1h",
    group: "Today",
  },
  {
    id: "conv-3",
    title: "Chunking strategy comparison",
    updatedAt: "Yesterday",
    group: "Previous",
  },
  {
    id: "conv-4",
    title: "Evaluation rubric draft",
    updatedAt: "Mon",
    group: "Previous",
  },
];

export const projects: ProjectSummary[] = [
  { id: "project-1", name: "Research", documentCount: 42 },
  { id: "project-2", name: "Engineering", documentCount: 18 },
  { id: "project-3", name: "Business", documentCount: 9 },
];

export const collections: CollectionSummary[] = [
  { id: "collection-1", name: "AI Safety Papers", itemCount: 64 },
  { id: "collection-2", name: "Internal RFCs", itemCount: 23 },
  { id: "collection-3", name: "Customer Research", itemCount: 31 },
];

export const suggestedActions: SuggestedAction[] = [
  {
    id: "compare-methods",
    title: "Compare methods",
    description: "Contrast approaches, assumptions, and reported results.",
    prompt:
      "Compare the main retrieval methods in this workspace and summarize their tradeoffs.",
    icon: "layers",
  },
  {
    id: "map-evidence",
    title: "Map the evidence",
    description: "Group findings into themes with source-level traceability.",
    prompt:
      "Map the evidence in my documents into themes, and note where each theme comes from.",
    icon: "search",
  },
  {
    id: "find-contradictions",
    title: "Find contradictions",
    description: "Surface conflicting claims and missing evidence.",
    prompt:
      "Find contradictions or unsupported claims across the selected sources.",
    icon: "alert",
  },
  {
    id: "draft-review",
    title: "Draft a review",
    description: "Turn collected evidence into a structured literature review.",
    prompt:
      "Draft a concise literature review from the evidence in this project, with placeholders for citations.",
    icon: "document",
  },
];

export const demoSources: Source[] = [
  {
    id: "source-1",
    citation: 1,
    title: "Retrieval quality signals in enterprise search",
    domain: "research.example",
    kind: "PDF",
    page: 12,
    section: "Results · Hybrid ranking",
    relevance: 0.94,
    snippet:
      "Hybrid ranking improved recall for technical queries when lexical and dense candidates were fused before reranking.",
    excerpt:
      "Sample excerpt: Hybrid ranking improved recall for technical queries when lexical and dense candidates were fused before reranking. The authors note that evaluation should separate retrieval quality from answer quality.",
    metadata: ["Demo document", "12 pages", "PDF"],
    provenance: [
      { label: "Document ID", value: "Pending backend connection" },
      { label: "Chunk", value: "Placeholder · chunk 4" },
      { label: "Retrieval score", value: "Not connected" },
    ],
    isDemo: true,
  },
  {
    id: "source-2",
    citation: 2,
    title: "Chunking strategies for long technical documents",
    domain: "docs.example",
    kind: "Web",
    page: 3,
    section: "Chunking · Section-aware splits",
    relevance: 0.87,
    snippet:
      "Section-aware chunking preserved definitions and tables that fixed-window splitting often fragmented.",
    excerpt:
      "Sample excerpt: Section-aware chunking preserved definitions and tables that fixed-window splitting often fragmented. Overlap helped recall but increased duplicate evidence in the context window.",
    metadata: ["Demo source", "Web article", "8 min read"],
    provenance: [
      { label: "URL", value: "https://docs.example/chunking" },
      { label: "Snapshot", value: "Placeholder" },
      { label: "Access check", value: "Not connected" },
    ],
    isDemo: true,
  },
  {
    id: "source-3",
    citation: 3,
    title: "Access control considerations for RAG",
    domain: "security.example",
    kind: "Note",
    page: 2,
    section: "Tenant scoping · Query-time checks",
    relevance: 0.81,
    snippet:
      "Tenant scoping must be enforced at query time as well as retrieval time; cached context needs the same checks.",
    excerpt:
      "Sample excerpt: Tenant scoping must be enforced at query time as well as retrieval time; cached context needs the same checks. The note recommends denying by default when organization context is absent.",
    metadata: ["Demo note", "Security", "Internal"],
    provenance: [
      { label: "Document ID", value: "Pending backend connection" },
      { label: "Classification", value: "Placeholder" },
      { label: "Policy decision", value: "Not connected" },
    ],
    isDemo: true,
  },
];

export const demoModels: ModelOption[] = [
  {
    id: "balanced",
    name: "KryomRAG Balanced",
    description: "Default quality and latency for research tasks.",
    badge: "Default",
  },
  {
    id: "deep",
    name: "KryomRAG Deep",
    description: "More synthesis steps for complex evidence sets.",
  },
  {
    id: "fast",
    name: "KryomRAG Fast",
    description: "Low-latency answers for straightforward lookups.",
  },
];

export const demoSearchItems: SearchItem[] = [
  {
    id: "search-1",
    label: "Start a new research thread",
    hint: "Blank workspace",
    group: "Actions",
    icon: "plus",
  },
  {
    id: "search-2",
    label: "Transformer efficiency review",
    hint: "Recent conversation",
    group: "Recent",
    icon: "message",
  },
  {
    id: "search-3",
    label: "Document Library",
    hint: "Browse indexed documents",
    group: "Navigate",
    icon: "book",
  },
  {
    id: "search-4",
    label: "Retrieval Evaluation",
    hint: "Project · 18 documents",
    group: "Projects",
    icon: "folder",
  },
  {
    id: "search-5",
    label: "Workspace settings",
    hint: "Members, models, and access",
    group: "Navigate",
    icon: "settings",
  },
];
