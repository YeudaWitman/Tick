import { useState, type FormEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { isValidDueDate, toDateKey } from '../tree'

/** Edits a task's due date with the device's date picker. Saving an empty or invalid date removes it. */
export const DueDateEditor = ({
  dueDate,
  onSave,
  onCancel,
}: {
  dueDate: string | undefined
  onSave: (dueDate: string | null) => void
  onCancel: () => void
}) => {
  const { t } = useTranslation()
  const [value, setValue] = useState(dueDate ?? toDateKey())

  const submit = (e: FormEvent) => {
    e.preventDefault()
    onSave(isValidDueDate(value) ? value : null)
  }

  return (
    <form className="quantity-editor due-editor" onSubmit={submit} onKeyDown={(e) => e.key === 'Escape' && onCancel()}>
      <input
        autoFocus
        type="date"
        dir="ltr"
        value={value}
        aria-label={t('dueDate.label')}
        onChange={(e) => setValue(e.target.value)}
      />
      <div className="actions">
        <button type="submit" className="btn btn-primary">
          {t('dueDate.save')}
        </button>
        {dueDate !== undefined && (
          <button type="button" className="btn btn-danger-ghost" onClick={() => onSave(null)}>
            {t('dueDate.remove')}
          </button>
        )}
        <button type="button" className="btn" onClick={onCancel}>
          {t('common.cancel')}
        </button>
      </div>
    </form>
  )
}
