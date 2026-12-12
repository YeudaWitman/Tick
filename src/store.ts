import { useCallback, useEffect, useState } from 'react'
import { addNode, deleteNode, renameNode, toggle, type Node } from './tree'

const KEY = 'family-tasks:nodes:v1'

function load(): Node[] {
  try {
    const raw = localStorage.getItem(KEY)
    if (!raw) return []
    const data = JSON.parse(raw)
    return Array.isArray(data) ? (data as Node[]) : []
  } catch {
    return []
  }
}

/** Local-first store: all nodes live in one flat list persisted to localStorage. */
export function useNodes() {
  const [nodes, setNodes] = useState<Node[]>(load)

  useEffect(() => {
    try {
      localStorage.setItem(KEY, JSON.stringify(nodes))
    } catch {
      /* storage full or unavailable: keep working in memory */
    }
  }, [nodes])

  // Keep multiple open tabs/windows in sync.
  useEffect(() => {
    const onStorage = (e: StorageEvent) => {
      if (e.key === KEY) setNodes(load())
    }
    window.addEventListener('storage', onStorage)
    return () => window.removeEventListener('storage', onStorage)
  }, [])

  const add = useCallback((parentId: string | null, title: string) => setNodes((n) => addNode(n, parentId, title)), [])
  const rename = useCallback((id: string, title: string) => setNodes((n) => renameNode(n, id, title)), [])
  const toggleNode = useCallback((id: string) => setNodes((n) => toggle(n, id)), [])
  const remove = useCallback((id: string) => setNodes((n) => deleteNode(n, id)), [])

  return { nodes, add, rename, toggle: toggleNode, remove }
}
