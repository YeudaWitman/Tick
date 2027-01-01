import { useCallback, useEffect, useRef, useState } from 'react'
import { diffNodes, isEmptyChange, type NodeRepository } from './data/repository'
import type { ProjectLook } from './projectLook'
import { addProduct, removeNode, setProjectType, updateProduct, type ProductDraft, type ProjectType } from './shopping'
import { addStarter } from './starters'
import type { SeedTree } from './data/seed'
import { addNode, moveInto, moveNode, newId, renameNode, setAssignee, setDueDate, setLook, setNote, setQuantity, tickAgain, toggle, untickAll, type Assignee, type Creation, type Node } from './tree'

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
  const creation = useCallback(
    (): Creation => ({
      createdAt: Date.now(),
      ...(createdBy ? { createdBy } : {}),
      ...(createdByName ? { createdByName } : {}),
    }),
    [createdBy, createdByName],
  )
  const add = useCallback(
    (parentId: string, title: string) => apply((n) => addNode(n, parentId, title, newId(), creation())),
    [apply, creation],
  )
  const addProject = useCallback(
    (title: string, look: ProjectLook, type?: ProjectType) => {
      const id = newId()
      apply((n) => setProjectType(setLook(addNode(n, null, title, id, creation()), id, look), id, type))
    },
    [apply, creation],
  )
  /** Makes a project with tasks in it, and returns its id. */
  const start = useCallback(
    (starter: { title: string; look: ProjectLook; type?: ProjectType; tasks: SeedTree[] }) => {
      const id = newId()
      apply((n) => addStarter(n, starter, id, creation()))
      return id
    },
    [apply, creation],
  )
  const changeType = useCallback((id: string, type: ProjectType | undefined) => apply((n) => setProjectType(n, id, type)), [apply])
  const buy = useCallback(
    (projectId: string, draft: ProductDraft) => apply((n) => addProduct(n, projectId, draft, newId(), creation())),
    [apply, creation],
  )
  const changeProduct = useCallback((id: string, draft: ProductDraft) => apply((n) => updateProduct(n, id, draft)), [apply])
  const assign = useCallback((id: string, assignee: Assignee | null) => apply((n) => setAssignee(n, id, assignee)), [apply])
  const rename = useCallback((id: string, title: string) => apply((n) => renameNode(n, id, title)), [apply])
  const changeNote = useCallback((id: string, note: string) => apply((n) => setNote(n, id, note)), [apply])
  const changeQuantity = useCallback(
    (id: string, quantity: number | null, unit?: string) => apply((n) => setQuantity(n, id, quantity, unit)),
    [apply],
  )
  const changeDueDate = useCallback((id: string, dueDate: string | null) => apply((n) => setDueDate(n, id, dueDate)), [apply])
  const changeLook = useCallback((id: string, look: ProjectLook) => apply((n) => setLook(n, id, look)), [apply])
  const toggleNode = useCallback((id: string) => apply((n) => toggle(n, id)), [apply])
  const startOver = useCallback((id: string) => apply((n) => untickAll(n, id)), [apply])
  const undoStartOver = useCallback((ids: string[]) => apply((n) => tickAgain(n, ids)), [apply])
  const move = useCallback((id: string, index: number) => apply((n) => moveNode(n, id, index)), [apply])
  const changeParent = useCallback((id: string, parentId: string) => apply((n) => moveInto(n, id, parentId)), [apply])
  const remove = useCallback((id: string) => apply((n) => removeNode(n, id)), [apply])
  const dismissError = useCallback(() => setError(null), [])

  return { nodes, ready, error, dismissError, add, addProject, addStarter: start, setLook: changeLook, setType: changeType, addProduct: buy, updateProduct: changeProduct, rename, setNote: changeNote, setQuantity: changeQuantity, setDueDate: changeDueDate, assign, toggle: toggleNode, untickAll: startOver, tickAgain: undoStartOver, move, moveInto: changeParent, remove }
}

export type Store = ReturnType<typeof useNodes>
