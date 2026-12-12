import type { Node } from '../tree'
import { applyChange, type NodeRepository } from './repository'

const KEY = 'family-tasks:nodes:v1'
const IMPORTED_KEY = 'family-tasks:local-imported:v1'

export function readLocalNodes(): Node[] {
  try {
    const raw = localStorage.getItem(KEY)
    if (!raw) return []
    const data = JSON.parse(raw)
    return Array.isArray(data) ? (data as Node[]) : []
  } catch {
    return []
  }
}

function writeLocalNodes(nodes: Node[]) {
  try {
    localStorage.setItem(KEY, JSON.stringify(nodes))
  } catch {
    /* storage full or unavailable: nothing more we can do */
  }
}

/** Nodes saved on this device that were not yet moved to a cloud space. */
export function localNodesToImport(): Node[] {
  try {
    if (localStorage.getItem(IMPORTED_KEY)) return []
  } catch {
    return []
  }
  return readLocalNodes()
}

export function markLocalNodesImported() {
  try {
    localStorage.setItem(IMPORTED_KEY, '1')
  } catch {
    /* ignore */
  }
}

/** Keeps the nodes in this browser's localStorage. Used when Firebase is not configured. */
export const localRepository: NodeRepository = {
  subscribe(onNodes) {
    onNodes(readLocalNodes())
    // Keep other open tabs of the app in sync.
    const onStorage = (e: StorageEvent) => {
      if (e.key === KEY) onNodes(readLocalNodes())
    }
    window.addEventListener('storage', onStorage)
    return () => window.removeEventListener('storage', onStorage)
  },
  async save(change) {
    writeLocalNodes(applyChange(readLocalNodes(), change))
  },
}
