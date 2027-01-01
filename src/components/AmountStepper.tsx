import type { InputHTMLAttributes } from 'react'
import { useTranslation } from 'react-i18next'
import { stepAmount } from '../tree'

/** An amount with minus and plus buttons beside it. Typing a number works too. */
export const AmountStepper = ({
  value,
  optional = false,
  onChange,
  ...input
}: {
  value: string
  /** Going below the smallest amount leaves the field empty. Without it, minus stops there. */
  optional?: boolean
  onChange: (value: string) => void
} & Omit<InputHTMLAttributes<HTMLInputElement>, 'value' | 'onChange'>) => {
  const { t } = useTranslation()
  const less = stepAmount(value, -1)
  return (
    <div className="stepper">
      <button type="button" className="btn-icon" onClick={() => (less || optional) && onChange(less)} aria-label={t('quantity.decrease')}>
        −
      </button>
      <input {...input} inputMode="decimal" dir="ltr" value={value} aria-label={t('quantity.amountLabel')} onChange={(e) => onChange(e.target.value)} onFocus={(e) => e.currentTarget.select()} />
      <button type="button" className="btn-icon" onClick={() => onChange(stepAmount(value, 1))} aria-label={t('quantity.increase')}>
        +
      </button>
    </div>
  )
}
