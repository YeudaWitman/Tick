import { useCallback, useState, type CSSProperties } from 'react'
import { useTranslation } from 'react-i18next'
import { useAvatars } from '../hooks/useAvatars'
import { useDragSort } from '../hooks/useDragSort'
import { usePeople } from '../hooks/usePeople'
import { usePersonName } from '../hooks/usePersonName'
import { ChevronIcon } from '../icons'
import type { Store } from '../store'
import { MAX_DEPTH, canAddChild, canChangeParent, checkState, childrenOf, formatQuantity, isOverdue, progressOf, toDateKey, unitsInUse, type Node } from '../tree'
import { AddForm } from './AddForm'
import { AssigneePicker } from './AssigneePicker'
import { AvatarBadge } from './AvatarBadge'
import { Bar } from './Bar'
import { Checkbox } from './Checkbox'
import { DueDateChip } from './DueDateChip'
import { DueDateEditor } from './DueDateEditor'
import { MoveControls, type RowPosition } from './MoveControls'
import { NoteField } from './NoteField'
import { ProgressLabel } from './ProgressLabel'
import { QuantityEditor } from './QuantityEditor'

export const TaskRow = ({
  node,
  store,
  onDelete,
  onChangeParent,
  color,
  onMove,
  position,
}: {
  node: Node
  store: Store
  onDelete: (id: string) => void
  onChangeParent: (id: string) => void
  /** Set on top-level tasks only: picks the color of the group header. */
  color?: number
  /** Set only while changing the order: the row then shows ways to move it, and nothing else to edit. */
  onMove?: (id: string, index: number) => void
  position: RowPosition
}) => {
  const { t } = useTranslation()
  const { nodes, add, rename, setNote, setQuantity, setDueDate, toggle, assign } = store
  const personName = usePersonName()
  const people = usePeople(nodes)
  const avatarOf = useAvatars(people)
  const [picking, setPicking] = useState(false)
  const closePicker = useCallback(() => setPicking(false), [])
  const [quantifying, setQuantifying] = useState(false)
  const closeQuantity = useCallback(() => setQuantifying(false), [])
  const [dating, setDating] = useState(false)
  const closeDate = useCallback(() => setDating(false), [])
  const assigneeName = node.assignee && personName(node.assignee.uid, node.assignee.name)
  const kids = childrenOf(nodes, node.id)
  const { listRef, handleProps } = useDragSort(kids.map((k) => k.id), onMove)
  const [open, setOpen] = useState(true)
  const [menuOpen, setMenu] = useState(false)
  const menu = menuOpen && !onMove
  const [addingChild, setAdding] = useState(false)
  const adding = addingChild && !onMove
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
      className={color !== undefined && hasKids ? `row-wrap group group-${color % 5}${open ? '' : ' is-collapsed'}` : 'row-wrap'}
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

        {!onMove && <Checkbox state={state} onClick={() => toggle(node.id)} label={node.title} />}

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
          <span className="title" onDoubleClick={() => !onMove && (setDraft(node.title), setEditing(true))}>
            {node.title}
          </span>
        )}

        {hasKids && !onMove && <ProgressLabel p={pr} />}

        {onMove ? (
          position.count > 1 && <MoveControls title={node.title} position={position} onMove={(index) => onMove(node.id, index)} />
        ) : (
          <button className="btn-icon" onClick={() => setMenu(!menu)} aria-label={t('task.moreActions')} aria-expanded={menu}>
            ⋯
          </button>
        )}
      </div>

      {hasKids && <Bar pct={pr.pct} />}

      {!onMove && (assigneeName || node.dueDate || (!hasKids && node.quantity !== undefined)) && (
        <div className="row-meta">
          {!hasKids && node.quantity !== undefined && (
            <button
              type="button"
              className="quantity"
              onClick={() => setQuantifying(true)}
              aria-label={t('quantity.change', { value: formatQuantity(node.quantity, node.unit) })}
            >
              {formatQuantity(node.quantity, node.unit)}
            </button>
          )}
          {node.dueDate && (
            <DueDateChip dueDate={node.dueDate} overdue={isOverdue(nodes, node.id, toDateKey())} onClick={() => setDating(true)} />
          )}
          {node.assignee && assigneeName && (
            <button type="button" className="assignee" onClick={() => setPicking(true)} aria-label={t('assignee.change', { name: assigneeName })}>
              <AvatarBadge avatar={avatarOf(node.assignee)} />
              {assigneeName}
            </button>
          )}
        </div>
      )}

      {quantifying && !hasKids && (
        <QuantityEditor
          quantity={node.quantity}
          unit={node.unit}
          units={unitsInUse(nodes)}
          onSave={(quantity, unit) => {
            setQuantity(node.id, quantity, unit)
            setQuantifying(false)
          }}
          onCancel={closeQuantity}
        />
      )}

      {dating && (
        <DueDateEditor
          dueDate={node.dueDate}
          onSave={(dueDate) => {
            setDueDate(node.id, dueDate)
            setDating(false)
          }}
          onCancel={closeDate}
        />
      )}

      {/* An empty note only shows while the row menu is open, so the list stays clean. */}
      {!onMove && (node.note || menu) && <NoteField note={node.note ?? ''} onSave={(note) => setNote(node.id, note)} />}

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
          {!hasKids && (
            <button
              className="btn"
              onClick={() => {
                setQuantifying(true)
                setMenu(false)
              }}
            >
              {t('quantity.action')}
            </button>
          )}
          <button
            className="btn"
            onClick={() => {
              setDating(true)
              setMenu(false)
            }}
          >
            {t('dueDate.action')}
          </button>
          <button
            className="btn"
            onClick={() => {
              setPicking(true)
              setMenu(false)
            }}
          >
            {t('assignee.action')}
          </button>
          {canChangeParent(nodes, node.id) && (
            <button className="btn" onClick={() => (setMenu(false), onChangeParent(node.id))}>
              {t('moveInto.action')}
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
        <ul className="children" role="group" ref={listRef}>
          {kids.map((k, i) => (
            <TaskRow
              key={k.id}
              node={k}
              store={store}
              onDelete={onDelete}
              onChangeParent={onChangeParent}
              onMove={onMove}
              position={{ index: i, count: kids.length, handle: handleProps(i) }}
            />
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
