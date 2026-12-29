import { useState } from 'react'
import type { Check } from '../tree'

export const Checkbox = ({ state, onClick, label }: { state: Check; onClick: () => void; label: string }) => {
  // Animate only when the box becomes checked while it is on screen, not when a finished list opens.
  const [previous, setPrevious] = useState(state)
  const [justDone, setJustDone] = useState(false)
  if (state !== previous) {
    setPrevious(state)
    setJustDone(state === 'all')
  }

  return (
    <button
      type="button"
      className={`cb cb-${state}${justDone ? ' just-done' : ''}`}
      role="checkbox"
      aria-checked={state === 'all' ? true : state === 'partial' ? 'mixed' : false}
      aria-label={label}
      onClick={onClick}
    >
      {state === 'all' && (
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path d="M5 12.5l4.5 4.5L19 7.5" />
        </svg>
      )}
      {state === 'partial' && (
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path d="M6 12h12" />
        </svg>
      )}
    </button>
  )
}
