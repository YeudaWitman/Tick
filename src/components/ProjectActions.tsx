import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { ReorderIcon, StartOverIcon } from '../icons'
import { emojiOf } from '../shopping'
import type { Store } from '../store'
import { canReorder, doneLeafIds, progressOf, type Node } from '../tree'
import { StartOverDialog } from './StartOverDialog'

/** The buttons above a project's tasks: start over (untick everything) and change order. Hidden while changing the order. */
export const ProjectActions = ({
  project,
  store,
  reordering,
  onReorder,
}: {
  project: Node
  store: Store
  reordering: boolean
  onReorder: () => void
}) => {
  const { t } = useTranslation()
  const { nodes, untickAll, tickAgain } = store
  const [asking, setAsking] = useState(false)
  // What the last start over unticked. Kept, with its Undo button, until the screen is left.
  const [unticked, setUnticked] = useState<string[]>([])
  const done = doneLeafIds(nodes, project.id)
  const shopping = project.type === 'shopping'
  // A shopping list has its own ways to sort.
  const sortable = !shopping && canReorder(nodes, project.id)

  const startOver = () => {
    untickAll(project.id)
    setUnticked(done)
    setAsking(false)
  }
  const undo = () => {
    tickAgain(unticked)
    setUnticked([])
  }

  return (
    <>
      {!reordering && (done.length > 0 || sortable) && (
        <div className="reorder-bar">
          {done.length > 0 && (
            <button type="button" className="btn" onClick={() => setAsking(true)}>
              <StartOverIcon />
              {t('startOver.action')}
            </button>
          )}
          {sortable && (
            <button type="button" className="btn" onClick={onReorder}>
              <ReorderIcon />
              {t('reorder.start')}
            </button>
          )}
        </div>
      )}
      <div role="status">
        {unticked.length > 0 && (
          <div className="undo-bar">
            <span>{t('startOver.finished')}</span>
            <button type="button" className="btn" onClick={undo}>
              {t('startOver.undo')}
            </button>
          </div>
        )}
      </div>
      {asking && (
        <StartOverDialog
          title={project.title}
          pct={progressOf(nodes, project.id).pct}
          count={done.length}
          cart={shopping ? nodes.filter((n) => done.includes(n.id)).map((n) => ({ id: n.id, emoji: emojiOf(n) })) : undefined}
          onConfirm={startOver}
          onCancel={() => setAsking(false)}
        />
      )}
    </>
  )
}
