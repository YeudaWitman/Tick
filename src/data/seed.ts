import { newId, type Node } from '../tree'

/** A tree described by plain data. Used for the demo content (and handy in tests). */
export interface SeedTree {
  title: string
  done?: boolean // only meaningful on leaves
  children?: SeedTree[]
}

/** Turns trees into flat nodes, keeping sibling order. Root trees become projects. */
export function buildNodes(trees: SeedTree[], makeId: () => string = newId): Node[] {
  const out: Node[] = []
  const walk = (list: SeedTree[], parentId: string | null) => {
    list.forEach((tree, order) => {
      const id = makeId()
      const isLeaf = !tree.children || tree.children.length === 0
      out.push({ id, parentId, title: tree.title, done: isLeaf && tree.done === true, order })
      if (!isLeaf) walk(tree.children!, id)
    })
  }
  walk(trees, null)
  return out
}
