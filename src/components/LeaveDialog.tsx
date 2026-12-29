import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import type { Member } from '../data/spaces'
import { useAvatars } from '../hooks/useAvatars'
import { AvatarBadge } from './AvatarBadge'

/** Confirms leaving a space or deleting an account. An owner also picks who takes over the space. */
export const LeaveDialog = ({
  title,
  body,
  confirmLabel,
  successors,
  onConfirm,
  onCancel,
}: {
  title: string
  body: string
  confirmLabel: string
  successors: Member[]
  onConfirm: (newOwnerUid?: string) => void
  onCancel: () => void
}) => {
  const { t } = useTranslation()
  const avatarOf = useAvatars()
  const [picked, setPicked] = useState<string | undefined>(undefined)
  // The list is live: forget the choice when that person is no longer there.
  const newOwner = successors.find((m) => m.uid === picked)?.uid
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onCancel()
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onCancel])

  return (
    <div className="overlay" onClick={onCancel}>
      <div className="dialog" role="alertdialog" aria-modal="true" aria-label={title} onClick={(e) => e.stopPropagation()}>
        <h2>{title}</h2>
        <p>{body}</p>
        {successors.length > 0 && (
          <fieldset className="successors">
            <legend>{t('leave.newOwner')}</legend>
            <div className="choices">
              {successors.map((m) => (
                <label key={m.uid} className={m.uid === newOwner ? 'choice is-selected' : 'choice'}>
                  <input type="radio" name="new-owner" checked={m.uid === newOwner} onChange={() => setPicked(m.uid)} />
                  <AvatarBadge avatar={avatarOf({ uid: m.uid, name: m.displayName })} />
                  {m.displayName}
                </label>
              ))}
            </div>
          </fieldset>
        )}
        <div className="dialog-actions">
          <button type="button" className="btn" onClick={onCancel} autoFocus>
            {t('common.cancel')}
          </button>
          <button type="button" className="btn btn-danger" disabled={successors.length > 0 && !newOwner} onClick={() => onConfirm(newOwner)}>
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  )
}
