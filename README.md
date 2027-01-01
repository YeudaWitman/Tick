# Tick

A simple, generic task tracker (PWA). A **project** contains **tasks**, and each task can contain **subtasks**
(up to 3 levels). Every task shows its progress as a percentage, and so does the project.
It is not tied to one use case: packing for a trip, cleaning, planning an event, a shopping list, and so on.

Status: v0.2, local-only (data lives in the browser's `localStorage`). It has a menu, a settings page and
translations (Hebrew and English). Shared family spaces with Firebase are next.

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
- "Change order" in a project moves tasks among their siblings, by dragging or with arrows. The order is shared by the whole space.
- "Move into…" in a task's menu puts it, with its subtasks, under another task of the same project, or back at the top level.
- "Start over" in a project unticks all its tasks, for lists that are used again. It asks you to hold a button, and can be undone until you leave the project.
- A project is general or a shopping list. A shopping list puts each product in its department by the product's name
  (in English and Hebrew, from a built-in list), and shows a cart that fills. A department someone chooses is used for every product with that name.
  Any project can switch type: tasks with subtasks show as departments, and switching back shows the same subtasks.
- Ready-made lists (a trip, a birthday, shopping and so on) are offered on the empty projects screen and when adding a project. They are made in the
  app's language, and become ordinary projects.
- Deleting removes the whole branch after a confirmation dialog that says how many items will be deleted.
  There is no recycle bin.
- Everyone can edit everything (no permissions yet).

## Firebase setup

Without configuration the app works on this device only. To share a family space:

1. Create a Firebase project. Enable Authentication (Google, Email/Password with email link, Anonymous) and Firestore
   (production mode, region `me-west1`).
2. Register a web app and copy `.env.example` to `.env.local`, filling in the values.
3. `npx firebase login`, then `npx firebase use --add`, then `npm run deploy:rules`.
4. Add your domain (and `localhost`) under Authentication > Settings > Authorized domains.

## Deploying (Firebase Hosting)

`.firebaserc` points at the `tick-main` project. After `npx firebase login`:

```
npm run deploy       # type-check, build, and publish to Firebase Hosting
npm run deploy:all   # the same, plus the Firestore rules
```

The app is then served from `https://tick-main.web.app` (and `tick-main.firebaseapp.com`), both already authorized
for sign-in. A custom domain is added in the console under Hosting > Add custom domain, and must also be added to
Authentication > Settings > Authorized domains. `sw.js`, `index.html` and the manifest are served with `no-cache` so
updates reach installed apps quickly.

## Protection against abuse (App Check)

App Check lets Firebase accept requests only from the real app. It is off until `VITE_RECAPTCHA_KEY` is set. Turning it on:

1. In the Google Cloud console (project `tick-main`) > Security > Fraud Defense (reCAPTCHA), create a key of type **Web**
   for the domains `tick-main.web.app` and `tick-main.firebaseapp.com`, without a checkbox challenge. Do not add `localhost`.
2. In the Firebase console > Security > App Check > Apps, register the web app with **reCAPTCHA Enterprise** and that key.
   Set the token time to live to 1 day: every renewal counts towards the free 10,000 checks a month.
3. Describe reCAPTCHA in the privacy policy again (what it collects, its cookie). Version 0.9.0 has the text, and it was
   taken out in 0.10.0 because App Check is not active yet.
4. Add the key as the GitHub Actions variable `VITE_RECAPTCHA_KEY` (it is public) and to `.env.local`, and deploy.
5. For localhost: open the dev server, copy the debug token from the browser console, and register it under App Check >
   Apps > Manage debug tokens. Keep this token private.
6. Watch App Check > APIs > Cloud Firestore. When nearly all requests are verified, click **Enforce**. From then on, requests
   without a valid token are refused, including from old tabs and from browsers that block reCAPTCHA. **Unenforce** undoes it.

Creating a guest account is still possible without a token, but it gives no access to the database.

## Cleanup of old demo spaces

`.github/workflows/cleanup-demos.yml` runs once a day. It looks for demo spaces that nobody used for 30 days and in which
everyone is a guest, and deletes them with their guest accounts (`scripts/demoCleanup.ts`). Family spaces, and spaces with
someone who signed in, are never touched. Setup:

1. In the Google Cloud console > IAM > Service accounts, create `demo-cleanup` with the roles **Cloud Datastore User** and
   **Firebase Authentication Admin**, and create a JSON key for it.
2. Add the whole JSON as the GitHub Actions secret `CLEANUP_SERVICE_ACCOUNT`, and delete the downloaded file. This key gives
   access to all data, so never keep it anywhere else.
3. Run the workflow by hand (Actions > Clean up demo spaces > Run workflow). It only reports how many spaces it would delete.
4. When the number makes sense, add the Actions variable `CLEANUP_DELETE` with the value `true`. Remove it to stop deleting.

GitHub switches off scheduled workflows in a public repository after 60 days without activity. It can be enabled again on
the Actions page.

## Automatic deploy (GitHub Actions)

`.github/workflows/ci-deploy.yml` runs on every push and pull request: unit tests, type-check and build, and the
security rules and cleanup tests (with the emulators). A push to `master` that passes is then published to Firebase
(Hosting and Firestore rules). `npm run deploy` stays available for emergencies.

One-time setup:

1. In the Google Cloud console (project `tick-main`) > IAM > Service accounts, create `github-deploy` and give it the
   roles **Firebase Hosting Admin**, **Firebase Rules Admin** and **Cloud Datastore Index Admin** (or the single role
   **Firebase Admin**, simpler but broader). Create a JSON key for it.
2. In the GitHub repository > Settings > Secrets and variables > Actions, add the secret `FIREBASE_SERVICE_ACCOUNT`
   with the whole JSON as its value, and delete the downloaded JSON file afterwards.
3. In the same page, under Variables, add the six `VITE_FIREBASE_*` values from `.env.local` (public values).
4. Optional: Settings > Environments > `production` to require an approval before each deploy, and a branch rule on
   `master` that requires the `verify` check.

Local emulators (no real project needed, Java required): `npm run emulators`, then in another terminal
`VITE_USE_EMULATORS=true npm run dev`. Rules tests: `npm run test:rules`.

Sign-in options: Google, a passwordless email link, or "Continue without an account" which creates a private demo space
with sample projects. A guest can later link a Google account and keep the data. Children join through an invite link
(valid for 7 days) created in Settings.

## Welcome and guide

The sign-in screen shows the water and a few of the animals. Someone who creates or joins a space, or tries the demo,
sees a guide of three short steps once. "How Tick works" in the menu opens it again. The contact links (menu and sign-in
screen) use `SUPPORT_EMAIL` in `src/support.ts` and are hidden while it is empty.

## Installing as an app

"Install as app" in the menu opens the browser's own install window where there is one (Chrome, Edge, Samsung Internet and
other Chromium browsers, through `beforeinstallprompt`). Other browsers get short instructions, chosen in `src/install.ts`.
The item is hidden when Tick already runs as an app. The dev server has no app manifest, so to try the install window use
`npm run build` and `npm run preview`.

## Privacy policy and terms

`#/privacy` and `#/terms` show the privacy policy and the terms of use, signed in or not. The sign-in screen and the menu
link to them. The texts are translations (`legal` in `src/i18n/locales/`). When their meaning changes, change every
language and `LEGAL_UPDATED` in `src/legal.ts`. They describe what Tick stores and who can see it, so check them with
every change to the data, the hosting or the services Tick uses.

## Projects list

Every project is a card that fills up with its own color, with its icon, its due date and the avatars of the people
doing something in it. The header shows the progress of all projects together. Color and icon are optional: until someone
picks them (in "New project" or "Edit project"), the color follows from the project's place and the tile shows the first
letter of its name.

## My tasks

Signed-in members can switch the projects screen between "All" and "My tasks". "My tasks" puts every task assigned to
them on one screen, grouped by project. Assigning a task also covers what is under it, unless a subtask is assigned to
someone else. It is a filter only: nothing is hidden from anyone.

## Avatars and animations

Everyone gets a colored animal, shown next to the tasks assigned to them. It is picked automatically and is the same on
every device; signed-in members can choose another one in Settings. People without an account always get the automatic
one. Avatars are animals and not initials, because initials collide (in Hebrew especially) and small children cannot
read them.

Ticking a task has a short animation, and the tap that brings a project to 100% shows confetti and a message. When the
device asks for reduced motion, the message still shows but nothing moves.

## Your name

Signed-in members can change the name others see, in Settings. Tasks assigned to them and "Created by" show the new name
right away. The name is separate from the one on the Google account, which Tick never changes.

## Leaving a space and deleting an account

In Settings, members can leave the space and the owner can remove someone. The tasks stay, with the person's name on them.
An owner who leaves picks a new owner first; the last member to leave deletes the space with everything in it. Removing
someone switches off the invite link they joined with, and invites made by someone who left stop working.

"Delete account" does the same as leaving, and then deletes the sign-in account. Signing out of a guest session deletes
the guest's data and account, because nobody can come back to it.

## Menu, settings and languages

- The menu button on the projects screen opens a side drawer with: Sign in (disabled, coming with accounts),
  My projects and Settings.
- The settings page has the language and, for signed-in members, the name, avatar, account and family space. Add new settings as new sections in
  `src/screens/SettingsScreen.tsx`.
- Supported languages: Hebrew (`he`) and English (`en`). The app picks the saved choice first, then the first
  supported browser language, then falls back to English.
- Switching language also updates `<html lang>`, `<html dir>` (right-to-left or left-to-right) and the page title.
- Screens are routed by the URL hash: `#/` (projects), `#/p/<id>` (a project) and `#/settings`.

### Adding a language

1. Create `src/i18n/locales/<code>.ts` with the same keys as `en.ts`. Add the plural forms the language needs
   (for example `_one`, `_two`, `_other` for Hebrew). Set `language.name` to the language's own name.
2. Add the code to `SUPPORTED_LANGUAGES` in `src/i18n/language.ts` and register the resource in
   `src/i18n/index.ts`.
3. Run `npm test`. The tests check that every language has the same keys, the same interpolation variables and all
   the plural forms its language requires.

## Project structure

| Path | Purpose |
|---|---|
| `src/tree.ts` | Pure tree logic (progress, toggle, add, rename, delete). No React, no storage. |
| `src/tree.test.ts` | Unit tests for the tree logic |
| `src/reorder.ts` | Where a dragged task lands in its list |
| `src/avatars.ts` | Pure avatar logic: the animals, and who gets which one |
| `src/projectLook.ts` | Pure logic for a project's color and icon |
| `src/water.ts` | The shape of the water surface |
| `src/legal.ts` | The date of the legal texts, and how a text is split into paragraphs and lists |
| `src/install.ts` | Which install instructions fit the browser |
| `src/support.ts` | The public contact address |
| `src/store.ts` | `useNodes` hook: holds the nodes, saves through a repository |
| `src/data/` | Repositories (local, Firestore), spaces, invites, demo content |
| `src/firebase/`, `src/auth/` | Firebase setup, sign-in and onboarding screens |
| `src/Gate.tsx` | Picks local mode, sign-in, onboarding or the app |
| `firestore.rules`, `tests/` | Security rules and their tests |
| `src/App.tsx` | App shell: picks the screen from the route |
| `src/screens/` | One file per screen: projects list, project tree, settings |
| `src/hooks/` | Shared hooks (route, people names) |
| `src/route.ts` | Hash routing (pure parse and build functions, with tests) |
| `src/icons.tsx` | Inline icons; arrows mirror automatically in right-to-left layouts |
| `src/i18n/` | i18n setup, language detection (`language.ts`) and translations (`locales/`) |
| `src/components/` | One file per UI component: task row, checkbox, water header, dialogs, menu and so on |
| `src/styles.css` | Styles (RTL-friendly, uses logical properties, supports dark mode) |
| `vite.config.ts` | Vite, Vitest and PWA manifest configuration |
| `CLAUDE.md` | Guidance for Claude: language rules, architecture, product decisions, roadmap |

## Conventions

- **Everything is in English**: code, identifiers, comments, commit messages, tests, documentation and this README.
- **User-facing text lives only in the translation files** (`src/i18n/locales/`). Never hard-code text in
  components: use `t('some.key')`. Keys are type-checked against `en.ts`.
- **Hebrew is allowed only in `src/i18n/locales/he.ts`**, plus the PWA name in `vite.config.ts` (the manifest cannot
  follow the app language). No Hebrew in comments, tests or anywhere else.
- The UI works right-to-left and left-to-right. Use logical CSS properties (`margin-inline-start`, `inset-inline`)
  rather than left and right, and use the icons in `src/icons.tsx` for arrows.
- Every feature, hotfix or release bumps the app version in `package.json` and `package-lock.json`: middle number for a
  feature, last number for a hotfix.
- Keep the core model minimal. New fields must be optional and hidden until needed.
- Keep business logic in `src/tree.ts` as pure functions with tests. Components should only render and call actions.

## Roadmap

1. Done: Firebase sync, shared family space, invite links, guest demo, offline cache.
2. Optional extras, in this order: duplicate a project (acts as a template), assignee, due date, notes.
