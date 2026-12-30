// Small bits of state that must survive a sign-in redirect or an email-link round trip.
// They live in localStorage because the email link may open in a new tab.

const JOIN_KEY = 'family-tasks:pending-join'
const DEMO_KEY = 'family-tasks:demo-intent'
const GUIDE_KEY = 'family-tasks:show-guide'
const EMAIL_KEY = 'family-tasks:email-for-sign-in'

function read(key: string): string | null {
  try {
    return localStorage.getItem(key)
  } catch {
    return null
  }
}
function write(key: string, value: string | null) {
  try {
    if (value === null) localStorage.removeItem(key)
    else localStorage.setItem(key, value)
  } catch {
    /* storage unavailable */
  }
}

export const getPendingJoinCode = () => read(JOIN_KEY)
export const setPendingJoinCode = (code: string) => write(JOIN_KEY, code)
export const clearPendingJoinCode = () => write(JOIN_KEY, null)

/** Set when someone chose "try the demo", so a demo space is created once they are signed in as a guest. */
export const hasDemoIntent = () => read(DEMO_KEY) === '1'
export const setDemoIntent = () => write(DEMO_KEY, '1')
export const clearDemoIntent = () => write(DEMO_KEY, null)

/** Set when someone creates or joins a space, so the guide opens once when they get in. */
export const isGuidePending = () => read(GUIDE_KEY) === '1'
export const setGuidePending = () => write(GUIDE_KEY, '1')
export const clearGuidePending = () => write(GUIDE_KEY, null)

export const getEmailForSignIn = () => read(EMAIL_KEY)
export const setEmailForSignIn = (email: string) => write(EMAIL_KEY, email)
export const clearEmailForSignIn = () => write(EMAIL_KEY, null)
