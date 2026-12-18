import type { Firestore } from 'firebase/firestore'
import { useEffect, useMemo, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { App } from './App'
import { AuthProvider, useAuth, type AuthUser } from './auth/AuthContext'
import { OnboardingScreen } from './auth/OnboardingScreen'
import { clearDemoIntent, getPendingJoinCode, hasDemoIntent } from './auth/pending'
import { SignInScreen } from './auth/SignInScreen'
import { writeNodes, firestoreRepository } from './data/firestoreRepository'
import { localRepository } from './data/localRepository'
import { demoTrees } from './data/demo'
import { buildNodes } from './data/seed'
import { createSpace, subscribeMembers, subscribeProfile, subscribeSpace, type Member, type Profile, type SpaceInfo } from './data/spaces'
import { getFirebase } from './firebase/app'
import { isFirebaseConfigured } from './firebase/config'
import { i18n } from './i18n'
import { SessionContext, type Session } from './session'
import { useRoute } from './hooks/useRoute'

/**
 * Decides what to show:
 *  - no Firebase configured: the app, saving on this device only;
 *  - signed out: sign-in screen;
 *  - signed in without a space: create or join one (or build the demo space);
 *  - signed in with a space: the app, saving to that space in Firestore.
 */
export const Gate = () => {
  if (!isFirebaseConfigured) return <App repo={localRepository} />
  return (
    <AuthProvider>
      <CloudGate />
    </AuthProvider>
  )
}

/** A short technical hint shown under the error, such as a Firestore error code. */
const errorDetail = (e: unknown): string => {
  const code = (e as { code?: string }).code
  return code ?? (e instanceof Error ? e.message : 'unknown')
}

const Splash = () => {
  const { t } = useTranslation()
  return (
    <main className="centered standalone">
      <p className="muted">{t('common.loading')}</p>
    </main>
  )
}

const ErrorScreen = ({ detail }: { detail?: string }) => {
  const { t } = useTranslation()
  const auth = useAuth()!
  return (
    <main className="centered standalone">
      <p className="error" role="alert">{t('errors.loadFailed')}</p>
      {detail && <code dir="ltr" className="muted small">{detail}</code>}
      <button type="button" className="btn" onClick={() => auth.signOut()}>
        {t('account.signOut')}
      </button>
    </main>
  )
}

const CloudGate = () => {
  const auth = useAuth()!
  const [route] = useRoute()
  const joinCode = route.name === 'join' ? route.code : getPendingJoinCode()

  switch (auth.state.status) {
    case 'loading':
      return <Splash />
    case 'signedOut':
      return <SignInScreen joinCode={joinCode} />
    case 'signedIn':
      return <SignedIn user={auth.state.user} joinCode={joinCode} />
  }
}

const SignedIn = ({ user, joinCode }: { user: AuthUser; joinCode: string | null }) => {
  const { db } = getFirebase()
  const [profile, setProfile] = useState<Profile | null | undefined>(undefined) // undefined = still loading
  const [failed, setFailed] = useState<string | null>(null)
  const [demoFailed, setDemoFailed] = useState(false)

  useEffect(() => subscribeProfile(db, user.uid, setProfile, (e) => setFailed(errorDetail(e))), [db, user.uid])

  if (failed) return <ErrorScreen detail={failed} />
  if (profile === undefined) return <Splash />
  if (profile) return <SpaceLoader db={db} user={user} spaceId={profile.spaceId} />
  if (user.isAnonymous && hasDemoIntent() && !demoFailed) return <DemoCreator db={db} user={user} onFailed={() => setDemoFailed(true)} />
  return <OnboardingScreen db={db} user={user} joinCode={joinCode} />
}

/** Creates a private sandbox space with sample projects for someone trying the app as a guest. */
const DemoCreator = ({ db, user, onFailed }: { db: Firestore; user: AuthUser; onFailed: () => void }) => {
  const started = useRef(false)

  useEffect(() => {
    if (started.current) return // StrictMode runs effects twice in development
    started.current = true
    void (async () => {
      const spaceId = await createSpace(db, {
        uid: user.uid,
        name: i18n.t('onboarding.demoSpaceName'),
        displayName: i18n.t('auth.guestName'),
        kind: 'demo',
      })
      await writeNodes(db, spaceId, buildNodes(demoTrees()))
    })()
      .catch(onFailed)
      .finally(clearDemoIntent)
  }, [db, user.uid, onFailed])

  return <Splash />
}

const SpaceLoader = ({ db, user, spaceId }: { db: Firestore; user: AuthUser; spaceId: string }) => {
  const [space, setSpace] = useState<SpaceInfo | null | undefined>(undefined)
  const [members, setMembers] = useState<Member[]>([])
  const [failed, setFailed] = useState<string | null>(null)

  useEffect(() => {
    const stopSpace = subscribeSpace(db, spaceId, setSpace, (e) => setFailed(errorDetail(e)))
    const stopMembers = subscribeMembers(db, spaceId, setMembers, (e) => setFailed(errorDetail(e)))
    return () => {
      stopSpace()
      stopMembers()
    }
  }, [db, spaceId])

  const repo = useMemo(() => firestoreRepository(db, spaceId), [db, spaceId])
  const session = useMemo<Session | null>(() => (space ? { user, space, members, db } : null), [user, space, members, db])

  if (failed || space === null) return <ErrorScreen detail={failed ?? 'space-not-found'} />
  if (!session) return <Splash />
  return (
    <SessionContext.Provider value={session}>
      <App repo={repo} />
    </SessionContext.Provider>
  )
}
