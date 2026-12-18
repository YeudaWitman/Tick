import { useTranslation } from 'react-i18next'

/** The app version from package.json, plus the short commit when known. Shown at the bottom of the menu. */
export const VersionLabel = () => {
  const { t } = useTranslation()
  const label = t('menu.version', { version: __APP_VERSION__ })
  return (
    <p className="version" dir="auto">
      {label}
      {__APP_COMMIT__ && <span> · {__APP_COMMIT__}</span>}
    </p>
  )
}
