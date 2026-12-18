import { useEffect, useRef, useState, type FormEvent } from 'react'
import { useTranslation } from 'react-i18next'

export const AddForm = ({
  placeholder,
  onAdd,
  autoFocus = false,
  onCancel,
}: {
  placeholder: string
  onAdd: (title: string) => void
  autoFocus?: boolean
  onCancel?: () => void
}) => {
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
