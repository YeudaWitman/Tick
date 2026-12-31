import { useTranslation } from 'react-i18next'
import type { AnyDepartment } from '../shopping'

/** The name to show for a department: a built-in one is translated, and one that came from a task keeps the task's name. */
export const useDepartmentName = () => {
  const { t } = useTranslation()
  return (department: AnyDepartment): string => ('name' in department ? department.name : t(`shopping.departments.${department.id}`))
}
