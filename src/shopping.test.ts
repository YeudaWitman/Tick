import { describe, expect, it } from 'vitest'
import { he } from './i18n/locales/he'
import { PRODUCTS } from './products'
import {
  addProduct, byDepartment, byName, builtInFor, cartOrder, departmentOf, emojiOf, headingsOf, removeNode, recognize, setDepartment, setProjectType,
  shoppingItems, soundsLikeShopping, suggestDepartment, updateProduct, type ProductDraft,
} from './shopping'
import { addNode, toggle, type Node } from './tree'

const hebrew = (he as unknown as { products: Record<string, string> }).products
const draft = (title: string, department: string, over: Partial<ProductDraft> = {}): ProductDraft => ({ title, quantity: null, unit: '', department, ...over })
const shop = (): Node[] => setProjectType(addNode([], null, 'Shopping', 'shop'), 'shop', 'shopping')
const item = (nodes: Node[], id: string) => nodes.find((n) => n.id === id)!

describe('recognizing products', () => {
  it('finds a product by any of its names, in every language', () => {
    expect(recognize('Tomatoes')?.id).toBe('tomato')
    for (const { id } of PRODUCTS) expect([id, recognize(hebrew[id].split(',')[0])?.id]).toEqual([id, id])
  })

  it('finds it inside a longer name, but not inside another word', () => {
    expect(recognize('2 bottles of milk!')?.id).toBe('milk')
    expect(recognize('Milkshake maker')).toBeUndefined()
    expect(recognize('')).toBeUndefined()
  })

  it('prefers the longer name, and frozen over everything', () => {
    expect(recognize('tomato sauce')?.department).toBe('pantry')
    expect(recognize('ground beef')?.department).toBe('meat')
    expect(recognize('Frozen green onion')?.department).toBe('frozen')
  })

  it('ignores quote marks', () => {
    expect(recognize('"Milk"')?.id).toBe('milk')
    expect(recognize(`${hebrew.yogurt.split(',')[3].trim()}'`)?.id).toBe('yogurt')
  })

  it('gives an unknown product the picture of its department', () => {
    expect(departmentOf({ title: 'Batteries' })).toBe('other')
    expect(emojiOf({ title: 'Batteries', department: 'cleaning' })).toBe('🧽')
    expect(emojiOf({ title: 'Milk', department: 'other' })).toBe('🥛')
  })

  it('knows a shopping list by its name', () => {
    expect(soundsLikeShopping('Weekend shopping')).toBe(true)
    expect(soundsLikeShopping('Summer trip')).toBe(false)
  })
})

describe('departments', () => {
  it('stores a department only when it is not the recognized one', () => {
    let n = addProduct(shop(), 'shop', draft('Milk', 'dairy', { quantity: 2, unit: 'l' }), 'milk')
    expect(item(n, 'milk')).toMatchObject({ quantity: 2, unit: 'l' })
    expect(item(n, 'milk')).not.toHaveProperty('department')
    n = setDepartment(n, 'milk', 'frozen')
    expect(item(n, 'milk').department).toBe('frozen')
    expect(item(setDepartment(n, 'milk', 'dairy'), 'milk')).not.toHaveProperty('department')
  })

  it('remembers a choice for the next item with the same name, in every shopping project', () => {
    let n = addProduct(shop(), 'shop', draft('Batteries', 'other'), 'a')
    expect(suggestDepartment(n, 'shop', 'batteries')).toEqual({ department: 'other', known: false })
    n = setProjectType(addNode(n, null, 'Next week', 'next'), 'next', 'shopping')
    n = addProduct(n, 'next', draft('batteries ', 'cleaning'), 'b')
    expect(item(n, 'a').department).toBe('cleaning')
    expect(suggestDepartment(n, 'shop', 'BATTERIES')).toEqual({ department: 'cleaning', known: true })
  })

  it('leaves tasks of general projects alone', () => {
    let n = addNode(addNode(shop(), null, 'Home', 'home'), 'home', 'Batteries', 'task')
    n = addProduct(n, 'shop', draft('Batteries', 'cleaning'), 'b')
    expect(item(n, 'task')).not.toHaveProperty('department')
  })

  it('groups the items in the order of the shop, without empty departments', () => {
    let n = addProduct(shop(), 'shop', draft('Milk', 'dairy'), 'milk')
    n = addProduct(n, 'shop', draft('Cheese', 'dairy'), 'cheese')
    n = toggle(addProduct(n, 'shop', draft('Tomatoes', 'produce'), 'tomatoes'), 'milk')
    const groups = byDepartment(n, 'shop')
    expect(groups.map((g) => [g.department.id, g.items.map((i) => i.id), g.done, g.total, g.pct])).toEqual([
      ['produce', ['tomatoes'], 0, 1, 0],
      ['dairy', ['milk', 'cheese'], 1, 2, 50],
    ])
  })
})

describe('shopping projects', () => {
  it('adds nothing for a blank name', () => {
    const n = shop()
    expect(addProduct(n, 'shop', draft('  ', 'other'), 'x')).toBe(n)
  })

  it('changes everything about an item at once', () => {
    let n = addProduct(shop(), 'shop', draft('Milk', 'dairy', { quantity: 1 }), 'x')
    n = updateProduct(n, 'x', draft('Bread', 'bakery', { note: 'Sliced' }))
    expect(item(n, 'x')).toMatchObject({ title: 'Bread', note: 'Sliced' })
    expect(item(n, 'x')).not.toHaveProperty('quantity')
    expect(departmentOf(item(n, 'x'))).toBe('bakery')
  })

  it('only gives a type to projects', () => {
    const n = addNode(addNode([], null, 'Trip', 'trip'), 'trip', 'Food', 'food')
    expect(setProjectType(n, 'food', 'shopping')).toBe(n)
  })

  it('goes back to a general project without a type', () => {
    expect(item(setProjectType(shop(), 'shop', undefined), 'shop')).not.toHaveProperty('type')
  })

  it('still lists what is under a subtask that arrived from elsewhere', () => {
    let n = addProduct(shop(), 'shop', draft('Milk', 'dairy'), 'milk')
    n = addNode(n, 'milk', 'Bread', 'bread')
    expect(shoppingItems(n, 'shop').map((i) => i.id)).toEqual(['bread'])
  })

  it('sorts by name', () => {
    const n = ['pears', 'Apples', 'milk'].reduce((all, title) => addProduct(all, 'shop', draft(title, 'other'), title), shop())
    expect(byName(shoppingItems(n, 'shop'), 'en').map((i) => i.title)).toEqual(['Apples', 'milk', 'pears'])
  })

  it('keeps things in the cart in their place and puts new ones on top', () => {
    const before = ['b', 'a']
    expect(cartOrder(before, ['a', 'b'])).toBe(before)
    expect(cartOrder(before, ['a', 'b', 'c'])).toEqual(['b', 'a', 'c'])
    expect(cartOrder(before, ['a', 'c'])).toEqual(['a', 'c'])
  })
})

describe("a project's own departments", () => {
  const add = (nodes: Node[], parent: string, ...titles: string[]) => titles.reduce((all, title) => addNode(all, parent, title, title), nodes)
  /** Party > Balloons, Cake > Candles. Dairy > Zorblax. Eggs has no heading. */
  const general = () => {
    let n = add(addNode([], null, 'Weekend', 'shop'), 'shop', 'Party', 'Dairy', 'Eggs')
    n = add(add(n, 'Party', 'Balloons', 'Cake'), 'Cake', 'Candles')
    return add(n, 'Dairy', 'Zorblax')
  }
  const list = () => setProjectType(general(), 'shop', 'shopping')
  const groups = (n: Node[]) => byDepartment(n, 'shop').map((g) => [g.department.id, g.items.map((i) => i.id)])

  it('matches a heading to a built-in department only by its whole name', () => {
    expect(['Dairy', 'milk', 'Vegetables', 'Cleaning'].map(builtInFor)).toEqual(['dairy', 'dairy', 'produce', 'cleaning'])
    expect(builtInFor(hebrew.milk.split(',')[0])).toBe('dairy')
    expect(builtInFor((he as unknown as { shopping: { departments: Record<string, string> } }).shopping.departments.meat)).toBe('meat')
    expect(builtInFor('Milk party')).toBeNull()
  })

  it('says what switching will do', () => {
    expect(headingsOf(general(), 'shop')).toEqual([
      { id: 'Party', title: 'Party', joins: null, count: 2, nested: true },
      { id: 'Dairy', title: 'Dairy', joins: 'dairy', count: 1, nested: false },
    ])
  })

  it('lists its headings first, and joins the ones that match a built-in department', () => {
    const n = list()
    expect(groups(n).slice(0, 2)).toEqual([['Party', ['Balloons', 'Candles']], ['dairy', ['Zorblax', ...(departmentOf({ title: 'Eggs' }) === 'dairy' ? ['Eggs'] : [])]]])
  })

  it('goes back to the same subtasks', () => {
    expect(setProjectType(list(), 'shop', undefined)).toEqual(general())
  })

  it('puts new products under their heading, and remembers it for the name', () => {
    let n = addProduct(list(), 'shop', draft('Hats', 'Party'), 'hats')
    expect(item(n, 'hats').parentId).toBe('Party')
    expect(suggestDepartment(n, 'shop', 'hats')).toEqual({ department: 'Party', known: true })
    n = addProduct(n, 'shop', draft('Cheese', 'dairy'), 'cheese')
    expect(item(n, 'cheese').parentId).toBe('Dairy')
  })

  it('leaves a product where it is when only its details change', () => {
    const n = updateProduct(list(), 'Candles', draft('Candles', 'Party', { quantity: 3 }))
    expect(item(n, 'Candles')).toMatchObject({ parentId: 'Cake', quantity: 3 })
  })

  it('moves a product out of its heading, and drops the heading it leaves empty', () => {
    const n = setDepartment(list(), 'Candles', 'bakery')
    expect(item(n, 'Candles')).toMatchObject({ parentId: 'shop', department: 'bakery' })
    expect(item(n, 'Cake')).toBeUndefined()
    expect(item(n, 'Party')).toBeDefined()
  })

  it('drops a department with its last product, only in shopping projects', () => {
    expect(removeNode(list(), 'Zorblax').map((n) => n.id)).not.toContain('Dairy')
    expect(removeNode(general(), 'Zorblax').map((n) => n.id)).toContain('Dairy')
    expect(removeNode(list(), 'shop')).toEqual([])
  })
})
