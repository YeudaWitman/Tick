import { useId, useState, type FormEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { QUANTITY_UNIT_MAX_LENGTH } from '../tree'

/** Parses what was typed. Accepts a decimal comma. Returns null when it is not a positive number. */
const parseAmount = (text: string): number | null => {
  const value = Number(text.trim().replace(',', '.'))
  return Number.isFinite(value) && value > 0 ? value : null
}

/** Edits a task's quantity: a number with plus and minus buttons, and an optional unit with suggestions. */
export const QuantityEditor = ({
  quantity,
  unit,
  units,
  onSave,
  onCancel,
}: {
  quantity: number | undefined
  unit: string | undefined
  /** Units already used in this list, offered as suggestions. */
  units: string[]
  onSave: (quantity: number | null, unit: string) => void
  onCancel: () => void
}) => {
  const { t } = useTranslation()
  const listId = useId()
  const [amount, setAmount] = useState(String(quantity ?? 1))
  const [unitText, setUnitText] = useState(unit ?? '')

  const step = (delta: number) => {
    const next = Math.round(((parseAmount(amount) ?? 0) + delta) * 100) / 100
    if (next > 0) setAmount(String(next))
  }
  const submit = (e: FormEvent) => {
    e.preventDefault()
    onSave(parseAmount(amount), unitText)
  }

  return (
    <form className="quantity-editor" onSubmit={submit} onKeyDown={(e) => e.key === 'Escape' && onCancel()}>
      <div className="stepper">
        <button type="button" className="btn-icon" onClick={() => step(-1)} aria-label={t('quantity.decrease')}>
          −
        </button>
        <input
          autoFocus
          inputMode="decimal"
          dir="ltr"
          value={amount}
          aria-label={t('quantity.amountLabel')}
          onChange={(e) => setAmount(e.target.value)}
          onFocus={(e) => e.currentTarget.select()}
        />
        <button type="button" className="btn-icon" onClick={() => step(1)} aria-label={t('quantity.increase')}>
          +
        </button>
      </div>
      <input
        className="unit"
        list={listId}
        value={unitText}
        maxLength={QUANTITY_UNIT_MAX_LENGTH}
        placeholder={t('quantity.unitPlaceholder')}
        aria-label={t('quantity.unitLabel')}
        onChange={(e) => setUnitText(e.target.value)}
      />
      <datalist id={listId}>
        {units.map((u) => (
          <option key={u} value={u} />
        ))}
      </datalist>
      <div className="actions">
        <button type="submit" className="btn btn-primary">
          {t('quantity.save')}
        </button>
        {quantity !== undefined && (
          <button type="button" className="btn btn-danger-ghost" onClick={() => onSave(null, '')}>
            {t('quantity.remove')}
          </button>
        )}
        <button type="button" className="btn" onClick={onCancel}>
          {t('common.cancel')}
        </button>
      </div>
    </form>
  )
}
