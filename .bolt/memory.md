# Project memory

## Product intent & audience

- "Flowboard" — a minimal, Trello-inspired kanban todo app for individuals managing personal task flow.
- Frontend-only: no backend, no authentication; persistence via browser localStorage only (local state + local storage).
- Core features: 3 fixed columns (Todo, Doing, Done), add task, drag & drop within/between columns, delete with confirmation, task count badges, auto-save.
- Task card: title, optional short description, delete button, draggable.

## Brand personality & voice

- Clean, professional, SaaS-dashboard feel; simple and minimal over decorative.
- App named "Flowboard" (established in code/UI).

## Visual design & UX direction

- Neutral slate palette; modern typography; generous spacing.
- Rounded cards, soft shadows, subtle hover lifts on cards and buttons.
- Sticky top navbar with app title.
- Horizontal board layout; columns stack on mobile (responsive).
- Drag & drop via `@dnd-kit/core` with sortable cards only (a redundant plain card variant was removed); dragging card lifts, target column highlights.
- Smooth transitions/animations throughout; Lucide icons for logos/icons.
- Reusable components (TaskCard, AddTaskForm, Column, Navbar) in a clean folder structure.
- Avoid adding extra UI/icon packages beyond what `.bolt/prompt` allows unless necessary.

## Decisions, constraints & rationale

- Stack: Vite + React, TailwindCSS, shadcn/ui.
- `@dnd-kit/core` was installed (deviation from default-only packages) because native HTML5 drag & drop was insufficient for "smooth and modern" DnD requirement — treated as justified necessity.
- Delete uses a confirmation step before removal.
- Production-ready build verified; build passes.

## Open questions & assumptions

- No backend/auth planned; localStorage-only is intentional per user request.
- Single-board, no column reordering or editing of existing tasks yet — may be future asks.
- No data export/import; multi-device sync impossible by design.