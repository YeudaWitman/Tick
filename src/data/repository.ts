import type { Node } from '../tree'

/** A set of node changes: nodes to create or overwrite, and ids to remove. */
export interface NodeChange {
  upserts: Node[]
  deletes: string[]
}

/**
 * Where nodes are stored. The UI and the tree logic only know this interface, so storage
 * (this device, Firestore, ...) can change without touching them.
 */
export interface NodeRepository {
  /** Calls `onNodes` with the full list now and on every change. Returns an unsubscribe function. */
  subscribe(onNodes: (nodes: Node[]) => void, onError: (error: Error) => void): () => void
  save(change: NodeChange): Promise<void>
}

const sameNode = (a: Node, b: Node) =>
  a.parentId === b.parentId && a.title === b.title && a.done === b.done && a.order === b.order && a.note === b.note &&
  a.assignee?.name === b.assignee?.name && a.assignee?.uid === b.assignee?.uid &&
  a.quantity === b.quantity && a.unit === b.unit && a.dueDate === b.dueDate &&
  a.color === b.color && a.icon === b.icon &&
  a.type === b.type && a.department === b.department

/** Computes the minimal change that turns `prev` into `next`. */
export function diffNodes(prev: Node[], next: Node[]): NodeChange {
  const before = new Map(prev.map((n) => [n.id, n]))
  const afterIds = new Set(next.map((n) => n.id))
  const upserts = next.filter((n) => {
    const old = before.get(n.id)
    return !old || !sameNode(old, n)
  })
  const deletes = prev.filter((n) => !afterIds.has(n.id)).map((n) => n.id)
  return { upserts, deletes }
}

export const isEmptyChange = (change: NodeChange) => change.upserts.length === 0 && change.deletes.length === 0

/** Applies a change to a list of nodes (used by repositories that keep the whole list). */
export function applyChange(nodes: Node[], change: NodeChange): Node[] {
  const removed = new Set(change.deletes)
  const replaced = new Map(change.upserts.map((n) => [n.id, n]))
  const kept = nodes.filter((n) => !removed.has(n.id)).map((n) => replaced.get(n.id) ?? n)
  const known = new Set(nodes.map((n) => n.id))
  return [...kept, ...change.upserts.filter((n) => !known.has(n.id))]
}

export function chunk<T>(items: T[], size: number): T[][] {
  const out: T[][] = []
  for (let i = 0; i < items.length; i += size) out.push(items.slice(i, i + size))
  return out
}
