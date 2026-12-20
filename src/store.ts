import { useCallback, useEffect, useRef, useState } from 'react'
import { diffNodes, isEmptyChange, type NodeRepository } from './data/repository'
import { addNode, deleteNode, newId, renameNode, setAssignee, setDueDate, setNote, setQuantity, toggle, type Assignee, type Creation, type Node } from './tree'

/**
 * Holds the nodes for the UI. Changes are applied to the in-memory list first (so the UI answers
 * immediately) and then saved through the repository as a minimal diff.
 */
export function useNodes(repo: NodeRepository, author: Pick<Creation, 'createdBy' | 'createdByName'> = {}) {
  const [nodes, setNodes] = useState<Node[]>([])
  const [ready, setReady] = useState(false)
  const [error, setError] = useState<Error | null>(null)
  const latest = useRef<Node[]>([])

  useEffect(() => {
    latest.current = []
    setNodes([])
    setReady(false)
    return repo.subscribe(
      (next) => {
        latest.current = next
        setNodes(next)
        setReady(true)
      },
      (e) => setError(e),
    )
  }, [repo])

  const apply = useCallback(
    (change: (current: Node[]) => Node[]) => {
      const prev = latest.current
      const next = change(prev)
      if (next === prev) return
      latest.current = next
      setNodes(next)
      const diff = diffNodes(prev, next)
      if (!isEmptyChange(diff)) repo.save(diff).catch((e: Error) => setError(e))
    },
    [repo],
  )

  const { createdBy, createdByName } = author
  const add = useCallback(
    (parentId: string | null, title: string) =>
      apply((n) =>
        addNode(n, parentId, title, newId(), {
          createdAt: Date.now(),
          ...(createdBy ? { createdBy } : {}),
          ...(createdByName ? { createdByName } : {}),
        }),
      ),
    [apply, createdBy, createdByName],
  )
  const assign = useCallback((id: string, assignee: Assignee | null) => apply((n) => setAssignee(n, id, assignee)), [apply])
  const rename = useCallback((id: string, title: string) => apply((n) => renameNode(n, id, title)), [apply])
  const changeNote = useCallback((id: string, note: string) => apply((n) => setNote(n, id, note)), [apply])
  const changeQuantity = useCallback(
    (id: string, quantity: number | null, unit?: string) => apply((n) => setQuantity(n, id, quantity, unit)),
    [apply],
  )
  const changeDueDate = useCallback((id: string, dueDate: string | null) => apply((n) => setDueDate(n, id, dueDate)), [apply])
  const toggleNode = useCallback((id: string) => apply((n) => toggle(n, id)), [apply])
  const remove = useCallback((id: string) => apply((n) => deleteNode(n, id)), [apply])
  const dismissError = useCallback(() => setError(null), [])

  return { nodes, ready, error, dismissError, add, rename, setNote: changeNote, setQuantity: changeQuantity, setDueDate: changeDueDate, assign, toggle: toggleNode, remove }
}

export type Store = ReturnType<typeof useNodes>
