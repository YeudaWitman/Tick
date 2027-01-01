import { describe, expect, it } from 'vitest'
import { en } from './i18n/locales/en'
import { he } from './i18n/locales/he'
import { recognize } from './shopping'
import { STARTERS, addStarter, parseStarter, withoutSkipped } from './starters'
import { addNode, childrenOf, progressOf } from './tree'

const texts = [en, he].map((locale) => (locale as unknown as { starters: { lists: Record<string, string> } }).starters.lists)

describe('starters', () => {
  it('reads tasks and subtasks', () => {
    expect(parseStarter('Bag: Shirt, Socks \n\n Book a room')).toEqual([
      { title: 'Bag', children: [{ title: 'Shirt' }, { title: 'Socks' }] },
      { title: 'Book a room' },
    ])
  })

  it('has a list with no repeated task for every starter, in every language', () => {
    for (const lists of texts) {
      for (const { id } of STARTERS) {
        const names = parseStarter(lists[id]).flatMap((t) => t.children ?? [t]).map((t) => t.title)
        expect(names.length).toBeGreaterThan(5)
        expect(new Set(names).size).toBe(names.length)
      }
    }
  })

  it('offers only products that find their department', () => {
    for (const lists of texts) {
      expect(parseStarter(lists.shopping).map((p) => p.title).filter((title) => !recognize(title))).toEqual([])
    }
  })

  it('leaves out what was skipped, and a task with nothing left in it', () => {
    const list = parseStarter('A: a1, a2\nB: b1\nC')
    expect(withoutSkipped(list, new Set(['0.1', '1.0']))).toEqual([{ title: 'A', children: [{ title: 'a1' }] }, { title: 'C' }])
    expect(withoutSkipped(list, new Set(['2'])).map((t) => t.title)).toEqual(['A', 'B'])
  })

  it('adds the project last, with its look, its type and who made it', () => {
    let next = 0
    const before = addNode([], null, 'Old', 'old')
    const starter = { title: ' Trip ', look: { icon: 'suitcase' as const }, type: 'shopping' as const, tasks: parseStarter('A: a1, a2\nB') }
    const nodes = addStarter(before, starter, 'new', { createdAt: 5 }, () => `n${next++}`)
    expect(childrenOf(nodes, null).map((n) => n.id)).toEqual(['old', 'new'])
    expect(nodes.find((n) => n.id === 'new')).toMatchObject({ title: 'Trip', icon: 'suitcase', type: 'shopping', createdAt: 5 })
    expect(childrenOf(nodes, 'new').map((n) => n.title)).toEqual(['A', 'B'])
    expect(nodes.every((n) => n.id === 'old' || n.createdAt === 5)).toBe(true)
    expect(progressOf(nodes, 'new')).toMatchObject({ done: 0, total: 3 })
  })

  it('adds nothing without a name', () => {
    expect(addStarter([], { title: ' ', look: {}, tasks: [] }, 'x')).toEqual([])
  })
})
