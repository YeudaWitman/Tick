import type { CSSProperties } from 'react'
import type { Avatar } from '../avatars'

/** The round picture of a person. Decorative: the name is always written or labelled next to it. */
export const AvatarBadge = ({ avatar }: { avatar: Avatar }) => {
  return (
    <span className="avatar" style={{ '--avatar': avatar.color } as CSSProperties} aria-hidden="true">
      {avatar.emoji}
    </span>
  )
}
