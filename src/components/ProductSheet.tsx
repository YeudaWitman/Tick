import { useEffect, useId, useRef, useState, type CSSProperties, type FormEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { DEPARTMENTS, departmentOf, suggestDepartment, type DepartmentId, type ProductDraft } from '../shopping'
import { NOTE_MAX_LENGTH, QUANTITY_UNIT_MAX_LENGTH, parseAmount, unitsInUse, type Node } from '../tree'

/** Bottom sheet that adds products one after the other, or edits one. The department follows the name until someone picks one. */
export const ProductSheet = ({
  product,
  nodes,
  onSave,
  onDelete,
  onClose,
}: {
  /** The product to edit. Without it the sheet adds new ones, and stays open for the next. */
  product: Node | undefined
  nodes: Node[]
  onSave: (draft: ProductDraft) => void
  onDelete: () => void
  onClose: () => void
}) => {
  const { t } = useTranslation()
  const unitsId = useId()
  const nameInput = useRef<HTMLInputElement>(null)
  const [title, setTitle] = useState(product?.title ?? '')
  const [amount, setAmount] = useState(product?.quantity === undefined ? '' : String(product.quantity))
  const [unit, setUnit] = useState(product?.unit ?? '')
  const [note, setNote] = useState(product?.note ?? '')
  const [picked, setPicked] = useState<DepartmentId | null>(null)
  const [added, setAdded] = useState('')
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  const named = title.trim() !== ''
  const suggested = suggestDepartment(nodes, title)
  const renamed = product?.title !== title
  const department = picked ?? (product && !renamed ? departmentOf(product) : suggested.department)
  const save = () => onSave({ title, quantity: parseAmount(amount), unit, department, ...(product ? { note } : {}) })

  const submit = (e: FormEvent) => {
    e.preventDefault()
    if (!named) return
    save()
    if (product) return onClose()
    setAdded(t('shopping.added', { title: title.trim() }))
    setTitle('')
    setAmount('')
    setUnit('')
    setPicked(null)
    nameInput.current?.focus()
  }
  /** Something typed and not added yet is not lost. */
  const finish = () => {
    if (named) save()
    onClose()
  }

  const heading = t(product ? 'shopping.editTitle' : 'shopping.addTitle')
  return (
    <div className="overlay sheet-overlay" onClick={onClose}>
      <form className="dialog sheet" role="dialog" aria-modal="true" aria-label={heading} onClick={(e) => e.stopPropagation()} onSubmit={submit}>
        <h2>{heading}</h2>
        <label className="field">
          <span>{t('shopping.nameLabel')}</span>
          <input ref={nameInput} autoFocus={!product} value={title} maxLength={200} enterKeyHint={product ? 'done' : 'next'} autoComplete="off" onChange={(e) => setTitle(e.target.value)} />
        </label>
        <div className="amount-fields">
          <label className="field">
            <span>{t('shopping.amountLabel')}</span>
            <input inputMode="decimal" value={amount} autoComplete="off" onChange={(e) => setAmount(e.target.value)} />
          </label>
          <label className="field">
            <span>{t('shopping.unitLabel')}</span>
            <input list={unitsId} value={unit} maxLength={QUANTITY_UNIT_MAX_LENGTH} placeholder={t('quantity.unitPlaceholder')} onChange={(e) => setUnit(e.target.value)} />
          </label>
          <datalist id={unitsId}>
            {unitsInUse(nodes).map((u) => (
              <option key={u} value={u} />
            ))}
          </datalist>
        </div>
        <div className="field" role="group" aria-label={t('shopping.departmentLabel')}>
          <span aria-hidden="true">{t('shopping.departmentLabel')}</span>
          <div className="departments">
            {DEPARTMENTS.map(({ id, emoji, hex }) => (
              <button
                key={id}
                type="button"
                className="department-choice"
                style={{ '--c': hex } as CSSProperties}
                aria-pressed={named && id === department}
                onClick={() => setPicked(id)}
              >
                <span aria-hidden="true">{emoji}</span> {t(`shopping.departments.${id}`)}
              </button>
            ))}
          </div>
          {!product && (
            <p className="department-hint">
              {named && !picked && (suggested.known ? t('shopping.recognized', { department: t(`shopping.departments.${department}`) }) : t('shopping.unknown'))}
            </p>
          )}
        </div>
        {product && (
          <label className="field">
            <span>{t('task.noteLabel')}</span>
            <textarea rows={2} maxLength={NOTE_MAX_LENGTH} value={note} placeholder={t('task.notePlaceholder')} onChange={(e) => setNote(e.target.value)} />
          </label>
        )}
        <p className="visually-hidden" role="status">
          {added}
        </p>
        <div className="dialog-actions">
          <button type="submit" className="btn btn-primary" disabled={!named}>
            {t(product ? 'common.save' : 'shopping.addNext')}
          </button>
          {product && (
            <button type="button" className="btn btn-danger-ghost" onClick={onDelete}>
              {t('common.delete')}
            </button>
          )}
          <button type="button" className="btn" onClick={product ? onClose : finish}>
            {t(product ? 'common.cancel' : 'shopping.finish')}
          </button>
        </div>
      </form>
    </div>
  )
}
