import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type FormEvent, type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { ASSIGNEE_NAME_MAX_LENGTH, NOTE_MAX_LENGTH, type Assignee, type Check, type Progress } from './tree'

export function Checkbox({ state, onClick, label }: { state: Check; onClick: () => void; label: string }) {
  return (
    <button
      type="button"
      className={`cb cb-${state}`}
      role="checkbox"
      aria-checked={state === 'all' ? true : state === 'partial' ? 'mixed' : false}
      aria-label={label}
      onClick={onClick}
    >
      {state === 'all' && (
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path d="M5 12.5l4.5 4.5L19 7.5" />
        </svg>
      )}
      {state === 'partial' && (
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path d="M6 12h12" />
        </svg>
      )}
    </button>
  )
}

/** Percent + "done/total", so the number is never a mystery. */
export function ProgressLabel({ p }: { p: Progress }) {
  const { t } = useTranslation()
  if (p.total === 0) return null
  const counts = t('progress.doneOfTotal', { done: p.done, total: p.total })
  return (
    <span className="progress-label" title={counts}>
      <b>{p.pct}%</b>{' '}
      <span className="muted">
        {p.done}/{p.total}
      </span>
    </span>
  )
}

/** Small square that fills with water, used on the projects list. */
export function Tank({ pct }: { pct: number }) {
  return (
    <span className="tank" style={{ '--p': `${pct}%` } as CSSProperties} aria-hidden="true">
      <b>{pct}%</b>
    </span>
  )
}

// The water surface is a clip-path polygon, so the same text can be drawn twice:
// dark above the water and white inside it, at any percentage and header height.
function waterClip(pct: number) {
  const level = 100 - pct
  const amplitude = pct === 0 || pct === 100 ? 0 : 10
  const offset = pct === 0 ? 2 : pct === 100 ? -2 : 0
  const steps = 24
  const surface = Array.from({ length: steps + 1 }, (_, i) => {
    const wave = Math.sin((i / steps) * Math.PI * 4) * amplitude
    return `${(i * 100) / steps}% calc(${level + offset}% + ${wave.toFixed(1)}px)`
  })
  return `polygon(${surface.join(', ')}, 100% 110%, 0% 110%)`
}

/** Project header that fills with water as the project progresses. */
export function WaterHeader({
  title,
  pct,
  detail,
  start,
  end,
}: {
  title: string
  pct: number
  detail: string
  start: ReactNode
  end: ReactNode
}) {
  const content = (
    <>
      <div className="water-text">
        <span className="water-title">{title}</span>
        <span className="water-detail">{detail}</span>
      </div>
      <span className="water-pct">{pct}%</span>
    </>
  )
  return (
    <header className="water">
      <h1 className="visually-hidden">{title}</h1>
      <div className="water-content">{content}</div>
      <div className="water-fill" style={{ clipPath: waterClip(pct) }} aria-hidden="true">
        <div className="water-content">{content}</div>
      </div>
      <div className="water-actions">
        {start}
        {end}
      </div>
    </header>
  )
}

export function Bar({ pct }: { pct: number }) {
  return (
    <div className="bar" aria-hidden="true">
      <div className="bar-fill" style={{ width: `${pct}%` }} />
    </div>
  )
}

export function AddForm({
  placeholder,
  onAdd,
  autoFocus = false,
  onCancel,
}: {
  placeholder: string
  onAdd: (title: string) => void
  autoFocus?: boolean
  onCancel?: () => void
}) {
  const { t } = useTranslation()
  const [value, setValue] = useState('')
  const ref = useRef<HTMLInputElement>(null)
  useEffect(() => {
    if (autoFocus) ref.current?.focus()
  }, [autoFocus])

  const submit = (e: FormEvent) => {
    e.preventDefault()
    if (!value.trim()) return
    onAdd(value)
    setValue('')
    ref.current?.focus() // stay open: add several items quickly
  }

  return (
    <form className="add-form" onSubmit={submit}>
      <input
        ref={ref}
        value={value}
        placeholder={placeholder}
        aria-label={placeholder}
        onChange={(e) => setValue(e.target.value)}
        onKeyDown={(e) => e.key === 'Escape' && onCancel?.()}
      />
      <button type="submit" className="btn btn-primary" disabled={!value.trim()}>
        {t('common.add')}
      </button>
      {onCancel && (
        <button type="button" className="btn" onClick={onCancel}>
          {t('common.close')}
        </button>
      )}
    </form>
  )
}

/** A note that reads as plain text and is edited in place. Saves when you leave it; Escape discards the edit. */
export function NoteField({ note, onSave }: { note: string; onSave: (note: string) => void }) {
  const { t } = useTranslation()
  const [draft, setDraft] = useState<string | null>(null) // null = not being edited, so show the stored note
  const ref = useRef<HTMLTextAreaElement>(null)
  const value = draft ?? note

  // Grow with the text instead of scrolling.
  useLayoutEffect(() => {
    const el = ref.current
    if (!el) return
    el.style.height = 'auto'
    el.style.height = `${el.scrollHeight}px`
  }, [value])

  const pending = useRef<string | null>(null)
  const edit = (next: string | null) => {
    pending.current = next
    setDraft(next)
  }
  const save = () => {
    const next = pending.current
    edit(null)
    if (next !== null && next !== note) onSave(next)
  }

  // Leaving the screen (for example with the back button) removes the field without a blur event.
  const saveRef = useRef(save)
  useEffect(() => {
    saveRef.current = save
  })
  useEffect(() => () => saveRef.current(), [])

  return (
    <textarea
      ref={ref}
      className="note"
      rows={1}
      maxLength={NOTE_MAX_LENGTH}
      value={value}
      aria-label={t('task.noteLabel')}
      placeholder={t('task.notePlaceholder')}
      onChange={(e) => edit(e.target.value)}
      onBlur={save}
      onKeyDown={(e) => {
        if (e.key !== 'Escape') return
        edit(null)
        e.currentTarget.blur()
      }}
    />
  )
}

/** Edits a project's name and description. New project settings (icon, type) belong here later. */
export function EditProject({
  title,
  description,
  onSave,
  onCancel,
}: {
  title: string
  description: string
  onSave: (title: string, description: string) => void
  onCancel: () => void
}) {
  const { t } = useTranslation()
  const [name, setName] = useState(title)
  const [text, setText] = useState(description)
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onCancel()
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onCancel])

  const submit = (e: FormEvent) => {
    e.preventDefault()
    if (name.trim()) onSave(name, text)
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

/** Chooses who is doing a task: a family member, a name used before, or a new name. */
export function AssigneePicker({
  current,
  people,
  onPick,
  onCancel,
}: {
  current: Assignee | undefined
  people: Assignee[]
  onPick: (assignee: Assignee | null) => void
  onCancel: () => void
}) {
  const { t } = useTranslation()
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

export function Confirm({
  title,
  body,
  confirmLabel,
  onConfirm,
  onCancel,
}: {
  title: string
  body: string
  confirmLabel: string
  onConfirm: () => void
  onCancel: () => void
}) {
  const { t } = useTranslation()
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
        <div className="dialog-actions">
          <button type="button" className="btn" onClick={onCancel} autoFocus>
            {t('common.cancel')}
          </button>
          <button type="button" className="btn btn-danger" onClick={onConfirm}>
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  )
}
