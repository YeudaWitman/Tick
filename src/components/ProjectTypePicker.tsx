import { useTranslation } from 'react-i18next'
import { CartIcon, DropIcon } from '../icons'
import type { ProjectType } from '../shopping'

/** Chooses between a general project and a shopping list. */
export const ProjectTypePicker = ({
  type,
  hint,
  shoppingAllowed = true,
  onChange,
}: {
  type: ProjectType | undefined
  hint?: string
  shoppingAllowed?: boolean
  onChange: (type: ProjectType | undefined) => void
}) => {
  const { t } = useTranslation()
  return (
    <div className="field" role="group" aria-label={t('shopping.typeLabel')}>
      <span aria-hidden="true">{t('shopping.typeLabel')}</span>
      <div className="types">
        <button type="button" className="type type-general" aria-pressed={!type} onClick={() => onChange(undefined)}>
          <DropIcon />
          {t('shopping.general')}
        </button>
        <button type="button" className="type type-shopping" aria-pressed={type === 'shopping'} disabled={!shoppingAllowed} onClick={() => onChange('shopping')}>
          <CartIcon />
          {t('shopping.shopping')}
        </button>
      </div>
      {hint && <span>{hint}</span>}
    </div>
  )
}
