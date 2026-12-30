import { describe, expect, it } from 'vitest'
import { INSTALL_STEPS, installGuide } from './install'
import { en } from './i18n/locales/en'

const guide = (userAgent: string, maxTouchPoints = 0) => installGuide({ userAgent, maxTouchPoints })
const MAC_SAFARI = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.0 Safari/605.1.15'
const WINDOWS_CHROME = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/150.0.0.0 Safari/537.36'

describe('installGuide', () => {
  it('knows iPhones in every browser, and iPads that look like a Mac', () => {
    expect(guide('Mozilla/5.0 (iPhone; CPU iPhone OS 18_6 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.0 Mobile/15E148 Safari/604.1', 5)).toBe('ios')
    expect(guide('Mozilla/5.0 (iPhone; CPU iPhone OS 18_6 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) CriOS/150.0 Mobile/15E148 Safari/604.1', 5)).toBe('ios')
    expect(guide(MAC_SAFARI, 5)).toBe('ios')
  })

  it('tells computers and Android apart', () => {
    expect(guide(MAC_SAFARI)).toBe('macSafari')
    expect(guide(WINDOWS_CHROME)).toBe('desktop')
    expect(guide(WINDOWS_CHROME, 10)).toBe('desktop') // a laptop with a touch screen
    expect(guide('Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/150.0.0.0 Mobile Safari/537.36', 5)).toBe('android')
    expect(guide('Mozilla/5.0 (Android 16; Mobile; rv:148.0) Gecko/148.0 Firefox/148.0', 5)).toBe('android')
  })

  it('knows that Firefox installs web apps only on Windows', () => {
    expect(guide('Mozilla/5.0 (Windows NT 10.0; Win64; x64; rv:148.0) Gecko/20100101 Firefox/148.0')).toBe('firefoxWindows')
    expect(guide('Mozilla/5.0 (X11; Linux x86_64; rv:148.0) Gecko/20100101 Firefox/148.0')).toBe('none')
  })

  it('has a text for every step', () => {
    for (const [name, steps] of Object.entries(INSTALL_STEPS)) {
      const texts = Object.keys(en.install.guides[name as keyof typeof INSTALL_STEPS])
      expect([name, texts]).toEqual([name, Array.from({ length: steps }, (_, i) => `step${i + 1}`)])
    }
  })
})
