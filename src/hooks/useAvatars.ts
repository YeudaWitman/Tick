import { assignAvatars } from '../avatars'
import { useSession } from '../session'
import type { Assignee } from '../tree'

/** Returns a function that finds a person's avatar. Pass the people without an account as well, if any. */
export const useAvatars = (people: Assignee[] = []) => {
  const members = useSession()?.members ?? []
  return assignAvatars([
    ...members.map((m) => ({ uid: m.uid, name: m.displayName, chosen: m.avatar })),
    ...people.filter((p) => !p.uid),
  ])
}
