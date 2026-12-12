import { describe, expect, it } from 'vitest'
import { MAX_DEPTH, childrenOf, depthOf, progressOf } from '../tree'
import { buildNodes, type SeedTree } from './seed'

const trees: SeedTree[] = [
  {
    title: 'Trip',
    children: [
      { title: 'Suitcase', children: [{ title: 'Clothes', done: true }, { title: 'Chargers' }] },
      { title: 'Backpack', children: [{ title: 'Snacks', done: true }] },
    ],
  },
  { title: 'Dinner', children: [{ title: 'Cook' }] },
]

describe('buildNodes', () => {
  const ids = () => {
    let n = 0
    return () => `id${++n}`
  }

  it('creates projects, children and keeps sibling order', () => {
    const nodes = buildNodes(trees, ids())
    const projects = childrenOf(nodes, null)
    expect(projects.map((p) => p.title)).toEqual(['Trip', 'Dinner'])
    const trip = projects[0]
    expect(childrenOf(nodes, trip.id).map((n) => n.title)).toEqual(['Suitcase', 'Backpack'])
  })

  it('gives every node a unique id and a valid parent', () => {
    const nodes = buildNodes(trees)
    const idSet = new Set(nodes.map((n) => n.id))
    expect(idSet.size).toBe(nodes.length)
    for (const n of nodes) expect(n.parentId === null || idSet.has(n.parentId)).toBe(true)
  })

  it('only marks leaves as done, and stays within the depth limit', () => {
    const nodes = buildNodes([{ title: 'P', done: true, children: [{ title: 'T', done: true, children: [{ title: 'L', done: true }] }] }])
    expect(nodes.map((n) => n.done)).toEqual([false, false, true])
    expect(Math.max(...nodes.map((n) => depthOf(nodes, n.id)))).toBeLessThanOrEqual(MAX_DEPTH)
  })

  it('produces progress that matches the seed data', () => {
    const nodes = buildNodes(trees)
    const trip = childrenOf(nodes, null)[0]
    expect(progressOf(nodes, trip.id)).toEqual({ done: 2, total: 3, pct: 67 })
  })
})
