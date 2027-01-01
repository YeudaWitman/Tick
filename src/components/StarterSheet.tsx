import { useEffect, useState, type FormEvent } from 'react'
import { useTranslation } from 'react-i18next'
import type { SeedTree } from '../data/seed'
import { emojiOf } from '../shopping'
import { parseStarter, starterKey, withoutSkipped, type Starter } from '../starters'

/** Bottom sheet that shows what is in a ready-made project. The name can be changed and anything can be left out before it is made. */
export const StarterSheet = ({
  starter,
  onCreate,
  onCancel,
}: {
  starter: Starter
  onCreate: (title: string, tasks: SeedTree[]) => void
  onCancel: () => void
}) => {
  const { t } = useTranslation()
  const [name, setName] = useState<string>(t(`starters.names.${starter.id}`))
  const [skipped, setSkipped] = useState<ReadonlySet<string>>(new Set())
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onCancel()
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onCancel])

  const list = parseStarter(t(`starters.lists.${starter.id}`))
  const tasks = withoutSkipped(list, skipped)
  const ready = name.trim() !== '' && tasks.length > 0
  const submit = (e: FormEvent) => {
    e.preventDefault()
    if (ready) onCreate(name, tasks)
  }
  const flip = (key: string) => {
    const next = new Set(skipped)
    if (!next.delete(key)) next.add(key)
    setSkipped(next)
  }
  const choice = (title: string, key: string) => (
    <label key={key} className="starter-item">
      <input type="checkbox" checked={!skipped.has(key)} onChange={() => flip(key)} />
      <span>
        {starter.type === 'shopping' && <span aria-hidden="true">{emojiOf({ title })} </span>}
        {title}
      </span>
    </label>
  )

  return (
    <div className="overlay sheet-overlay" onClick={onCancel}>
      <form className="dialog sheet" role="dialog" aria-modal="true" aria-label={t('starters.sheetTitle')} onClick={(e) => e.stopPropagation()} onSubmit={submit}>
        <h2>{t('starters.sheetTitle')}</h2>
        <label className="field">
          <span>{t('project.nameLabel')}</span>
          <input value={name} maxLength={200} onChange={(e) => setName(e.target.value)} />
        </label>
        <p>{t('starters.sheetHint')}</p>
        <div className="starter-list">
          {list.map((task, i) =>
            task.children ? (
              <div key={i} role="group" aria-label={task.title} className="starter-group">
                <strong aria-hidden="true">{task.title}</strong>
                <div className="starter-items">{task.children.map((child, j) => choice(child.title, starterKey(i, j)))}</div>
              </div>
            ) : (
              choice(task.title, starterKey(i))
            ),
          )}
        </div>
        <div className="dialog-actions">
          <button type="submit" className="btn btn-primary" disabled={!ready}>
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
