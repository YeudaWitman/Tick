import { useState } from 'react'

export type TaskView = 'all' | 'mine'

const storageKey = (uid: string) => `family-tasks:view:${uid}`

const read = (uid: string): TaskView => {
  try {
    return localStorage.getItem(storageKey(uid)) === 'mine' ? 'mine' : 'all'
  } catch {
    return 'all' // storage can be blocked
  }
}

/** Which tasks the projects screen shows. Each person's last choice is remembered on this device. */
export const useTaskView = (uid: string | undefined): [TaskView, (view: TaskView) => void] => {
  const [view, setView] = useState<TaskView>(() => (uid ? read(uid) : 'all'))
  const choose = (next: TaskView) => {
    setView(next)
    if (!uid) return
    try {
      localStorage.setItem(storageKey(uid), next)
    } catch {
      /* not remembered, but the switch still works */
    }
  }
  return [view, choose]
}
