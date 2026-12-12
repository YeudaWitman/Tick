import { useEffect, useState } from 'react'
import { AddForm, Bar, Checkbox, Confirm, ProgressLabel, Ring } from './components'
import { useNodes } from './store'
import {
  MAX_DEPTH,
  canAddChild,
  checkState,
  childrenOf,
  descendantIds,
  progressOf,
  type Node,
} from './tree'

type Store = ReturnType<typeof useNodes>

function useHashRoute(): [string | null, (id: string | null) => void] {
  const read = () => {
    const m = location.hash.match(/^#\/p\/(.+)$/)
    return m ? decodeURIComponent(m[1]) : null
  }
  const [id, setId] = useState<string | null>(read)
  useEffect(() => {
    const on = () => setId(read())
    window.addEventListener('hashchange', on)
    return () => window.removeEventListener('hashchange', on)
  }, [])
  const go = (next: string | null) => {
    location.hash = next ? `#/p/${encodeURIComponent(next)}` : '#/'
  }
  return [id, go]
}

export function App() {
  const store = useNodes()
  const [projectId, go] = useHashRoute()
  const project = projectId ? store.nodes.find((n) => n.id === projectId && n.parentId === null) : undefined

  return (
    <div className="app">
      {project ? (
        <ProjectScreen project={project} store={store} onBack={() => go(null)} />
      ) : (
        <ProjectsScreen store={store} onOpen={go} />
      )}
    </div>
  )
}

function ProjectsScreen({ store, onOpen }: { store: Store; onOpen: (id: string) => void }) {
  const { nodes, add } = store
  const projects = childrenOf(nodes, null)
  const [adding, setAdding] = useState(false)

  return (
    <main>
      <header className="topbar">
        <h1>הפרויקטים שלי</h1>
      </header>

      {projects.length === 0 && !adding && (
        <div className="empty">
          <p>עוד אין פרויקטים.</p>
          <p className="muted">פרויקט הוא כל דבר שרוצים לסיים: טיול, ניקיון, ארוחת שבת…</p>
        </div>
      )}

      <ul className="cards">
        {projects.map((p) => {
          const pr = progressOf(nodes, p.id)
          const hasTasks = descendantIds(nodes, p.id).length > 0
          return (
            <li key={p.id}>
              <button className="card" onClick={() => onOpen(p.id)}>
                <Ring pct={hasTasks ? pr.pct : 0} />
                <span className="card-body">
                  <span className="card-title">{p.title}</span>
                  <span className="muted">{hasTasks ? `${pr.done} מתוך ${pr.total} הושלמו` : 'אין משימות עדיין'}</span>
                </span>
              </button>
            </li>
          )
        })}
      </ul>

      {adding ? (
        <AddForm
          placeholder="שם הפרויקט"
          autoFocus
          onAdd={(t) => add(null, t)}
          onCancel={() => setAdding(false)}
        />
      ) : (
        <button className="fab" onClick={() => setAdding(true)} aria-label="פרויקט חדש">
          + פרויקט חדש
        </button>
      )}
    </main>
  )
}

function ProjectScreen({ project, store, onBack }: { project: Node; store: Store; onBack: () => void }) {
  const { nodes, add, remove } = store
  const [confirmId, setConfirmId] = useState<string | null>(null)
  const pr = progressOf(nodes, project.id)
  const hasTasks = descendantIds(nodes, project.id).length > 0
  const confirmNode = confirmId ? nodes.find((n) => n.id === confirmId) : undefined

  const askDelete = (id: string) => setConfirmId(id)
  const doDelete = () => {
    if (!confirmNode) return
    const isProject = confirmNode.parentId === null
    remove(confirmNode.id)
    setConfirmId(null)
    if (isProject) onBack()
  }

  const confirmCount = confirmNode ? descendantIds(nodes, confirmNode.id).length : 0

  return (
    <main>
      <header className="topbar">
        <button className="btn-icon" onClick={onBack} aria-label="חזרה לפרויקטים">
          ›
        </button>
        <h1>{project.title}</h1>
        <button className="btn-icon danger" onClick={() => askDelete(project.id)} aria-label="מחק פרויקט">
          🗑
        </button>
      </header>

      <section className="summary">
        <Ring pct={hasTasks ? pr.pct : 0} size={64} />
        <div>
          <div className="summary-title">{hasTasks ? `${pr.pct}% הושלמו` : 'אין משימות עדיין'}</div>
          {hasTasks && (
            <div className="muted">
              {pr.done} מתוך {pr.total}
            </div>
          )}
        </div>
      </section>

      <ul className="tree" role="tree">
        {childrenOf(nodes, project.id).map((n) => (
          <Row key={n.id} node={n} store={store} onDelete={askDelete} />
        ))}
      </ul>

      <AddForm placeholder="משימה חדשה" onAdd={(t) => add(project.id, t)} />

      {confirmNode && (
        <Confirm
          title={confirmNode.parentId === null ? 'למחוק את הפרויקט?' : 'למחוק את המשימה?'}
          body={
            confirmCount > 0
              ? `"${confirmNode.title}" ו-${confirmCount} ${confirmCount === 1 ? 'פריט שמתחתיה' : 'פריטים שמתחתיה'} יימחקו לצמיתות. אי אפשר לשחזר.`
              : `"${confirmNode.title}" יימחק לצמיתות. אי אפשר לשחזר.`
          }
          confirmLabel="מחק"
          onConfirm={doDelete}
          onCancel={() => setConfirmId(null)}
        />
      )}
    </main>
  )
}

function Row({ node, store, onDelete }: { node: Node; store: Store; onDelete: (id: string) => void }) {
  const { nodes, add, rename, toggle } = store
  const kids = childrenOf(nodes, node.id)
  const [open, setOpen] = useState(true)
  const [menu, setMenu] = useState(false)
  const [adding, setAdding] = useState(false)
  const [editing, setEditing] = useState(false)
  const [draft, setDraft] = useState(node.title)

  const state = checkState(nodes, node.id)
  const pr = progressOf(nodes, node.id)
  const addable = canAddChild(nodes, node.id)
  const hasKids = kids.length > 0

  const saveRename = () => {
    rename(node.id, draft)
    setEditing(false)
    setMenu(false)
  }

  return (
    <li role="treeitem" aria-expanded={hasKids ? open : undefined} className="row-wrap">
      <div className={`row ${state === 'all' ? 'is-done' : ''}`}>
        {hasKids ? (
          <button className="chev" onClick={() => setOpen(!open)} aria-label={open ? 'סגור' : 'פתח'}>
            {open ? '▾' : '◂'}
          </button>
        ) : (
          <span className="chev-spacer" />
        )}

        <Checkbox state={state} onClick={() => toggle(node.id)} label={node.title} />

        {editing ? (
          <form
            className="rename"
            onSubmit={(e) => {
              e.preventDefault()
              saveRename()
            }}
          >
            <input
              autoFocus
              value={draft}
              aria-label="שם המשימה"
              onChange={(e) => setDraft(e.target.value)}
              onKeyDown={(e) => e.key === 'Escape' && setEditing(false)}
              onBlur={saveRename}
            />
          </form>
        ) : (
          <span className="title" onDoubleClick={() => (setDraft(node.title), setEditing(true))}>
            {node.title}
          </span>
        )}

        {hasKids && <ProgressLabel p={pr} />}

        <button className="btn-icon" onClick={() => setMenu(!menu)} aria-label="עוד פעולות" aria-expanded={menu}>
          ⋯
        </button>
      </div>

      {hasKids && <Bar pct={pr.pct} />}

      {menu && (
        <div className="menu">
          {addable && (
            <button
              className="btn"
              onClick={() => {
                setAdding(true)
                setOpen(true)
                setMenu(false)
              }}
            >
              + תת-משימה
            </button>
          )}
          <button
            className="btn"
            onClick={() => {
              setDraft(node.title)
              setEditing(true)
            }}
          >
            ✎ שנה שם
          </button>
          <button className="btn btn-danger-ghost" onClick={() => (setMenu(false), onDelete(node.id))}>
            מחק
          </button>
          {!addable && <span className="muted small">הגעת לעומק המקסימלי ({MAX_DEPTH} רמות)</span>}
        </div>
      )}

      {(hasKids || adding) && open && (
        <ul className="children" role="group">
          {kids.map((k) => (
            <Row key={k.id} node={k} store={store} onDelete={onDelete} />
          ))}
          {adding && (
            <li>
              <AddForm
                placeholder="תת-משימה חדשה"
                autoFocus
                onAdd={(t) => add(node.id, t)}
                onCancel={() => setAdding(false)}
              />
            </li>
          )}
        </ul>
      )}
    </li>
  )
}
