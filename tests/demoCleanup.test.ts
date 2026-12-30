// Cleanup of old demo spaces. Needs the Firestore and Auth emulators: run `npm run test:rules`.
import { deleteApp, initializeApp, type App } from 'firebase-admin/app'
import { getAuth, type Auth } from 'firebase-admin/auth'
import { getFirestore, type Firestore } from 'firebase-admin/firestore'
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest'
import { DEMO_UNUSED_DAYS, cleanUpDemos, isRemovable } from '../scripts/demoCleanup'

const projectId = 'demo-family-tasks'
const DAY = 24 * 60 * 60 * 1000
const later = () => Date.now() + (DEMO_UNUSED_DAYS + 1) * DAY

let app: App
let db: Firestore
let auth: Auth

beforeAll(() => {
  if (!process.env.FIRESTORE_EMULATOR_HOST || !process.env.FIREBASE_AUTH_EMULATOR_HOST) throw new Error('Run this with npm run test:rules')
  app = initializeApp({ projectId }, projectId)
  db = getFirestore(app)
  auth = getAuth(app)
})
afterAll(() => deleteApp(app))
beforeEach(async () => {
  for (const name of ['spaces', 'users', 'invites']) await db.recursiveDelete(db.collection(name))
  const { users } = await auth.listUsers()
  await auth.deleteUsers(users.map((u) => u.uid))
})

/** A space with one project, one invite and the given members. The first one owns it. */
async function addSpace(id: string, kind: 'demo' | 'family', uids: string[]) {
  await db.doc(`spaces/${id}`).set({ name: id, kind, plan: 'free', ownerUid: uids[0] })
  await db.doc(`spaces/${id}/nodes/n1`).set({ id: 'n1', title: 'Trip' })
  await db.doc(`invites/invite-${id}`).set({ spaceId: id })
  for (const uid of uids) {
    await db.doc(`spaces/${id}/members/${uid}`).set({ displayName: uid })
    await db.doc(`users/${uid}`).set({ spaceId: id })
  }
}
const guest = (uid: string) => auth.createUser({ uid })
const paths = async () => {
  const [spaces, nodes, members, users, invites] = await Promise.all([
    db.collection('spaces').get(), db.collectionGroup('nodes').get(), db.collectionGroup('members').get(),
    db.collection('users').get(), db.collection('invites').get(),
  ])
  return [spaces, nodes, members, users, invites].flatMap((s) => s.docs.map((d) => d.ref.path)).sort()
}
const accounts = async () => (await auth.listUsers()).users.map((u) => u.uid).sort()

describe('isRemovable', () => {
  const now = 100 * DAY
  const old = { kind: 'demo', lastUsed: now - (DEMO_UNUSED_DAYS + 1) * DAY, onlyGuests: true }
  it('accepts only an old demo space with nothing but guests', () => {
    expect(isRemovable(old, now)).toBe(true)
    expect(isRemovable({ ...old, kind: 'family' }, now)).toBe(false)
    expect(isRemovable({ ...old, kind: undefined }, now)).toBe(false)
    expect(isRemovable({ ...old, onlyGuests: false }, now)).toBe(false)
    expect(isRemovable({ ...old, lastUsed: now - DEMO_UNUSED_DAYS * DAY }, now)).toBe(false)
  })
})

describe('cleanUpDemos', () => {
  it('removes an unused demo space completely, and nothing else', async () => {
    await Promise.all(['g1', 'g2', 'g3'].map(guest))
    await addSpace('old', 'demo', ['g1', 'g2'])
    await addSpace('home', 'family', ['g3'])
    const before = await paths()
    expect(await cleanUpDemos(db, auth, { remove: true, now: later() })).toEqual({ demos: 1, unused: 1, removed: 1 })
    expect(await paths()).toEqual(before.filter((p) => p.includes('home') || p === 'users/g3'))
    expect(await accounts()).toEqual(['g3'])
  })

  it('deletes nothing in a report-only run', async () => {
    await guest('g1')
    await addSpace('old', 'demo', ['g1'])
    const before = await paths()
    expect(await cleanUpDemos(db, auth, { remove: false, now: later() })).toEqual({ demos: 1, unused: 1, removed: 0 })
    expect(await paths()).toEqual(before)
    expect(await accounts()).toEqual(['g1'])
  })

  it('keeps a demo space that was used recently', async () => {
    await guest('g1')
    await addSpace('new', 'demo', ['g1'])
    expect(await cleanUpDemos(db, auth, { remove: true })).toEqual({ demos: 1, unused: 0, removed: 0 })
  })

  it('keeps an old demo space whose guest still opens the app', async () => {
    const soon = new Date(later() - DAY).toUTCString()
    await auth.importUsers([{ uid: 'g1', metadata: { creationTime: new Date().toUTCString(), lastSignInTime: soon } }])
    await addSpace('old', 'demo', ['g1'])
    expect(await cleanUpDemos(db, auth, { remove: true, now: later() })).toEqual({ demos: 1, unused: 0, removed: 0 })
  })

  it('keeps an old demo space when someone in it has a real account', async () => {
    await guest('g1')
    await auth.createUser({ uid: 'real', email: 'someone@example.com' })
    await addSpace('old', 'demo', ['g1', 'real'])
    expect(await cleanUpDemos(db, auth, { remove: true, now: later() })).toEqual({ demos: 1, unused: 0, removed: 0 })
  })

  it('keeps the account of a guest who moved on to another space', async () => {
    await guest('g1')
    await addSpace('old', 'demo', ['g1'])
    await db.doc('users/g1').set({ spaceId: 'home' })
    expect((await cleanUpDemos(db, auth, { remove: true, now: later() })).removed).toBe(1)
    expect(await paths()).toEqual(['users/g1'])
    expect(await accounts()).toEqual(['g1'])
  })

  it('finishes a removal that stopped halfway', async () => {
    await addSpace('old', 'demo', ['g1']) // its account is already gone
    await db.doc('users/g1').delete()
    expect((await cleanUpDemos(db, auth, { remove: true, now: later() })).removed).toBe(1)
    expect(await paths()).toEqual([])
  })
})
