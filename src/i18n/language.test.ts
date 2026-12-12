import { describe, expect, it } from 'vitest'
import { FALLBACK_LANGUAGE, detectLanguage, isSupported } from './language'

describe('isSupported', () => {
  it('accepts only known language codes', () => {
    expect(isSupported('he')).toBe(true)
    expect(isSupported('en')).toBe(true)
    expect(isSupported('fr')).toBe(false)
    expect(isSupported(null)).toBe(false)
    expect(isSupported(undefined)).toBe(false)
  })
})

describe('detectLanguage', () => {
  it('prefers the saved choice over the browser language', () => {
    expect(detectLanguage('en', ['he-IL'])).toBe('en')
    expect(detectLanguage('he', ['en-US'])).toBe('he')
  })

  it('ignores an unsupported saved value', () => {
    expect(detectLanguage('xx', ['he-IL'])).toBe('he')
    expect(detectLanguage('', ['en-US'])).toBe('en')
  })

  it('uses the first supported browser language, ignoring region', () => {
    expect(detectLanguage(null, ['fr-FR', 'he-IL', 'en-US'])).toBe('he')
    expect(detectLanguage(null, ['en-GB'])).toBe('en')
  })

  it('understands the legacy Hebrew code and underscores', () => {
    expect(detectLanguage(null, ['iw'])).toBe('he')
    expect(detectLanguage(null, ['he_IL'])).toBe('he')
  })

  it('falls back when nothing matches', () => {
    expect(detectLanguage(null, ['fr-FR', 'de'])).toBe(FALLBACK_LANGUAGE)
    expect(detectLanguage(null, [])).toBe(FALLBACK_LANGUAGE)
  })
})
