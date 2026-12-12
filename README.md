# family-tasks

A simple, generic task tracker (PWA). A **project** contains **tasks**, and each task can contain **subtasks**
(up to 3 levels). Every task shows its progress as a percentage, and so does the project.
It is not tied to one use case: packing for a trip, cleaning, planning an event, a shopping list, and so on.

Status: v0.1, local-only (data lives in the browser's `localStorage`). Shared family spaces with Firebase are next.

## Getting started

```
npm install
npm run dev       # start the dev server
npm test          # run the unit tests
npm run build     # type-check and build to dist/ (includes the service worker)
npm run preview   # serve the production build
```

## How it works

- Data is a flat list of nodes: `{ id, parentId, title, done, order }`. A node without a `parentId` is a project.
- Maximum depth is the project plus 3 levels. It is controlled by `MAX_DEPTH` in `src/tree.ts`.
- Progress = completed leaves / all leaves under the node. The UI shows both the percentage and the `done/total` count.
- Only leaves are stored as done or not done. A task with subtasks is derived from them.
- Checking a task with subtasks marks every descendant as done. If everything is already done, it resets them all.
  A partly completed task is shown with a mixed (indeterminate) checkbox.
- Adding a subtask to a finished task reopens it.
- Deleting removes the whole branch after a confirmation dialog that says how many items will be deleted.
  There is no recycle bin.
- Everyone can edit everything (no permissions yet).

## Project structure

| Path | Purpose |
|---|---|
| `src/tree.ts` | Pure tree logic (progress, toggle, add, rename, delete). No React, no storage. |
| `src/tree.test.ts` | Unit tests for the tree logic |
| `src/store.ts` | React hook that persists the nodes to `localStorage` |
| `src/App.tsx` | Screens: projects list and project tree |
| `src/components.tsx` | Shared UI: checkbox, progress ring and bar, add form, confirm dialog |
| `src/styles.css` | Styles (RTL-friendly, uses logical properties, supports dark mode) |
| `vite.config.ts` | Vite, Vitest and PWA manifest configuration |
| `CLAUDE.md` | Guidance for Claude: language rules, architecture, product decisions, roadmap |

## Conventions

- **Everything is in English**: code, identifiers, comments, commit messages, tests, documentation and this README.
- **The only exception is text shown to the user, which is in Hebrew**: labels, buttons, placeholders, dialogs,
  accessibility labels, the page title and the PWA name. Do not write Hebrew anywhere else (no Hebrew comments).
- The UI is right-to-left. Use logical CSS properties (`margin-inline-start`, `inset-inline`) rather than left and right.
- Keep the core model minimal. New fields must be optional and hidden until needed.
- Keep business logic in `src/tree.ts` as pure functions with tests. Components should only render and call actions.

## Roadmap

1. Firebase (Firestore) sync with a shared "space" for a family, joined through an invite link.
2. Offline support (Firestore persistence).
3. Optional extras, in this order: duplicate a project (acts as a template), assignee, due date, notes.
