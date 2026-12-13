import { useCallback, useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { AddForm, Bar, Checkbox, Confirm, ProgressLabel, Ring } from './components'
import { BackIcon, ChevronIcon, MenuIcon } from './icons'
import { Menu } from './Menu'
import type { NodeRepository } from './data/repository'
import { SettingsScreen } from './SettingsScreen'
import { useNodes } from './store'
import { useRoute } from './useRoute'
import { MAX_DEPTH, NOTE_MAX_LENGTH, canAddChild, checkState, childrenOf, descendantIds, progressOf, type Node } from './tree'

type Store = ReturnType<typeof useNodes>

export function App({ repo }: { repo: NodeRepository }) {
  const { t } = useTranslation()
  const store = useNodes(repo)
  const [route, navigate] = useRoute()
  const [menuOpen, setMenuOpen] = useState(false)
  const closeMenu = useCallback(() => setMenuOpen(false), [])

  // An invite link has no meaning once you are in a space: go to the projects list.
  useEffect(() => {
    if (route.name === 'join') navigate({ name: 'projects' })
  }, [route, navigate])

  const project =
    route.name === 'project' ? store.nodes.find((n) => n.id === route.id && n.parentId === null) : undefined

  let screen
  if (route.name === 'settings') {
    screen = <SettingsScreen onBack={() => navigate({ name: 'projects' })} />
  } else if (!store.ready) {
    screen = (
      <main className="centered">
        <p className="muted">{t('common.loading')}</p>
      </main>
    )
  } else if (project) {
    screen = <ProjectScreen project={project} store={store} onBack={() => navigate({ name: 'projects' })} />
  } else {
    screen = (
      <ProjectsScreen
        store={store}
        onOpen={(id) => navigate({ name: 'project', id })}
        onOpenMenu={() => setMenuOpen(true)}
      />
    )
  }

  return (
    <div className="app">
      {store.error && (
        <div className="banner" role="alert">
          <span>{t('errors.saveFailed')}</span>
          <button type="button" className="btn" onClick={store.dismissError}>
            {t('common.close')}
          </button>
        </div>
      )}
      {screen}
      {menuOpen && <Menu current={route} onNavigate={navigate} onClose={closeMenu} />}
    </div>
  )
}

function ProjectsScreen({
  store,
  onOpen,
  onOpenMenu,
}: {
  store: Store
  onOpen: (id: string) => void
  onOpenMenu: () => void
}) {
  const { t } = useTranslation()
  const { nodes, add } = store
  const projects = childrenOf(nodes, null)
  const [adding, setAdding] = useState(false)

  return (
    <main>
      <header className="topbar">
        <button type="button" className="btn-icon" onClick={onOpenMenu} aria-label={t('menu.open')} aria-haspopup="dialog">
          <MenuIcon />
        </button>
        <h1>{t('projects.title')}</h1>
      </header>

      {projects.length === 0 && !adding && (
        <div className="empty">
          <p>{t('projects.empty')}</p>
          <p className="muted">{t('projects.emptyHint')}</p>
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
                  <span className="muted">
                    {hasTasks ? t('projects.completedCount', { done: pr.done, total: pr.total }) : t('projects.noTasks')}
                  </span>
                </span>
              </button>
            </li>
          )
        })}
      </ul>

      {adding ? (
        <AddForm
          placeholder={t('projects.newPlaceholder')}
          autoFocus
          onAdd={(title) => add(null, title)}
          onCancel={() => setAdding(false)}
        />
      ) : (
        <button className="fab" onClick={() => setAdding(true)}>
          {t('projects.new')}
        </button>
      )}
    </main>
  )
}

function ProjectScreen({ project, store, onBack }: { project: Node; store: Store; onBack: () => void }) {
  const { t } = useTranslation()
  const { nodes, add, remove } = store
  const [confirmId, setConfirmId] = useState<string | null>(null)
  const pr = progressOf(nodes, project.id)
  const hasTasks = descendantIds(nodes, project.id).length > 0
  const confirmNode = confirmId ? nodes.find((n) => n.id === confirmId) : undefined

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
        <button className="btn-icon" onClick={onBack} aria-label={t('project.back')}>
          <BackIcon />
        </button>
        <h1>{project.title}</h1>
        <button className="btn-icon danger" onClick={() => setConfirmId(project.id)} aria-label={t('project.delete')}>
          🗑
        </button>
      </header>

      <section className="summary">
        <Ring pct={hasTasks ? pr.pct : 0} size={64} />
        <div>
          <div className="summary-title">{hasTasks ? t('project.percentDone', { pct: pr.pct }) : t('projects.noTasks')}</div>
          {hasTasks && <div className="muted">{t('progress.doneOfTotal', { done: pr.done, total: pr.total })}</div>}
        </div>
      </section>

      <ul className="tree" role="tree">
        {childrenOf(nodes, project.id).map((n) => (
          <Row key={n.id} node={n} store={store} onDelete={setConfirmId} />
        ))}
      </ul>

      <AddForm placeholder={t('project.newTaskPlaceholder')} onAdd={(title) => add(project.id, title)} />

      {confirmNode && (
        <Confirm
          title={confirmNode.parentId === null ? t('confirm.deleteProjectTitle') : t('confirm.deleteTaskTitle')}
          body={
            confirmCount > 0
              ? t('confirm.bodyWithChildren', { title: confirmNode.title, count: confirmCount })
              : t('confirm.bodyAlone', { title: confirmNode.title })
          }
          confirmLabel={t('common.delete')}
          onConfirm={doDelete}
          onCancel={() => setConfirmId(null)}
        />
      )}
    </main>
  )
}

function Row({ node, store, onDelete }: { node: Node; store: Store; onDelete: (id: string) => void }) {
  const { t } = useTranslation()
  const { nodes, add, rename, setNote, toggle } = store
  const kids = childrenOf(nodes, node.id)
  const [open, setOpen] = useState(true)
  const [menu, setMenu] = useState(false)
  const [adding, setAdding] = useState(false)
  const [editing, setEditing] = useState(false)
  const [draft, setDraft] = useState(node.title)
  const [editingNote, setEditingNote] = useState(false)
  const [noteDraft, setNoteDraft] = useState(node.note ?? '')

  const state = checkState(nodes, node.id)
  const pr = progressOf(nodes, node.id)
  const addable = canAddChild(nodes, node.id)
  const hasKids = kids.length > 0

  const saveRename = () => {
    rename(node.id, draft)
    setEditing(false)
    setMenu(false)
  }

  const saveNote = () => {
    setNote(node.id, noteDraft)
    setEditingNote(false)
  }

  return (
    <li role="treeitem" aria-expanded={hasKids ? open : undefined} className="row-wrap">
      <div className={`row ${state === 'all' ? 'is-done' : ''}`}>
        {hasKids ? (
          <button
            className="chev"
            onClick={() => setOpen(!open)}
            aria-expanded={open}
            aria-label={open ? t('task.collapse') : t('task.expand')}
          >
            <ChevronIcon />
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
              aria-label={t('task.nameLabel')}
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

        <button className="btn-icon" onClick={() => setMenu(!menu)} aria-label={t('task.moreActions')} aria-expanded={menu}>
          ⋯
        </button>
      </div>

      {hasKids && <Bar pct={pr.pct} />}

      {editingNote ? (
        <form
          className="note-form"
          onSubmit={(e) => {
            e.preventDefault()
            saveNote()
          }}
        >
          <textarea
            autoFocus
            rows={3}
            maxLength={NOTE_MAX_LENGTH}
            value={noteDraft}
            aria-label={t('task.noteLabel')}
            placeholder={t('task.notePlaceholder')}
            onChange={(e) => setNoteDraft(e.target.value)}
            onKeyDown={(e) => e.key === 'Escape' && setEditingNote(false)}
          />
          <div className="actions">
            <button type="submit" className="btn btn-primary">
              {t('task.noteSave')}
            </button>
            <button type="button" className="btn" onClick={() => setEditingNote(false)}>
              {t('common.cancel')}
            </button>
          </div>
        </form>
      ) : (
        node.note && <p className="note">{node.note}</p>
      )}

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
              {t('task.addSubtask')}
            </button>
          )}
          <button
            className="btn"
            onClick={() => {
              setDraft(node.title)
              setEditing(true)
            }}
          >
            ✎ {t('task.rename')}
          </button>
          <button
            className="btn"
            onClick={() => {
              setNoteDraft(node.note ?? '')
              setEditingNote(true)
              setMenu(false)
            }}
          >
            {node.note ? t('task.editNote') : t('task.addNote')}
          </button>
          <button className="btn btn-danger-ghost" onClick={() => (setMenu(false), onDelete(node.id))}>
            {t('common.delete')}
          </button>
          {!addable && <span className="muted small">{t('task.maxDepth', { levels: MAX_DEPTH })}</span>}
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
                placeholder={t('task.newSubtaskPlaceholder')}
                autoFocus
                onAdd={(title) => add(node.id, title)}
                onCancel={() => setAdding(false)}
              />
            </li>
          )}
        </ul>
      )}
    </li>
  )
}
