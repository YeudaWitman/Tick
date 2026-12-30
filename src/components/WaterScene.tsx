import type { CSSProperties, ReactNode } from 'react'
import { AVATARS, type AvatarId } from '../avatars'
import { waterClip } from '../water'
import { AvatarBadge } from './AvatarBadge'

const SWIMMERS: AvatarId[] = ['fox', 'panda', 'lion', 'frog']

/** Animals floating on water. A decoration for the welcome screen and the guide; `children` sit inside the water. */
export const WaterScene = ({ level, children }: { /** How full it is, in percent. */ level: number; children?: ReactNode }) => {
  return (
    <div className="water scene" style={{ '--level': `${level}%` } as CSSProperties}>
      <div className="water-fill" style={{ clipPath: waterClip(level) }} />
      <div className="swimmers" aria-hidden="true">
        {AVATARS.filter((a) => SWIMMERS.includes(a.id)).map((avatar) => (
          <AvatarBadge key={avatar.id} avatar={avatar} />
        ))}
      </div>
      {children && <div className="scene-text">{children}</div>}
    </div>
  )
}
