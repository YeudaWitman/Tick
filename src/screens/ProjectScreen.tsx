import { useCallback, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { AddForm } from '../components/AddForm'
import { Confirm } from '../components/Confirm'
import { EditProject } from '../components/EditProject'
import { ParentPicker } from '../components/ParentPicker'
import { TaskRow } from '../components/TaskRow'
import { WaterHeader } from '../components/WaterHeader'
import { useDragSort } from '../hooks/useDragSort'
import { useFullDate } from '../hooks/useFullDate'
import { usePersonName } from '../hooks/usePersonName'
import { BackIcon, EditIcon, ReorderIcon, TrashIcon } from '../icons'
import type { Store } from '../store'
import { canReorder, childrenOf, descendantIds, parentOptions, progressOf, type Node } from '../tree'

export const ProjectScreen = ({ project, store, onBack }: { project: Node; store: Store; onBack: () => void }) => {
  const { t } = useTranslation()
  const { nodes, add, remove, rename, setNote, setDueDate, setLook } = store
  const fullDate = useFullDate()
  const [editingProject, setEditingProject] = useState(false)
  const creator = usePersonName()(project.createdBy, project.createdByName)
  const [confirmId, setConfirmId] = useState<string | null>(null)
  const pr = progressOf(nodes, project.id)
  const hasTasks = descendantIds(nodes, project.id).length > 0
  const confirmNode = confirmId ? nodes.find((n) => n.id === confirmId) : undefined

  const tasks = childrenOf(nodes, project.id)
  const [reordering, setReordering] = useState(false)
  const [moved, setMoved] = useState('')
  const moveTask = (id: string, index: number) => {
    const task = nodes.find((n) => n.id === id)
    if (!task) return
    store.move(id, index)
    setMoved(t('reorder.moved', { title: task.title, position: index + 1, total: childrenOf(nodes, task.parentId).length }))
  }
  const [changingParentId, setChangingParentId] = useState<string | null>(null)
  const closeParentPicker = useCallback(() => setChangingParentId(null), [])
  const changingParent = nodes.find((n) => n.id === changingParentId)
  const moveTaskInto = (task: Node, parentId: string) => {
    store.moveInto(task.id, parentId)
    closeParentPicker()
    const parent = nodes.find((n) => n.id === parentId)
    setMoved(
      parent && parentId !== project.id
        ? t('moveInto.moved', { title: task.title, parent: parent.title })
        : t('moveInto.movedOut', { title: task.title }),
    )
  }
  const onMove = reordering ? moveTask : undefined
  const { listRef, handleProps } = useDragSort(tasks.map((n) => n.id), onMove)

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
      {project.dueDate && <p className="project-meta">{t('dueDate.on', { date: fullDate(project.dueDate) })}</p>}
      {creator && <p className="project-meta">{t('createdBy', { name: creator })}</p>}

      {reordering ? (
        <p className="reorder-bar muted">{t('reorder.hint')}</p>
      ) : (
        canReorder(nodes, project.id) && (
          <div className="reorder-bar">
            <button type="button" className="btn" onClick={() => setReordering(true)}>
              <ReorderIcon />
              {t('reorder.start')}
            </button>
          </div>
        )
      )}

      <ul className="tree" role="tree" ref={listRef}>
        {tasks.map((n, i) => (
          <TaskRow
            key={n.id}
            node={n}
            store={store}
            onDelete={setConfirmId}
            onChangeParent={setChangingParentId}
            color={i}
            onMove={onMove}
            position={{ index: i, count: tasks.length, handle: handleProps(i) }}
          />
        ))}
      </ul>

      {reordering ? (
        <button
          type="button"
          className="fab"
          onClick={() => {
            setReordering(false)
            setMoved('')
          }}
        >
          {t('reorder.done')}
        </button>
      ) : (
        <AddForm placeholder={t('project.newTaskPlaceholder')} onAdd={(title) => add(project.id, title)} />
      )}
      <p className="visually-hidden" role="status">
        {moved}
      </p>

      {editingProject && (
        <EditProject
          title={project.title}
          description={project.note ?? ''}
          dueDate={project.dueDate}
          order={project.order}
          look={{ color: project.color, icon: project.icon }}
          onSave={(title, description, dueDate, look) => {
            rename(project.id, title)
            setNote(project.id, description)
            setDueDate(project.id, dueDate)
            setLook(project.id, look)
            setEditingProject(false)
          }}
          onCancel={() => setEditingProject(false)}
        />
      )}

      {changingParent && (
        <ParentPicker
          title={changingParent.title}
          options={parentOptions(nodes, changingParent.id)}
          onPick={(parentId) => moveTaskInto(changingParent, parentId)}
          onCancel={closeParentPicker}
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
