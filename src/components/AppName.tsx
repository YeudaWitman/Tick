import { useTranslation } from 'react-i18next'

/** The app's name with its beta mark. Version 1 removes the mark from here. */
export const AppName = () => {
  const { t } = useTranslation()
  return (
    <>
      {t('app.name')} <span className="badge badge-beta">{t('app.beta')}</span>
    </>
  )
}
