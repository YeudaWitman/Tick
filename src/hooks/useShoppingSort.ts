import { useState } from 'react'

export const SHOPPING_SORTS = ['department', 'name', 'added'] as const
export type ShoppingSort = (typeof SHOPPING_SORTS)[number]

const STORAGE_KEY = 'family-tasks:shopping-sort'

const read = (): ShoppingSort => {
  try {
    const saved = localStorage.getItem(STORAGE_KEY)
    return SHOPPING_SORTS.find((s) => s === saved) ?? 'department'
  } catch {
    return 'department' // storage can be blocked
  }
}

/** How shopping lists are sorted. The last choice is remembered on this device, for all of them. */
export const useShoppingSort = (): [ShoppingSort, (sort: ShoppingSort) => void] => {
  const [sort, setSort] = useState(read)
  const choose = (next: ShoppingSort) => {
    setSort(next)
    try {
      localStorage.setItem(STORAGE_KEY, next)
    } catch {
      /* not remembered, but the sorting still works */
    }
  }
  return [sort, choose]
}
