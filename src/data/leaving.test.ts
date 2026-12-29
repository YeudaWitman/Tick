import { describe, expect, it } from 'vitest'
import { leaveKind } from './leaving'

describe('leaveKind', () => {
  it('lets a member who is not the owner just leave', () => {
    expect(leaveKind('kid', 'mom', ['mom', 'kid'])).toBe('leave')
  })
  it('asks the owner for a successor while others are in the space', () => {
    expect(leaveKind('mom', 'mom', ['mom', 'kid'])).toBe('transfer')
  })
  it('deletes the space with its last member', () => {
    expect(leaveKind('mom', 'mom', ['mom'])).toBe('deleteSpace')
  })
})
