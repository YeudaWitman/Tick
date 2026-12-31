import { describe, expect, it } from 'vitest'
import { he } from './i18n/locales/he'
import { PRODUCTS } from './products'
import {
  addProduct, byDepartment, byName, canBeShopping, cartOrder, departmentOf, emojiOf, recognize, setDepartment, setProjectType,
  shoppingItems, soundsLikeShopping, suggestDepartment, updateProduct, type DepartmentId, type ProductDraft,
} from './shopping'
import { addNode, toggle, type Node } from './tree'

const hebrew = (he as unknown as { products: Record<string, string> }).products
const draft = (title: string, department: DepartmentId, over: Partial<ProductDraft> = {}): ProductDraft => ({ title, quantity: null, unit: '', department, ...over })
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
    expect(suggestDepartment(n, 'batteries')).toEqual({ department: 'other', known: false })
    n = setProjectType(addNode(n, null, 'Next week', 'next'), 'next', 'shopping')
    n = addProduct(n, 'next', draft('batteries ', 'cleaning'), 'b')
    expect(item(n, 'a').department).toBe('cleaning')
    expect(suggestDepartment(n, 'BATTERIES')).toEqual({ department: 'cleaning', known: true })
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

  it('only makes flat projects shopping lists', () => {
    let n = addNode(addNode([], null, 'Trip', 'trip'), 'trip', 'Food', 'food')
    expect(setProjectType(n, 'food', 'shopping')).toBe(n)
    expect(item(setProjectType(n, 'trip', 'shopping'), 'trip').type).toBe('shopping')
    n = addNode(n, 'food', 'Milk', 'milk')
    expect(canBeShopping(n, 'trip')).toBe(false)
    expect(setProjectType(n, 'trip', 'shopping')).toBe(n)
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
