import { useId, useState, type FormEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { QUANTITY_UNIT_MAX_LENGTH, parseAmount } from '../tree'
import { AmountStepper } from './AmountStepper'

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

  const submit = (e: FormEvent) => {
    e.preventDefault()
    onSave(parseAmount(amount), unitText)
  }

  return (
    <form className="quantity-editor" onSubmit={submit} onKeyDown={(e) => e.key === 'Escape' && onCancel()}>
      <AmountStepper autoFocus value={amount} onChange={setAmount} />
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
