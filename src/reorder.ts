// Pure geometry for dragging a row within its list. No React, no DOM.

export interface Box {
  top: number
  height: number
}

/** Keeps a dragged row between the first and the last place of its list. */
export function clampOffset(boxes: Box[], from: number, offset: number): number {
  const own = boxes[from]
  const last = boxes[boxes.length - 1]
  return Math.min(Math.max(offset, boxes[0].top - own.top), last.top + last.height - (own.top + own.height))
}

/** Where a row dragged by `offset` pixels lands: it passes a neighbor once its leading edge crosses the neighbor's middle. */
export function dropIndex(boxes: Box[], from: number, offset: number): number {
  const top = boxes[from].top + offset
  const bottom = top + boxes[from].height
  const middle = (b: Box) => b.top + b.height / 2
  let to = from
  while (offset > 0 && to < boxes.length - 1 && bottom > middle(boxes[to + 1])) to++
  while (offset < 0 && to > 0 && top < middle(boxes[to - 1])) to--
  return to
}

/** How far each row moves to make room while the row at `from` hovers over `to`. The dragged row itself gets 0. */
export function makeRoom(boxes: Box[], from: number, to: number): number[] {
  const gap = boxes.length > 1 ? boxes[1].top - (boxes[0].top + boxes[0].height) : 0
  const room = boxes[from].height + gap
  return boxes.map((_, i) => (i > from && i <= to ? -room : i < from && i >= to ? room : 0))
}
