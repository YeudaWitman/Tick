import { en } from './i18n/locales/en'
import { he } from './i18n/locales/he'
import { PRODUCTS, type Product } from './products'
import type { ProjectLook } from './projectLook'
import { addNode, childrenOf, deleteNode, hasChildren, moveInto, progressOf, renameNode, setNote, setQuantity, sumProgress, type Creation, type Node, type Progress } from './tree'

// Pure logic for shopping projects: departments, recognizing products by name, and what goes in the cart. No React, no storage.

/** The ids are stored with the project, so never rename one. A project with no type is a general one. */
export const PROJECT_TYPES = ['shopping'] as const
export type ProjectType = (typeof PROJECT_TYPES)[number]

/** In the order they are listed. The ids are stored with the items, so never rename one. */
export const DEPARTMENTS = [
  { id: 'produce', emoji: '🥕', hex: '#8fd16a' },
  { id: 'dairy', emoji: '🥛', hex: '#ffc93c' },
  { id: 'meat', emoji: '🍗', hex: '#ff8a70' },
  { id: 'bakery', emoji: '🥖', hex: '#e8c9a0' },
  { id: 'pantry', emoji: '🥫', hex: '#a9bfff' },
  { id: 'frozen', emoji: '🧊', hex: '#6fdde3' },
  { id: 'cleaning', emoji: '🧽', hex: '#c3a6ff' },
  { id: 'other', emoji: '📦', hex: '#c5cfe6' },
] as const
export type Department = (typeof DEPARTMENTS)[number]
export type DepartmentId = Department['id']

export const isProjectType = (value: unknown): value is ProjectType => PROJECT_TYPES.some((t) => t === value)
export const isDepartmentId = (value: unknown): value is DepartmentId => DEPARTMENTS.some((d) => d.id === value)
export const departmentById = (id: DepartmentId): Department => DEPARTMENTS.find((d) => d.id === id)!

/** The look a new shopping project starts with, until someone picks another. */
export const SHOPPING_LOOK: ProjectLook = { color: 'green', icon: 'cart' }

/** One spelling for comparing names: lower case, with no quote marks or vowel points, and single spaces. */
export const normalizeName = (text: string): string =>
  text
    .normalize('NFKD')
    .replace(/[\p{M}'"`\u2018\u2019\u201c\u201d\u05f3\u05f4]/gu, '')
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, ' ')
    .trim()

const wordList = (text: unknown): string[] => (typeof text === 'string' ? text.split(',').map(normalizeName).filter(Boolean) : [])

/** Families mix languages in one list, so the words of every language count, whatever the app's language is. */
const LOCALES = [en, he] as unknown as { products: Record<string, string>; shopping: { nameWords: string; departmentWords: Record<DepartmentId, string>; departments: Record<DepartmentId, string> } }[]

/** The longest names first, so "tomato sauce" wins over "tomato". "Frozen" says where to look whatever comes with it. */
const NAMES: { name: string; product: Product }[] = PRODUCTS.flatMap((product) =>
  LOCALES.flatMap((locale) => wordList(locale.products[product.id]).map((name) => ({ name, product }))),
).sort(
  (a, b) =>
    Number(b.product.id === 'frozen') - Number(a.product.id === 'frozen') ||
    b.name.split(' ').length - a.name.split(' ').length ||
    b.name.length - a.name.length,
)
const SHOPPING_WORDS = LOCALES.flatMap((locale) => wordList(locale.shopping.nameWords))

/** What a department itself is called. */
const HEADINGS = new Map<string, DepartmentId>(
  DEPARTMENTS.flatMap(({ id }) =>
    LOCALES.flatMap(({ shopping }) => [shopping.departments[id], ...shopping.departmentWords[id].split(',')].map((name) => [normalizeName(name), id] as const)),
  ),
)

const contains = (text: string, name: string) => ` ${text} `.includes(` ${name} `)

const known = new Map<string, Product | undefined>()
/** The product a name talks about, or undefined for one that is not in the list. */
export function recognize(title: string): Product | undefined {
  const key = normalizeName(title)
  if (!known.has(key)) known.set(key, NAMES.find(({ name }) => contains(key, name))?.product)
  return known.get(key)
}

/** True when a project's name says that it is a shopping list. */
export const soundsLikeShopping = (title: string): boolean => {
  const key = normalizeName(title)
  return SHOPPING_WORDS.some((word) => contains(key, word))
}

const guessDepartment = (title: string): DepartmentId => recognize(title)?.department ?? 'other'

export const departmentOf = ({ title, department }: Pick<Node, 'title' | 'department'>): DepartmentId => department ?? guessDepartment(title)

/** The picture of an item: the product's own, or its department's for a product that is not recognized. */
export const emojiOf = (node: Pick<Node, 'title' | 'department'>): string =>
  recognize(node.title)?.emoji ?? departmentById(departmentOf(node)).emoji

/** The things to buy: everything without subtasks, in the order of the list. */
export function shoppingItems(nodes: Node[], projectId: string): Node[] {
  return childrenOf(nodes, projectId).flatMap((n) => (hasChildren(nodes, n.id) ? shoppingItems(nodes, n.id) : [n]))
}

/** Every item with this name in the shopping projects. */
function sameItems(nodes: Node[], title: string): Node[] {
  const key = normalizeName(title)
  return nodes
    .filter((n) => n.parentId === null && n.type === 'shopping')
    .flatMap((p) => shoppingItems(nodes, p.id))
    .filter((n) => normalizeName(n.title) === key)
}

/** A project's own department: a task that has subtasks. Its id is the task's id. */
export interface OwnDepartment {
  id: string
  name: string
  emoji: string
  hex: string
}
export type AnyDepartment = Department | OwnDepartment

/** The built-in department that a heading such as "Dairy" or "Milk" names, or null. The whole heading has to match. */
export function builtInFor(title: string): DepartmentId | null {
  const key = normalizeName(title)
  return HEADINGS.get(key) ?? NAMES.find(({ name }) => name === key)?.product.department ?? null
}

/** A task with subtasks, seen as a department: the built-in one it joins, and how many products are in it. */
export interface DepartmentHeading {
  id: string
  title: string
  joins: DepartmentId | null
  count: number
  /** Some of its subtasks have subtasks. Only the innermost ones are products. */
  nested: boolean
}

/** The project's tasks that are departments in a shopping list, in the order of the list. */
export const headingsOf = (nodes: Node[], projectId: string): DepartmentHeading[] =>
  childrenOf(nodes, projectId)
    .filter((n) => hasChildren(nodes, n.id))
    .map(({ id, title }) => ({
      id,
      title,
      joins: builtInFor(title),
      count: shoppingItems(nodes, id).length,
      nested: childrenOf(nodes, id).some((n) => hasChildren(nodes, n.id)),
    }))

/** Every department of a shopping project: its own first, and then the built-in ones. */
export const departmentsOf = (nodes: Node[], projectId: string): AnyDepartment[] => [
  ...headingsOf(nodes, projectId)
    .filter((h) => !h.joins)
    .map(({ id, title }, i) => ({ id, name: title, emoji: '🏷️', hex: DEPARTMENTS[i % DEPARTMENTS.length].hex })),
  ...DEPARTMENTS,
]

/** The project a task is in, and the task directly under the project that holds it (or is it). */
function placeOf(nodes: Node[], id: string): { projectId: string; top: Node } | null {
  let node = nodes.find((n) => n.id === id)
  while (node && node.parentId !== null) {
    const { parentId }: Node = node
    const parent = nodes.find((n) => n.id === parentId)
    if (parent?.parentId === null) return { projectId: parent.id, top: node }
    node = parent
  }
  return null
}

/** The id of the department an item is listed in: that of the heading above it, or else its own. */
export function listedIn(nodes: Node[], item: Node): string {
  const top = placeOf(nodes, item.id)?.top
  return !top || top.id === item.id ? departmentOf(item) : (builtInFor(top.title) ?? top.id)
}

/**
 * The department for a name: where it already is in this project, what the family chose for it before, or else the recognized one.
 * `known` is false when it is none of these.
 */
export function suggestDepartment(nodes: Node[], projectId: string, title: string): { department: string; known: boolean } {
  const key = normalizeName(title)
  const here = shoppingItems(nodes, projectId).find((n) => n.parentId !== projectId && normalizeName(n.title) === key)
  if (here) return { department: listedIn(nodes, here), known: true }
  const chosen = sameItems(nodes, title).find((n) => n.department)?.department
  return { department: chosen ?? guessDepartment(title), known: Boolean(chosen ?? recognize(title)) }
}

/** Removes a heading that has nothing left in it, and then the one above it. Otherwise it would turn into a product. */
function dropEmptyHeading(nodes: Node[], id: string | null): Node[] {
  const heading = nodes.find((n) => n.id === id)
  if (!heading || heading.parentId === null || hasChildren(nodes, heading.id)) return nodes
  return dropEmptyHeading(deleteNode(nodes, heading.id), heading.parentId)
}

/** Deletes a node. In a shopping project, a department that this empties goes too. */
export function removeNode(nodes: Node[], id: string): Node[] {
  const projectId = placeOf(nodes, id)?.projectId
  const parentId = nodes.find((n) => n.id === id)?.parentId ?? null
  const rest = deleteNode(nodes, id)
  return nodes.find((n) => n.id === projectId)?.type === 'shopping' ? dropEmptyHeading(rest, parentId) : rest
}

/**
 * Puts an item in a department. For one of the project's own departments, or a built-in one that a heading joined, the item moves
 * under that heading. A built-in department is also set on every item of the same name. That is how a choice is remembered: the
 * next item with this name follows it. The recognized department is not stored, so items keep up when the product list grows.
 */
export function setDepartment(nodes: Node[], id: string, department: string): Node[] {
  const item = nodes.find((n) => n.id === id)
  const place = placeOf(nodes, id)
  if (!item || !place) return nodes
  let next = nodes
  const { projectId, top } = place
  const heading = headingsOf(nodes, projectId).find((h) => (h.joins ?? h.id) === department)
  if (top.id === id || listedIn(nodes, item) !== department) {
    next = dropEmptyHeading(moveInto(nodes, id, heading?.id ?? projectId), item.parentId)
  }
  if (!isDepartmentId(department)) return next
  const stored = department === guessDepartment(item.title) ? undefined : department
  const affected = new Set([id, ...sameItems(next, item.title).map((n) => n.id)])
  if (next.every((n) => !affected.has(n.id) || n.department === stored)) return next
  return next.map((n) => {
    if (!affected.has(n.id) || n.department === stored) return n
    const { department: _old, ...rest } = n
    return stored ? { ...rest, department: stored } : rest
  })
}

export interface ProductDraft {
  title: string
  quantity: number | null
  unit: string
  /** The id of a built-in department, or of one of the project's own. */
  department: string
  note?: string
}

export function updateProduct(nodes: Node[], id: string, { title, quantity, unit, department, note }: ProductDraft): Node[] {
  const next = setQuantity(renameNode(nodes, id, title), id, quantity, unit)
  return setDepartment(note === undefined ? next : setNote(next, id, note), id, department)
}

export function addProduct(nodes: Node[], projectId: string, draft: ProductDraft, id: string, creation: Creation = {}): Node[] {
  const next = addNode(nodes, projectId, draft.title, id, creation)
  return next === nodes ? nodes : updateProduct(next, id, draft)
}

/** Sets a project's type, or makes it a general one. Its tasks stay as they are, so going back brings every subtask back. */
export function setProjectType(nodes: Node[], id: string, type: ProjectType | undefined): Node[] {
  const project = nodes.find((n) => n.id === id)
  if (!project || project.parentId !== null || project.type === type) return nodes
  return nodes.map((n) => {
    if (n.id !== id) return n
    const { type: _old, ...rest } = n
    return type ? { ...rest, type } : rest
  })
}

export interface DepartmentGroup extends Progress {
  department: AnyDepartment
  items: Node[]
}

/** The items by department: the project's own ones, and then the rest in the order of the shop. Empty departments are left out. */
export function byDepartment(nodes: Node[], projectId: string): DepartmentGroup[] {
  const items = shoppingItems(nodes, projectId).map((item) => ({ item, in: listedIn(nodes, item) }))
  return departmentsOf(nodes, projectId).flatMap((department) => {
    const inside = items.filter((i) => i.in === department.id).map((i) => i.item)
    return inside.length ? [{ department, items: inside, ...sumProgress(inside.map((n) => progressOf(nodes, n.id))) }] : []
  })
}

export const byName = (items: Node[], language: string): Node[] => {
  const { compare } = new Intl.Collator(language, { numeric: true, sensitivity: 'base' })
  return [...items].sort((a, b) => compare(a.title, b.title))
}

/** The order things went into the cart: what was there stays in its place, and new things go on top. */
export function cartOrder(before: string[], ticked: string[]): string[] {
  const now = new Set(ticked)
  const had = new Set(before)
  if (before.length === ticked.length && before.every((id) => now.has(id))) return before
  return [...before.filter((id) => now.has(id)), ...ticked.filter((id) => !had.has(id))]
}
