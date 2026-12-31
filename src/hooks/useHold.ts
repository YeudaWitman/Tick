import { useEffect, useRef, useState, type KeyboardEvent, type MouseEvent, type PointerEvent } from 'react'

/**
 * A button that has to be held: `onDone` runs after `ms`, and letting go earlier cancels it. The props go on the button.
 * A click with no pointer behind it (Enter, a screen reader) counts as done, because holding is not always possible there.
 */
export const useHold = (ms: number, onDone: () => void) => {
  const [holding, setHolding] = useState(false)
  const done = useRef(onDone)
  useEffect(() => {
    done.current = onDone
  })

  useEffect(() => {
    if (!holding) return
    const timer = setTimeout(() => done.current(), ms)
    return () => clearTimeout(timer)
  }, [holding, ms])

  const start = (e: PointerEvent) => e.button === 0 && setHolding(true)
  const stop = () => setHolding(false)
  return {
    holding,
    holdProps: {
      onPointerDown: start,
      onPointerUp: stop,
      onPointerLeave: stop,
      onPointerCancel: stop,
      // A long press must not open the browser's own menu.
      onContextMenu: (e: MouseEvent) => e.preventDefault(),
      onClick: (e: MouseEvent) => {
        if (e.detail === 0) done.current()
      },
      // Enter kept down from the button before this one must not confirm by itself.
      onKeyDown: (e: KeyboardEvent) => {
        if (e.repeat) e.preventDefault()
      },
    },
  }
}
