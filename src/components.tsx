import { useEffect, useRef, useState, type FormEvent } from 'react'
import { useTranslation } from 'react-i18next'
import type { Check, Progress } from './tree'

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

export function Ring({ pct, size = 52 }: { pct: number; size?: number }) {
  const r = (size - 8) / 2
  const c = 2 * Math.PI * r
  return (
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="ring" aria-hidden="true">
      <circle cx={size / 2} cy={size / 2} r={r} className="ring-bg" />
      <circle
        cx={size / 2}
        cy={size / 2}
        r={r}
        className="ring-fg"
        strokeDasharray={c}
        strokeDashoffset={c * (1 - pct / 100)}
        transform={`rotate(-90 ${size / 2} ${size / 2})`}
      />
      <text x="50%" y="50%" dominantBaseline="central" textAnchor="middle" className="ring-text">
        {pct}%
      </text>
    </svg>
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
