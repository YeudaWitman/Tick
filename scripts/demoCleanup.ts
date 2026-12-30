// Finds and removes demo spaces that nobody uses any more, together with their guest accounts.
// It runs with admin access, which the security rules do not limit, so it is deliberately careful:
// it touches only spaces of kind 'demo' in which everyone is an anonymous guest.
import type { Auth, UserRecord } from 'firebase-admin/auth'
import type { DocumentReference, Firestore } from 'firebase-admin/firestore'

const DAY_MS = 24 * 60 * 60 * 1000

/** A demo space is removed when it was not used for this long. The privacy policy and the demo hints say the same. */
export const DEMO_UNUSED_DAYS = 30

/** Most spaces to remove in one run. The rest waits for the next run. */
const MAX_PER_RUN = 200

export interface CleanupResult {
  /** All demo spaces that exist. */
  demos: number
  /** Demo spaces that were not used for DEMO_UNUSED_DAYS. */
  unused: number
  /** Spaces that were really removed: 0 in a report-only run. */
  removed: number
}

/** Pure decision: may this space go? */
export function isRemovable(space: { kind: unknown; lastUsed: number; onlyGuests: boolean }, now: number): boolean {
  return space.kind === 'demo' && space.onlyGuests && now - space.lastUsed > DEMO_UNUSED_DAYS * DAY_MS
}

/** An account made without signing up. Linking Google or an email to it adds a provider, and it stops being a guest. */
const isGuest = (user: UserRecord) => user.providerData.length === 0 && !user.email && !user.phoneNumber

/** The last time this account opened the app: signing in, or renewing its session (about once an hour while in use). */
const lastSeen = (user: UserRecord): number =>
  Math.max(
    0,
    ...[user.metadata.creationTime, user.metadata.lastSignInTime, user.metadata.lastRefreshTime]
      .map((time) => (time ? Date.parse(time) : 0))
      .filter(Number.isFinite),
  )

/** Reads everything the decision needs. */
async function inspect(auth: Auth, space: DocumentReference) {
  const [doc, members, nodes] = await Promise.all([space.get(), space.collection('members').get(), space.collection('nodes').get()])
  const owner: unknown = doc.data()?.ownerUid
  const uids = [...new Set([...members.docs.map((m) => m.id), ...(typeof owner === 'string' && owner ? [owner] : [])])]
  const users: UserRecord[] = []
  for (let i = 0; i < uids.length; i += 100) users.push(...(await auth.getUsers(uids.slice(i, i + 100).map((uid) => ({ uid })))).users)
  const written = [doc, ...members.docs, ...nodes.docs].map((d) => d.updateTime?.toMillis() ?? 0)
  return {
    kind: doc.data()?.kind as unknown,
    lastUsed: Math.max(...written, ...users.map(lastSeen)),
    onlyGuests: users.every(isGuest),
    uids,
    nodes: nodes.docs.map((n) => n.ref),
    members: members.docs.map((m) => m.ref),
  }
}

/**
 * Removes one space, if it is still unused. The space itself goes last, so a run that stops halfway
 * is finished by the next one.
 */
async function removeSpace(db: Firestore, auth: Auth, space: DocumentReference, now: number): Promise<boolean> {
  const found = await inspect(auth, space) // look again: someone may have come back since the list was made
  if (!isRemovable(found, now)) return false

  const invites = await db.collection('invites').where('spaceId', '==', space.id).get()
  const profiles = found.uids.length > 0 ? await db.getAll(...found.uids.map((uid) => db.doc(`users/${uid}`))) : []
  // Someone who moved on to another space keeps their account.
  const gone = profiles.filter((p) => !p.exists || p.data()?.spaceId === space.id)

  const writer = db.bulkWriter()
  const removals = [...found.nodes, ...invites.docs.map((i) => i.ref), ...gone.map((p) => p.ref)].map((ref) => writer.delete(ref))
  await writer.close()
  await Promise.all(removals)

  if (gone.length > 0) {
    const { errors } = await auth.deleteUsers(gone.map((p) => p.id))
    if (errors.length > 0) throw errors[0].error
  }

  const batch = db.batch()
  for (const member of found.members) batch.delete(member)
  batch.delete(space)
  await batch.commit()
  return true
}

/** Counts the unused demo spaces and, when `remove` is true, deletes them. */
export async function cleanUpDemos(db: Firestore, auth: Auth, { remove, now = Date.now() }: { remove: boolean; now?: number }): Promise<CleanupResult> {
  const demos = await db.collection('spaces').where('kind', '==', 'demo').get()
  const unused: DocumentReference[] = []
  for (const demo of demos.docs) {
    // The space's own last change is a cheap first look: a newer one can never be old enough.
    if (now - demo.updateTime.toMillis() <= DEMO_UNUSED_DAYS * DAY_MS) continue
    if (isRemovable(await inspect(auth, demo.ref), now)) unused.push(demo.ref)
  }
  let removed = 0
  if (remove) {
    for (const space of unused.slice(0, MAX_PER_RUN)) if (await removeSpace(db, auth, space, now)) removed++
  }
  return { demos: demos.size, unused: unused.length, removed }
}
