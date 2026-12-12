// English is the source of truth for translation keys. Other locales must define the same keys
// (plural variants may differ per language; see locales.test.ts).
export const en = {
  app: { name: 'Tasks' },
  language: { name: 'English' },
  common: {
    add: 'Add',
    close: 'Close',
    cancel: 'Cancel',
    delete: 'Delete',
  },
  menu: {
    open: 'Open menu',
    close: 'Close menu',
    title: 'Menu',
    projects: 'My projects',
    settings: 'Settings',
    signIn: 'Sign in',
    comingSoon: 'Coming soon',
  },
  settings: {
    title: 'Settings',
    back: 'Back',
    language: {
      title: 'Language',
      description: 'Choose the language of the app.',
    },
  },
  projects: {
    title: 'My projects',
    empty: 'No projects yet.',
    emptyHint: 'A project is anything you want to get done: a trip, a clean-up, a family dinner…',
    new: '+ New project',
    newPlaceholder: 'Project name',
    noTasks: 'No tasks yet',
    completedCount: '{{done}} of {{total}} completed',
  },
  project: {
    back: 'Back to projects',
    delete: 'Delete project',
    percentDone: '{{pct}}% completed',
    newTaskPlaceholder: 'New task',
  },
  task: {
    addSubtask: '+ Subtask',
    rename: 'Rename',
    nameLabel: 'Task name',
    moreActions: 'More actions',
    collapse: 'Collapse',
    expand: 'Expand',
    newSubtaskPlaceholder: 'New subtask',
    maxDepth: 'Maximum depth reached ({{levels}} levels)',
  },
  progress: {
    doneOfTotal: '{{done}} of {{total}}',
  },
  confirm: {
    deleteProjectTitle: 'Delete this project?',
    deleteTaskTitle: 'Delete this task?',
    bodyAlone: '"{{title}}" will be permanently deleted. This cannot be undone.',
    bodyWithChildren_one: '"{{title}}" and the {{count}} item under it will be permanently deleted. This cannot be undone.',
    bodyWithChildren_other: '"{{title}}" and the {{count}} items under it will be permanently deleted. This cannot be undone.',
  },
} as const
