import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { AddForm } from '../components/AddForm'
import { Tank } from '../components/Tank'
import { MenuIcon } from '../icons'
import type { Store } from '../store'
import { childrenOf, descendantIds, progressOf } from '../tree'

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
