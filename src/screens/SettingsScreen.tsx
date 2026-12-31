import { useTranslation } from 'react-i18next'
import { BackIcon } from '../icons'
import { LanguagePicker } from '../components/LanguagePicker'
import { TopBarColor } from '../components/TopBarColor'
import { AccountSection, AvatarSection, NameSection, SpaceSection } from './SettingsSections'

/** Settings page. Each setting is its own section, so new ones can be added below the language. */
export const SettingsScreen = ({ onBack }: { onBack: () => void }) => {
  const { t } = useTranslation()

  return (
    <main>
      <TopBarColor color="bg" />
      <header className="topbar">
        <button type="button" className="btn-icon" onClick={onBack} aria-label={t('settings.back')}>
          <BackIcon />
        </button>
        <h1>{t('settings.title')}</h1>
      </header>

      <section className="setting">
        <fieldset>
          <legend>{t('settings.language.title')}</legend>
          <p className="muted small">{t('settings.language.description')}</p>
          <LanguagePicker />
        </fieldset>
      </section>

      {/* These only show when signed in to a family space (cloud mode). */}
      <AccountSection />
      <NameSection />
      <AvatarSection />
      <SpaceSection />
    </main>
  )
}
