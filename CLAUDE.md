# CLAUDE.md

Guidance for Claude when working in this repository. See `README.md` for the full overview.

## What this is

Tick is a simple, generic task tracker (PWA) for families. A project contains tasks, tasks contain subtasks, and every node
shows its completion percentage. General projects must stay generic: features that only fit one use
case (packing, cleaning, shopping and so on) belong to a project type, and each type needs the owner's approval.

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
npm run emulators  # Firebase Auth + Firestore emulators (needs Java)
npm run test:rules # security rules and cleanup tests, start the emulators themselves (needs Java)
```

Before saying a change is done, run `npm test` and `npm run build`.

## Architecture

- `src/tree.ts`: pure tree logic. No React, no storage, no side effects. All business rules live here.
- `src/tree.test.ts`: unit tests. Every change to tree logic needs a test.
- `src/avatars.ts`: pure avatar logic, with tests. Animal ids are stored in Firestore, so never rename one. Only a member's
  own choice is stored; automatic avatars are computed from the uid or the name.
- `src/projectLook.ts`: pure logic for a project's color and icon, with tests. Their ids are stored in Firestore, so never
  rename one. Only a picked color or icon is stored; the automatic color is computed from the project's `order`.
- `src/components/Guide.tsx`: the first-run guide. A flag in `src/auth/pending.ts`, set when someone creates or joins a space,
  opens it once; people who were already in a space never see it by themselves.
- `src/install.ts` + `src/hooks/useInstall.ts`: installing Tick as an app from the menu, with the browser's install window or with
  written steps (`InstallDialog.tsx`). Browser menus change, so check the steps against current browsers when touching them.
- `src/components/AppName.tsx`: the app name with its "Beta" mark, on the sign-in screen and in the menu. The mark goes away in version 1.
- `src/components/TopBarColor.tsx`: keeps the phone's top bar in the color at the top of the screen. A new screen, or a header in a
  new color, needs it too.
- `src/hooks/useCelebration.ts`: starts the 100% animation from the tap that finishes a project (`finishesProject` in
  `src/tree.ts`), so loading data or someone else's change stays quiet. Every animation needs a reduced-motion variant.
- `src/reorder.ts` + `src/hooks/useDragSort.ts` + `src/components/MoveControls.tsx`: changing the order of tasks among their siblings,
  by dragging or with arrows, in a mode of the project screen. `moveNode` in `src/tree.ts` writes only the moved task, so `order` can be a
  fraction or negative. Projects are not reordered: their automatic color comes from `order`.
- `src/components/ParentPicker.tsx`: "Move into…" in a task's menu. `parentOptions` in `src/tree.ts` decides where a task may go: its own
  project only, within `MAX_DEPTH`. `moveInto` checks again against the latest nodes.
- `src/components/ProjectActions.tsx`: the buttons above a project's tasks. "Start over" (`untickAll` in `src/tree.ts`) changes only `done`; it
  always asks first with a button that has to be held (`StartOverDialog.tsx`, `src/hooks/useHold.ts`), and `tickAgain` undoes it until the screen is left.
- `src/shopping.ts` + `src/products.ts`: pure logic of shopping projects, with tests. Type and department ids are stored in Firestore, so never
  rename one. Products are recognized by the words in `products.*` of every translation file. A node's `department` is stored only when it
  differs from the recognized one, on all items with the same name, which is also how a choice is remembered. A task with subtasks is the project's own department (`headingsOf`), or joins the built-in one its
  title names; `removeNode` drops one that is left empty.
- `src/components/ShoppingList.tsx`, `ProductSheet.tsx`, `CartHeader.tsx`, `CartScene.tsx`: the screen of a shopping project.
- `src/starters.ts` + `StarterTiles.tsx`, `StarterSheet.tsx`: ready-made projects. What is in them is in `starters.lists` of the translation files
  (a task on each line, subtasks after a colon). Nothing marks a project as made from one.
- `src/store.ts`: `useNodes(repo)` holds the nodes and saves changes through a `NodeRepository` (optimistic updates).
- `src/data/`: storage. `repository.ts` is the interface and the diff logic; `localRepository.ts` (localStorage) and
  `firestoreRepository.ts` implement it. `spaces.ts` has spaces, members and invites; `seed.ts`/`demo.ts` build the guest demo.
- `src/data/leaving.ts` + `src/hooks/useLeaving.ts`: leaving a space and deleting an account share one path: leave, hand over
  the ownership, or delete the space with its last member. A space never stays without an owner (enforced in the rules).
- `src/firebase/`: config from `VITE_FIREBASE_*` and the lazy app singleton. With no config the app runs local-only.
- App Check (`src/firebase/app.ts`) is on only when `VITE_RECAPTCHA_KEY` is set. It must start before any other Firebase use.
- `scripts/demoCleanup.ts` + `tests/demoCleanup.test.ts`: the daily removal of unused demo spaces, run by GitHub Actions with admin
  access. The logs are public: print only numbers. A new collection or per-person document must be removed there too.
- `src/auth/`: `AuthContext` (Google, email link, anonymous guest), sign-in and onboarding screens.
- `src/Gate.tsx`: chooses what to show: local mode, sign-in, onboarding (create or join a space), or the app.
- `src/entitlements.ts`: plan limits in one place. Defined but not enforced yet; the paywall stays hidden.
- `firestore.rules` + `tests/firestore.rules.test.ts`: access control. Change rules and tests together.
- `src/App.tsx`, `src/screens/`, `src/components/`, `src/hooks/`: UI only. One component per file, named after it
  (`components/TaskRow.tsx`), imported directly, no barrel files. Components and hooks are arrow functions
  (`export const Tank = (...) => {...}`). Components render state and
  call store actions; they contain no business rules.
- The projects screen has an "All / My tasks" switch (signed-in members only). "My tasks" lists the leaves assigned to
  you, where the closest assignee wins (`assignedTo` in `src/tree.ts`). The choice is a per-device view preference, not a
  permission: everyone can still see and edit everything.
- `src/screens/LegalScreen.tsx` + `src/legal.ts`: the privacy policy and terms, open to everyone (`Gate.tsx` shows them first).
  A change to what is stored, who sees it or which services are used must also update the texts and `LEGAL_UPDATED`.
- `src/route.ts`: pure hash-route parsing and building (`#/`, `#/p/<id>`, `#/settings`, `#/privacy`, `#/terms`). Add new screens there first.
- `src/i18n/`: `language.ts` has the pure detection logic (saved choice, then browser language, then English);
  `index.ts` initialises i18next and keeps `<html lang>`, `<html dir>` and the page title in sync.
- Data is a flat list of nodes: `{ id, parentId, title, done, order }`, plus optional `note`, `assignee` (`{ name, uid? }`,
  no `uid` for people without an account), `quantity` and `unit` (leaves only), `dueDate` (a "YYYY-MM-DD" day, any node,
  no time and no time zone; projects with one are listed first), `color`, `icon` and `type` (projects only), `department` (shopping items only) and creation info (`createdAt`, `createdBy`, `createdByName`, set once and
  never changed). A node without a `parentId` is a project.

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
  Not planned: recurrence, "send to another list".
- Project types: general and shopping (approved 2026-12-31). Shopping shows a task
  with subtasks as a department and only the innermost tasks as products; the tree itself does not change, so switching back restores it. No assignees there. More types later, each with
  its own header art; the list, rows and buttons stay alike.
- The app is used by parents and kids: large tap targets, little text, no passwords for kids (later).
- The menu (side drawer) holds app-level navigation: Sign in (disabled until accounts exist), My projects, Settings.
  The settings page is a list of independent sections; the language is the first one.
- Language: Hebrew and English. The saved choice wins, then the browser language, then English as the fallback.
  The choice is stored on the device for now; when accounts exist it should move to the user's profile.

## Roadmap and data plan

1. Done: Firebase sync with a shared space per family, joined through an invite link, guest demo, offline cache.
2. Possibly offered to other families later, so keep all data under a space from the start:

```
users/{uid}                      { spaceId, displayName }
spaces/{spaceId}                 { name, kind: family|demo, plan, ownerUid }
  members/{uid}                  { displayName, role, inviteCode?, avatar? }
  nodes/{nodeId}                 # same flat node shape as always
invites/{code}                   { spaceId, spaceName, createdBy, expiresAt, active }
```

- `plan` is never client-writable (rules enforce `free` on create and forbid updates).
- Rules cannot enforce tree depth or per-space quotas. Anonymous sign-in can be abused: App Check and the cleanup
  of old demo spaces limit that.

- Compute progress on the client. Trees are small, so do not store counters.
- Keep the storage layer behind a small interface so `localStorage` and Firestore can be swapped without touching
  the UI or `tree.ts`.

## Working style

- Prefer small, focused changes. Do not refactor unrelated code.
- Do not add dependencies without a clear reason.
- Keep accessibility in mind: real buttons, `aria-*` labels, visible focus, keyboard support.
- Bump the app version (`package.json` and `package-lock.json`) for every feature, hotfix or release: middle number for
  a feature, last number for a hotfix. Suggest the new version when starting, and ask before changing it.
- Commit messages are in English, imperative mood, for example `Add confirm dialog for branch delete`.
