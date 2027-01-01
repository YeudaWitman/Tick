import type { ProjectLook } from './projectLook'
import type { DepartmentId, ProjectType } from './shopping'

// Pure tree logic. State is a flat list of nodes; a node without parentId is a project (root).
// Only leaves hold a meaningful `done` value; for nodes with children, "done" is derived.

export const MAX_DEPTH = 3 // levels of tasks below the project (project itself is depth 0)
export const NOTE_MAX_LENGTH = 500
export const ASSIGNEE_NAME_MAX_LENGTH = 60
export const QUANTITY_UNIT_MAX_LENGTH = 20
export const QUANTITY_MAX = 1_000_000

/** Who is doing a task. `uid` is set for space members; people without an account have only a name. */
export interface Assignee {
  name: string
  uid?: string
}

/** Who created a node and when. Set once, on creation. Nodes from older versions have none of it. */
export interface Creation {
  /** Milliseconds since the epoch, from the creating device. Stored, not displayed. */
  createdAt?: number
  createdBy?: string
  createdByName?: string
}

/** A project's own color and icon (`ProjectLook`) are optional and never set on tasks. */
export interface Node extends Creation, ProjectLook {
  id: string
  parentId: string | null
  title: string
  done: boolean
  order: number
  /** Optional free text. Absent (never an empty string) when there is no note. */
  note?: string
  assignee?: Assignee
  /** Optional amount, such as 3 (shirts) or 2 with the unit "kg". Always positive; absent when not set. */
  quantity?: number
  /** Optional unit text. Only ever present together with `quantity`. */
  unit?: string
  /** Optional due date: a calendar day as "YYYY-MM-DD", no time and no time zone. Absent when not set. */
  dueDate?: string
  /** Projects only. Absent for a general project. */
  type?: ProjectType
  /** Items of a shopping project only, and only when someone chose another department than the recognized one. */
  department?: DepartmentId
}

export interface Progress {
  done: number
  total: number
  pct: number
}

export type Check = 'none' | 'partial' | 'all'

export const newId = (): string =>
  typeof crypto !== 'undefined' && 'randomUUID' in crypto
    ? crypto.randomUUID()
    : Math.random().toString(36).slice(2) + Date.now().toString(36)

export function childrenOf(nodes: Node[], id: string | null): Node[] {
  return nodes.filter((n) => n.parentId === id).sort((a, b) => a.order - b.order)
}

export function depthOf(nodes: Node[], id: string): number {
  const byId = new Map(nodes.map((n) => [n.id, n]))
  let d = 0
  let cur = byId.get(id)
  while (cur && cur.parentId !== null) {
    d++
    cur = byId.get(cur.parentId)
  }
  return d
}

export function canAddChild(nodes: Node[], id: string): boolean {
  return depthOf(nodes, id) < MAX_DEPTH
}

export function descendantIds(nodes: Node[], id: string): string[] {
  const out: string[] = []
  const stack = [id]
  while (stack.length) {
    const cur = stack.pop()!
    for (const c of nodes) {
      if (c.parentId === cur) {
        out.push(c.id)
        stack.push(c.id)
      }
    }
  }
  return out
}

export const hasChildren = (nodes: Node[], id: string): boolean => nodes.some((n) => n.parentId === id)

/** Progress is counted over leaves: completed leaves / all leaves under the node. */
export function progressOf(nodes: Node[], id: string): Progress {
  const self = nodes.find((n) => n.id === id)
  if (!self) return { done: 0, total: 0, pct: 0 }
  const ids = descendantIds(nodes, id)
  const parents = new Set(nodes.map((n) => n.parentId))
  const leaves = ids.length === 0 ? [self] : nodes.filter((n) => ids.includes(n.id) && !parents.has(n.id))
  const total = leaves.length
  const done = leaves.filter((l) => l.done).length
  return { done, total, pct: total === 0 ? 0 : Math.round((done / total) * 100) }
}

/** Adds up progress, counting every leaf once. Not an average of percentages. */
export function sumProgress(parts: Pick<Progress, 'done' | 'total'>[]): Progress {
  const done = parts.reduce((sum, p) => sum + p.done, 0)
  const total = parts.reduce((sum, p) => sum + p.total, 0)
  return { done, total, pct: total === 0 ? 0 : Math.round((done / total) * 100) }
}

/** Progress of all projects together. A project with no tasks has nothing to count. */
export const overallProgress = (nodes: Node[]): Progress =>
  sumProgress(childrenOf(nodes, null).filter((p) => hasChildren(nodes, p.id)).map((p) => progressOf(nodes, p.id)))

/** Tri-state for a checkbox. A project with no tasks counts as 'none'. */
export function checkState(nodes: Node[], id: string): Check {
  const hasKids = nodes.some((n) => n.parentId === id)
  if (!hasKids) return nodes.find((n) => n.id === id)?.done ? 'all' : 'none'
  const p = progressOf(nodes, id)
  if (p.done === 0) return 'none'
  return p.done === p.total ? 'all' : 'partial'
}

/** Leaf: flip it. Parent: if everything is done, reset all; otherwise mark everything done. */
export function toggle(nodes: Node[], id: string): Node[] {
  const state = checkState(nodes, id)
  const target = state !== 'all'
  const affected = new Set([id, ...descendantIds(nodes, id)])
  return nodes.map((n) => (affected.has(n.id) ? { ...n, done: target } : n))
}

/** The finished leaves under a node, not counting the node itself. */
export function doneLeafIds(nodes: Node[], id: string): string[] {
  const under = new Set(descendantIds(nodes, id))
  return nodes.filter((n) => under.has(n.id) && n.done && !hasChildren(nodes, n.id)).map((n) => n.id)
}

/** Starts a node over: everything under it becomes not done. Nothing else changes. */
export function untickAll(nodes: Node[], id: string): Node[] {
  const affected = new Set([id, ...descendantIds(nodes, id)])
  if (!nodes.some((n) => affected.has(n.id) && n.done)) return nodes
  return nodes.map((n) => (affected.has(n.id) && n.done ? { ...n, done: false } : n))
}

/** Takes back `untickAll`. Skips tasks that were deleted or got subtasks since, and keeps newer ticks. */
export function tickAgain(nodes: Node[], ids: string[]): Node[] {
  const wanted = new Set(ids)
  const affected = new Set(nodes.filter((n) => wanted.has(n.id) && !n.done && !hasChildren(nodes, n.id)).map((n) => n.id))
  if (affected.size === 0) return nodes
  return nodes.map((n) => (affected.has(n.id) ? { ...n, done: true } : n))
}

/** True when toggling this node is what takes its whole project from unfinished to 100%. */
export function finishesProject(nodes: Node[], id: string): boolean {
  let root = nodes.find((n) => n.id === id)
  while (root && root.parentId !== null) {
    const { parentId } = root
    root = nodes.find((n) => n.id === parentId)
  }
  if (!root) return false
  return checkState(nodes, root.id) !== 'all' && checkState(toggle(nodes, id), root.id) === 'all'
}

/** The `order` a new child gets: after all its siblings. */
export function nextOrder(nodes: Node[], parentId: string | null): number {
  const siblings = nodes.filter((n) => n.parentId === parentId)
  return siblings.length ? Math.max(...siblings.map((s) => s.order)) + 1 : 0
}

/**
 * Moves a node to a new place among its siblings (0 is first). Usually only the moved node changes: it gets an
 * `order` between its new neighbors, which can be a fraction or negative. So a move never overwrites what others
 * are editing in the tasks around it. Only when there is no room between the neighbors, the siblings are renumbered.
 */
export function moveNode(nodes: Node[], id: string, index: number): Node[] {
  const node = nodes.find((n) => n.id === id)
  if (!node) return nodes
  const siblings = childrenOf(nodes, node.parentId)
  const to = Math.min(Math.max(Math.trunc(index), 0), siblings.length - 1)
  if (siblings[to].id === id) return nodes
  const rest = siblings.filter((n) => n.id !== id)
  const before = rest[to - 1]?.order
  const after = rest[to]?.order
  const order = before === undefined ? after - 1 : after === undefined ? before + 1 : (before + after) / 2
  if ((before === undefined || before < order) && (after === undefined || order < after)) {
    return nodes.map((n) => (n.id === id ? { ...n, order } : n))
  }
  const places = new Map([...rest.slice(0, to), node, ...rest.slice(to)].map((n, i) => [n.id, i]))
  return nodes.map((n) => {
    const place = places.get(n.id)
    return place === undefined || place === n.order ? n : { ...n, order: place }
  })
}

/** A place a task can go: under `node`, which is the project itself (depth 0) or a task. */
export interface ParentOption {
  node: Node
  depth: number
  /** The task is already there. Listed so the choice reads as the same tree, but it cannot be picked. */
  current: boolean
}

/** Where a task can go inside its own project, in the order of the list. Leaves out itself, what is under it, and tasks too deep for it. */
export function parentOptions(nodes: Node[], id: string): ParentOption[] {
  const task = nodes.find((n) => n.id === id)
  if (!task || task.parentId === null) return []
  const heightOf = (nodeId: string): number => Math.max(0, ...childrenOf(nodes, nodeId).map((c) => 1 + heightOf(c.id)))
  const deepest = MAX_DEPTH - 1 - heightOf(id)
  const options: ParentOption[] = []
  const walk = (node: Node, depth: number) => {
    if (node.id === id || depth > deepest) return
    options.push({ node, depth, current: node.id === task.parentId })
    for (const child of childrenOf(nodes, node.id)) walk(child, depth + 1)
  }
  let project: Node | undefined = task
  while (project && project.parentId !== null) {
    const { parentId }: Node = project
    project = nodes.find((n) => n.id === parentId)
  }
  if (project) walk(project, 0)
  return options
}

/** True when there is somewhere else in the project for this task to go. */
export const canChangeParent = (nodes: Node[], id: string): boolean => parentOptions(nodes, id).some((o) => !o.current)

/** Puts a task, with everything under it, last under another task or directly under its project. */
export function moveInto(nodes: Node[], id: string, parentId: string): Node[] {
  if (!parentOptions(nodes, id).some((o) => o.node.id === parentId && !o.current)) return nodes
  const oldParentId = nodes.find((n) => n.id === id)?.parentId
  const order = nextOrder(nodes, parentId)
  const wasLeaf = !hasChildren(nodes, parentId)
  const moved = nodes.map((n) => {
    if (n.id === id) return { ...n, parentId, order }
    // As in `addNode`: a leaf that gets its first child gives up its own done flag and quantity.
    if (n.id === parentId && wasLeaf) {
      const { quantity: _q, unit: _u, ...rest } = n
      return { ...rest, done: false }
    }
    return n
  })
  // As in `deleteNode`: a parent that lost its last child becomes a leaf that is not done.
  if (moved.some((n) => n.parentId === oldParentId)) return moved
  return moved.map((n) => (n.id === oldParentId && n.done ? { ...n, done: false } : n))
}

/** True when some task under the node has a sibling to change places with. */
export const canReorder = (nodes: Node[], id: string): boolean =>
  [id, ...descendantIds(nodes, id)].some((parent) => childrenOf(nodes, parent).length > 1)

export function addNode(
  nodes: Node[],
  parentId: string | null,
  title: string,
  id = newId(),
  creation: Creation = {},
): Node[] {
  const clean = title.trim()
  if (!clean) return nodes
  if (parentId !== null && !canAddChild(nodes, parentId)) return nodes
  const order = nextOrder(nodes, parentId)
  // A parent that just gained its first child stops being a leaf; reset its stored flag so it
  // derives from its (new, undone) child — i.e. a finished task reopens automatically.
  // Quantity belongs to leaves only, so the parent gives it up as well.
  const base =
    parentId === null
      ? nodes
      : nodes.map((n) => {
          if (n.id !== parentId) return n
          const { quantity: _q, unit: _u, ...rest } = n
          return { ...rest, done: false }
        })
  return [...base, { ...creation, id, parentId, title: clean, done: false, order }]
}

export function renameNode(nodes: Node[], id: string, title: string): Node[] {
  const clean = title.trim()
  if (!clean) return nodes
  return nodes.map((n) => (n.id === id ? { ...n, title: clean } : n))
}

/** Sets a project's picked color and icon. Leaving one out clears it, back to the automatic one. Tasks are left alone. */
export function setLook(nodes: Node[], id: string, { color, icon }: ProjectLook): Node[] {
  return nodes.map((n) => {
    if (n.id !== id || n.parentId !== null) return n
    const { color: _c, icon: _i, ...rest } = n
    return { ...rest, ...(color ? { color } : {}), ...(icon ? { icon } : {}) }
  })
}

/** Sets or clears a node's note. Blank text removes it; long text is cut to NOTE_MAX_LENGTH. */
export function setNote(nodes: Node[], id: string, note: string): Node[] {
  const clean = note.trim().slice(0, NOTE_MAX_LENGTH).trim()
  return nodes.map((n) => {
    if (n.id !== id) return n
    const { note: _old, ...rest } = n
    return clean ? { ...rest, note: clean } : rest
  })
}

/** Assigns a node to a person, or unassigns it with null. A blank name also unassigns. */
export function setAssignee(nodes: Node[], id: string, assignee: Assignee | null): Node[] {
  const name = assignee?.name.trim().slice(0, ASSIGNEE_NAME_MAX_LENGTH).trim()
  return nodes.map((n) => {
    if (n.id !== id) return n
    const { assignee: _old, ...rest } = n
    if (!name) return rest
    return { ...rest, assignee: assignee?.uid ? { name, uid: assignee.uid } : { name } }
  })
}

/**
 * Sets a leaf's quantity and unit; nodes with children are left alone. A missing, zero, negative or non-numeric amount clears both.
 * The amount is rounded to two decimals and capped at QUANTITY_MAX; the unit is trimmed and cut to
 * QUANTITY_UNIT_MAX_LENGTH, and is dropped when blank.
 */
export function setQuantity(nodes: Node[], id: string, quantity: number | null, unit = ''): Node[] {
  if (nodes.some((n) => n.parentId === id)) return nodes
  const amount = quantity !== null && Number.isFinite(quantity) ? Math.min(Math.round(quantity * 100) / 100, QUANTITY_MAX) : 0
  const cleanUnit = unit.trim().slice(0, QUANTITY_UNIT_MAX_LENGTH).trim()
  return nodes.map((n) => {
    if (n.id !== id) return n
    const { quantity: _q, unit: _u, ...rest } = n
    if (!(amount > 0)) return rest
    return cleanUnit ? { ...rest, quantity: amount, unit: cleanUnit } : { ...rest, quantity: amount }
  })
}

/** Parses a typed amount. Accepts a decimal comma. Returns null when it is not a positive number. */
export const parseAmount = (text: string): number | null => {
  const value = Number(text.trim().replace(',', '.'))
  return Number.isFinite(value) && value > 0 ? value : null
}

/** A typed amount after a tap on plus or minus. Empty when nothing would be left. */
export const stepAmount = (text: string, delta: number): string => {
  const next = Math.min(Math.round(((parseAmount(text) ?? 0) + delta) * 100) / 100, QUANTITY_MAX)
  return next > 0 ? String(next) : ''
}

/** Text for a quantity chip: "2" or "2 kg". */
export const formatQuantity = (quantity: number, unit?: string): string => (unit ? `${quantity} ${unit}` : `${quantity}`)

/** The units used in the list, most used first. Offered as suggestions when typing a unit. */
export function unitsInUse(nodes: Node[]): string[] {
  const counts = new Map<string, number>()
  for (const n of nodes) if (n.unit) counts.set(n.unit, (counts.get(n.unit) ?? 0) + 1)
  return [...counts.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).map(([unit]) => unit)
}

/** True for a real calendar day written as "YYYY-MM-DD" (so "2026-02-30" is not valid). */
export function isValidDueDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false
  const [y, m, d] = value.split('-').map(Number)
  const date = new Date(Date.UTC(y, m - 1, d))
  return date.getUTCFullYear() === y && date.getUTCMonth() === m - 1 && date.getUTCDate() === d
}

/** Sets or clears a node's due date. A missing or invalid date removes it. Works on any node, projects included. */
export function setDueDate(nodes: Node[], id: string, dueDate: string | null): Node[] {
  return nodes.map((n) => {
    if (n.id !== id) return n
    const { dueDate: _old, ...rest } = n
    return dueDate !== null && isValidDueDate(dueDate) ? { ...rest, dueDate } : rest
  })
}

/** The given moment as a "YYYY-MM-DD" day on this device's calendar. */
export const toDateKey = (date: Date = new Date()): string =>
  `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`

/** Whole days from `from` to `to` (both "YYYY-MM-DD"); negative when `to` is earlier. */
export function daysBetween(from: string, to: string): number {
  const [fy, fm, fd] = from.split('-').map(Number)
  const [ty, tm, td] = to.split('-').map(Number)
  return Math.round((Date.UTC(ty, tm - 1, td) - Date.UTC(fy, fm - 1, fd)) / 86_400_000)
}

/** A node is overdue when its due date is before `today` and it is not completely done. */
export function isOverdue(nodes: Node[], id: string, today: string): boolean {
  const node = nodes.find((n) => n.id === id)
  if (!node?.dueDate || node.dueDate >= today) return false
  return checkState(nodes, id) !== 'all'
}

/** How close a due date is. A finished node is never urgent. */
export type Urgency = 'normal' | 'soon' | 'overdue'
export const DUE_SOON_DAYS = 7
/** Further away than this, the date itself reads better than a count of days. */
export const DUE_COUNTDOWN_DAYS = 30

export function dueUrgency(nodes: Node[], id: string, today: string): Urgency {
  if (isOverdue(nodes, id, today)) return 'overdue'
  const due = nodes.find((n) => n.id === id)?.dueDate
  if (!due || checkState(nodes, id) === 'all') return 'normal'
  return daysBetween(today, due) <= DUE_SOON_DAYS ? 'soon' : 'normal'
}

export type DueLabel = { kind: 'today' | 'tomorrow' | 'date' } | { kind: 'in' | 'overdue'; count: number }

/** What to say about a due date. A finished node is never called overdue: it just shows the date. */
export function dueLabel(dueDate: string, today: string, finished: boolean): DueLabel {
  const days = daysBetween(today, dueDate)
  if (Math.abs(days) > DUE_COUNTDOWN_DAYS || (finished && days < 0)) return { kind: 'date' }
  if (days < 0) return { kind: 'overdue', count: -days }
  if (days === 0) return { kind: 'today' }
  if (days === 1) return { kind: 'tomorrow' }
  return { kind: 'in', count: days }
}

/** Dated nodes first, earliest first (so overdue ones lead); the rest keep the order they came in. */
export function sortByDueDate(list: Node[]): Node[] {
  // "~" sorts after every digit, so undated nodes land at the end. The sort is stable.
  const key = (n: Node) => n.dueDate ?? '~'
  return [...list].sort((a, b) => (key(a) < key(b) ? -1 : key(a) > key(b) ? 1 : 0))
}

/** A task someone has to do, as listed on their own board. */
export interface AssignedTask {
  node: Node
  /** Titles of the tasks between the project and this one, outermost first. */
  path: string[]
  /** Its own due date, or else the closest one set on a task above it. */
  dueDate?: string
}

export interface AssignedGroup extends Progress {
  project: Node
  tasks: AssignedTask[]
}

/**
 * The leaves a member is responsible for, grouped by project (projects in the same order as the list).
 * A task belongs to whoever is assigned closest to it: itself first, then the tasks above it.
 * So assigning a task covers everything under it, except what is assigned to someone else.
 */
export function assignedTo(nodes: Node[], uid: string): AssignedGroup[] {
  return sortByDueDate(childrenOf(nodes, null)).flatMap((project) => {
    const tasks: AssignedTask[] = []
    const walk = (parent: Node, path: string[], owner: string | undefined, due: string | undefined) => {
      for (const node of childrenOf(nodes, parent.id)) {
        const nodeOwner = node.assignee ? node.assignee.uid : owner
        const dueDate = node.dueDate ?? due
        if (nodes.some((n) => n.parentId === node.id)) walk(node, [...path, node.title], nodeOwner, dueDate)
        else if (nodeOwner === uid) tasks.push({ node, path, ...(dueDate ? { dueDate } : {}) })
      }
    }
    walk(project, [], project.assignee?.uid, undefined) // a project's own date is not copied onto every task
    if (tasks.length === 0) return []
    const done = tasks.filter((t) => t.node.done).length
    return [{ project, tasks, done, total: tasks.length, pct: Math.round((done / tasks.length) * 100) }]
  })
}

/**
 * Everyone doing something in a project, in the order of its tasks. As in `assignedTo`, a leaf belongs
 * to whoever is assigned closest to it.
 */
export function assigneesOf(nodes: Node[], projectId: string): Assignee[] {
  const people = new Map<string, Assignee>()
  const walk = (parentId: string, owner: Assignee | undefined) => {
    for (const node of childrenOf(nodes, parentId)) {
      const nodeOwner = node.assignee ?? owner
      if (hasChildren(nodes, node.id)) walk(node.id, nodeOwner)
      else if (nodeOwner) {
        const key = nodeOwner.uid ? `uid:${nodeOwner.uid}` : `name:${nodeOwner.name}`
        if (!people.has(key)) people.set(key, nodeOwner)
      }
    }
  }
  walk(projectId, nodes.find((n) => n.id === projectId)?.assignee)
  return [...people.values()]
}

/** Deletes the node and its whole subtree. */
export function deleteNode(nodes: Node[], id: string): Node[] {
  const target = nodes.find((n) => n.id === id)
  if (!target) return nodes
  const gone = new Set([id, ...descendantIds(nodes, id)])
  const rest = nodes.filter((n) => !gone.has(n.id))
  // If the parent lost its last child it becomes a leaf again: start it as not done.
  if (target.parentId !== null && !rest.some((n) => n.parentId === target.parentId)) {
    return rest.map((n) => (n.id === target.parentId ? { ...n, done: false } : n))
  }
  return rest
}
