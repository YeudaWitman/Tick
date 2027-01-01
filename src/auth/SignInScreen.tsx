import { useEffect, useState, type FormEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { AppName } from '../components/AppName'
import { TopBarColor } from '../components/TopBarColor'
import { WaterScene } from '../components/WaterScene'
import { LegalLinks } from '../components/LegalLinks'
import { LanguagePicker } from '../components/LanguagePicker'
import { recaptchaKey } from '../firebase/config'
import { SUPPORT_EMAIL } from '../support'
import { SIGN_IN_AGAIN, useAuth } from './AuthContext'
import { setDemoIntent, setPendingJoinCode } from './pending'

/** Maps a Firebase error code to a translated message. */
const useErrorText = () => {
  const { t } = useTranslation()
  return (code: string | undefined): string => {
    switch (code) {
      case 'auth/invalid-email':
        return t('auth.errors.invalidEmail')
      case 'auth/popup-closed-by-user':
      case 'auth/cancelled-popup-request':
        return t('auth.errors.popupClosed')
      case 'auth/credential-already-in-use':
        return t('auth.errors.credentialInUse')
      case 'auth/invalid-action-code':
      case 'auth/expired-action-code':
        return t('auth.errors.expiredLink')
      case SIGN_IN_AGAIN:
      case 'auth/requires-recent-login':
        return t('auth.errors.signInAgain')
      default:
        return t('auth.errors.generic')
    }
  }
}

export { useErrorText }

/** Shown to signed-out people: Google, email link, or continue as a guest (the demo, or joining an invite). */
export const SignInScreen = ({ joinCode }: { joinCode: string | null }) => {
  const { t } = useTranslation()
  const auth = useAuth()!
  const errorText = useErrorText()
  const [email, setEmail] = useState('')
  const [sentTo, setSentTo] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  // Remember the invite across the sign-in round trip (an email link may open in another tab).
  useEffect(() => {
    if (joinCode) setPendingJoinCode(joinCode)
  }, [joinCode])

  const run = async (action: () => Promise<void>) => {
    setBusy(true)
    setError(null)
    try {
      await action()
    } catch (e) {
      setError(errorText((e as { code?: string }).code))
    } finally {
      setBusy(false)
    }
  }

  const sendLink = (e: FormEvent) => {
    e.preventDefault()
    void run(async () => {
      await auth.sendEmailLink(email)
      setSentTo(email.trim())
    })
  }

  const confirmEmail = (e: FormEvent) => {
    e.preventDefault()
    void run(() => auth.completeEmailLink(email))
  }

  const guest = () =>
    run(async () => {
      if (!joinCode) setDemoIntent() // "try the demo" creates a sample space; an invite goes to the join screen instead
      await auth.continueAsGuest()
    })

  // Opened from an email link on a device that does not know the email yet.
  if (auth.emailLinkPending) {
    return (
      <main className="auth">
        <TopBarColor color="bg" />
        <h1>{t('auth.emailConfirmTitle')}</h1>
        <p className="muted">{t('auth.emailConfirmHint')}</p>
        <form className="stack" onSubmit={confirmEmail}>
          <label className="field">
            <span>{t('auth.emailLabel')}</span>
            <input type="email" required autoFocus value={email} placeholder={t('auth.emailPlaceholder')} onChange={(e) => setEmail(e.target.value)} />
          </label>
          {error && <p className="error" role="alert">{error}</p>}
          <button type="submit" className="btn btn-primary" disabled={busy || !email.trim()}>
            {t('auth.emailConfirm')}
          </button>
        </form>
      </main>
    )
  }

  return (
    <main className="auth welcome">
      <TopBarColor color="water-empty" />
      <WaterScene level={55}>
        <h1><AppName /></h1>
        <p>{t('auth.subtitle')}</p>
      </WaterScene>

      {joinCode && <p className="notice">{t('auth.inviteBanner')}</p>}
      {auth.emailLinkError && <p className="error" role="alert">{errorText(auth.emailLinkError)}</p>}

      <div className="stack">
        <button type="button" className="btn btn-primary" disabled={busy} onClick={() => run(auth.signInWithGoogle)}>
          {t('auth.google')}
        </button>

        <div className="divider">
          <span>{t('auth.or')}</span>
        </div>

        {sentTo ? (
          <p className="notice" role="status">{t('auth.emailSent', { email: sentTo })}</p>
        ) : (
          <form className="stack" onSubmit={sendLink}>
            <label className="field">
              <span>{t('auth.emailLabel')}</span>
              <input type="email" required value={email} placeholder={t('auth.emailPlaceholder')} onChange={(e) => setEmail(e.target.value)} />
            </label>
            <button type="submit" className="btn" disabled={busy || !email.trim()}>
              {t('auth.emailSend')}
            </button>
          </form>
        )}

        {error && <p className="error" role="alert">{error}</p>}

        <div className="divider">
          <span>{t('auth.or')}</span>
        </div>

        <button type="button" className="btn" disabled={busy} onClick={guest}>
          {joinCode ? t('auth.noAccount') : t('auth.demo')}
        </button>
        {!joinCode && <p className="muted small">{t('auth.demoHint')}</p>}
        <p className="muted small">{t('legal.agree')}</p>
        <LegalLinks />
        {recaptchaKey && <p className="muted small">{t('legal.recaptcha')}</p>}
      </div>

      <section className="auth-language">
        <LanguagePicker />
      </section>

      {SUPPORT_EMAIL && (
        <a className="contact" href={`mailto:${SUPPORT_EMAIL}`}>
          {t('menu.contact')}
        </a>
      )}
    </main>
  )
}
