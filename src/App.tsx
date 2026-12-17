import { useCallback, useEffect, useState, type CSSProperties } from 'react'
import { useTranslation } from 'react-i18next'
import { AddForm, AssigneePicker, Bar, Checkbox, Confirm, EditProject, NoteField, ProgressLabel, Tank, WaterHeader } from './components'
import { BackIcon, ChevronIcon, EditIcon, MenuIcon, TrashIcon } from './icons'
import { Menu } from './Menu'
import type { NodeRepository } from './data/repository'
import { useSession } from './session'
import { SettingsScreen } from './SettingsScreen'
import { useNodes } from './store'
import { useRoute } from './useRoute'
import { MAX_DEPTH, canAddChild, checkState, childrenOf, descendantIds, progressOf, type Assignee, type Node } from './tree'

/** The current name of a person: members can rename themselves, so prefer the live name. */
function usePersonName() {
  const members = useSession()?.members
  return (uid: string | undefined, fallback: string | undefined) =>
    members?.find((m) => m.uid === uid)?.displayName || fallback
}

/** Everyone a task can be assigned to: space members first, then names already typed in this space. */
function usePeople(nodes: Node[]): Assignee[] {
  const members = useSession()?.members ?? []
  const people: Assignee[] = members.filter((m) => m.displayName).map((m) => ({ uid: m.uid, name: m.displayName }))
  for (const { assignee } of nodes) {
    if (assignee && !assignee.uid && !people.some((p) => p.name === assignee.name)) people.push({ name: assignee.name })
  }
  return people
}

type Store = ReturnType<typeof useNodes>

export function App({ repo }: { repo: NodeRepository }) {
  const { t } = useTranslation()
  const session = useSession()
  const uid = session?.user.uid
  const store = useNodes(repo, {
    createdBy: uid,
    createdByName: session?.members.find((m) => m.uid === uid)?.displayName || session?.user.displayName || undefined,
  })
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
                <Tank pct={hasTasks ? pr.pct : 0} />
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
  const { nodes, add, remove, rename, setNote } = store
  const [editingProject, setEditingProject] = useState(false)
  const creator = usePersonName()(project.createdBy, project.createdByName)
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
      <WaterHeader
        title={project.title}
        pct={hasTasks ? pr.pct : 0}
        detail={hasTasks ? t('progress.doneOfTotal', { done: pr.done, total: pr.total }) : t('projects.noTasks')}
        start={
          <button type="button" className="btn-icon" onClick={onBack} aria-label={t('project.back')}>
            <BackIcon />
          </button>
        }
        end={
          <span className="water-actions-end">
            <button type="button" className="btn-icon" onClick={() => setEditingProject(true)} aria-label={t('project.edit')}>
              <EditIcon />
            </button>
            <button type="button" className="btn-icon danger" onClick={() => setConfirmId(project.id)} aria-label={t('project.delete')}>
              <TrashIcon />
            </button>
          </span>
        }
      />

      {project.note && <p className="project-description">{project.note}</p>}
      {creator && <p className="project-creator">{t('createdBy', { name: creator })}</p>}

      <ul className="tree" role="tree">
        {childrenOf(nodes, project.id).map((n, i) => (
          <Row key={n.id} node={n} store={store} onDelete={setConfirmId} color={i} />
        ))}
      </ul>

      <AddForm placeholder={t('project.newTaskPlaceholder')} onAdd={(title) => add(project.id, title)} />

      {editingProject && (
        <EditProject
          title={project.title}
          description={project.note ?? ''}
          onSave={(title, description) => {
            rename(project.id, title)
            setNote(project.id, description)
            setEditingProject(false)
          }}
          onCancel={() => setEditingProject(false)}
        />
      )}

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

function Row({
  node,
  store,
  onDelete,
  color,
}: {
  node: Node
  store: Store
  onDelete: (id: string) => void
  /** Set on top-level tasks only: picks the color of the group header. */
  color?: number
}) {
  const { t } = useTranslation()
  const { nodes, add, rename, setNote, toggle, assign } = store
  const personName = usePersonName()
  const people = usePeople(nodes)
  const [picking, setPicking] = useState(false)
  const closePicker = useCallback(() => setPicking(false), [])
  const creator = personName(node.createdBy, node.createdByName)
  const assigneeName = node.assignee && personName(node.assignee.uid, node.assignee.name)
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
    <li
      role="treeitem"
      aria-expanded={hasKids ? open : undefined}
      className={color !== undefined && hasKids ? `row-wrap group group-${color % 5}` : 'row-wrap'}
      style={{ '--p': `${pr.pct}%` } as CSSProperties}
    >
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

      {(assigneeName || creator) && (
        <div className="row-meta">
          {assigneeName && (
            <button type="button" className="assignee" onClick={() => setPicking(true)} aria-label={t('assignee.change', { name: assigneeName })}>
              {assigneeName}
            </button>
          )}
          {creator && <span className="creator">{t('createdBy', { name: creator })}</span>}
        </div>
      )}

      {/* An empty note only shows while the row menu is open, so the list stays clean. */}
      {(node.note || menu) && <NoteField note={node.note ?? ''} onSave={(note) => setNote(node.id, note)} />}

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
              setPicking(true)
              setMenu(false)
            }}
          >
            {t('assignee.action')}
          </button>
          <button
            className="btn"
            onClick={() => {
              setDraft(node.title)
              setEditing(true)
            }}
          >
            ✎ {t('task.rename')}
          </button>
          <button className="btn btn-danger-ghost" onClick={() => (setMenu(false), onDelete(node.id))}>
            {t('common.delete')}
          </button>
          {!addable && <span className="muted small">{t('task.maxDepth', { levels: MAX_DEPTH })}</span>}
        </div>
      )}

      {picking && (
        <AssigneePicker
          current={node.assignee}
          people={people}
          onPick={(assignee) => {
            assign(node.id, assignee)
            setPicking(false)
          }}
          onCancel={closePicker}
        />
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
