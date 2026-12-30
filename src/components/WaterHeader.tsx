import type { ReactNode } from 'react'

// The water surface is a clip-path polygon, so the same text can be drawn twice:
// dark above the water and white inside it, at any percentage and header height.
const waterClip = (pct: number) => {
  const level = 100 - pct
  const amplitude = pct === 0 || pct === 100 ? 0 : 10
  const offset = pct === 0 ? 2 : pct === 100 ? -2 : 0
  const steps = 24
  const surface = Array.from({ length: steps + 1 }, (_, i) => {
    const wave = Math.sin((i / steps) * Math.PI * 4) * amplitude
    return `${(i * 100) / steps}% calc(${level + offset}% + ${wave.toFixed(1)}px)`
  })
  return `polygon(${surface.join(', ')}, 100% 110%, 0% 110%)`
}

/** Project header that fills with water as the project progresses. */
export const WaterHeader = ({
  title,
  pct,
  detail,
  start,
  end,
  compact = false,
}: {
  title: string
  pct: number
  detail: string
  start: ReactNode
  end: ReactNode
  /** A lower header, for screens where the list below matters more. */
  compact?: boolean
}) => {
  const content = (
    <>
      <div className="water-text">
        <span className="water-title">{title}</span>
        <span className="water-detail">{detail}</span>
      </div>
      <span className="water-pct">{pct}%</span>
    </>
  )
  return (
    <header className={compact ? 'water water-compact' : 'water'}>
      <h1 className="visually-hidden">{title}</h1>
      <div className="water-content">{content}</div>
      <div className="water-fill" style={{ clipPath: waterClip(pct) }} aria-hidden="true">
        <div className="water-content">{content}</div>
      </div>
      <div className="water-actions">
        {start}
        {end}
      </div>
    </header>
  )
}
