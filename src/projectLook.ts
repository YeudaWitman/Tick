// Pure logic for how a project looks on the list: its color and its icon. No React, no storage.

/** The ids are stored with the project, so never rename one. New colors can be added at the end. */
export const PROJECT_COLORS = [
  { id: 'cyan', hex: '#6fdde3' },
  { id: 'yellow', hex: '#ffc93c' },
  { id: 'green', hex: '#8fd16a' },
  { id: 'purple', hex: '#c3a6ff' },
  { id: 'coral', hex: '#ff8a70' },
  { id: 'pink', hex: '#ff9fcb' },
] as const

/** The ids are stored with the project, so never rename one. New icons can be added at the end. */
export const PROJECT_ICONS = [
  { id: 'beach', emoji: '🏖️' },
  { id: 'suitcase', emoji: '🧳' },
  { id: 'food', emoji: '🍲' },
  { id: 'cart', emoji: '🛒' },
  { id: 'cake', emoji: '🎂' },
  { id: 'gift', emoji: '🎁' },
  { id: 'broom', emoji: '🧹' },
  { id: 'house', emoji: '🏡' },
  { id: 'wrench', emoji: '🔧' },
  { id: 'car', emoji: '🚗' },
  { id: 'books', emoji: '📚' },
  { id: 'art', emoji: '🎨' },
  { id: 'ball', emoji: '⚽' },
  { id: 'music', emoji: '🎵' },
  { id: 'work', emoji: '💼' },
  { id: 'plant', emoji: '🌱' },
  { id: 'paw', emoji: '🐾' },
] as const

export type ProjectColor = (typeof PROJECT_COLORS)[number]
export type ProjectColorId = ProjectColor['id']
export type ProjectIconId = (typeof PROJECT_ICONS)[number]['id']

/** Only what someone picked. Without a color the project gets one by its place; without an icon it shows its first letter. */
export interface ProjectLook {
  color?: ProjectColorId
  icon?: ProjectIconId
}

export const isProjectColorId = (value: unknown): value is ProjectColorId => PROJECT_COLORS.some((c) => c.id === value)
export const isProjectIconId = (value: unknown): value is ProjectIconId => PROJECT_ICONS.some((i) => i.id === value)

/** The picked color, or one that follows from `order`: steady for a project, and different from the one before it. */
export function projectColor({ color, order }: Pick<ProjectLook, 'color'> & { order: number }): ProjectColor {
  const count = PROJECT_COLORS.length
  return PROJECT_COLORS.find((c) => c.id === color) ?? PROJECT_COLORS[((Math.trunc(order) % count) + count) % count]
}

/** The first character of a title, keeping an emoji made of several code points in one piece. */
export function firstLetter(title: string): string {
  const clean = title.trim()
  const first =
    'Segmenter' in Intl ? [...new Intl.Segmenter().segment(clean)][0]?.segment : Array.from(clean)[0]
  return (first ?? '').toUpperCase()
}

/** What the project's tile shows: the picked icon, or the first letter of its title. */
export const projectFace = ({ icon, title }: Pick<ProjectLook, 'icon'> & { title: string }): string =>
  PROJECT_ICONS.find((i) => i.id === icon)?.emoji ?? firstLetter(title)
