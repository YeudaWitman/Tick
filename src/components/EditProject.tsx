import { useEffect, useState, type FormEvent } from 'react'
import { useTranslation } from 'react-i18next'
import type { ProjectLook } from '../projectLook'
import { NOTE_MAX_LENGTH, isValidDueDate } from '../tree'
import { ProjectLookPicker } from './ProjectLookPicker'

/** Edits a project's name, description, due date, color and icon. New project settings (type) belong here later. */
export const EditProject = ({
  title,
  description,
  dueDate,
  order,
  look: savedLook,
  onSave,
  onCancel,
}: {
  title: string
  description: string
  dueDate: string | undefined
  order: number
  look: ProjectLook
  onSave: (title: string, description: string, dueDate: string | null, look: ProjectLook) => void
  onCancel: () => void
}) => {
  const { t } = useTranslation()
  const [name, setName] = useState(title)
  const [text, setText] = useState(description)
  const [due, setDue] = useState(dueDate ?? '')
  const [look, setLook] = useState(savedLook)
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onCancel()
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onCancel])

  const submit = (e: FormEvent) => {
    e.preventDefault()
    if (name.trim()) onSave(name, text, isValidDueDate(due) ? due : null, look)
  }

  return (
    <div className="overlay" onClick={onCancel}>
      <form className="dialog" role="dialog" aria-modal="true" aria-label={t('project.editTitle')} onClick={(e) => e.stopPropagation()} onSubmit={submit}>
        <h2>{t('project.editTitle')}</h2>
        <label className="field">
          <span>{t('project.nameLabel')}</span>
          <input autoFocus value={name} maxLength={200} onChange={(e) => setName(e.target.value)} />
        </label>
        <label className="field">
          <span>{t('project.descriptionLabel')}</span>
          <textarea
            rows={3}
            maxLength={NOTE_MAX_LENGTH}
            value={text}
            placeholder={t('project.descriptionPlaceholder')}
            onChange={(e) => setText(e.target.value)}
          />
        </label>
        <div className="field">
          <label htmlFor="project-due">{t('dueDate.label')}</label>
          <div className="date-row">
            <input id="project-due" type="date" dir="ltr" value={due} onChange={(e) => setDue(e.target.value)} />
            {due && (
              <button type="button" className="btn btn-danger-ghost" onClick={() => setDue('')}>
                {t('dueDate.remove')}
              </button>
            )}
          </div>
        </div>
        <ProjectLookPicker title={name} order={order} look={look} onChange={setLook} />
        <div className="dialog-actions">
          <button type="submit" className="btn btn-primary" disabled={!name.trim()}>
            {t('common.save')}
          </button>
          <button type="button" className="btn" onClick={onCancel}>
            {t('common.cancel')}
          </button>
        </div>
      </form>
    </div>
  )
}
