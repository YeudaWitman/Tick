import { deleteSpace, leaveSpace, type Member } from '../data/spaces'
import { leaveKind, type LeaveKind } from '../data/leaving'
import { useSession } from '../session'

export interface Leaving {
  kind: LeaveKind
  spaceName: string
  /** The members who can take over. Empty unless the owner has to pick one. */
  successors: Member[]
  /** Ends the membership. Pass the new owner when `successors` is not empty. */
  leave: (newOwnerUid?: string) => Promise<void>
}

/** How the signed-in person can leave their space, or null when they are not in one. */
export const useLeaving = (): Leaving | null => {
  const session = useSession()
  if (!session) return null
  const { db, space, members, user } = session
  const kind = leaveKind(user.uid, space.ownerUid, members.map((m) => m.uid))
  const ids = { spaceId: space.id, uid: user.uid }
  return {
    kind,
    spaceName: space.name,
    successors: kind === 'transfer' ? members.filter((m) => m.uid !== user.uid) : [],
    leave: (newOwnerUid) => (kind === 'deleteSpace' ? deleteSpace(db, ids) : leaveSpace(db, { ...ids, newOwnerUid })),
  }
}
