import { useState, type CSSProperties } from 'react'
import { cartOrder } from '../shopping'

export interface CartItem {
  id: string
  emoji: string
}

/** Where things sit in the cart: the front row first, and then on top of it. x, y and tilt. */
const PLACES = [
  [66, 84, -8],
  [106, 86, 6],
  [146, 84, 10],
  [86, 58, -14],
  [126, 58, 12],
  [106, 34, 0],
]

/** A shopping cart with the pictures of what is in it. Only the last few fit; new ones drop in from above. Decorative. */
export const CartScene = ({ items }: { items: CartItem[] }) => {
  const [order, setOrder] = useState<string[]>(() => items.map((i) => i.id))
  const next = cartOrder(order, items.map((i) => i.id))
  if (next !== order) setOrder(next)

  return (
    <svg className="cart" viewBox="0 0 200 200" aria-hidden="true">
      <ellipse className="cart-shadow" cx="106" cy="187" rx="76" ry="6" />
      {next.map((id, i) => {
        const [x, y, tilt] = PLACES[i % PLACES.length]
        const item = items.find((it) => it.id === id)
        return (
          item &&
          i >= next.length - PLACES.length && (
            <g key={id} className="cart-item" style={{ '--fly': `${(x - 106) * 1.6}px`, '--wait': `${(PLACES.length - 1 - (i % PLACES.length)) * 0.1}` } as CSSProperties}>
              <text x={x} y={y} transform={`rotate(${tilt} ${x} ${y})`}>
                {item.emoji}
              </text>
            </g>
          )
        )
      })}
      <path className="cart-basket" d="M30 90h150l-16 62H48z" />
      <path className="cart-wires" d="M70 92l6 58M106 92v58M142 92l-6 58M38 120h134" />
      <path className="cart-frame" d="M4 62h18l26 90" />
      <circle className="cart-wheel" cx="66" cy="173" r="12" />
      <circle className="cart-wheel" cx="148" cy="173" r="12" />
    </svg>
  )
}
