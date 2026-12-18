import { useSession } from '../session'
import type { Assignee, Node } from '../tree'

/** Everyone a task can be assigned to: space members first, then names already typed in this space. */
export const usePeople = (nodes: Node[]): Assignee[] => {
  const members = useSession()?.members ?? []
  const people: Assignee[] = members.filter((m) => m.displayName).map((m) => ({ uid: m.uid, name: m.displayName }))
  for (const { assignee } of nodes) {
    if (assignee && !assignee.uid && !people.some((p) => p.name === assignee.name)) people.push({ name: assignee.name })
  }
  return people
}
