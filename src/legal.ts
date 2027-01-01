// Pure logic for the privacy policy and the terms of use. The texts themselves are translations (`legal.*`).

export type LegalDoc = 'privacy' | 'terms'

/** The day the texts last changed ("YYYY-MM-DD"). Update it with every change to their meaning. */
export const LEGAL_UPDATED = '2026-12-31'

export type LegalBlock = { type: 'text'; text: string } | { type: 'list'; items: string[] }

/** Splits a section into blocks: every line is a paragraph, and lines that start with "- " form a list. */
export function legalBlocks(body: string): LegalBlock[] {
  const blocks: LegalBlock[] = []
  for (const line of body.split('\n')) {
    const text = line.trim()
    if (!text) continue
    if (!text.startsWith('- ')) {
      blocks.push({ type: 'text', text })
      continue
    }
    const last = blocks[blocks.length - 1]
    if (last?.type === 'list') last.items.push(text.slice(2))
    else blocks.push({ type: 'list', items: [text.slice(2)] })
  }
  return blocks
}
