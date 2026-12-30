import { useTranslation } from 'react-i18next'
import { routeToHash } from '../route'

/** Links to the privacy policy and the terms of use. */
export const LegalLinks = () => {
  const { t } = useTranslation()
  return (
    <p className="legal-links">
      <a href={routeToHash({ name: 'privacy' })}>{t('legal.privacyLink')}</a>
      <a href={routeToHash({ name: 'terms' })}>{t('legal.termsLink')}</a>
    </p>
  )
}
