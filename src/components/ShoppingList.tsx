import { useCallback, useState, type CSSProperties } from 'react'
import { useTranslation } from 'react-i18next'
import { useDepartmentName } from '../hooks/useDepartmentName'
import { SHOPPING_SORTS, useShoppingSort } from '../hooks/useShoppingSort'
import { ChevronIcon } from '../icons'
import { byDepartment, byName, shoppingItems } from '../shopping'
import type { Store } from '../store'
import type { Node } from '../tree'
import { ProductSheet } from './ProductSheet'
import { ShoppingRow } from './ShoppingRow'

/** The list of a shopping project: by department, by name or as added, and the sheet that adds and edits products. */
export const ShoppingList = ({ project, store, onDelete }: { project: Node; store: Store; onDelete: (id: string) => void }) => {
  const { t, i18n } = useTranslation()
  const departmentName = useDepartmentName()
  const { nodes, toggle, addProduct, updateProduct } = store
  const [sort, setSort] = useShoppingSort()
  const [closed, setClosed] = useState<string[]>([])
  const [adding, setAdding] = useState(false)
  const [editingId, setEditingId] = useState<string | null>(null)
  const closeSheet = useCallback(() => {
    setAdding(false)
    setEditingId(null)
  }, [])

  const items = shoppingItems(nodes, project.id)
  const editing = items.find((n) => n.id === editingId)
  const row = (n: Node) => <ShoppingRow key={n.id} node={n} nodes={nodes} onToggle={() => toggle(n.id)} onEdit={() => setEditingId(n.id)} />

  return (
    <>
      {items.length === 0 ? (
        <div className="empty">
          <p>{t('shopping.empty')}</p>
          <p className="muted">{t('shopping.emptyHint')}</p>
        </div>
      ) : (
        <div className="view-switch" role="group" aria-label={t('shopping.sortLabel')}>
          {SHOPPING_SORTS.map((s) => (
            <button key={s} type="button" aria-pressed={sort === s} onClick={() => setSort(s)}>
              {t(`shopping.sort.${s}`)}
            </button>
          ))}
        </div>
      )}

      {sort === 'department' ? (
        <div className="tree">
          {byDepartment(nodes, project.id).map(({ department, items: inside, done, total, pct }) => {
            const open = !closed.includes(department.id)
            return (
              <section
                key={department.id}
                className={open ? 'row-wrap group' : 'row-wrap group is-collapsed'}
                style={{ '--c': department.hex, '--p': `${pct}%` } as CSSProperties}
              >
                <h2 className="row department">
                  <button
                    type="button"
                    aria-expanded={open}
                    onClick={() => setClosed(open ? [...closed, department.id] : closed.filter((id) => id !== department.id))}
                  >
                    <span className="chev" data-open={open}>
                      <ChevronIcon />
                    </span>
                    <span className="title">{departmentName(department)}</span>
                    <span className="small">{t('progress.doneOfTotal', { done, total })}</span>
                  </button>
                </h2>
                {open && <ul>{inside.map(row)}</ul>}
              </section>
            )
          })}
        </div>
      ) : (
        items.length > 0 && <ul className="row-wrap shopping-flat">{(sort === 'name' ? byName(items, i18n.language) : items).map(row)}</ul>
      )}

      <button type="button" className="fab" onClick={() => setAdding(true)}>
        {t('shopping.add')}
      </button>

      {(adding || editing) && (
        <ProductSheet
          key={editing?.id ?? 'new'}
          projectId={project.id}
          product={editing}
          nodes={nodes}
          onSave={(draft) => (editing ? updateProduct(editing.id, draft) : addProduct(project.id, draft))}
          onDelete={() => {
            closeSheet()
            if (editing) onDelete(editing.id)
          }}
          onClose={closeSheet}
        />
      )}
    </>
  )
}
