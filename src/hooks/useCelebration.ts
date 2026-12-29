import { useCallback, useEffect, useState } from 'react'
import type { Store } from '../store'
import { finishesProject } from '../tree'

const CELEBRATION_MS = 2600

/**
 * Notices when a tap in this app finishes a whole project. It looks at the tap and not at the
 * percentage, so opening a finished project or receiving someone else's change stays quiet.
 * `run` is 0 when there is nothing to celebrate, and a new number for every celebration.
 */
export const useCelebration = ({ nodes, toggle }: Pick<Store, 'nodes' | 'toggle'>) => {
  const [run, setRun] = useState(0)

  useEffect(() => {
    if (!run) return
    const timer = setTimeout(() => setRun(0), CELEBRATION_MS)
    return () => clearTimeout(timer)
  }, [run])

  const toggleAndCelebrate = useCallback(
    (id: string) => {
      setRun(finishesProject(nodes, id) ? Date.now() : 0)
      toggle(id)
    },
    [nodes, toggle],
  )

  return { run, toggle: toggleAndCelebrate }
}
