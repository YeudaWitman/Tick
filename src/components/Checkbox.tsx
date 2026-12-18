import type { Check } from '../tree'

export const Checkbox = ({ state, onClick, label }: { state: Check; onClick: () => void; label: string }) => {
  return (
    <button
      type="button"
      className={`cb cb-${state}`}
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
