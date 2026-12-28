import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { AddForm } from '../components/AddForm'
import { Tank } from '../components/Tank'
import { useFullDate } from '../hooks/useFullDate'
import { MenuIcon } from '../icons'
import type { Store } from '../store'
import { checkState, childrenOf, descendantIds, dueLabel, dueUrgency, progressOf, sortByDueDate, toDateKey, type Node } from '../tree'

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
  const { nodes, add } = store
  const projects = sortByDueDate(childrenOf(nodes, null))
  const fullDate = useFullDate()
  const today = toDateKey()
  const [adding, setAdding] = useState(false)

  const dueText = (project: Node, dueDate: string): string => {
    const label = dueLabel(dueDate, today, checkState(nodes, project.id) === 'all')
    switch (label.kind) {
      case 'today':
        return t('dueDate.cardToday')
      case 'tomorrow':
        return t('dueDate.cardTomorrow')
      case 'in':
        return t('dueDate.inDays', { count: label.count })
      case 'overdue':
        return t('dueDate.overdueDays', { count: label.count })
      case 'date':
        return t('dueDate.on', { date: fullDate(dueDate) })
    }
  }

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
                    {p.dueDate && (
                      <>
                        {' · '}
                        <span className={`due-text ${dueUrgency(nodes, p.id, today)}`}>{dueText(p, p.dueDate)}</span>
                      </>
                    )}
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
