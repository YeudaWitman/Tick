import { useEffect } from 'react'
import { useTranslation } from 'react-i18next'
import { INSTALL_STEPS, installGuide } from '../install'
import { useSession } from '../session'

/** How to install Tick by hand, for browsers that have no install window of their own. */
export const InstallDialog = ({ onClose }: { onClose: () => void }) => {
  const { t } = useTranslation()
  const session = useSession()
  const guide = installGuide(navigator)

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  // Apple gives an installed app its own storage, so nobody is signed in there yet.
  const startsSignedOut = session !== null && (guide === 'ios' || guide === 'macSafari')

  return (
    <div className="overlay" onClick={onClose}>
      <div className="dialog install" role="dialog" aria-modal="true" aria-label={t('install.title')} onClick={(e) => e.stopPropagation()}>
        <h2>{t('install.title')}</h2>
        {guide === 'none' ? (
          <p>{t('install.unsupported')}</p>
        ) : (
          <>
            <p>{t('install.why')}</p>
            <ol>
              {Array.from({ length: INSTALL_STEPS[guide] }, (_, i) => (
                // The number of steps differs per guide; a test checks that every step has a text.
                <li key={i}>{t(`install.guides.${guide}.step${i + 1}` as 'install.guides.ios.step1')}</li>
              ))}
            </ol>
            {startsSignedOut && <p className="notice">{t(session.user.isAnonymous ? 'install.guestNote' : 'install.signInNote')}</p>}
            {(guide === 'android' || guide === 'desktop') && <p className="small">{t('install.already')}</p>}
          </>
        )}
        <div className="dialog-actions">
          <button type="button" className="btn btn-primary" onClick={onClose} autoFocus>
            {t('common.close')}
          </button>
        </div>
      </div>
    </div>
  )
}
