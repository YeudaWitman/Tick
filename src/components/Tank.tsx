import type { CSSProperties } from 'react'

/** Small square that fills with water, used on the projects list. */
export function Tank({ pct }: { pct: number }) {
  return (
    <span className="tank" style={{ '--p': `${pct}%` } as CSSProperties} aria-hidden="true">
      <b>{pct}%</b>
    </span>
  )
}
