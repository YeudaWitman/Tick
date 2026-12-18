import { useTranslation } from 'react-i18next'
import type { Progress } from '../tree'

/** Percent + "done/total", so the number is never a mystery. */
export const ProgressLabel = ({ p }: { p: Progress }) => {
  const { t } = useTranslation()
  if (p.total === 0) return null
  const counts = t('progress.doneOfTotal', { done: p.done, total: p.total })
  return (
    <span className="progress-label" title={counts}>
      <b>{p.pct}%</b>{' '}
      <span className="muted">
        {p.done}/{p.total}
      </span>
    </span>
  )
}
