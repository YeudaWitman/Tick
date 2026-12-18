import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { NOTE_MAX_LENGTH } from '../tree'

/** A note that reads as plain text and is edited in place. Saves when you leave it; Escape discards the edit. */
export const NoteField = ({ note, onSave }: { note: string; onSave: (note: string) => void }) => {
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
