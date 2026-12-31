import { useCallback, useState, type FormEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { useAuth } from '../auth/AuthContext'
import { useErrorText } from '../auth/SignInScreen'
import type { AvatarId } from '../avatars'
import { AvatarBadge } from '../components/AvatarBadge'
import { AvatarPicker } from '../components/AvatarPicker'
import { Confirm } from '../components/Confirm'
import { LeaveDialog } from '../components/LeaveDialog'
import { inviteLink } from '../data/invite'
import {
  DISPLAY_NAME_MAX_LENGTH,
  convertToFamilySpace,
  createInvite,
  removeMember,
  setDisplayName,
  setMemberAvatar,
  type Member,
} from '../data/spaces'
import { useAvatars } from '../hooks/useAvatars'
import { useLeaving } from '../hooks/useLeaving'
import { useSession } from '../session'

/** Who is signed in, with sign-out and account deletion. Also shown while someone has no space yet. Only in cloud mode. */
export const AccountSection = () => {
  const { t } = useTranslation()
  const auth = useAuth()
  const leaving = useLeaving()
  const errorText = useErrorText()
  const [error, setError] = useState<string | null>(null)
  const [confirming, setConfirming] = useState(false)
  const cancel = useCallback(() => setConfirming(false), [])

  if (auth?.state.status !== 'signedIn') return null
  const { user } = auth.state
  const guest = user.isAnonymous
  const shownError = error ?? (auth.deleteError && errorText(auth.deleteError))

  const upgrade = async () => {
    setError(null)
    try {
      await auth.upgradeGuestWithGoogle()
    } catch (e) {
      setError(errorText((e as { code?: string }).code))
    }
  }

  const deleteBody = () => {
    if (!leaving) return t('account.deleteBody')
    return leaving.kind === 'deleteSpace'
      ? t('account.deleteBodyWithSpace', { space: leaving.spaceName })
      : t('account.deleteBodyMember', { space: leaving.spaceName })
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
            {/* Nobody can come back to a guest account, so signing out deletes it. */}
            <button type="button" className="btn btn-danger-ghost" onClick={() => setConfirming(true)}>
              {t('account.signOut')}
            </button>
          </div>
        </>
      ) : (
        <>
          <p className="muted">{t('account.signedInAs', { name: user.email ?? user.displayName ?? '' })}</p>
          <div className="actions">
            <button type="button" className="btn" onClick={() => auth.signOut()}>
              {t('account.signOut')}
            </button>
            <button type="button" className="btn btn-danger-ghost" onClick={() => setConfirming(true)}>
              {t('account.delete')}
            </button>
          </div>
        </>
      )}
      {shownError && <p className="error" role="alert">{shownError}</p>}

      {confirming && (
        <LeaveDialog
          title={guest ? t('account.leaveGuestTitle') : t('account.deleteTitle')}
          body={guest ? t('account.leaveGuestBody') : deleteBody()}
          confirmLabel={guest ? t('account.leave') : t('account.delete')}
          successors={leaving?.successors ?? []}
          onConfirm={(newOwnerUid) => {
            setConfirming(false)
            setError(null)
            void auth.deleteAccount(async () => leaving?.leave(newOwnerUid))
          }}
          onCancel={cancel}
        />
      )}
    </section>
  )
}

/** Lets a member change the name the others see. Only in cloud mode. */
export const NameSection = () => {
  const { t } = useTranslation()
  const session = useSession()
  const [draft, setDraft] = useState<string | null>(null) // null = nothing typed: show the saved name
  const [saved, setSaved] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const me = session?.members.find((m) => m.uid === session.user.uid)
  if (!session || !me) return null
  const value = draft ?? me.displayName
  const name = value.trim()
  const canSave = name !== '' && name !== me.displayName

  const save = async (e: FormEvent) => {
    e.preventDefault()
    if (!canSave) return
    setError(null)
    setSaved(false)
    setDraft(null) // the new name shows right away, also when offline
    try {
      await setDisplayName(session.db, { spaceId: session.space.id, uid: me.uid, displayName: name })
      setSaved(true)
    } catch {
      setDraft((typed) => typed ?? name)
      setError(t('auth.errors.generic'))
    }
  }

  return (
    <section className="setting">
      <h2>{t('name.title')}</h2>
      <p className="muted small" id="name-hint">{t('name.hint')}</p>
      <form className="name-form" onSubmit={save}>
        <input
          value={value}
          maxLength={DISPLAY_NAME_MAX_LENGTH}
          autoComplete="nickname"
          aria-label={t('name.title')}
          aria-describedby="name-hint"
          onChange={(e) => {
            setDraft(e.target.value)
            setSaved(false)
          }}
        />
        <button type="submit" className="btn btn-primary" disabled={!canSave}>
          {t('common.save')}
        </button>
      </form>
      <p className="muted small name-status" role="status">{saved && t('name.saved')}</p>
      {error && <p className="error" role="alert">{error}</p>}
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
  const leaving = useLeaving()
  const [leavingOpen, setLeavingOpen] = useState(false)
  const closeLeaving = useCallback(() => setLeavingOpen(false), [])
  const [removing, setRemoving] = useState<Member | null>(null)
  const closeRemoving = useCallback(() => setRemoving(null), [])
  const [memberError, setMemberError] = useState<string | null>(null)
  const [link, setLink] = useState<string | null>(null)
  const [copied, setCopied] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [newName, setNewName] = useState<string>(t('onboarding.defaultSpaceName'))

  if (!session || !leaving) return null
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

  const isOwner = space.ownerUid === user.uid
  // A guest's demo space goes away with the guest session, so there is nothing to leave.
  const canLeave = !(user.isAnonymous && space.kind === 'demo')

  const changeMembers = async (action: () => Promise<void>) => {
    setMemberError(null)
    try {
      await action()
    } catch {
      setMemberError(t('auth.errors.generic'))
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
            {isOwner && m.uid !== user.uid && (
              <button type="button" className="btn btn-danger-ghost" aria-label={t('space.removeLabel', { name: m.displayName })} onClick={() => setRemoving(m)}>
                {t('space.remove')}
              </button>
            )}
          </li>
        ))}
      </ul>
      {memberError && <p className="error" role="alert">{memberError}</p>}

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

      {canLeave && (
        <div className="actions leave">
          <button type="button" className="btn btn-danger-ghost" onClick={() => setLeavingOpen(true)}>
            {t('leave.action')}
          </button>
        </div>
      )}

      {leavingOpen && (
        <LeaveDialog
          title={t('leave.title', { space: space.name })}
          body={leaving.kind === 'deleteSpace' ? t('leave.bodyAlone') : t('leave.body')}
          confirmLabel={leaving.kind === 'deleteSpace' ? t('leave.confirmAlone') : t('leave.action')}
          successors={leaving.successors}
          onConfirm={(newOwnerUid) => {
            setLeavingOpen(false)
            void changeMembers(() => leaving.leave(newOwnerUid))
          }}
          onCancel={closeLeaving}
        />
      )}

      {removing && (
        <Confirm
          title={t('space.removeTitle', { name: removing.displayName })}
          body={t('space.removeBody')}
          confirmLabel={t('space.remove')}
          onConfirm={() => {
            setRemoving(null)
            setLink(null) // it may be the invite that is about to be switched off
            void changeMembers(() => removeMember(db, { spaceId: space.id, uid: removing.uid }))
          }}
          onCancel={closeRemoving}
        />
      )}
    </section>
  )
}
