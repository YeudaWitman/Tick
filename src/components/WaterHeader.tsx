import type { ReactNode } from 'react'
import { waterClip } from '../water'
import { TopBarColor } from './TopBarColor'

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
      <TopBarColor color={pct === 100 ? 'water' : 'water-empty'} />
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
