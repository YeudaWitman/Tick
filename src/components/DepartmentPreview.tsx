import { useTranslation } from 'react-i18next'
import type { DepartmentHeading } from '../shopping'

/** Shown before a project with subtasks becomes a shopping list: which tasks turn into departments, and what happens to the rest. */
export const DepartmentPreview = ({ headings }: { headings: DepartmentHeading[] }) => {
  const { t } = useTranslation()
  return (
    <div className="department-preview" role="status">
      <p>{t('shopping.previewTitle')}</p>
      <ul>
        {headings.map(({ id, title, joins, count }) => (
          <li key={id}>
            <strong>{title}</strong> · {t('shopping.previewCount', { count })}
            {joins && ` · ${t('shopping.previewJoins', { department: t(`shopping.departments.${joins}`) })}`}
          </li>
        ))}
      </ul>
      <p>
        {headings.some((h) => h.nested) && `${t('shopping.previewNested')} `}
        {t('shopping.previewBack')}
      </p>
    </div>
  )
}
