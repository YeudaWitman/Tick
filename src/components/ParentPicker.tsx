import { useEffect, type CSSProperties } from 'react'
import { useTranslation } from 'react-i18next'
import type { ParentOption } from '../tree'

/** Chooses which task a task goes into. The first option is the project itself: no parent task. */
export const ParentPicker = ({
  title,
  options,
  onPick,
  onCancel,
}: {
  title: string
  options: ParentOption[]
  onPick: (parentId: string) => void
  onCancel: () => void
}) => {
  const { t } = useTranslation()
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onCancel()
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onCancel])

  return (
    <div className="overlay" onClick={onCancel}>
      <div className="dialog" role="dialog" aria-modal="true" aria-label={t('moveInto.title', { title })} onClick={(e) => e.stopPropagation()}>
        <h2>{t('moveInto.title', { title })}</h2>
        <ul className="parents">
          {options.map(({ node, depth, current }) => (
            <li key={node.id} style={{ '--depth': Math.max(depth - 1, 0) } as CSSProperties}>
              <button type="button" className="btn" disabled={current} onClick={() => onPick(node.id)}>
                <span>{depth === 0 ? t('moveInto.noParent') : node.title}</span>
                {current && <span className="small">{t('moveInto.current')}</span>}
              </button>
            </li>
          ))}
        </ul>
        <div className="dialog-actions">
          <button type="button" className="btn" onClick={onCancel}>
            {t('common.cancel')}
          </button>
        </div>
      </div>
    </div>
  )
}
