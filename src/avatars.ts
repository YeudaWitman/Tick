// Pure avatar logic: which animal stands for which person. No React, no storage.
// Avatars are pictures and not initials, because initials collide (in Hebrew especially) and
// small children cannot read them.

/** The ids are stored with the member, so never rename one. New animals can be added at the end. */
export const AVATARS = [
  { id: 'cat', emoji: '🐱', color: '#ffd9a0' },
  { id: 'dog', emoji: '🐶', color: '#d9e6ff' },
  { id: 'rabbit', emoji: '🐰', color: '#ffc9dc' },
  { id: 'fox', emoji: '🦊', color: '#c8f0d0' },
  { id: 'bear', emoji: '🐻', color: '#ffe680' },
  { id: 'panda', emoji: '🐼', color: '#b5ead7' },
  { id: 'koala', emoji: '🐨', color: '#e0ccff' },
  { id: 'tiger', emoji: '🐯', color: '#a9e2f5' },
  { id: 'lion', emoji: '🦁', color: '#c3d1ff' },
  { id: 'frog', emoji: '🐸', color: '#ffc4b0' },
  { id: 'monkey', emoji: '🐵', color: '#cdeb9a' },
  { id: 'penguin', emoji: '🐧', color: '#ffb3ba' },
  { id: 'owl', emoji: '🦉', color: '#bde8e4' },
  { id: 'unicorn', emoji: '🦄', color: '#fff0a8' },
  { id: 'turtle', emoji: '🐢', color: '#f3c6f1' },
  { id: 'octopus', emoji: '🐙', color: '#c9f2ff' },
] as const

export type Avatar = (typeof AVATARS)[number]
export type AvatarId = Avatar['id']

/** Someone who needs an avatar. `chosen` is set when they picked one themselves. */
export interface AvatarOwner {
  uid?: string
  name: string
  chosen?: AvatarId
}

export const isAvatarId = (value: unknown): value is AvatarId => AVATARS.some((a) => a.id === value)

/** Accounts are told apart by uid, so renaming keeps the avatar. Others have only a name. */
const keyOf = ({ uid, name }: Pick<AvatarOwner, 'uid' | 'name'>): string => (uid ? `uid:${uid}` : `name:${name}`)

const startIndex = (key: string): number => {
  let hash = 0
  for (const char of key) hash = (hash * 31 + char.codePointAt(0)!) >>> 0
  return hash % AVATARS.length
}

/**
 * Gives everyone an avatar, the same one on every device. Chosen avatars come first, then members,
 * then people without an account. Nobody shares an animal until there are more people than animals.
 */
export function assignAvatars(owners: AvatarOwner[]): (person: Pick<AvatarOwner, 'uid' | 'name'>) => Avatar {
  const byKey = new Map<string, Avatar>()
  const used = new Set<AvatarId>()
  const give = (key: string, avatar: Avatar) => {
    byKey.set(key, avatar)
    used.add(avatar.id)
  }

  for (const owner of owners) {
    const chosen = AVATARS.find((a) => a.id === owner.chosen)
    if (chosen) give(keyOf(owner), chosen)
  }
  // Sorted, so the result does not depend on the order of the list.
  const rest = owners.filter((o) => !byKey.has(keyOf(o)))
  const inOrder = [...rest.filter((o) => o.uid).map(keyOf).sort(), ...rest.filter((o) => !o.uid).map(keyOf).sort()]
  for (const key of inOrder) {
    if (byKey.has(key)) continue
    const start = startIndex(key)
    const candidates = AVATARS.map((_, i) => AVATARS[(start + i) % AVATARS.length])
    give(key, candidates.find((a) => !used.has(a.id)) ?? candidates[0])
  }

  // Someone who is no longer in the list, such as a member who left, still gets a steady avatar.
  return (person) => byKey.get(keyOf(person)) ?? AVATARS[startIndex(keyOf(person))]
}
