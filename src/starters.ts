import { buildNodes, type SeedTree } from './data/seed'
import type { ProjectLook } from './projectLook'
import { SHOPPING_LOOK, type ProjectType } from './shopping'
import { newId, nextOrder, type Creation, type Node } from './tree'

// Pure logic of the ready-made projects. What is in them is written in the translation files, under `starters.<id>`.

export interface Starter {
  id: 'trip' | 'party' | 'shopping' | 'guests' | 'cleaning' | 'school'
  look: ProjectLook
  type?: ProjectType
}

/** In the order they are offered. The ids are never stored: a project made from a starter is like any other. */
export const STARTERS: readonly Starter[] = [
  { id: 'trip', look: { color: 'cyan', icon: 'suitcase' } },
  { id: 'party', look: { color: 'pink', icon: 'cake' } },
  { id: 'shopping', look: SHOPPING_LOOK, type: 'shopping' },
  { id: 'guests', look: { color: 'coral', icon: 'food' } },
  { id: 'cleaning', look: { color: 'yellow', icon: 'broom' } },
  { id: 'school', look: { color: 'purple', icon: 'books' } },
]

const split = (text: string, by: string) => text.split(by).map((s) => s.trim()).filter(Boolean)

/** Reads a starter's list: a task on each line, and its subtasks after a colon, separated by commas. */
export const parseStarter = (list: string): SeedTree[] =>
  split(list, '\n').map((line) => {
    const [title, children] = split(line, ':')
    return children ? { title, children: split(children, ',').map((child) => ({ title: child })) } : { title }
  })

/** The key of a task in a starter, by its place. */
export const starterKey = (task: number, subtask?: number): string => (subtask === undefined ? `${task}` : `${task}.${subtask}`)

/** Without the tasks that someone left out. A task whose subtasks were all left out goes too. */
export const withoutSkipped = (trees: SeedTree[], skipped: ReadonlySet<string>): SeedTree[] =>
  trees.flatMap((tree, i) => {
    if (!tree.children) return skipped.has(starterKey(i)) ? [] : [tree]
    const children = tree.children.filter((_, j) => !skipped.has(starterKey(i, j)))
    return children.length ? [{ ...tree, children }] : []
  })

/** Adds a project with everything in it, after the other projects. The project gets `id`. */
export function addStarter(
  nodes: Node[],
  { title, look, type, tasks }: { title: string; look: ProjectLook; type?: ProjectType; tasks: SeedTree[] },
  id: string,
  creation: Creation = {},
  makeId: () => string = newId,
): Node[] {
  const clean = title.trim()
  if (!clean) return nodes
  const inside = buildNodes(tasks, makeId).map((n) => ({ ...creation, ...n, parentId: n.parentId ?? id }))
  const project: Node = { ...creation, ...look, ...(type ? { type } : {}), id, parentId: null, title: clean, done: false, order: nextOrder(nodes, null) }
  return [...nodes, project, ...inside]
}
