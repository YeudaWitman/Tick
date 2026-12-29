import { describe, expect, it } from 'vitest'
import { AVATARS, assignAvatars, isAvatarId, type AvatarOwner } from './avatars'

const family: AvatarOwner[] = [
  { uid: 'u1', name: 'Dad' },
  { uid: 'u2', name: 'Mom' },
  { name: 'Noa' },
  { name: 'Adam' },
]

describe('assignAvatars', () => {
  it('gives everyone a different avatar', () => {
    const people = Array.from({ length: AVATARS.length }, (_, i) => ({ uid: `u${i}`, name: 'Same name' }))
    const avatarOf = assignAvatars(people)
    expect(new Set(people.map((p) => avatarOf(p).id)).size).toBe(AVATARS.length)
  })

  it('does not depend on the order of the list', () => {
    const forward = assignAvatars(family)
    const backward = assignAvatars([...family].reverse())
    for (const p of family) expect(forward(p)).toBe(backward(p))
  })

  it('uses the chosen avatar, and keeps it away from everyone else', () => {
    const taken = assignAvatars(family)({ uid: 'u2', name: 'Mom' }).id
    const avatarOf = assignAvatars([{ ...family[0], chosen: taken }, ...family.slice(1)])
    expect(avatarOf(family[0]).id).toBe(taken)
    expect(avatarOf(family[1]).id).not.toBe(taken)
  })

  it('keeps the avatars of members when people without an account are added', () => {
    const members = family.slice(0, 2)
    for (const m of members) expect(assignAvatars(family)(m)).toBe(assignAvatars(members)(m))
  })

  it('keeps the avatar of a member who changes their name', () => {
    expect(assignAvatars(family)({ uid: 'u1', name: 'Daddy' })).toBe(assignAvatars(family)(family[0]))
  })

  it('still works with more people than animals, and for someone who left', () => {
    const crowd = Array.from({ length: AVATARS.length + 5 }, (_, i) => ({ name: `Person ${i}` }))
    const avatarOf = assignAvatars(crowd)
    for (const p of crowd) expect(isAvatarId(avatarOf(p).id)).toBe(true)
    expect(isAvatarId(avatarOf({ uid: 'gone', name: 'Gone' }).id)).toBe(true)
  })
})

describe('isAvatarId', () => {
  it('accepts known ids only', () => {
    expect(isAvatarId('cat')).toBe(true)
    expect(isAvatarId('dragon')).toBe(false)
    expect(isAvatarId(undefined)).toBe(false)
  })
})
