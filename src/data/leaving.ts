// Pure logic: what has to happen to a space when someone leaves it.

/**
 *  - leave: just end the membership;
 *  - transfer: the owner has to pick a new owner first;
 *  - deleteSpace: nobody else is left, so the space goes too.
 */
export type LeaveKind = 'leave' | 'transfer' | 'deleteSpace'

export function leaveKind(uid: string, ownerUid: string, memberUids: string[]): LeaveKind {
  if (uid !== ownerUid) return 'leave'
  return memberUids.some((m) => m !== uid) ? 'transfer' : 'deleteSpace'
}
