import { describe, expect, it } from 'vitest'
import { clampOffset, dropIndex, makeRoom, type Box } from './reorder'

// Three rows with a gap of 10: a small one, a tall one and a small one.
const boxes: Box[] = [
  { top: 0, height: 50 },
  { top: 60, height: 200 },
  { top: 270, height: 50 },
]

describe('dragging a row', () => {
  it('stays inside the list', () => {
    expect(clampOffset(boxes, 0, -30)).toBe(0)
    expect(clampOffset(boxes, 0, 999)).toBe(270)
    expect(clampOffset(boxes, 2, -999)).toBe(-270)
    expect(clampOffset(boxes, 1, 20)).toBe(20)
  })

  it('passes a neighbor when its leading edge crosses the middle', () => {
    expect(dropIndex(boxes, 0, 0)).toBe(0)
    expect(dropIndex(boxes, 0, 109)).toBe(0)
    expect(dropIndex(boxes, 0, 111)).toBe(1)
    expect(dropIndex(boxes, 0, 270)).toBe(2)
    expect(dropIndex(boxes, 2, -100)).toBe(2)
    expect(dropIndex(boxes, 2, -111)).toBe(1)
    expect(dropIndex(boxes, 2, -270)).toBe(0)
    expect(dropIndex(boxes, 1, 60)).toBe(2)
    expect(dropIndex(boxes, 1, -60)).toBe(0)
  })

  it('moves only the rows it passed, by its own size and the gap', () => {
    expect(makeRoom(boxes, 0, 2)).toEqual([0, -60, -60])
    expect(makeRoom(boxes, 2, 1)).toEqual([0, 60, 0])
    expect(makeRoom(boxes, 1, 1)).toEqual([0, 0, 0])
    expect(makeRoom([boxes[0]], 0, 0)).toEqual([0])
  })
})
