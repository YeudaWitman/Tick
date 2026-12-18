import { useTranslation } from 'react-i18next'
import { SUPPORTED_LANGUAGES, setLanguage } from '../i18n'

/** Radio choice of the app language. Each language is named in its own language and direction. */
export const LanguagePicker = () => {
  const { i18n } = useTranslation()
  return (
    <div className="choices" role="radiogroup">
      {SUPPORTED_LANGUAGES.map((code) => {
        const selected = i18n.resolvedLanguage === code
        return (
          <label key={code} className={`choice ${selected ? 'is-selected' : ''}`}>
            <input type="radio" name="language" value={code} checked={selected} onChange={() => setLanguage(code)} />
            <span lang={code} dir={i18n.dir(code)}>
              {i18n.getFixedT(code)('language.name')}
            </span>
          </label>
        )
      })}
    </div>
  )
}
