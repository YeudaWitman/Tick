import type { CSSProperties } from 'react'
import { useTranslation } from 'react-i18next'

const PIECES = 36
const COLORS = 5 // .confetti-0 to .confetti-4, the same colors as the task groups

/** Confetti and a short message when a project reaches 100%. It never blocks taps. */
export const Celebration = ({ run }: { run: number }) => {
  const { t } = useTranslation()
  return (
    // The live region stays mounted, so screen readers announce the message when it appears.
    <div className="celebration" role="status">
      {run > 0 && (
        <div key={run}>
          {Array.from({ length: PIECES }, (_, i) => (
            <span
              key={i}
              className={`confetti confetti-${i % COLORS}`}
              aria-hidden="true"
              // Spread by fixed steps instead of random numbers, so a re-render never moves a piece.
              style={
                {
                  '--x': `${(i * 37) % 100}%`,
                  '--delay': `${(i * 83) % 500}ms`,
                  '--drift': `${((i * 53) % 120) - 60}px`,
                  '--spin': `${360 + ((i * 97) % 540)}deg`,
                } as CSSProperties
              }
            />
          ))}
          <p className="celebration-text">{t('celebration.done')}</p>
        </div>
      )}
    </div>
  )
}
