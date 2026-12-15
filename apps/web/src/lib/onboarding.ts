import type { IconName } from "@kryomrag/ui";

export interface OnboardingOption {
  id: string;
  title: string;
  description: string;
  icon: IconName;
  badge?: string;
}

export const onboardingSteps = [
  "Welcome",
  "Workspace",
  "Use case",
  "Sources",
  "First question",
] as const;

export const workspaceTypeOptions: OnboardingOption[] = [
  {
    id: "personal",
    title: "Personal workspace",
    description: "For your own research notes, documents, and drafts.",
    icon: "user",
    badge: "Start simple",
  },
  {
    id: "organization",
    title: "Organisation workspace",
    description:
      "For shared knowledge and team access. You can invite people later.",
    icon: "building",
    badge: "Optional",
  },
];

export const useCaseOptions: OnboardingOption[] = [
  {
    id: "study",
    title: "Study",
    description: "Explain, summarize, quiz, and build flashcards.",
    icon: "graduation",
  },
  {
    id: "research",
    title: "Research",
    description: "Literature review, paper comparison, evidence extraction.",
    icon: "microscope",
  },
  {
    id: "business",
    title: "Business",
    description: "Policies, contracts, and operating procedures.",
    icon: "briefcase",
  },
  {
    id: "development",
    title: "Development",
    description: "Repository indexing, code search, and API docs.",
    icon: "code",
  },
  {
    id: "general",
    title: "General",
    description: "Flexible research across any connected knowledge.",
    icon: "sparkles",
  },
];
