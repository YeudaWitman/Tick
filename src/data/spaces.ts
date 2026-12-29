import {
  Timestamp,
  collection,
  doc,
  getDoc,
  onSnapshot,
  serverTimestamp,
  setDoc,
  updateDoc,
  writeBatch,
  type DocumentData,
  type Firestore,
} from 'firebase/firestore'
import { isAvatarId, type AvatarId } from '../avatars'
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

type Unsubscribe = () => void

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
