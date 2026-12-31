import type { ReactNode } from 'react'
import { CartScene, type CartItem } from './CartScene'
import { TopBarColor } from './TopBarColor'

/** The header of a shopping project: a cart that fills with what was already picked up. */
export const CartHeader = ({
  title,
  pct,
  detail,
  items,
  start,
  end,
}: {
  title: string
  pct: number
  detail: string
  items: CartItem[]
  start: ReactNode
  end: ReactNode
}) => {
  return (
    <header className="water cart-header">
      <TopBarColor color="cart" />
      <div className="cart-content">
        <div className="water-text">
          <span className="water-pct">{pct}%</span>
          <h1 className="water-title">{title}</h1>
          <span className="water-detail">{detail}</span>
        </div>
        <CartScene items={items} />
      </div>
      <div className="water-actions">
        {start}
        {end}
      </div>
    </header>
  )
}
