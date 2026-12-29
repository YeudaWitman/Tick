import type { CSSProperties } from 'react'
import { useTranslation } from 'react-i18next'
import type { Avatar } from '../avatars'
import { useFullDate } from '../hooks/useFullDate'
import { projectColor } from '../projectLook'
import { assigneesOf, checkState, dueLabel, dueUrgency, hasChildren, progressOf, type Assignee, type Node } from '../tree'
import { AvatarBadge } from './AvatarBadge'
import { ProjectTile } from './ProjectTile'

const MAX_AVATARS = 3

/** A project on the list. The card itself fills up with the project's color. */
export const ProjectCard = ({
  project,
  nodes,
  today,
  avatarOf,
  onOpen,
}: {
  project: Node
  nodes: Node[]
  today: string
  avatarOf: (person: Assignee) => Avatar
  onOpen: () => void
}) => {
  const { t } = useTranslation()
  const fullDate = useFullDate()
  const hasTasks = hasChildren(nodes, project.id)
  const progress = progressOf(nodes, project.id)
  const finished = hasTasks && checkState(nodes, project.id) === 'all'
  const people = assigneesOf(nodes, project.id)

  const dueText = (dueDate: string): string => {
    const label = dueLabel(dueDate, today, finished)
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

  const style = { '--c': projectColor(project).hex, '--p': `${hasTasks ? progress.pct : 0}%` } as CSSProperties
  return (
    <button type="button" className="card" style={style} onClick={onOpen}>
      <ProjectTile icon={project.icon} title={project.title} />
      <span className="card-body">
        <span className="card-title">{project.title}</span>
        <span className="card-count">
          {hasTasks ? t('projects.completedCount', { done: progress.done, total: progress.total }) : t('projects.noTasks')}
        </span>
        {project.dueDate && (
          <span className={`card-due due-text ${dueUrgency(nodes, project.id, today)}`}>{dueText(project.dueDate)}</span>
        )}
      </span>
      <span className="card-side">
        {hasTasks && <b className={finished ? 'card-done' : 'card-pct'}>{finished ? `✓ ${t('projects.done')}` : `${progress.pct}%`}</b>}
        {people.length > 0 && (
          <>
            <span className="visually-hidden">{t('projects.people', { names: people.map((p) => p.name).join(', ') })}</span>
            <span className="card-people" aria-hidden="true">
              {people.slice(0, MAX_AVATARS).map((p) => (
                <AvatarBadge key={p.uid ?? `name:${p.name}`} avatar={avatarOf(p)} />
              ))}
              {people.length > MAX_AVATARS && (
                <span className="card-more" dir="ltr">
                  +{people.length - MAX_AVATARS}
                </span>
              )}
            </span>
          </>
        )}
      </span>
    </button>
  )
}
