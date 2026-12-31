import { useEffect, useRef, type PointerEvent as ReactPointerEvent } from 'react'
import { clampOffset, dropIndex, makeRoom, type Box } from '../reorder'

const EDGE = 90 // px from the top or bottom of the screen where dragging scrolls the page
const SCROLL_STEP = 9 // px per frame

export type DragHandleProps = { onPointerDown: (e: ReactPointerEvent<HTMLElement>) => void }

/**
 * Dragging rows of one list to a new place. The rows must be the first children of the list element, in the
 * order of `ids`. While dragging, rows are moved with transforms directly on the elements, so nothing renders
 * until the row is dropped.
 */
export function useDragSort(ids: string[], onMove?: (id: string, index: number) => void) {
  const listRef = useRef<HTMLUListElement>(null)
  const cancel = useRef<(() => void) | null>(null)

  // The list changed under the finger (someone else added, moved or deleted a row), or the screen closed.
  const key = ids.join(' ')
  useEffect(() => () => cancel.current?.(), [key])

  const start = (index: number, e: ReactPointerEvent<HTMLElement>) => {
    const list = listRef.current
    if (!list || !onMove || !e.isPrimary || e.button !== 0) return
    e.preventDefault()
    cancel.current?.()

    const handle = e.currentTarget
    const { pointerId, clientY: startClientY } = e
    const rows = ([...list.children] as HTMLElement[]).slice(0, ids.length)
    const boxes: Box[] = rows.map((row) => {
      const { top, height } = row.getBoundingClientRect()
      return { top: top + window.scrollY, height }
    })
    const startY = startClientY + window.scrollY
    let pointerY = startClientY
    let to = index
    let frame = 0

    const place = () => {
      const offset = clampOffset(boxes, index, pointerY + window.scrollY - startY)
      to = dropIndex(boxes, index, offset)
      makeRoom(boxes, index, to).forEach((shift, i) => {
        const y = i === index ? offset : shift
        rows[i].style.transform = y ? `translateY(${y}px)` : ''
      })
    }
    const scrollAtEdges = () => {
      // Only toward where the finger went, so holding a row that is already near an edge does not scroll by itself.
      const up = pointerY < EDGE && pointerY < startClientY
      const down = pointerY > window.innerHeight - EDGE && pointerY > startClientY
      const step = up ? -SCROLL_STEP : down ? SCROLL_STEP : 0
      if (step) {
        window.scrollBy(0, step)
        place()
      }
      frame = requestAnimationFrame(scrollAtEdges)
    }
    const move = (ev: PointerEvent) => {
      if (ev.pointerId !== pointerId) return
      pointerY = ev.clientY
      place()
    }
    const stop = () => {
      cancelAnimationFrame(frame)
      handle.removeEventListener('pointermove', move)
      handle.removeEventListener('pointerup', drop)
      handle.removeEventListener('pointercancel', stop)
      handle.removeEventListener('lostpointercapture', stop)
      delete list.dataset.sorting
      delete rows[index].dataset.dragging
      for (const row of rows) row.style.transform = ''
      cancel.current = null
    }
    const drop = (ev: PointerEvent) => {
      if (ev.pointerId !== pointerId) return
      stop()
      if (to !== index) onMove(ids[index], to)
    }

    handle.setPointerCapture(pointerId)
    handle.addEventListener('pointermove', move)
    handle.addEventListener('pointerup', drop)
    handle.addEventListener('pointercancel', stop)
    handle.addEventListener('lostpointercapture', stop)
    list.dataset.sorting = ''
    rows[index].dataset.dragging = ''
    cancel.current = stop
    frame = requestAnimationFrame(scrollAtEdges)
  }

  return { listRef, handleProps: (index: number): DragHandleProps => ({ onPointerDown: (e) => start(index, e) }) }
}
