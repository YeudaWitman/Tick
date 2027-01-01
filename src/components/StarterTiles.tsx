import type { CSSProperties } from 'react'
import { useTranslation } from 'react-i18next'
import { projectColor, projectFace } from '../projectLook'
import { STARTERS, type Starter } from '../starters'

/** The ready-made projects to start from: tiles on the empty screen, or one row to scroll in the new project sheet. */
export const StarterTiles = ({ row = false, onPick }: { row?: boolean; onPick: (starter: Starter) => void }) => {
  const { t } = useTranslation()
  return (
    <ul className={row ? 'starters is-row' : 'starters'} aria-label={t('starters.title')}>
      {STARTERS.map((starter) => {
        const name = t(`starters.names.${starter.id}`)
        return (
          <li key={starter.id}>
            <button type="button" className="starter" style={{ '--c': projectColor({ ...starter.look, order: 0 }).hex } as CSSProperties} onClick={() => onPick(starter)}>
              <span className="starter-face" aria-hidden="true">
                {projectFace({ icon: starter.look.icon, title: name })}
              </span>
              {name}
            </button>
          </li>
        )
      })}
    </ul>
  )
}
