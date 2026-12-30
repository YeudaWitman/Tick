import type { CSSProperties } from 'react'
import { useTranslation } from 'react-i18next'
import { projectColor } from '../projectLook'
import { formatQuantity, toDateKey, type AssignedGroup } from '../tree'
import { Checkbox } from './Checkbox'
import { useDueDateText } from './DueDateChip'

/** My tasks from every project on one screen. Editing happens inside the project. */
export const MyTasksBoard = ({
  groups,
  onToggle,
  onOpen,
}: {
  groups: AssignedGroup[]
  onToggle: (id: string) => void
  onOpen: (projectId: string) => void
}) => {
  const { t } = useTranslation()
  const dueText = useDueDateText()
  const today = toDateKey()

  if (groups.length === 0) {
    return (
      <div className="empty">
        <p>{t('projects.mineEmpty')}</p>
        <p className="muted">{t('projects.mineEmptyHint')}</p>
      </div>
    )
  }

  return (
    <ul className="tree">
      {groups.map((group) => (
        <li key={group.project.id} className="row-wrap group" style={{ '--c': projectColor(group.project).hex, '--p': `${group.pct}%` } as CSSProperties}>
          <button type="button" className="row mine-head" onClick={() => onOpen(group.project.id)}>
            <span className="title">{group.project.title}</span>
            <span className="progress-label">{t('progress.doneOfTotal', { done: group.done, total: group.total })}</span>
          </button>
          <ul>
            {group.tasks.map(({ node, path, dueDate }) => (
              <li key={node.id} className={node.done ? 'row is-done' : 'row'}>
                <Checkbox state={node.done ? 'all' : 'none'} onClick={() => onToggle(node.id)} label={node.title} />
                <span className="title">
                  {node.title}
                  {path.length > 0 && <span className="mine-sub">{path.join(' · ')}</span>}
                  {node.note && <span className="mine-sub">{node.note}</span>}
                </span>
                {node.quantity !== undefined && <span className="quantity">{formatQuantity(node.quantity, node.unit)}</span>}
                {dueDate && <span className={dueDate < today && !node.done ? 'due overdue' : 'due'}>{dueText(dueDate)}</span>}
              </li>
            ))}
          </ul>
        </li>
      ))}
    </ul>
  )
}
