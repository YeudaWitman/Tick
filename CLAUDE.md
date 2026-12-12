# CLAUDE.md

Guidance for Claude when working in this repository. See `README.md` for the full overview.

## What this is

A simple, generic task tracker (PWA) for families. A project contains tasks, tasks contain subtasks, and every node
shows its completion percentage. It must stay generic: do not add features that only fit one use case (packing,
cleaning, shopping and so on).

## Language rules (important)

- Everything is in English: code, identifiers, comments, tests, commit messages, docs and the README.
- User-facing text (labels, buttons, placeholders, dialogs, accessibility labels, the page title) lives only in the
  translation files in `src/i18n/locales/`. Never hard-code it in components: use `t('some.key')`. Keys are
  type-checked against `en.ts`, which is the source of truth for keys.
- Hebrew is allowed only in `src/i18n/locales/he.ts` (and the PWA name in `vite.config.ts`, which cannot follow the
  app language). Never write Hebrew in comments, tests or anywhere else. The person you are talking to may write in
  English or Hebrew; that does not change the language of the project.
- The UI supports right-to-left and left-to-right. Use logical CSS properties (`margin-inline-start`,
  `inset-inline`), not left or right, and use the icons in `src/icons.tsx` for arrows.
- Adding a language means: a new `locales/<code>.ts` with all keys and the plural forms that language needs, then
  `SUPPORTED_LANGUAGES` in `src/i18n/language.ts` and the resource in `src/i18n/index.ts`. `npm test` checks the keys,
  the interpolation variables and the plural forms.

## Commands

```
npm install
npm run dev        # dev server
npm test           # unit tests (Vitest)
npm run typecheck  # tsc --noEmit
npm run build      # typecheck + production build
```

Before saying a change is done, run `npm test` and `npm run build`.

## Architecture

- `src/tree.ts`: pure tree logic. No React, no storage, no side effects. All business rules live here.
- `src/tree.test.ts`: unit tests. Every change to tree logic needs a test.
- `src/store.ts`: React hook that holds the nodes and persists them (currently `localStorage`).
- `src/App.tsx`, `src/components.tsx`, `src/Menu.tsx`, `src/SettingsScreen.tsx`: UI only. Components render state and
  call store actions; they contain no business rules.
- `src/route.ts`: pure hash-route parsing and building (`#/`, `#/p/<id>`, `#/settings`). Add new screens there first.
- `src/i18n/`: `language.ts` has the pure detection logic (saved choice, then browser language, then English);
  `index.ts` initialises i18next and keeps `<html lang>`, `<html dir>` and the page title in sync.
- Data is a flat list of nodes: `{ id, parentId, title, done, order }`. A node without a `parentId` is a project.

## Product decisions (do not change without asking)

- Depth: project plus 3 levels. The limit is the `MAX_DEPTH` constant in `src/tree.ts`.
- Progress = completed leaves / all leaves under the node. Not an average of averages. The UI shows the percentage
  and the `done/total` count.
- Only leaves hold a real `done` value. A node with children is derived from its descendants.
- Checking a node with children marks all descendants done. If everything is already done, it resets all of them.
  A partly completed node uses a mixed (indeterminate) checkbox.
- Adding a subtask to a finished task reopens it. A parent that loses its last child becomes a not-done leaf.
- Deleting removes the whole branch. A confirmation dialog states how many items will go. No recycle bin.
- Everyone in a space can edit everything. No roles or permissions in the first version.
- Keep the core model minimal. New fields must be optional and hidden until needed.
- Planned extras, in order: duplicate project (acts as a template), assignee, due date, notes.
  Not planned: quantities, recurrence, special list types, "send to another list".
- The app is used by parents and kids: large tap targets, little text, no passwords for kids (later).
- The menu (side drawer) holds app-level navigation: Sign in (disabled until accounts exist), My projects, Settings.
  The settings page is a list of independent sections; the language is the first one.
- Language: Hebrew and English. The saved choice wins, then the browser language, then English as the fallback.
  The choice is stored on the device for now; when accounts exist it should move to the user's profile.

## Roadmap and data plan

1. Firebase (Firestore) sync with a shared "space" for a family, joined through an invite link.
2. Offline support through Firestore persistence.
3. Possibly offered to other families later, so keep all data under a space from the start:

```
spaces/{spaceId}
  members/{userId}
  nodes/{nodeId}      # same flat node shape as today
```

- Compute progress on the client. Trees are small, so do not store counters.
- Keep the storage layer behind a small interface so `localStorage` and Firestore can be swapped without touching
  the UI or `tree.ts`.

## Working style

- Prefer small, focused changes. Do not refactor unrelated code.
- Do not add dependencies without a clear reason.
- Keep accessibility in mind: real buttons, `aria-*` labels, visible focus, keyboard support.
- Commit messages are in English, imperative mood, for example `Add confirm dialog for branch delete`.
