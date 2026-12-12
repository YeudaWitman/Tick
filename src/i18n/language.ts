// Pure language helpers (no DOM access), so they can be unit-tested.

export const SUPPORTED_LANGUAGES = ['he', 'en'] as const
export type Language = (typeof SUPPORTED_LANGUAGES)[number]

/** Used when the browser language is not supported and for keys missing in a translation. */
export const FALLBACK_LANGUAGE: Language = 'en'

export const LANGUAGE_STORAGE_KEY = 'family-tasks:language'

// Some browsers still report the old ISO code for Hebrew.
const ALIASES: Record<string, Language> = { iw: 'he' }

export function isSupported(code: unknown): code is Language {
  return typeof code === 'string' && (SUPPORTED_LANGUAGES as readonly string[]).includes(code)
}

function normalize(tag: string): Language | null {
  const base = tag.trim().toLowerCase().split(/[-_]/)[0]
  const code = ALIASES[base] ?? base
  return isSupported(code) ? code : null
}

/**
 * Picks the app language: the saved choice first, then the first supported browser language,
 * then the fallback.
 */
export function detectLanguage(stored: string | null, preferred: readonly string[]): Language {
  if (isSupported(stored)) return stored
  for (const tag of preferred) {
    const match = normalize(tag)
    if (match) return match
  }
  return FALLBACK_LANGUAGE
}
