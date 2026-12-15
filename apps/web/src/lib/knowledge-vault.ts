import type { IconName } from "@kryomrag/ui";

import type { VaultSource, VaultSourceType } from "./types";

export const KNOWLEDGE_VAULT_STORAGE_KEY = "kryomind:knowledge-vault";

export const vaultTypeMeta: Record<
  VaultSourceType,
  { icon: IconName; hint: string }
> = {
  PDF: { icon: "document", hint: "Portable document" },
  DOCX: { icon: "document", hint: "Word document" },
  TXT: { icon: "document", hint: "Plain text" },
  Markdown: { icon: "code", hint: "Markdown notes" },
  Notes: { icon: "quote", hint: "Written note" },
  "Video Link": { icon: "play", hint: "Video source" },
  "Website Link": { icon: "globe", hint: "Web page" },
  "Code Repo Link": { icon: "terminal", hint: "Repository" },
};

export const initialVaultSources: VaultSource[] = [
  {
    id: "vault-1",
    name: "Retrieval quality signals.pdf",
    type: "PDF",
    enabled: true,
    detail: "12 pages · research.example",
  },
  {
    id: "vault-2",
    name: "Access control considerations.md",
    type: "Markdown",
    enabled: true,
    detail: "Security notes · internal",
  },
  {
    id: "vault-3",
    name: "KryomRAG documentation",
    type: "Website Link",
    enabled: true,
    detail: "https://docs.example",
  },
  {
    id: "vault-4",
    name: "Tenant isolation RFC.docx",
    type: "DOCX",
    enabled: false,
    detail: "Architecture decision record",
  },
  {
    id: "vault-5",
    name: "Interview transcript.txt",
    type: "TXT",
    enabled: false,
    detail: "Customer research",
  },
  {
    id: "vault-6",
    name: "Research notes - chunking",
    type: "Notes",
    enabled: false,
    detail: "Written note",
  },
  {
    id: "vault-7",
    name: "Vector search talk",
    type: "Video Link",
    enabled: false,
    detail: "https://video.example/watch",
  },
  {
    id: "vault-8",
    name: "kryomrag/api repository",
    type: "Code Repo Link",
    enabled: false,
    detail: "https://git.example/kryomrag/api",
  },
];
