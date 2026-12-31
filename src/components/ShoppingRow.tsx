import { useTranslation } from 'react-i18next'
import { usePersonName } from '../hooks/usePersonName'
import { emojiOf } from '../shopping'
import { checkState, formatQuantity, type Node } from '../tree'
import { Checkbox } from './Checkbox'

/** One thing to buy. Everything about it is changed in the sheet that the button at the end opens. */
export const ShoppingRow = ({ node, nodes, onToggle, onEdit }: { node: Node; nodes: Node[]; onToggle: () => void; onEdit: () => void }) => {
  const { t } = useTranslation()
  const personName = usePersonName()
  const state = checkState(nodes, node.id)
  // Nobody is assigned in a shopping list, but a project that became one can bring its people along.
  const assignee = node.assignee && personName(node.assignee.uid, node.assignee.name)
  return (
    <li className={state === 'all' ? 'row shopping-row is-done' : 'row shopping-row'}>
      <Checkbox state={state} onClick={onToggle} label={node.title} />
      <span className="product" aria-hidden="true">
        {emojiOf(node)}
      </span>
      <span className="title">
        {node.title}
        {(node.note || assignee) && <span className="shopping-note">{[node.note, assignee].filter(Boolean).join(' · ')}</span>}
      </span>
      {node.quantity !== undefined && <span className="amount">{formatQuantity(node.quantity, node.unit)}</span>}
      <button type="button" className="btn-icon" onClick={onEdit} aria-label={t('shopping.editItem', { title: node.title })} aria-haspopup="dialog">
        ⋯
      </button>
    </li>
  )
}
