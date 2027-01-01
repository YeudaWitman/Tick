import { useEffect, useState, type FormEvent } from 'react'
import { useTranslation } from 'react-i18next'
import type { ProjectLook } from '../projectLook'
import { SHOPPING_LOOK, soundsLikeShopping, type ProjectType } from '../shopping'
import type { Starter } from '../starters'
import { ProjectLookPicker } from './ProjectLookPicker'
import { ProjectTypePicker } from './ProjectTypePicker'
import { StarterTiles } from './StarterTiles'

/** Bottom sheet that creates a project. Only the name is needed; the type follows the name, and the color and icon have defaults. */
export const NewProject = ({
  order,
  onCreate,
  onStarter,
  onCancel,
}: {
  /** The place the new project will get, which decides its automatic color. */
  order: number
  onCreate: (title: string, look: ProjectLook, type: ProjectType | undefined) => void
  /** Someone would rather start from a ready-made project. */
  onStarter: (starter: Starter) => void
  onCancel: () => void
}) => {
  const { t } = useTranslation()
  const [name, setName] = useState('')
  const [pickedType, setPickedType] = useState<{ type: ProjectType | undefined } | null>(null)
  const guessed = !pickedType && soundsLikeShopping(name)
  const type = pickedType ? pickedType.type : guessed ? 'shopping' : undefined
  const [pickedLook, setLook] = useState<ProjectLook | null>(null)
  const look = pickedLook ?? (type === 'shopping' ? SHOPPING_LOOK : {})
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onCancel()
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onCancel])

  const submit = (e: FormEvent) => {
    e.preventDefault()
    if (name.trim()) onCreate(name, look, type)
  }

  return (
    <div className="overlay sheet-overlay" onClick={onCancel}>
      <form className="dialog sheet" role="dialog" aria-modal="true" aria-label={t('projects.newTitle')} onClick={(e) => e.stopPropagation()} onSubmit={submit}>
        <h2>{t('projects.newTitle')}</h2>
        <label className="field">
          <span>{t('project.nameLabel')}</span>
          <input autoFocus value={name} maxLength={200} placeholder={t('projects.newPlaceholder')} onChange={(e) => setName(e.target.value)} />
        </label>
        {!name.trim() && (
          <div className="field">
            <span aria-hidden="true">{t('starters.title')}</span>
            <StarterTiles row onPick={onStarter} />
          </div>
        )}
        <ProjectTypePicker type={type} hint={guessed ? t('shopping.typeGuessed') : undefined} onChange={(next) => setPickedType({ type: next })} />
        <ProjectLookPicker title={name} order={order} look={look} onChange={setLook} />
        <div className="dialog-actions">
          <button type="submit" className="btn btn-primary" disabled={!name.trim()}>
            {t('projects.create')}
          </button>
          <button type="button" className="btn" onClick={onCancel}>
            {t('common.cancel')}
          </button>
        </div>
      </form>
    </div>
  )
}
