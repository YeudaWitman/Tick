import { createInstance } from 'i18next'
import { describe, expect, it } from 'vitest'
import { SUPPORTED_LANGUAGES } from './language'
import { en } from './locales/en'
import { he } from './locales/he'
import type { TranslationTree } from './types'

const locales: Record<string, TranslationTree> = { en, he }
const PLURAL_SUFFIX = /_(zero|one|two|few|many|other)$/

function flatten(tree: TranslationTree, prefix = ''): Map<string, string> {
  const out = new Map<string, string>()
  for (const [key, value] of Object.entries(tree)) {
    const full = prefix ? `${prefix}.${key}` : key
    if (typeof value === 'string') out.set(full, value)
    else for (const [k, v] of flatten(value, full)) out.set(k, v)
  }
  return out
}

/** Groups plural variants (key_one, key_other, ...) under their base key. */
function byBaseKey(tree: TranslationTree): Map<string, Map<string, string>> {
  const out = new Map<string, Map<string, string>>()
  for (const [key, value] of flatten(tree)) {
    const base = key.replace(PLURAL_SUFFIX, '')
    const variant = key.match(PLURAL_SUFFIX)?.[1] ?? 'default'
    if (!out.has(base)) out.set(base, new Map())
    out.get(base)!.set(variant, value)
  }
  return out
}

const variables = (text: string) => [...text.matchAll(/{{\s*(\w+)\s*}}/g)].map((m) => m[1])

describe('translations', () => {
  it('has a locale for every supported language', () => {
    for (const code of SUPPORTED_LANGUAGES) expect(locales[code]).toBeDefined()
  })

  it('defines the same keys in every language (ignoring plural suffixes)', () => {
    const reference = [...byBaseKey(en).keys()].sort()
    for (const [code, tree] of Object.entries(locales)) {
      expect([code, [...byBaseKey(tree).keys()].sort()]).toEqual([code, reference])
    }
  })

  it('uses the same interpolation variables in every language', () => {
    const vars = (tree: TranslationTree) =>
      new Map(
        [...byBaseKey(tree)].map(([base, variants]) => [base, [...new Set([...variants.values()].flatMap(variables))].sort()]),
      )
    const reference = vars(en)
    for (const [code, tree] of Object.entries(locales)) {
      expect([code, [...vars(tree)]]).toEqual([code, [...reference]])
    }
  })

  it('has no empty strings', () => {
    for (const [code, tree] of Object.entries(locales)) {
      for (const [key, value] of flatten(tree)) expect([code, key, value.trim().length > 0]).toEqual([code, key, true])
    }
  })

  it('provides every plural category the language needs', () => {
    for (const [code, tree] of Object.entries(locales)) {
      const needed = new Intl.PluralRules(code).resolvedOptions().pluralCategories
      for (const [base, variants] of byBaseKey(tree)) {
        if (variants.has('default')) continue // not a plural key
        for (const category of needed) expect([code, base, category, variants.has(category)]).toEqual([code, base, category, true])
      }
    }
  })

  it('selects the Hebrew dual form for a count of 2', async () => {
    const i18n = createInstance()
    await i18n.init({
      lng: 'he',
      resources: { he: { translation: he } },
      initAsync: false,
      interpolation: { escapeValue: false },
    })
    const confirm = he.confirm as TranslationTree
    const render = (count: number) => i18n.t('confirm.bodyWithChildren', { title: 'x', count })
    const expected = (template: string | TranslationTree, count: number) =>
      String(template).replace('{{title}}', 'x').replace('{{count}}', String(count))
    expect(render(1)).toBe(expected(confirm.bodyWithChildren_one, 1))
    expect(render(2)).toBe(expected(confirm.bodyWithChildren_two, 2))
    expect(render(5)).toBe(expected(confirm.bodyWithChildren_other, 5))
  })
})
