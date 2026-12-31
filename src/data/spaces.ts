import {
  Timestamp,
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocFromServer,
  getDocsFromServer,
  onSnapshot,
  serverTimestamp,
  setDoc,
  updateDoc,
  writeBatch,
  type DocumentData,
  type Firestore,
} from 'firebase/firestore'
import { isAvatarId, type AvatarId } from '../avatars'
import { chunk } from './repository'
import { isPlan, type Plan } from '../entitlements'
import { INVITE_VALID_DAYS, generateInviteCode } from './invite'

export type SpaceKind = 'family' | 'demo'
export type Role = 'owner' | 'member'

export interface Profile {
  spaceId: string
  displayName: string
}

export interface SpaceInfo {
  id: string
  name: string
  kind: SpaceKind
  plan: Plan
  ownerUid: string
}

export interface Member {
  uid: string
  displayName: string
  role: Role
  /** The animal this person picked. Absent until they pick one: they then get an automatic one. */
  avatar?: AvatarId
}

export interface InviteInfo {
  code: string
  spaceId: string
  spaceName: string
}

/** Thrown when an invite does not exist, was switched off, or has expired. */
export class InviteError extends Error {
  constructor() {
    super('invalid-invite')
    this.name = 'InviteError'
  }
}

/** Thrown when someone joined in the meantime, so the space may no longer be deleted. */
export class SpaceNotEmptyError extends Error {
  constructor() {
    super('space-not-empty')
    this.name = 'SpaceNotEmptyError'
  }
}

type Unsubscribe = () => void

/** The longest name a person can have in a space (the rules enforce it too). */
export const DISPLAY_NAME_MAX_LENGTH = 60

/** Data layout:
 *   users/{uid}                       profile: which space the person belongs to
 *   spaces/{spaceId}                  name, kind, plan, ownerUid
 *   spaces/{spaceId}/members/{uid}    who is in the space
 *   spaces/{spaceId}/nodes/{nodeId}   projects and tasks (see firestoreRepository.ts)
 *   invites/{code}                    invite links; the code is the secret
 */

export function subscribeProfile(
  db: Firestore,
  uid: string,
  onProfile: (profile: Profile | null) => void,
  onError: (error: Error) => void,
): Unsubscribe {
  return onSnapshot(
    doc(db, 'users', uid),
    { includeMetadataChanges: true },
    (snap) => {
      // Wait until the server has accepted the write that created the profile. The profile and the
      // membership are written together, and listening to the space before the membership exists on
      // the server is refused by the rules.
      if (snap.metadata.hasPendingWrites) return
      const data = snap.data()
      onProfile(snap.exists() && typeof data?.spaceId === 'string' ? { spaceId: data.spaceId, displayName: String(data.displayName ?? '') } : null)
    },
    onError,
  )
}

function toSpace(id: string, data: DocumentData): SpaceInfo {
  return {
    id,
    name: String(data.name ?? ''),
    kind: data.kind === 'demo' ? 'demo' : 'family',
    plan: isPlan(data.plan) ? data.plan : 'free',
    ownerUid: String(data.ownerUid ?? ''),
  }
}

export function subscribeSpace(
  db: Firestore,
  spaceId: string,
  onSpace: (space: SpaceInfo | null) => void,
  onError: (error: Error) => void,
): Unsubscribe {
  return onSnapshot(doc(db, 'spaces', spaceId), (snap) => onSpace(snap.exists() ? toSpace(snap.id, snap.data()) : null), onError)
}

function toMember(uid: string, data: DocumentData): Member {
  return {
    uid,
    displayName: String(data.displayName ?? ''),
    role: data.role === 'owner' ? 'owner' : 'member',
    ...(isAvatarId(data.avatar) ? { avatar: data.avatar } : {}),
  }
}

export function subscribeMembers(
  db: Firestore,
  spaceId: string,
  onMembers: (members: Member[]) => void,
  onError: (error: Error) => void,
): Unsubscribe {
  return onSnapshot(
    collection(db, 'spaces', spaceId, 'members'),
    (snap) =>
      onMembers(
        snap.docs
          .map((d) => toMember(d.id, d.data()))
          .sort((a, b) => (a.role === b.role ? a.displayName.localeCompare(b.displayName) : a.role === 'owner' ? -1 : 1)),
      ),
    onError,
  )
}

/** Creates a space with the caller as its owner, in one atomic write. Returns the new space id. */
export async function createSpace(
  db: Firestore,
  { uid, name, displayName, kind }: { uid: string; name: string; displayName: string; kind: SpaceKind },
): Promise<string> {
  const spaceRef = doc(collection(db, 'spaces'))
  const batch = writeBatch(db)
  batch.set(spaceRef, { name, kind, plan: 'free', ownerUid: uid, createdAt: serverTimestamp() })
  batch.set(doc(db, 'spaces', spaceRef.id, 'members', uid), { displayName, role: 'owner', joinedAt: serverTimestamp() })
  batch.set(doc(db, 'users', uid), { spaceId: spaceRef.id, displayName, createdAt: serverTimestamp() })
  await batch.commit()
  return spaceRef.id
}

/** Looks up an invite. Returns null when it is missing, switched off or expired. */
export async function getInvite(db: Firestore, code: string): Promise<InviteInfo | null> {
  const snap = await getDoc(doc(db, 'invites', code))
  if (!snap.exists()) return null
  const data = snap.data()
  const expires = data.expiresAt instanceof Timestamp ? data.expiresAt.toMillis() : 0
  if (data.active !== true || expires <= Date.now() || typeof data.spaceId !== 'string') return null
  return { code, spaceId: data.spaceId, spaceName: String(data.spaceName ?? '') }
}

/** Joins the space an invite points to. Throws InviteError when the invite is not usable. */
export async function joinSpace(db: Firestore, { uid, displayName, code }: { uid: string; displayName: string; code: string }): Promise<void> {
  const invite = await getInvite(db, code)
  if (!invite) throw new InviteError()
  const batch = writeBatch(db)
  batch.set(doc(db, 'spaces', invite.spaceId, 'members', uid), {
    displayName,
    role: 'member',
    inviteCode: code,
    joinedAt: serverTimestamp(),
  })
  batch.set(doc(db, 'users', uid), { spaceId: invite.spaceId, displayName, createdAt: serverTimestamp() })
  await batch.commit()
}

/** Turns a demo space into a real family space (owner only; the rules allow only demo to family). */
export async function convertToFamilySpace(db: Firestore, spaceId: string, name: string): Promise<void> {
  await updateDoc(doc(db, 'spaces', spaceId), { kind: 'family', name })
}

/** Saves the avatar a member picked for themselves (the rules refuse changing anyone else's). */
export async function setMemberAvatar(db: Firestore, { spaceId, uid, avatar }: { spaceId: string; uid: string; avatar: AvatarId }): Promise<void> {
  await updateDoc(doc(db, 'spaces', spaceId, 'members', uid), { avatar })
}

/** Changes a person's own name, in the space and in their profile (the rules refuse changing anyone else's). */
export async function setDisplayName(db: Firestore, { spaceId, uid, displayName }: { spaceId: string; uid: string; displayName: string }): Promise<void> {
  const batch = writeBatch(db)
  batch.update(doc(db, 'spaces', spaceId, 'members', uid), { displayName })
  batch.update(doc(db, 'users', uid), { displayName })
  await batch.commit()
}

/**
 * Ends a person's own membership and forgets the space, in one atomic write. An owner names the
 * member who takes over. The tasks stay in the space.
 */
export async function leaveSpace(db: Firestore, { spaceId, uid, newOwnerUid }: { spaceId: string; uid: string; newOwnerUid?: string }): Promise<void> {
  const space = doc(db, 'spaces', spaceId)
  await getDocFromServer(space) // fails right away when offline, where a write would wait without an end
  const batch = writeBatch(db)
  if (newOwnerUid) {
    batch.update(space, { ownerUid: newOwnerUid })
    batch.update(doc(space, 'members', newOwnerUid), { role: 'owner' })
  }
  batch.delete(doc(space, 'members', uid))
  batch.delete(doc(db, 'users', uid))
  await batch.commit()
}

/** Deletes a space with everything in it. Only for its owner, and only when nobody else is in it. */
export async function deleteSpace(db: Firestore, { spaceId, uid }: { spaceId: string; uid: string }): Promise<void> {
  const space = doc(db, 'spaces', spaceId)
  // Ask the server: the members known on this device may be out of date.
  const members = await getDocsFromServer(collection(space, 'members'))
  if (members.docs.some((m) => m.id !== uid)) throw new SpaceNotEmptyError()
  const nodes = await getDocsFromServer(collection(space, 'nodes'))
  for (const group of chunk(nodes.docs, 400)) {
    const batch = writeBatch(db)
    for (const node of group) batch.delete(node.ref)
    await batch.commit()
  }
  // The membership goes last: without it the rules refuse the writes above.
  const batch = writeBatch(db)
  batch.delete(space)
  batch.delete(doc(space, 'members', uid))
  batch.delete(doc(db, 'users', uid))
  await batch.commit()
}

/** The owner removes someone else. The invite that person used is switched off, so they cannot walk back in. */
export async function removeMember(db: Firestore, { spaceId, uid }: { spaceId: string; uid: string }): Promise<void> {
  const member = doc(db, 'spaces', spaceId, 'members', uid)
  const code: unknown = (await getDocFromServer(member)).data()?.inviteCode
  const invite = typeof code === 'string' ? await getDocFromServer(doc(db, 'invites', code)) : null
  const batch = writeBatch(db)
  batch.delete(member)
  if (invite?.exists()) batch.update(invite.ref, { active: false })
  await batch.commit()
}

/**
 * For someone who lost access to their space. When they were removed (or the space is gone), forgets
 * the space so they can create or join another one, and returns true.
 */
export async function forgetLostSpace(db: Firestore, { spaceId, uid }: { spaceId: string; uid: string }): Promise<boolean> {
  const profile = doc(db, 'users', uid)
  const [member, saved] = await Promise.all([getDocFromServer(doc(db, 'spaces', spaceId, 'members', uid)), getDocFromServer(profile)])
  if (member.exists() || saved.data()?.spaceId !== spaceId) return false
  await deleteDoc(profile)
  return true
}

/** Creates an invite code for a space. Returns the code. */
export async function createInvite(db: Firestore, { uid, spaceId, spaceName }: { uid: string; spaceId: string; spaceName: string }): Promise<string> {
  const code = generateInviteCode()
  await setDoc(doc(db, 'invites', code), {
    spaceId,
    spaceName,
    createdBy: uid,
    createdAt: serverTimestamp(),
    expiresAt: Timestamp.fromMillis(Date.now() + INVITE_VALID_DAYS * 24 * 60 * 60 * 1000),
    active: true,
  })
  return code
}
