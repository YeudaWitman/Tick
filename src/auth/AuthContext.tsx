import {
  GoogleAuthProvider,
  deleteUser,
  isSignInWithEmailLink,
  linkWithPopup,
  onAuthStateChanged,
  reauthenticateWithPopup,
  sendSignInLinkToEmail,
  signInAnonymously,
  signInWithEmailLink,
  signInWithPopup,
  signOut as firebaseSignOut,
  type User,
} from 'firebase/auth'
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import { getFirebase } from '../firebase/app'
import { clearEmailForSignIn, getEmailForSignIn, setEmailForSignIn } from './pending'

export interface AuthUser {
  uid: string
  displayName: string | null
  email: string | null
  isAnonymous: boolean
}

export type AuthState = { status: 'loading' } | { status: 'signedOut' } | { status: 'signedIn'; user: AuthUser }

// Firebase refuses to delete an account when the last sign-in is more than 5 minutes ago. Stay below
// that, because the person's data is deleted first.
const RECENT_SIGN_IN_MS = 3 * 60 * 1000

/** Error code for an email-link account that has to sign in again before it can be deleted. */
export const SIGN_IN_AGAIN = 'app/sign-in-again'

/** Makes sure the account can be deleted, before anything is. Must be called straight from a click: it may open a popup. */
const confirmIdentity = async (user: User) => {
  if (user.isAnonymous) return
  if (Date.now() - Date.parse(user.metadata.lastSignInTime ?? '') < RECENT_SIGN_IN_MS) return
  if (!user.providerData.some((p) => p.providerId === GoogleAuthProvider.PROVIDER_ID)) throw { code: SIGN_IN_AGAIN }
  await reauthenticateWithPopup(user, new GoogleAuthProvider())
}

export interface AuthApi {
  state: AuthState
  /** True when the page was opened from an email sign-in link but the email is not known on this device. */
  emailLinkPending: boolean
  /** Set when an email sign-in link could not be used (expired, already used, ...). */
  emailLinkError: string | null
  signInWithGoogle: () => Promise<void>
  sendEmailLink: (email: string) => Promise<void>
  completeEmailLink: (email: string) => Promise<void>
  continueAsGuest: () => Promise<void>
  /** Turns a guest session into a Google account, keeping its data. */
  upgradeGuestWithGoogle: () => Promise<void>
  signOut: () => Promise<void>
  /** Deletes the person's data with `removeData`, and then the account itself. Failures end up in `deleteError`. */
  deleteAccount: (removeData: () => Promise<void>) => Promise<void>
  deleteError: string | null
}

const AuthContext = createContext<AuthApi | null>(null)

/** Returns the auth API, or null when Firebase is not configured (local-only mode). */
export const useAuth = () => useContext(AuthContext)

const toAuthUser = (user: User): AuthUser => ({
  uid: user.uid,
  displayName: user.displayName,
  email: user.email,
  isAnonymous: user.isAnonymous,
})

/** Removes the one-time sign-in parameters from the address bar but keeps the #/route. */
const cleanUrl = () => {
  history.replaceState(null, '', location.pathname + location.hash)
}

export const AuthProvider = ({ children }: { children: ReactNode }) => {
  const { auth } = getFirebase()
  const [state, setState] = useState<AuthState>({ status: 'loading' })
  const [emailLinkPending, setEmailLinkPending] = useState(false)
  const [deleteError, setDeleteError] = useState<string | null>(null)
  const [emailLinkError, setEmailLinkError] = useState<string | null>(null)

  useEffect(
    () => onAuthStateChanged(auth, (user) => setState(user ? { status: 'signedIn', user: toAuthUser(user) } : { status: 'signedOut' })),
    [auth],
  )

  // Finish an email-link sign-in when the page was opened from the link in the email.
  useEffect(() => {
    if (!isSignInWithEmailLink(auth, location.href)) return
    const email = getEmailForSignIn()
    if (!email) {
      setEmailLinkPending(true)
      return
    }
    const link = location.href
    signInWithEmailLink(auth, email, link)
      .then(() => clearEmailForSignIn())
      .catch((e: { code?: string }) => setEmailLinkError(e.code ?? 'unknown'))
      .finally(cleanUrl)
  }, [auth])

  const completeEmailLink = useCallback(
    async (email: string) => {
      await signInWithEmailLink(auth, email.trim(), location.href)
      clearEmailForSignIn()
      setEmailLinkPending(false)
      cleanUrl()
    },
    [auth],
  )

  const api = useMemo<AuthApi>(
    () => ({
      state,
      emailLinkPending,
      emailLinkError,
      signInWithGoogle: async () => {
        await signInWithPopup(auth, new GoogleAuthProvider())
      },
      sendEmailLink: async (email) => {
        const clean = email.trim()
        await sendSignInLinkToEmail(auth, clean, { url: location.origin + location.pathname, handleCodeInApp: true })
        setEmailForSignIn(clean)
      },
      completeEmailLink,
      continueAsGuest: async () => {
        await signInAnonymously(auth)
      },
      upgradeGuestWithGoogle: async () => {
        if (!auth.currentUser) return
        const linked = await linkWithPopup(auth.currentUser, new GoogleAuthProvider())
        // Linking keeps the same uid and does not fire onAuthStateChanged, so refresh the state by hand.
        setState({ status: 'signedIn', user: toAuthUser(linked.user) })
      },
      signOut: async () => {
        await firebaseSignOut(auth)
      },
      deleteError,
      deleteAccount: async (removeData) => {
        const user = auth.currentUser
        if (!user) return
        setDeleteError(null)
        try {
          await confirmIdentity(user)
          // Leave the app before its data disappears. The error is kept here because the screen is gone by then.
          setState({ status: 'loading' })
          await removeData()
          await deleteUser(user).catch((e) => {
            // An old guest session cannot sign in again. Its data is gone, so signing out is enough.
            if (user.isAnonymous) return firebaseSignOut(auth)
            throw e
          })
        } catch (e) {
          setDeleteError((e as { code?: string }).code ?? 'unknown')
          setState({ status: 'signedIn', user: toAuthUser(user) })
        }
      },
    }),
    [auth, state, emailLinkPending, emailLinkError, deleteError, completeEmailLink],
  )

  return <AuthContext.Provider value={api}>{children}</AuthContext.Provider>
}
