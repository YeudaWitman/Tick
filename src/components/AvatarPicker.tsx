import { useTranslation } from 'react-i18next'
import { AVATARS, type AvatarId } from '../avatars'
import { AvatarBadge } from './AvatarBadge'

/** All the animals to choose from. The ones other people have cannot be picked. */
export const AvatarPicker = ({
  current,
  taken,
  onPick,
}: {
  current: AvatarId
  taken: ReadonlySet<AvatarId>
  onPick: (id: AvatarId) => void
}) => {
  const { t } = useTranslation()
  return (
    <ul className="avatars">
      {AVATARS.map((avatar) => (
        <li key={avatar.id}>
          <button
            type="button"
            className="avatar-choice"
            aria-pressed={avatar.id === current}
            aria-label={t(`avatar.animals.${avatar.id}`)}
            disabled={avatar.id !== current && taken.has(avatar.id)}
            onClick={() => onPick(avatar.id)}
          >
            <AvatarBadge avatar={avatar} />
          </button>
        </li>
      ))}
    </ul>
  )
}
