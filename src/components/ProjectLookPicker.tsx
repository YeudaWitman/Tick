import type { CSSProperties } from 'react'
import { useTranslation } from 'react-i18next'
import { PROJECT_COLORS, PROJECT_ICONS, firstLetter, projectColor, type ProjectLook } from '../projectLook'
import { ProjectTile } from './ProjectTile'

/** Picks a project's color and icon, with a preview of its card. `order` decides the color until one is picked. */
export const ProjectLookPicker = ({
  title,
  order,
  look,
  onChange,
}: {
  title: string
  order: number
  look: ProjectLook
  onChange: (look: ProjectLook) => void
}) => {
  const { t } = useTranslation()
  const current = projectColor({ color: look.color, order })
  const shownTitle = title.trim() || t('projects.newPlaceholder')
  return (
    <>
      <div className="card look-preview" style={{ '--c': current.hex, '--p': '40%' } as CSSProperties} aria-hidden="true">
        <ProjectTile icon={look.icon} title={shownTitle} />
        <span className="card-title">{shownTitle}</span>
      </div>
      <div className="field" role="group" aria-label={t('project.colorLabel')}>
        <span aria-hidden="true">{t('project.colorLabel')}</span>
        <div className="look-choices">
          {PROJECT_COLORS.map(({ id, hex }) => (
            <button
              key={id}
              type="button"
              className="look-color"
              style={{ '--c': hex } as CSSProperties}
              aria-label={t(`project.colors.${id}`)}
              aria-pressed={id === current.id}
              onClick={() => onChange({ ...look, color: id })}
            />
          ))}
        </div>
      </div>
      <div className="field" role="group" aria-label={t('project.iconLabel')}>
        <span aria-hidden="true">{t('project.iconLabel')}</span>
        <div className="look-choices">
          <button
            type="button"
            className="look-icon"
            aria-label={t('project.iconLetter')}
            aria-pressed={!look.icon}
            onClick={() => onChange({ ...look, icon: undefined })}
          >
            {firstLetter(shownTitle)}
          </button>
          {PROJECT_ICONS.map(({ id, emoji }) => (
            <button
              key={id}
              type="button"
              className="look-icon"
              aria-label={t(`project.icons.${id}`)}
              aria-pressed={id === look.icon}
              onClick={() => onChange({ ...look, icon: id })}
            >
              {emoji}
            </button>
          ))}
        </div>
      </div>
    </>
  )
}
