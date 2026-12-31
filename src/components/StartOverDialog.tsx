import { useEffect, type CSSProperties } from 'react'
import { useTranslation } from 'react-i18next'
import { useHold } from '../hooks/useHold'
import { CartScene, type CartItem } from './CartScene'
import { WaterScene } from './WaterScene'

const HOLD_MS = 1500

/** Asks before a project starts over. Holding the button pours the project's water out, or empties its cart; letting go early
 * fills it again. */
export const StartOverDialog = ({
  title,
  pct,
  count,
  cart,
  onConfirm,
  onCancel,
}: {
  title: string
  pct: number
  /** How many finished tasks will go back to not done. */
  count: number
  /** What is in the cart of a shopping project. It flies out in place of the water. */
  cart?: CartItem[]
  onConfirm: () => void
  onCancel: () => void
}) => {
  const { t } = useTranslation()
  const { holding, holdProps } = useHold(HOLD_MS, onConfirm)
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onCancel()
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onCancel])

  // Enough water to see it go, and enough room above it for the animals.
  const full = Math.min(Math.max(pct, 45), 70)

  return (
    <div className="overlay" onClick={onCancel}>
      <div
        className={holding ? 'dialog start-over is-pouring' : 'dialog start-over'}
        role="alertdialog"
        aria-modal="true"
        aria-label={t('startOver.title')}
        style={{ '--hold': `${HOLD_MS}ms` } as CSSProperties}
        onClick={(e) => e.stopPropagation()}
      >
        {cart ? (
          <div className="water scene cart-dialog">
            <CartScene items={cart} />
          </div>
        ) : (
          <WaterScene level={holding ? 0 : full} />
        )}
        <h2>{t('startOver.title')}</h2>
        <p>{t(cart ? 'shopping.startOverBody' : 'startOver.body', { title, count })}</p>
        <div className="dialog-actions">
          <button type="button" className="btn" onClick={onCancel} autoFocus>
            {t('common.cancel')}
          </button>
          <button type="button" className="btn btn-primary" {...holdProps}>
            {t(holding ? 'startOver.holding' : cart ? 'shopping.startOverHold' : 'startOver.hold')}
          </button>
        </div>
      </div>
    </div>
  )
}
