# KryomRAG Design System

## Direction

KryomRAG is a premium research workspace for scientists, developers, and
enterprise knowledge teams. The visual language is warm-neutral, restrained,
and technical. Interaction patterns should feel familiar to desktop research
tools without copying their visual identity.

## Design principles

1. **Evidence first.** Citations, provenance, and source state are visible
   parts of the interface, not decoration.
2. **Quiet confidence.** Use spacing, typography, and a small accent palette
   instead of dense chrome.
3. **Honest placeholders.** Clearly label demo or unconnected behavior.
4. **Accessible by default.** Semantic elements, visible focus states, keyboard
   operation, and sufficient contrast.
5. **Portable tokens.** The same decisions should translate to Electron and
   React Native.

## Foundations

### Color

Semantic CSS variables live in `packages/design-tokens/src/tokens.css`:

- canvas, surface, surface-subtle, surface-elevated
- foreground, muted, subtle
- border, border-strong
- accent, accent-soft, accent-contrast
- danger, warning, success, info
- overlay and focus

Light and dark themes are selected through `data-theme` on the document root,
with a `dark` class kept in sync for Tailwind variants.

### Typography

- Sans: Inter or the platform UI stack.
- Mono: JetBrains Mono or the platform monospace stack.
- Headings use tight tracking; body copy uses relaxed leading for research
  reading.

### Spacing and shape

- Four-pixel spacing rhythm.
- Compact 8–12px radii for controls; 16–22px radii for panels and dialogs.
- Subtle borders carry structure; shadows are reserved for elevated surfaces.

## Components

Shared primitives:

- Button, icon button
- Input, textarea
- Badge
- Card
- Panel
- Navigation item
- Dropdown
- Dialog, drawer
- Loading spinner, skeleton, dots
- Empty state
- Icon set

## Accessibility

- Native `button`, `summary`, `details`, `dialog`, and form elements are used
  where possible.
- Icon-only controls require accessible labels.
- Dialogs and drawers use native modal behavior for focus handling and Escape.
- Focus-visible rings use the shared focus token.
- Color is not the only signal for status; labels and text accompany state.

## Responsive behavior

The desktop three-panel composition collapses into drawers and a mobile bottom
navigation. Panels are not merely scaled down; they change presentation and
access pattern.
