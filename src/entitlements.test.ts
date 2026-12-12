import { describe, expect, it } from 'vitest'
import { PLAN_LIMITS, canAddMember, canAddProject, isPlan } from './entitlements'

describe('entitlements', () => {
  it('knows the plans', () => {
    expect(isPlan('free')).toBe(true)
    expect(isPlan('premium')).toBe(true)
    expect(isPlan('gold')).toBe(false)
  })

  it('stops adding at the free limits', () => {
    expect(canAddMember('free', PLAN_LIMITS.free.maxMembers - 1)).toBe(true)
    expect(canAddMember('free', PLAN_LIMITS.free.maxMembers)).toBe(false)
    expect(canAddProject('free', PLAN_LIMITS.free.maxProjects - 1)).toBe(true)
    expect(canAddProject('free', PLAN_LIMITS.free.maxProjects)).toBe(false)
  })

  it('premium is unlimited', () => {
    expect(canAddMember('premium', 10_000)).toBe(true)
    expect(canAddProject('premium', 10_000)).toBe(true)
  })
})
