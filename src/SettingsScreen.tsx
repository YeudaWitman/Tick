import { useTranslation } from 'react-i18next'
import { SUPPORTED_LANGUAGES, setLanguage } from './i18n'
import { BackIcon } from './icons'

/** Settings page. Each setting is its own section, so new ones can be added below the language. */
export function SettingsScreen({ onBack }: { onBack: () => void }) {
  const { t, i18n } = useTranslation()

  return (
    <main>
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
          <div className="choices">
            {SUPPORTED_LANGUAGES.map((code) => {
              const selected = i18n.resolvedLanguage === code
              return (
                <label key={code} className={`choice ${selected ? 'is-selected' : ''}`}>
                  <input type="radio" name="language" value={code} checked={selected} onChange={() => setLanguage(code)} />
                  {/* Each language is named in its own language, in its own direction. */}
                  <span lang={code} dir={i18n.dir(code)}>
                    {i18n.getFixedT(code)('language.name')}
                  </span>
                </label>
              )
            })}
          </div>
        </fieldset>
      </section>
    </main>
  )
}
