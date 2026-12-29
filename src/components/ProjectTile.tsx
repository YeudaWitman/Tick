import type { ProjectLook } from '../projectLook'
import { projectFace } from '../projectLook'

/** The white square with a project's icon, or its first letter. Decorative: the title is always next to it. */
export const ProjectTile = ({ icon, title }: Pick<ProjectLook, 'icon'> & { title: string }) => {
  return (
    <span className="tile" aria-hidden="true">
      {projectFace({ icon, title })}
    </span>
  )
}
