import { useTranslation } from 'react-i18next'
import { daysBetween, toDateKey } from '../tree'

/** Short text for a due date: "Today", "Tomorrow", "Yesterday", or the date in the app language. */
export const useDueDateText = () => {
  const { t, i18n } = useTranslation()
  return (dueDate: string): string => {
    const today = toDateKey()
    const days = daysBetween(today, dueDate)
    if (days === 0) return t('dueDate.today')
    if (days === 1) return t('dueDate.tomorrow')
    if (days === -1) return t('dueDate.yesterday')
    const [y, m, d] = dueDate.split('-').map(Number)
    const sameYear = y === Number(today.slice(0, 4))
    return new Intl.DateTimeFormat(i18n.language, { day: 'numeric', month: 'short', ...(sameYear ? {} : { year: 'numeric' }) }).format(new Date(y, m - 1, d))
  }
}

/** A button showing a due date. Red when overdue. Tapping it lets the user change the date. */
export const DueDateChip = ({ dueDate, overdue, onClick }: { dueDate: string; overdue: boolean; onClick: () => void }) => {
  const { t } = useTranslation()
  const text = useDueDateText()(dueDate)
  return (
    <button
      type="button"
      className={overdue ? 'due overdue' : 'due'}
      onClick={onClick}
      aria-label={t(overdue ? 'dueDate.changeOverdue' : 'dueDate.change', { value: text })}
    >
      {text}
    </button>
  )
}
