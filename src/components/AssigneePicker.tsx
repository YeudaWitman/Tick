import { useEffect, useState, type FormEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { useAvatars } from '../hooks/useAvatars'
import { ASSIGNEE_NAME_MAX_LENGTH, type Assignee } from '../tree'
import { AvatarBadge } from './AvatarBadge'

/** Chooses who is doing a task: a family member, a name used before, or a new name. */
export const AssigneePicker = ({
  current,
  people,
  onPick,
  onCancel,
}: {
  current: Assignee | undefined
  people: Assignee[]
  onPick: (assignee: Assignee | null) => void
  onCancel: () => void
}) => {
  const { t } = useTranslation()
  const avatarOf = useAvatars(people)
  const [name, setName] = useState('')
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onCancel()
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onCancel])

  const submit = (e: FormEvent) => {
    e.preventDefault()
    const clean = name.trim()
    if (!clean) return
    // Typing the name of someone already in the list picks that person.
    onPick(people.find((p) => p.name === clean) ?? { name: clean })
  }
  const isCurrent = (p: Assignee) => (p.uid ? p.uid === current?.uid : !current?.uid && p.name === current?.name)

  return (
    <div className="overlay" onClick={onCancel}>
      <div className="dialog" role="dialog" aria-modal="true" aria-label={t('assignee.title')} onClick={(e) => e.stopPropagation()}>
        <h2>{t('assignee.title')}</h2>
        {people.length > 0 && (
          <ul className="people">
            {people.map((p) => (
              <li key={p.uid ?? `name:${p.name}`}>
                <button type="button" className="btn person" aria-pressed={isCurrent(p)} onClick={() => onPick(p)}>
                  <AvatarBadge avatar={avatarOf(p)} />
                  {p.name}
                </button>
              </li>
            ))}
          </ul>
        )}
        <form className="add-form" onSubmit={submit}>
          <input
            value={name}
            maxLength={ASSIGNEE_NAME_MAX_LENGTH}
            placeholder={t('assignee.newPlaceholder')}
            aria-label={t('assignee.newPlaceholder')}
            onChange={(e) => setName(e.target.value)}
          />
          <button type="submit" className="btn btn-primary" disabled={!name.trim()}>
            {t('common.add')}
          </button>
        </form>
        <div className="dialog-actions">
          {current && (
            <button type="button" className="btn btn-danger-ghost" onClick={() => onPick(null)}>
              {t('assignee.remove')}
            </button>
          )}
          <button type="button" className="btn" onClick={onCancel}>
            {t('common.cancel')}
          </button>
        </div>
      </div>
    </div>
  )
}
