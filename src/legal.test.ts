import { describe, expect, it } from 'vitest'
import { legalBlocks } from './legal'

describe('legalBlocks', () => {
  it('turns every line into a paragraph', () => {
    expect(legalBlocks('One.\n\nTwo.')).toEqual([
      { type: 'text', text: 'One.' },
      { type: 'text', text: 'Two.' },
    ])
  })

  it('groups list lines that follow each other', () => {
    expect(legalBlocks('- a\n- b\nText - with a dash\n- c')).toEqual([
      { type: 'list', items: ['a', 'b'] },
      { type: 'text', text: 'Text - with a dash' },
      { type: 'list', items: ['c'] },
    ])
  })
})
