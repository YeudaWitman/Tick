import { useCallback, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { MyTasksBoard } from '../components/MyTasksBoard'
import { NewProject } from '../components/NewProject'
import { ProjectCard } from '../components/ProjectCard'
import { ViewSwitch } from '../components/ViewSwitch'
import { WaterHeader } from '../components/WaterHeader'
import { useAvatars } from '../hooks/useAvatars'
import { usePeople } from '../hooks/usePeople'
import { useTaskView } from '../hooks/useTaskView'
import { MenuIcon } from '../icons'
import { useSession } from '../session'
import type { Store } from '../store'
import { assignedTo, childrenOf, nextOrder, overallProgress, sortByDueDate, sumProgress, toDateKey } from '../tree'

export const ProjectsScreen = ({
  store,
  onOpen,
  onOpenMenu,
}: {
  store: Store
  onOpen: (id: string) => void
  onOpenMenu: () => void
}) => {
  const { t } = useTranslation()
  const { nodes, addProject, toggle } = store
  // "My tasks" needs to know who is looking, so there is no switch in local-only mode.
  const uid = useSession()?.user.uid
  const [view, setView] = useTaskView(uid)
  const avatarOf = useAvatars(usePeople(nodes))
  const [adding, setAdding] = useState(false)
  const closeNew = useCallback(() => setAdding(false), [])

  const mine = uid && view === 'mine' ? assignedTo(nodes, uid) : null
  const progress = mine ? sumProgress(mine) : overallProgress(nodes)
  const projects = sortByDueDate(childrenOf(nodes, null))
  const today = toDateKey()

  return (
    <main>
      <WaterHeader
        compact
        title={t(mine ? 'projects.viewMine' : 'projects.title')}
        pct={progress.pct}
        detail={progress.total ? t('projects.completedCount', { done: progress.done, total: progress.total }) : t('projects.noTasks')}
        start={
          <button type="button" className="btn-icon" onClick={onOpenMenu} aria-label={t('menu.open')} aria-haspopup="dialog">
            <MenuIcon />
          </button>
        }
        end={null}
      />

      {uid && <ViewSwitch view={view} onChange={setView} />}

      {mine ? (
        <MyTasksBoard groups={mine} onToggle={toggle} onOpen={onOpen} />
      ) : (
        <>
          {projects.length === 0 && (
            <div className="empty">
              <p>{t('projects.empty')}</p>
              <p className="muted">{t('projects.emptyHint')}</p>
            </div>
          )}

          <ul className="cards">
            {projects.map((p) => (
              <li key={p.id}>
                <ProjectCard project={p} nodes={nodes} today={today} avatarOf={avatarOf} onOpen={() => onOpen(p.id)} />
              </li>
            ))}
          </ul>

          <button type="button" className="fab" onClick={() => setAdding(true)}>
            {t('projects.new')}
          </button>

          {adding && (
            <NewProject
              order={nextOrder(nodes, null)}
              onCreate={(title, look, type) => {
                addProject(title, look, type)
                closeNew()
              }}
              onCancel={closeNew}
            />
          )}
        </>
      )}
    </main>
  )
}
