import { describe, expect, it } from 'vitest'
import { addNode, deleteNode, toggle, type Node } from '../tree'
import { applyChange, chunk, diffNodes, isEmptyChange } from './repository'

const node = (id: string, over: Partial<Node> = {}): Node => ({ id, parentId: null, title: id, done: false, order: 0, ...over })

describe('diffNodes', () => {
  it('is empty when nothing changed', () => {
    const list = [node('a'), node('b', { parentId: 'a' })]
    expect(isEmptyChange(diffNodes(list, [...list]))).toBe(true)
  })

  it('notices a note being added or removed', () => {
    const prev = [node('a')]
    expect(diffNodes(prev, [node('a', { note: 'hi' })]).upserts.map((n) => n.id)).toEqual(['a'])
    expect(diffNodes([node('a', { note: 'hi' })], prev).upserts.map((n) => n.id)).toEqual(['a'])
  })

  it('notices a task being assigned, reassigned or unassigned', () => {
    const none = [node('a')]
    const mom = [node('a', { assignee: { name: 'Mom', uid: 'u2' } })]
    const noa = [node('a', { assignee: { name: 'Noa' } })]
    expect(diffNodes(none, mom).upserts).toHaveLength(1)
    expect(diffNodes(mom, noa).upserts).toHaveLength(1)
    expect(diffNodes(noa, none).upserts).toHaveLength(1)
  })

  it('reports added, changed and removed nodes', () => {
    const prev = [node('a'), node('b'), node('c')]
    const next = [node('a'), node('b', { done: true }), node('d')]
    const change = diffNodes(prev, next)
    expect(change.upserts.map((n) => n.id).sort()).toEqual(['b', 'd'])
    expect(change.deletes).toEqual(['c'])
  })

  it('detects every stored field', () => {
    const base = node('a')
    for (const over of [{ title: 'x' }, { done: true }, { order: 3 }, { parentId: 'p' }] as Partial<Node>[]) {
      expect(diffNodes([base], [{ ...base, ...over }]).upserts).toHaveLength(1)
    }
  })

  it('matches the real tree operations', () => {
    let nodes: Node[] = []
    nodes = addNode(nodes, null, 'trip', 'trip')
    nodes = addNode(nodes, 'trip', 'bag', 'bag')
    nodes = addNode(nodes, 'bag', 'socks', 'socks')
    nodes = addNode(nodes, 'bag', 'shoes', 'shoes')

    // checking a parent changes every descendant (and itself), nothing else
    const checked = toggle(nodes, 'bag')
    expect(diffNodes(nodes, checked).upserts.map((n) => n.id).sort()).toEqual(['bag', 'shoes', 'socks'])

    // deleting a branch removes the whole subtree
    const pruned = deleteNode(nodes, 'bag')
    const change = diffNodes(nodes, pruned)
    expect(change.deletes.sort()).toEqual(['bag', 'shoes', 'socks'])
    expect(change.upserts).toEqual([])
  })
})

describe('applyChange', () => {
  it('round-trips with diffNodes', () => {
    const prev = [node('a'), node('b'), node('c')]
    const next = [node('a'), node('b', { title: 'renamed' }), node('d')]
    const result = applyChange(prev, diffNodes(prev, next))
    const byId = (list: Node[]) => [...list].sort((x, y) => x.id.localeCompare(y.id))
    expect(byId(result)).toEqual(byId(next))
  })
})

describe('chunk', () => {
  it('splits into pieces of the given size', () => {
    expect(chunk([1, 2, 3, 4, 5], 2)).toEqual([[1, 2], [3, 4], [5]])
    expect(chunk([], 3)).toEqual([])
  })

  it('notices a due date change', () => {
    const base = [node('a')]
    expect(diffNodes(base, [node('a', { dueDate: '2026-12-25' })]).upserts.map((n) => n.id)).toEqual(['a'])
    expect(diffNodes([node('a', { dueDate: '2026-12-25' })], [node('a', { dueDate: '2026-12-26' })]).upserts.map((n) => n.id)).toEqual(['a'])
    expect(diffNodes([node('a', { dueDate: '2026-12-25' })], base).upserts.map((n) => n.id)).toEqual(['a'])
    expect(isEmptyChange(diffNodes([node('a', { dueDate: '2026-12-25' })], [node('a', { dueDate: '2026-12-25' })]))).toBe(true)
  })

  it('notices a color or icon change', () => {
    const base = [node('a')]
    expect(diffNodes(base, [node('a', { color: 'pink' })]).upserts.map((n) => n.id)).toEqual(['a'])
    expect(diffNodes([node('a', { icon: 'cake' })], base).upserts.map((n) => n.id)).toEqual(['a'])
    expect(isEmptyChange(diffNodes([node('a', { color: 'pink', icon: 'cake' })], [node('a', { color: 'pink', icon: 'cake' })]))).toBe(true)
  })

  it('notices a project type or department change', () => {
    const base = [node('a')]
    expect(diffNodes(base, [node('a', { type: 'shopping' })]).upserts).toHaveLength(1)
    expect(diffNodes([node('a', { department: 'dairy' })], base).upserts).toHaveLength(1)
  })

  it('notices a quantity or unit change', () => {
    const base = [node('a')]
    expect(diffNodes(base, [node('a', { quantity: 2 })]).upserts.map((n) => n.id)).toEqual(['a'])
    expect(diffNodes([node('a', { quantity: 2 })], [node('a', { quantity: 2, unit: 'kg' })]).upserts.map((n) => n.id)).toEqual(['a'])
    expect(diffNodes([node('a', { quantity: 2 })], base).upserts.map((n) => n.id)).toEqual(['a'])
    expect(isEmptyChange(diffNodes([node('a', { quantity: 2, unit: 'kg' })], [node('a', { quantity: 2, unit: 'kg' })]))).toBe(true)
  })
})
