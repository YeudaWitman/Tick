import { useEffect, useRef } from 'react'
import { useTranslation } from 'react-i18next'
import { CloseIcon } from '../icons'
import { useInstall } from '../hooks/useInstall'
import { usePersonName } from '../hooks/usePersonName'
import type { Route } from '../route'
import { useSession } from '../session'
import { SUPPORT_EMAIL } from '../support'
import { AppName } from './AppName'
import { LegalLinks } from './LegalLinks'
import { VersionLabel } from './VersionLabel'

/** Side drawer with the app-level navigation: account, projects and settings. */
export const Menu = ({
  current,
  onNavigate,
  onOpenGuide,
  onOpenInstall,
  onClose,
}: {
  current: Route
  onNavigate: (route: Route) => void
  onOpenGuide: () => void
  onOpenInstall: () => void
  onClose: () => void
}) => {
  const { t } = useTranslation()
  const session = useSession()
  const personName = usePersonName()
  const install = useInstall()
  const firstItem = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    const opener = document.activeElement as HTMLElement | null
    firstItem.current?.focus()
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', onKey)
    return () => {
      window.removeEventListener('keydown', onKey)
      opener?.focus() // return focus to the menu button
    }
  }, [onClose])

  const go = (route: Route) => {
    onNavigate(route)
    onClose()
  }
  const isCurrent = (name: Route['name']) => (current.name === name ? 'page' : undefined)

  return (
    <div className="overlay drawer-overlay" onClick={onClose}>
      <nav className="drawer" role="dialog" aria-modal="true" aria-label={t('menu.title')} onClick={(e) => e.stopPropagation()}>
        <div className="drawer-head">
          <span className="drawer-title"><AppName /></span>
          <button type="button" className="btn-icon" onClick={onClose} aria-label={t('menu.close')}>
            <CloseIcon />
          </button>
        </div>
        <ul className="drawer-list">
          <li>
            {session ? (
              <button type="button" className="drawer-item" aria-label={t('menu.account')} onClick={() => go({ name: 'settings' })}>
                <span>{personName(session.user.uid, session.user.displayName ?? session.user.email ?? t('auth.guestName'))}</span>
                {session.user.isAnonymous && <span className="badge">{t('auth.guestName')}</span>}
              </button>
            ) : (
              // Local-only mode (no Firebase configured): there are no accounts yet.
              <button type="button" className="drawer-item" disabled>
                <span>{t('menu.signIn')}</span>
                <span className="badge">{t('menu.comingSoon')}</span>
              </button>
            )}
          </li>
          <li>
            <button
              ref={firstItem}
              type="button"
              className="drawer-item"
              aria-current={isCurrent('projects')}
              onClick={() => go({ name: 'projects' })}
            >
              {t('menu.projects')}
            </button>
          </li>
          <li>
            <button
              type="button"
              className="drawer-item"
              aria-current={isCurrent('settings')}
              onClick={() => go({ name: 'settings' })}
            >
              {t('menu.settings')}
            </button>
          </li>
          <li>
            <button
              type="button"
              className="drawer-item"
              onClick={() => {
                onClose()
                onOpenGuide()
              }}
            >
              {t('guide.title')}
            </button>
          </li>
          {!install.installed && (
            <li>
              <button
                type="button"
                className="drawer-item"
                onClick={() => {
                  onClose()
                  if (install.prompt) install.prompt()
                  else onOpenInstall()
                }}
              >
                {t('install.title')}
              </button>
            </li>
          )}
          {SUPPORT_EMAIL && (
            <li>
              <a className="drawer-item" href={`mailto:${SUPPORT_EMAIL}`}>
                {t('menu.contact')}
              </a>
            </li>
          )}
        </ul>
        <div className="drawer-foot">
          <LegalLinks />
          <VersionLabel />
        </div>
      </nav>
    </div>
  )
}
