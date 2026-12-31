import { useTranslation } from 'react-i18next'
import type { DragHandleProps } from '../hooks/useDragSort'
import { DownIcon, GripIcon, UpIcon } from '../icons'

/** Where a row stands among its siblings, and the ways to move it. */
export interface RowPosition {
  index: number
  count: number
  handle: DragHandleProps
}

/** Arrows for one step, and a grip for dragging. The arrows do everything the grip does, for keyboards and screen readers. */
export const MoveControls = ({
  title,
  position: { index, count, handle },
  onMove,
}: {
  title: string
  position: RowPosition
  onMove: (index: number) => void
}) => {
  const { t } = useTranslation()
  const isFirst = index === 0
  const isLast = index === count - 1
  // aria-disabled and not disabled, so the arrow keeps the focus when the task reaches the end.
  return (
    <span className="move-controls">
      <button type="button" className="btn-icon" aria-disabled={isFirst} aria-label={t('reorder.up', { title })} onClick={() => !isFirst && onMove(index - 1)}>
        <UpIcon />
      </button>
      <button type="button" className="btn-icon" aria-disabled={isLast} aria-label={t('reorder.down', { title })} onClick={() => !isLast && onMove(index + 1)}>
        <DownIcon />
      </button>
      <span className="grip" aria-hidden="true" {...handle}>
        <GripIcon />
      </span>
    </span>
  )
}
