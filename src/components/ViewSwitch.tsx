import { useTranslation } from 'react-i18next'
import type { TaskView } from '../hooks/useTaskView'

/** Chooses between all the family's projects and only my own tasks. */
export const ViewSwitch = ({ view, onChange }: { view: TaskView; onChange: (view: TaskView) => void }) => {
  const { t } = useTranslation()
  return (
    <div className="view-switch" role="group" aria-label={t('projects.viewLabel')}>
      {(['all', 'mine'] as const).map((v) => (
        <button key={v} type="button" aria-pressed={view === v} onClick={() => onChange(v)}>
          {t(v === 'all' ? 'projects.viewAll' : 'projects.viewMine')}
        </button>
      ))}
    </div>
  )
}
