import { en } from './i18n/locales/en'
import { he } from './i18n/locales/he'
import { PRODUCTS, type Product } from './products'
import type { ProjectLook } from './projectLook'
import { addNode, childrenOf, hasChildren, progressOf, renameNode, setNote, setQuantity, sumProgress, type Creation, type Node, type Progress } from './tree'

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
const LOCALES = [en, he] as unknown as { products: Record<string, string>; shopping: { nameWords: string } }[]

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

/** The department for a name: what the family chose for it before, or else the recognized one. `known` is false when it is neither. */
export function suggestDepartment(nodes: Node[], title: string): { department: DepartmentId; known: boolean } {
  const chosen = sameItems(nodes, title).find((n) => n.department)?.department
  return { department: chosen ?? guessDepartment(title), known: Boolean(chosen ?? recognize(title)) }
}

/**
 * Puts an item in a department, together with every item of the same name. That is how a choice is remembered: the next item
 * with this name follows it. The recognized department is not stored, so items keep up when the product list grows.
 */
export function setDepartment(nodes: Node[], id: string, department: DepartmentId): Node[] {
  const item = nodes.find((n) => n.id === id)
  if (!item) return nodes
  const stored = department === guessDepartment(item.title) ? undefined : department
  const affected = new Set([id, ...sameItems(nodes, item.title).map((n) => n.id)])
  if (nodes.every((n) => !affected.has(n.id) || n.department === stored)) return nodes
  return nodes.map((n) => {
    if (!affected.has(n.id) || n.department === stored) return n
    const { department: _old, ...rest } = n
    return stored ? { ...rest, department: stored } : rest
  })
}

export interface ProductDraft {
  title: string
  quantity: number | null
  unit: string
  department: DepartmentId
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

/** A shopping list is flat, so a project whose tasks have subtasks cannot become one. */
export const canBeShopping = (nodes: Node[], projectId: string): boolean =>
  childrenOf(nodes, projectId).every((n) => !hasChildren(nodes, n.id))

/** Sets a project's type, or makes it a general one. Its tasks stay as they are. */
export function setProjectType(nodes: Node[], id: string, type: ProjectType | undefined): Node[] {
  const project = nodes.find((n) => n.id === id)
  if (!project || project.parentId !== null || project.type === type || (type === 'shopping' && !canBeShopping(nodes, id))) return nodes
  return nodes.map((n) => {
    if (n.id !== id) return n
    const { type: _old, ...rest } = n
    return type ? { ...rest, type } : rest
  })
}

export interface DepartmentGroup extends Progress {
  department: Department
  items: Node[]
}

/** The items by department, in the order of the shop. Departments with nothing in them are left out. */
export function byDepartment(nodes: Node[], projectId: string): DepartmentGroup[] {
  const items = shoppingItems(nodes, projectId)
  return DEPARTMENTS.flatMap((department) => {
    const inside = items.filter((n) => departmentOf(n) === department.id)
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
