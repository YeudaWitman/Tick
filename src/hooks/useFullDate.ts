import { useTranslation } from 'react-i18next'

/** Formats a "YYYY-MM-DD" day as a full date in the app language. */
export const useFullDate = () => {
  const { i18n } = useTranslation()
  return (day: string): string => {
    const [y, m, d] = day.split('-').map(Number) // built from parts: parsing the string would mean UTC
    return new Intl.DateTimeFormat(i18n.language, { day: 'numeric', month: 'long', year: 'numeric' }).format(new Date(y, m - 1, d))
  }
}
