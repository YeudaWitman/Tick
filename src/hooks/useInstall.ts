import { useSyncExternalStore } from 'react'

/** Chromium browsers only, and not in the DOM types: the browser is ready to install the app when asked. */
interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<unknown>
}

interface InstallState {
  /** Tick already runs as an installed app, or was installed from this tab. */
  installed: boolean
  /** Opens the browser's own install window. Null when this browser has none, or not now. */
  prompt: (() => void) | null
}

const runsAsApp = () =>
  matchMedia('(display-mode: standalone)').matches || (navigator as { standalone?: boolean }).standalone === true

let state: InstallState = { installed: runsAsApp(), prompt: null }
const listeners = new Set<() => void>()
const update = (next: Partial<InstallState>) => {
  state = { ...state, ...next }
  for (const listener of listeners) listener()
}

// The browser sends this event once, soon after loading, so listen before anyone opens the menu.
window.addEventListener('beforeinstallprompt', (e) => {
  e.preventDefault() // no banner of its own: the menu offers it
  const event = e as BeforeInstallPromptEvent
  update({
    prompt: () => {
      update({ prompt: null }) // an event can be used only once; the browser may send a new one
      event.prompt().catch(() => {})
    },
  })
})
window.addEventListener('appinstalled', () => update({ installed: true, prompt: null }))

const subscribe = (listener: () => void) => {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

/** Whether Tick is installed as an app, and how to install it from a tap. */
export const useInstall = (): InstallState => useSyncExternalStore(subscribe, () => state)
