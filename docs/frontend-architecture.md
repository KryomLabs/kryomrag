# KryomRAG Web Frontend Architecture

## Status

The web application connects to the local FastAPI RAG service for source
upload, source listing, and chat. Authentication, permissions, production APIs,
and durable workspace state are not implemented. UI-only controls remain
labeled in the interface.

## Workspace layout

```text
apps/web/                 Next.js App Router application
packages/ui/              Framework-agnostic React UI primitives
packages/design-tokens/    CSS variables and typed tokens
docs/                     Architecture and design documentation
```

The root `package.json` defines npm workspaces for `apps/web` and `packages/*`.
The web app resolves shared packages through those workspaces and transpiles
the UI package for Next.js.

## Application structure

```text
apps/web/src/
  app/                    Next.js layout and entry page
  components/
    app-shell/            Sidebar, header, mobile navigation, shell state
    research/             Composer, conversation, messages, welcome state
    search/               Local command-palette preview
    sources/              Source cards and evidence panel
    theme/                Theme boot script and theme switcher
  lib/
    demo-data.ts          Clearly labeled local demo content
    types.ts              Shared frontend domain types
```

`WorkspaceShell` is the main client boundary. It owns panel visibility and the
keyboard shortcut for search. The rest of the tree is split into small,
purpose-specific components.

## Shared packages

- `@kryomrag/ui` contains presentational primitives: buttons, inputs, cards,
  badges, panels, navigation items, loading states, empty states, dropdowns,
  dialogs, drawers, and icons.
- `@kryomrag/design-tokens` contains CSS custom properties for the web and a
  typed token object that can be mapped to Electron or React Native values
  later.

## Responsive strategy

- **Desktop (`xl` and above):** sidebar, central research workspace, and
  sources panel are visible together.
- **Laptop/tablet (`lg` to `xl`):** sidebar and workspace are visible; sources
  move into a right drawer.
- **Tablet/mobile below `lg`:** navigation moves into a left drawer and the
  bottom mobile navigation is available below `md`.
- **Mobile:** the workspace remains primary; sources and navigation are
  purpose-built drawers rather than a scaled desktop layout.

## Interaction boundaries

Interactive in this foundation:

- Theme switching with persisted preference.
- Workspace switcher, navigation selection, dropdowns, dialogs, and drawers.
- Local research composer, message rendering, loading state, and a clearly
  labeled demo response.
- Local search filtering over demo actions.
- Expandable source cards.

Placeholders:

- Authentication, profile, organization membership, permissions, document
  retrieval, citations, provenance, and settings persistence.
- Navigation items do not route to backend resources yet.

## Security boundaries

- No fake authentication is connected to production APIs.
- No backend endpoint is invented.
- No retrieval or citation result is presented as real.
- Organization and workspace data shown in the shell is demo content.
- Existing backend, database, RLS, migration, and test code is untouched by the
  web foundation.

## Future platforms

The token layer and UI primitives are intentionally separated from Next.js.
Electron can reuse the web application shell, while React Native can map the
typed color, spacing, radius, and typography tokens to native styles.

## Routes

- `/` — research chat, composer, mode controls, collapsible sources/evidence panel.
- `/library` — document library, upload preview, processing states, search and type filters.
- `/collections` — collection cards, local create dialog, documents inside a collection.
- `/projects` and `/projects/[projectId]` — project list and project detail with chats,
  collections, and documents.
- `/settings` — profile, appearance, workspace, and security placeholders.
- `/onboarding` — five-step first-run preview without the workspace shell.

## Modes

Research modes are templates over the same shell: General, Study, Research,
Business, Developer, and Enterprise Admin. A mode changes starter prompts,
mode-specific controls, and included tool labels. It does not change routing or
create a separate application.

## Mock boundaries

Source upload, source listing, and grounded chat responses use the local RAG
backend configured by `NEXT_PUBLIC_API_URL`. Collections, project links, model
selection, sharing, permissions, authentication, and onboarding persistence
remain local demo or placeholder behavior. The UI includes `// TODO: connect
to ...` comments at remaining integration seams. No frontend code calls a
production API.
