// Hebrew translation. This is the only place (besides the PWA manifest) where Hebrew text is allowed.
// Plural categories for Hebrew are one / two / other.
import type { TranslationTree } from '../types'

export const he: TranslationTree = {
  app: { name: 'משימות' },
  language: { name: 'עברית' },
  common: {
    add: 'הוסף',
    close: 'סגור',
    cancel: 'ביטול',
    delete: 'מחק',
  },
  menu: {
    open: 'פתח תפריט',
    close: 'סגור תפריט',
    title: 'תפריט',
    projects: 'הפרויקטים שלי',
    settings: 'הגדרות',
    signIn: 'התחברות',
    comingSoon: 'בקרוב',
  },
  settings: {
    title: 'הגדרות',
    back: 'חזרה',
    language: {
      title: 'שפה',
      description: 'בחר את שפת האפליקציה.',
    },
  },
  projects: {
    title: 'הפרויקטים שלי',
    empty: 'עוד אין פרויקטים.',
    emptyHint: 'פרויקט הוא כל דבר שרוצים לסיים: טיול, ניקיון, ארוחת שבת…',
    new: '+ פרויקט חדש',
    newPlaceholder: 'שם הפרויקט',
    noTasks: 'אין משימות עדיין',
    completedCount: '{{done}} מתוך {{total}} הושלמו',
  },
  project: {
    back: 'חזרה לפרויקטים',
    delete: 'מחק פרויקט',
    percentDone: '{{pct}}% הושלמו',
    newTaskPlaceholder: 'משימה חדשה',
  },
  task: {
    addSubtask: '+ תת-משימה',
    rename: 'שנה שם',
    nameLabel: 'שם המשימה',
    moreActions: 'עוד פעולות',
    collapse: 'סגור',
    expand: 'פתח',
    newSubtaskPlaceholder: 'תת-משימה חדשה',
    maxDepth: 'הגעת לעומק המקסימלי ({{levels}} רמות)',
  },
  progress: {
    doneOfTotal: '{{done}} מתוך {{total}}',
  },
  confirm: {
    deleteProjectTitle: 'למחוק את הפרויקט?',
    deleteTaskTitle: 'למחוק את המשימה?',
    bodyAlone: 'הפריט "{{title}}" יימחק לצמיתות. אי אפשר לשחזר.',
    bodyWithChildren_one: 'הפריט "{{title}}" ועוד פריט אחד שמתחתיו יימחקו לצמיתות. אי אפשר לשחזר.',
    bodyWithChildren_two: 'הפריט "{{title}}" ועוד שני פריטים שמתחתיו יימחקו לצמיתות. אי אפשר לשחזר.',
    bodyWithChildren_other: 'הפריט "{{title}}" ועוד {{count}} פריטים שמתחתיו יימחקו לצמיתות. אי אפשר לשחזר.',
  },
}
