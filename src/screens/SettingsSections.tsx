import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useAuth } from '../auth/AuthContext'
import { useErrorText } from '../auth/SignInScreen'
import type { AvatarId } from '../avatars'
import { AvatarBadge } from '../components/AvatarBadge'
import { AvatarPicker } from '../components/AvatarPicker'
import { Confirm } from '../components/Confirm'
import { inviteLink } from '../data/invite'
import { convertToFamilySpace, createInvite, setMemberAvatar } from '../data/spaces'
import { useAvatars } from '../hooks/useAvatars'
import { useSession } from '../session'

/** Who is signed in, with sign-out, or the way to keep a guest session. Only in cloud mode. */
export const AccountSection = () => {
  const { t } = useTranslation()
  const session = useSession()
  const auth = useAuth()
  const errorText = useErrorText()
  const [error, setError] = useState<string | null>(null)
  const [confirmLeave, setConfirmLeave] = useState(false)

  if (!session || !auth) return null
  const { user } = session
  const guest = user.isAnonymous

  const upgrade = async () => {
    setError(null)
    try {
      await auth.upgradeGuestWithGoogle()
    } catch (e) {
      setError(errorText((e as { code?: string }).code))
    }
  }

  return (
    <section className="setting">
      <h2>{guest ? t('account.guestTitle') : t('account.title')}</h2>
      {guest ? (
        <>
          <p className="muted small">{t('account.guestNote')}</p>
          <div className="actions">
            <button type="button" className="btn btn-primary" onClick={upgrade}>
              {t('account.signInToKeep')}
            </button>
            <button type="button" className="btn btn-danger-ghost" onClick={() => setConfirmLeave(true)}>
              {t('account.signOut')}
            </button>
          </div>
        </>
      ) : (
        <>
          <p className="muted">{t('account.signedInAs', { name: user.displayName ?? user.email ?? '' })}</p>
          <div className="actions">
            <button type="button" className="btn" onClick={() => auth.signOut()}>
              {t('account.signOut')}
            </button>
          </div>
        </>
      )}
      {error && <p className="error" role="alert">{error}</p>}

      {confirmLeave && (
        <Confirm
          title={t('account.leaveGuestTitle')}
          body={t('account.leaveGuestBody')}
          confirmLabel={t('account.leave')}
          onConfirm={() => auth.signOut()}
          onCancel={() => setConfirmLeave(false)}
        />
      )}
    </section>
  )
}

/** Lets a member pick the animal that stands for them. Only in cloud mode. */
export const AvatarSection = () => {
  const { t } = useTranslation()
  const session = useSession()
  const avatarOf = useAvatars()
  const [error, setError] = useState<string | null>(null)

  const me = session?.members.find((m) => m.uid === session.user.uid)
  if (!session || !me) return null
  const { db, space, members } = session
  const taken = new Set(members.filter((m) => m.uid !== me.uid).map((m) => avatarOf({ uid: m.uid, name: m.displayName }).id))

  const pick = async (avatar: AvatarId) => {
    setError(null)
    try {
      await setMemberAvatar(db, { spaceId: space.id, uid: me.uid, avatar })
    } catch {
      setError(t('auth.errors.generic'))
    }
  }

  return (
    <section className="setting">
      <h2>{t('avatar.title')}</h2>
      <p className="muted small">{t('avatar.hint')}</p>
      <AvatarPicker current={avatarOf({ uid: me.uid, name: me.displayName }).id} taken={taken} onPick={pick} />
      {error && <p className="error" role="alert">{error}</p>}
    </section>
  )
}

/** The family space: its members and an invite link. Only in cloud mode. */
export const SpaceSection = () => {
  const { t } = useTranslation()
  const session = useSession()
  const avatarOf = useAvatars()
  const [link, setLink] = useState<string | null>(null)
  const [copied, setCopied] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [newName, setNewName] = useState<string>(t('onboarding.defaultSpaceName'))

  if (!session) return null
  const { space, members, user, db } = session
  const canConvert = space.kind === 'demo' && !user.isAnonymous && space.ownerUid === user.uid

  const convert = async () => {
    setError(null)
    try {
      await convertToFamilySpace(db, space.id, newName.trim())
    } catch {
      setError(t('auth.errors.generic'))
    }
  }

  const makeInvite = async () => {
    setError(null)
    try {
      const code = await createInvite(db, { uid: user.uid, spaceId: space.id, spaceName: space.name })
      setLink(inviteLink(code, location.origin + location.pathname))
      setCopied(false)
    } catch {
      setError(t('auth.errors.generic'))
    }
  }

  const copy = async () => {
    if (!link) return
    try {
      await navigator.clipboard.writeText(link)
      setCopied(true)
    } catch {
      /* clipboard blocked: the link stays selectable in the field */
    }
  }

  const share = () => {
    if (link) void navigator.share({ title: t('space.shareTitle'), url: link }).catch(() => undefined)
  }

  return (
    <section className="setting">
      <h2>{t('space.title')}</h2>
      <p className="space-name">{space.name}</p>

      <h3>{t('space.members')}</h3>
      <ul className="members">
        {members.map((m) => (
          <li key={m.uid}>
            <span className="member-name">
              <AvatarBadge avatar={avatarOf({ uid: m.uid, name: m.displayName })} />
              {m.displayName} {m.uid === user.uid && <span className="muted">{t('space.you')}</span>}
            </span>
            {m.role === 'owner' && <span className="badge">{t('space.owner')}</span>}
          </li>
        ))}
      </ul>

      {canConvert && (
        <>
          <h3>{t('space.convertTitle')}</h3>
          <p className="muted small">{t('space.convertHint')}</p>
          <div className="stack">
            <label className="field">
              <span>{t('space.convertName')}</span>
              <input value={newName} maxLength={60} onChange={(e) => setNewName(e.target.value)} />
            </label>
            <button type="button" className="btn btn-primary" disabled={!newName.trim()} onClick={convert}>
              {t('space.convertAction')}
            </button>
          </div>
          {error && <p className="error" role="alert">{error}</p>}
        </>
      )}

      {space.kind === 'family' && (
        <>
          <h3>{t('space.invite')}</h3>
          <p className="muted small">{t('space.inviteHint')}</p>
          {link ? (
            <div className="stack">
              <input className="link-box" readOnly dir="ltr" value={link} onFocus={(e) => e.currentTarget.select()} aria-label={t('space.invite')} />
              <div className="actions">
                <button type="button" className="btn" onClick={copy}>
                  {copied ? t('space.copied') : t('space.copy')}
                </button>
                {typeof navigator.share === 'function' && (
                  <button type="button" className="btn" onClick={share}>
                    {t('space.share')}
                  </button>
                )}
              </div>
            </div>
          ) : (
            <button type="button" className="btn" onClick={makeInvite}>
              {t('space.createInvite')}
            </button>
          )}
          {error && <p className="error" role="alert">{error}</p>}
        </>
      )}
    </section>
  )
}
