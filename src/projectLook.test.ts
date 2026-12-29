import { describe, expect, it } from 'vitest'
import { PROJECT_COLORS, firstLetter, isProjectColorId, isProjectIconId, projectColor, projectFace } from './projectLook'

describe('projectColor', () => {
  it('uses the picked color', () => {
    expect(projectColor({ color: 'pink', order: 0 }).id).toBe('pink')
  })

  it('gives projects that follow each other different colors, and starts over at the end', () => {
    const ids = PROJECT_COLORS.map((_, order) => projectColor({ order }).id)
    expect(new Set(ids).size).toBe(PROJECT_COLORS.length)
    expect(projectColor({ order: PROJECT_COLORS.length }).id).toBe(ids[0])
  })

  it('copes with an unusual order', () => {
    for (const order of [-1, 2.5, -7.5]) expect(isProjectColorId(projectColor({ order }).id)).toBe(true)
  })
})

describe('projectFace', () => {
  it('shows the picked icon, or else the first letter', () => {
    expect(projectFace({ icon: 'cake', title: 'party' })).toBe('🎂')
    expect(projectFace({ title: '  party' })).toBe('P')
  })

  it('keeps a combined emoji whole and accepts a blank title', () => {
    expect(firstLetter('👨‍👩‍👧 day')).toBe('👨‍👩‍👧')
    expect(firstLetter('  ')).toBe('')
  })
})

describe('ids', () => {
  it('accepts known ids only', () => {
    expect(isProjectColorId('cyan')).toBe(true)
    expect(isProjectColorId('black')).toBe(false)
    expect(isProjectIconId('broom')).toBe(true)
    expect(isProjectIconId(undefined)).toBe(false)
  })
})
