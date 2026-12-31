import type { Firestore } from 'firebase/firestore'
import { useEffect, useMemo, useState, type FormEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { writeNodes } from '../data/firestoreRepository'
import { parseInviteInput } from '../data/invite'
import { localNodesToImport, markLocalNodesImported } from '../data/localRepository'
import { DISPLAY_NAME_MAX_LENGTH, InviteError, createSpace, getInvite, joinSpace, type InviteInfo } from '../data/spaces'
import { AccountSection } from '../screens/SettingsSections'
import { TopBarColor } from '../components/TopBarColor'
import { LanguagePicker } from '../components/LanguagePicker'
import type { AuthUser } from './AuthContext'
import { clearDemoIntent, clearGuidePending, clearPendingJoinCode, setGuidePending } from './pending'

/** First screen for someone with no space yet: create a family space, or join one with an invite. */
export const OnboardingScreen = ({
  db,
  user,
  joinCode,
  removed,
}: {
  db: Firestore
  user: AuthUser
  joinCode: string | null
  /** True when the person just lost their space because its owner removed them. */
  removed: boolean
}) => {
  const { t } = useTranslation()
  const [displayName, setDisplayName] = useState(user.displayName ?? '')
  const [spaceName, setSpaceName] = useState<string>(t('onboarding.defaultSpaceName'))
  const [inviteInput, setInviteInput] = useState(joinCode ?? '')
  const [invite, setInvite] = useState<InviteInfo | null | undefined>(undefined) // undefined = not looked up yet
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const localNodes = useMemo(() => localNodesToImport(), [])
  const localProjects = localNodes.filter((n) => n.parentId === null).length
  const [importLocal, setImportLocal] = useState(localProjects > 0)

  const code = parseInviteInput(inviteInput)

  // Show which space the invite leads to, when there is one.
  useEffect(() => {
    let cancelled = false
    setInvite(undefined)
    if (!code) return
    getInvite(db, code)
      .then((info) => !cancelled && setInvite(info))
      .catch(() => !cancelled && setInvite(null))
    return () => {
      cancelled = true
    }
  }, [db, code])

  const finish = () => {
    clearPendingJoinCode()
    clearDemoIntent()
  }

  const run = async (action: () => Promise<void>) => {
    setBusy(true)
    setError(null)
    setGuidePending() // before the space exists: the app can open as soon as it does
    try {
      await action()
      finish()
    } catch (e) {
      clearGuidePending()
      setError(e instanceof InviteError ? t('onboarding.invalidInvite') : t('auth.errors.generic'))
      setBusy(false)
    }
  }

  const create = (e: FormEvent) => {
    e.preventDefault()
    void run(async () => {
      const spaceId = await createSpace(db, { uid: user.uid, name: spaceName.trim(), displayName: displayName.trim(), kind: 'family' })
      if (importLocal && localNodes.length > 0) {
        await writeNodes(db, spaceId, localNodes)
        markLocalNodesImported()
      }
    })
  }

  const join = (e: FormEvent) => {
    e.preventDefault()
    if (!code) return
    void run(() => joinSpace(db, { uid: user.uid, displayName: displayName.trim(), code }))
  }

  const nameOk = displayName.trim().length > 0
  const hasInvite = Boolean(joinCode)

  const joinSection = (
    <section className="setting">
      <h2>{t('onboarding.joinTitle')}</h2>
      <form className="stack" onSubmit={join}>
        <label className="field">
          <span>{t('onboarding.joinCode')}</span>
          <input value={inviteInput} onChange={(e) => setInviteInput(e.target.value)} dir="ltr" autoCapitalize="off" autoCorrect="off" />
        </label>
        {invite && <p className="notice">{t('onboarding.joiningTo', { name: invite.spaceName })}</p>}
        {code && invite === null && <p className="error" role="alert">{t('onboarding.invalidInvite')}</p>}
        <button type="submit" className="btn btn-primary" disabled={busy || !nameOk || !invite}>
          {t('onboarding.join')}
        </button>
      </form>
    </section>
  )

  const createSection = (
    <section className="setting">
      <h2>{t('onboarding.createTitle')}</h2>
      <form className="stack" onSubmit={create}>
        <label className="field">
          <span>{t('onboarding.spaceName')}</span>
          <input value={spaceName} onChange={(e) => setSpaceName(e.target.value)} maxLength={60} required />
        </label>
        {localProjects > 0 && (
          <label className="check">
            <input type="checkbox" checked={importLocal} onChange={(e) => setImportLocal(e.target.checked)} />
            <span>{t('onboarding.importLocal', { count: localProjects })}</span>
          </label>
        )}
        <button type="submit" className="btn btn-primary" disabled={busy || !nameOk || !spaceName.trim()}>
          {t('onboarding.create')}
        </button>
      </form>
    </section>
  )

  return (
    <main className="auth">
      <TopBarColor color="bg" />
      <h1>{t('onboarding.title')}</h1>

      {removed && <p className="notice" role="status">{t('onboarding.removed')}</p>}

      <label className="field">
        <span>{t('onboarding.yourName')}</span>
        <input value={displayName} onChange={(e) => setDisplayName(e.target.value)} maxLength={DISPLAY_NAME_MAX_LENGTH} autoFocus={hasInvite} />
      </label>

      {error && <p className="error" role="alert">{error}</p>}

      {hasInvite ? (
        <>
          {joinSection}
          {createSection}
        </>
      ) : (
        <>
          {createSection}
          {joinSection}
        </>
      )}

      <AccountSection />

      <section className="auth-language">
        <LanguagePicker />
      </section>
    </main>
  )
}
