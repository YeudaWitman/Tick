import i18n from 'i18next'
import { initReactI18next } from 'react-i18next'
import { FALLBACK_LANGUAGE, LANGUAGE_STORAGE_KEY, SUPPORTED_LANGUAGES, detectLanguage, type Language } from './language'
import { en } from './locales/en'
import { he } from './locales/he'

function readStoredLanguage(): string | null {
  try {
    return localStorage.getItem(LANGUAGE_STORAGE_KEY)
  } catch {
    return null
  }
}

/** Keeps <html lang>, <html dir> and the page title in step with the current language. */
function applyToDocument(language: string) {
  document.documentElement.lang = language
  document.documentElement.dir = i18n.dir(language)
  document.title = i18n.t('app.name')
}

i18n.use(initReactI18next).init({
  resources: { en: { translation: en }, he: { translation: he } },
  lng: detectLanguage(readStoredLanguage(), navigator.languages?.length ? navigator.languages : [navigator.language]),
  fallbackLng: FALLBACK_LANGUAGE,
  supportedLngs: [...SUPPORTED_LANGUAGES],
  initAsync: false, // resources are bundled, so initialise synchronously
  interpolation: { escapeValue: false }, // React already escapes
})

applyToDocument(i18n.language)
i18n.on('languageChanged', applyToDocument)

/** Switches the app language and remembers the choice on this device. */
export function setLanguage(language: Language) {
  try {
    localStorage.setItem(LANGUAGE_STORAGE_KEY, language)
  } catch {
    /* storage unavailable: the choice just won't persist */
  }
  return i18n.changeLanguage(language)
}

export { i18n }
export { SUPPORTED_LANGUAGES, type Language } from './language'
