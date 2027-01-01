import { useEffect, useId, useRef, useState, type CSSProperties, type FormEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { useDepartmentName } from '../hooks/useDepartmentName'
import { departmentsOf, listedIn, suggestDepartment, type ProductDraft } from '../shopping'
import { NOTE_MAX_LENGTH, QUANTITY_UNIT_MAX_LENGTH, parseAmount, unitsInUse, type Node } from '../tree'
import { AmountStepper } from './AmountStepper'

/** Bottom sheet that adds products one after the other, or edits one. The department follows the name until someone picks one. */
export const ProductSheet = ({
  projectId,
  product,
  nodes,
  onSave,
  onDelete,
  onClose,
}: {
  projectId: string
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
  const [picked, setPicked] = useState<string | null>(null)
  const [added, setAdded] = useState('')
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  const departmentName = useDepartmentName()
  const departments = departmentsOf(nodes, projectId)
  const named = title.trim() !== ''
  const suggested = suggestDepartment(nodes, projectId, title)
  const renamed = product?.title !== title
  const department = picked ?? (product && !renamed ? listedIn(nodes, product) : suggested.department)
  const shown = departments.find((d) => d.id === department)
  /** A unit needs an amount, so picking one starts from 1. Tapping it again takes it off. */
  const pickUnit = (next: string) => {
    setUnit(next === unit.trim() ? '' : next)
    if (parseAmount(amount) === null) setAmount('1')
  }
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
          <div className="field">
            <span aria-hidden="true">{t('shopping.amountLabel')}</span>
            <AmountStepper optional value={amount} autoComplete="off" onChange={setAmount} />
          </div>
          <label className="field">
            <span>{t('shopping.unitLabel')}</span>
            <input list={unitsId} value={unit} maxLength={QUANTITY_UNIT_MAX_LENGTH} placeholder={t('shopping.unitPlaceholder')} onChange={(e) => setUnit(e.target.value)} />
          </label>
          <datalist id={unitsId}>
            {unitsInUse(nodes).map((u) => (
              <option key={u} value={u} />
            ))}
          </datalist>
          <div className="units" role="group" aria-label={t('shopping.unitLabel')}>
            {t('shopping.units').split(',').map((u) => u.trim()).map((u) => (
              <button key={u} type="button" className="unit-choice" aria-pressed={u === unit.trim()} onClick={() => pickUnit(u)}>
                {u}
              </button>
            ))}
          </div>
        </div>
        <div className="field" role="group" aria-label={t('shopping.departmentLabel')}>
          <span aria-hidden="true">{t('shopping.departmentLabel')}</span>
          <div className="departments">
            {departments.map((d) => (
              <button
                key={d.id}
                type="button"
                className="department-choice"
                style={{ '--c': d.hex } as CSSProperties}
                aria-pressed={named && d.id === department}
                onClick={() => setPicked(d.id)}
              >
                <span aria-hidden="true">{d.emoji}</span> {departmentName(d)}
              </button>
            ))}
          </div>
          {!product && (
            <p className="department-hint">
              {named && !picked && (suggested.known && shown ? t('shopping.recognized', { department: departmentName(shown) }) : t('shopping.unknown'))}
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
