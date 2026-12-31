// Security rules tests. They need the Firestore emulator: run `npm run test:rules`.
import { assertFails, assertSucceeds, initializeTestEnvironment, type RulesTestEnvironment } from '@firebase/rules-unit-testing'
import { Timestamp, deleteDoc, doc, getDoc, getDocs, collection, serverTimestamp, setDoc, updateDoc, writeBatch } from 'firebase/firestore'
import { readFileSync } from 'node:fs'
import { afterAll, beforeAll, beforeEach, describe, it } from 'vitest'

let env: RulesTestEnvironment

beforeAll(async () => {
  env = await initializeTestEnvironment({
    projectId: 'demo-family-tasks',
    firestore: { rules: readFileSync('firestore.rules', 'utf8'), host: '127.0.0.1', port: 8080 },
  })
})
afterAll(() => env.cleanup())
beforeEach(() => env.clearFirestore())

const DAY = 24 * 60 * 60 * 1000
const code = 'abcdefghjkmnpqrstuvwxyz2' // 24 chars
const node = { id: 'n1', parentId: null, title: 'Trip', done: false, order: 0 }

const as = (uid: string) => env.authenticatedContext(uid).firestore()
const anon = () => env.unauthenticatedContext().firestore()

/** Seeds a space 's1' owned by 'owner' with a valid invite, bypassing the rules. */
async function seed() {
  await env.withSecurityRulesDisabled(async (ctx) => {
    const db = ctx.firestore()
    await setDoc(doc(db, 'spaces/s1'), { name: 'Family', kind: 'family', plan: 'free', ownerUid: 'owner', createdAt: Timestamp.now() })
    await setDoc(doc(db, 'spaces/s1/members/owner'), { displayName: 'Dad', role: 'owner', joinedAt: Timestamp.now() })
    await setDoc(doc(db, 'spaces/s1/nodes/n1'), node)
    await setDoc(doc(db, 'invites', code), {
      spaceId: 's1', spaceName: 'Family', createdBy: 'owner', createdAt: Timestamp.now(),
      expiresAt: Timestamp.fromMillis(Date.now() + DAY), active: true,
    })
  })
}

async function createSpaceAs(uid: string, overrides: Record<string, unknown> = {}) {
  const db = as(uid)
  const batch = writeBatch(db)
  batch.set(doc(db, 'spaces/new'), { name: 'Mine', kind: 'family', plan: 'free', ownerUid: uid, createdAt: serverTimestamp(), ...overrides })
  batch.set(doc(db, `spaces/new/members/${uid}`), { displayName: 'Me', role: 'owner', joinedAt: serverTimestamp() })
  batch.set(doc(db, `users/${uid}`), { spaceId: 'new', displayName: 'Me', createdAt: serverTimestamp() })
  return batch.commit()
}

describe('signed out', () => {
  it('cannot read or write anything', async () => {
    await seed()
    await assertFails(getDoc(doc(anon(), 'spaces/s1')))
    await assertFails(getDoc(doc(anon(), 'invites', code)))
    await assertFails(setDoc(doc(anon(), 'spaces/s1/nodes/x'), node))
  })
})

describe('creating a space', () => {
  it('works for a new owner, in one batch', async () => {
    await assertSucceeds(createSpaceAs('alice'))
  })
  it('refuses a premium plan chosen by the client', async () => {
    await assertFails(createSpaceAs('alice', { plan: 'premium' }))
  })
  it('refuses naming someone else as the owner', async () => {
    await assertFails(createSpaceAs('alice', { ownerUid: 'bob' }))
  })
  it('refuses joining an existing space as owner', async () => {
    await seed()
    await assertFails(setDoc(doc(as('mallory'), 'spaces/s1/members/mallory'), { displayName: 'M', role: 'owner', joinedAt: serverTimestamp() }))
  })
  it('refuses a profile that points to a space the person is not in', async () => {
    await seed()
    await assertFails(setDoc(doc(as('mallory'), 'users/mallory'), { spaceId: 's1', displayName: 'M', createdAt: serverTimestamp() }))
  })
})

describe('members and nodes', () => {
  it('a member can read and write nodes; an outsider cannot', async () => {
    await seed()
    await assertSucceeds(getDocs(collection(as('owner'), 'spaces/s1/nodes')))
    await assertSucceeds(setDoc(doc(as('owner'), 'spaces/s1/nodes/n2'), { ...node, id: 'n2' }))
    await assertFails(getDocs(collection(as('mallory'), 'spaces/s1/nodes')))
    await assertFails(setDoc(doc(as('mallory'), 'spaces/s1/nodes/n3'), { ...node, id: 'n3' }))
    await assertFails(deleteDoc(doc(as('mallory'), 'spaces/s1/nodes/n1')))
  })
  it('rejects malformed nodes', async () => {
    await seed()
    const db = as('owner')
    await assertFails(setDoc(doc(db, 'spaces/s1/nodes/n2'), { ...node, id: 'other' }))
    await assertFails(setDoc(doc(db, 'spaces/s1/nodes/n2'), { ...node, id: 'n2', done: 'yes' }))
    await assertFails(setDoc(doc(db, 'spaces/s1/nodes/n2'), { ...node, id: 'n2', extra: 1 }))
    await assertFails(setDoc(doc(db, 'spaces/s1/nodes/n2'), { ...node, id: 'n2', title: 'x'.repeat(201) }))
  })
  it('accepts an optional short note, and rejects a long or non-text one', async () => {
    await seed()
    const db = as('owner')
    await assertSucceeds(setDoc(doc(db, 'spaces/s1/nodes/n2'), { ...node, id: 'n2', note: 'Remember the charger' }))
    await assertFails(setDoc(doc(db, 'spaces/s1/nodes/n3'), { ...node, id: 'n3', note: 'x'.repeat(501) }))
    await assertFails(setDoc(doc(db, 'spaces/s1/nodes/n4'), { ...node, id: 'n4', note: 5 }))
  })
  it('accepts a valid assignee and rejects a malformed one', async () => {
    await seed()
    const db = as('owner')
    await assertSucceeds(setDoc(doc(db, 'spaces/s1/nodes/n2'), { ...node, id: 'n2', assignee: { name: 'Noa' } }))
    await assertSucceeds(setDoc(doc(db, 'spaces/s1/nodes/n2'), { ...node, id: 'n2', assignee: { name: 'Dad', uid: 'owner' } }))
    await assertFails(setDoc(doc(db, 'spaces/s1/nodes/n2'), { ...node, id: 'n2', assignee: 'Noa' }))
    await assertFails(setDoc(doc(db, 'spaces/s1/nodes/n2'), { ...node, id: 'n2', assignee: { name: '' } }))
    await assertFails(setDoc(doc(db, 'spaces/s1/nodes/n2'), { ...node, id: 'n2', assignee: { name: 'Noa', extra: 1 } }))
  })
  it('accepts a valid quantity and rejects malformed ones', async () => {
    await seed()
    const db = as('owner')
    await assertSucceeds(setDoc(doc(db, 'spaces/s1/nodes/n2'), { ...node, id: 'n2', quantity: 2 }))
    await assertSucceeds(setDoc(doc(db, 'spaces/s1/nodes/n2'), { ...node, id: 'n2', quantity: 0.5, unit: 'kg' }))
    await assertFails(setDoc(doc(db, 'spaces/s1/nodes/n2'), { ...node, id: 'n2', quantity: 0 }))
    await assertFails(setDoc(doc(db, 'spaces/s1/nodes/n2'), { ...node, id: 'n2', quantity: -3 }))
    await assertFails(setDoc(doc(db, 'spaces/s1/nodes/n2'), { ...node, id: 'n2', quantity: '2' }))
    await assertFails(setDoc(doc(db, 'spaces/s1/nodes/n2'), { ...node, id: 'n2', quantity: 2000000 }))
    await assertFails(setDoc(doc(db, 'spaces/s1/nodes/n2'), { ...node, id: 'n2', unit: 'kg' }))
    await assertFails(setDoc(doc(db, 'spaces/s1/nodes/n2'), { ...node, id: 'n2', quantity: 1, unit: 'x'.repeat(21) }))
  })
  it('accepts a valid due date and rejects malformed ones', async () => {
    await seed()
    const db = as('owner')
    await assertSucceeds(setDoc(doc(db, 'spaces/s1/nodes/n2'), { ...node, id: 'n2', dueDate: '2026-12-25' }))
    await assertFails(setDoc(doc(db, 'spaces/s1/nodes/n2'), { ...node, id: 'n2', dueDate: '2026-12-25T10:00' }))
    await assertFails(setDoc(doc(db, 'spaces/s1/nodes/n2'), { ...node, id: 'n2', dueDate: '25/12/2026' }))
    await assertFails(setDoc(doc(db, 'spaces/s1/nodes/n2'), { ...node, id: 'n2', dueDate: 20261225 }))
    await assertFails(setDoc(doc(db, 'spaces/s1/nodes/n2'), { ...node, id: 'n2', dueDate: '' }))
  })
  it('accepts a project color and icon and rejects malformed ones', async () => {
    await seed()
    const db = as('owner')
    await assertSucceeds(setDoc(doc(db, 'spaces/s1/nodes/n2'), { ...node, id: 'n2', color: 'cyan', icon: 'beach' }))
    await assertSucceeds(setDoc(doc(db, 'spaces/s1/nodes/n2'), { ...node, id: 'n2' }))
    await assertFails(setDoc(doc(db, 'spaces/s1/nodes/n2'), { ...node, id: 'n2', color: 5 }))
    await assertFails(setDoc(doc(db, 'spaces/s1/nodes/n2'), { ...node, id: 'n2', color: '' }))
    await assertFails(setDoc(doc(db, 'spaces/s1/nodes/n2'), { ...node, id: 'n2', icon: 'x'.repeat(21) }))
  })
  it('accepts a project type and a department and rejects malformed ones', async () => {
    await seed()
    const db = as('owner')
    await assertSucceeds(setDoc(doc(db, 'spaces/s1/nodes/n2'), { ...node, id: 'n2', type: 'shopping' }))
    await assertSucceeds(setDoc(doc(db, 'spaces/s1/nodes/n3'), { ...node, id: 'n3', parentId: 'n2', department: 'dairy' }))
    await assertFails(setDoc(doc(db, 'spaces/s1/nodes/n2'), { ...node, id: 'n2', type: 5 }))
    await assertFails(setDoc(doc(db, 'spaces/s1/nodes/n2'), { ...node, id: 'n2', type: '' }))
    await assertFails(setDoc(doc(db, 'spaces/s1/nodes/n3'), { ...node, id: 'n3', department: 'x'.repeat(21) }))
  })
  it('refuses creating a node in someone else\'s name', async () => {
    await seed()
    const db = as('owner')
    await assertSucceeds(setDoc(doc(db, 'spaces/s1/nodes/n2'), { ...node, id: 'n2', createdAt: Date.now(), createdBy: 'owner', createdByName: 'Dad' }))
    await assertFails(setDoc(doc(db, 'spaces/s1/nodes/n3'), { ...node, id: 'n3', createdBy: 'someone-else' }))
  })
  it('keeps creation info fixed after the node is created', async () => {
    await seed()
    const ref = doc(as('owner'), 'spaces/s1/nodes/n2')
    const created = { ...node, id: 'n2', createdAt: 1000, createdBy: 'owner', createdByName: 'Dad' }
    await assertSucceeds(setDoc(ref, created))
    await assertSucceeds(setDoc(ref, { ...created, done: true }))
    await assertFails(setDoc(ref, { ...created, createdAt: 2000 }))
    await assertFails(setDoc(ref, { ...created, createdByName: 'Mom' }))
    await assertFails(setDoc(ref, { ...node, id: 'n2' }))
  })
  it('lets members change their own avatar and nothing else about members', async () => {
    await seed()
    await env.withSecurityRulesDisabled((ctx) =>
      setDoc(doc(ctx.firestore(), 'spaces/s1/members/kid'), { displayName: 'Kid', role: 'member', joinedAt: Timestamp.now() }),
    )
    const own = doc(as('kid'), 'spaces/s1/members/kid')
    await assertSucceeds(updateDoc(own, { avatar: 'cat' }))
    await assertSucceeds(updateDoc(own, { avatar: 'fox' }))
    await assertFails(updateDoc(own, { avatar: 5 }))
    await assertFails(updateDoc(own, { avatar: '' }))
    await assertFails(updateDoc(own, { avatar: 'x'.repeat(21) }))
    await assertFails(updateDoc(own, { role: 'owner' }))
    await assertFails(updateDoc(own, { avatar: 'cat', role: 'owner' }))
    await assertFails(updateDoc(doc(as('kid'), 'spaces/s1/members/owner'), { avatar: 'cat' }))
    await assertFails(updateDoc(doc(as('owner'), 'spaces/s1/members/kid'), { avatar: 'cat' }))
    await assertFails(updateDoc(doc(as('mallory'), 'spaces/s1/members/kid'), { avatar: 'cat' }))
  })
  it('lets members change their own name, in the space and in their profile, and nobody else\'s', async () => {
    await seed()
    await env.withSecurityRulesDisabled(async (ctx) => {
      const db = ctx.firestore()
      await setDoc(doc(db, 'spaces/s1/members/kid'), { displayName: 'Kid', role: 'member', joinedAt: Timestamp.now() })
      await setDoc(doc(db, 'users/kid'), { spaceId: 's1', displayName: 'Kid', createdAt: Timestamp.now() })
    })
    const db = as('kid')
    const own = doc(db, 'spaces/s1/members/kid')
    const profile = doc(db, 'users/kid')
    const batch = writeBatch(db)
    batch.update(own, { displayName: 'Noa' })
    batch.update(profile, { displayName: 'Noa' })
    await assertSucceeds(batch.commit())
    for (const ref of [own, profile]) {
      await assertSucceeds(updateDoc(ref, { displayName: 'x'.repeat(60) }))
      await assertFails(updateDoc(ref, { displayName: '' }))
      await assertFails(updateDoc(ref, { displayName: 'x'.repeat(61) }))
      await assertFails(updateDoc(ref, { displayName: 5 }))
    }
    await assertFails(updateDoc(own, { displayName: 'Noa', role: 'owner' }))
    await assertFails(updateDoc(profile, { displayName: 'Noa', spaceId: 's2' }))
    await assertFails(updateDoc(doc(db, 'spaces/s1/members/owner'), { displayName: 'Noa' }))
    await assertFails(updateDoc(doc(as('owner'), 'spaces/s1/members/kid'), { displayName: 'Noa' }))
    await assertFails(updateDoc(doc(as('owner'), 'users/kid'), { displayName: 'Noa' }))
    await assertFails(updateDoc(doc(as('mallory'), 'spaces/s1/members/kid'), { displayName: 'Noa' }))
  })
  it('nobody can change the plan', async () => {
    await seed()
    await assertFails(updateDoc(doc(as('owner'), 'spaces/s1'), { plan: 'premium' }))
    await assertSucceeds(updateDoc(doc(as('owner'), 'spaces/s1'), { name: 'New name' }))
  })
  it('lets the owner turn a demo space into a family space, never the reverse', async () => {
    await seed()
    await env.withSecurityRulesDisabled((ctx) => updateDoc(doc(ctx.firestore(), 'spaces/s1'), { kind: 'demo' }))
    await assertFails(updateDoc(doc(as('mallory'), 'spaces/s1'), { kind: 'family' }))
    await assertSucceeds(updateDoc(doc(as('owner'), 'spaces/s1'), { kind: 'family', name: 'Home' }))
    await assertFails(updateDoc(doc(as('owner'), 'spaces/s1'), { kind: 'demo' }))
  })
})

describe('leaving, removing and deleting', () => {
  /** 's1' with its owner and a member 'kid', both with a profile. */
  async function seedFamily() {
    await seed()
    await env.withSecurityRulesDisabled(async (ctx) => {
      const db = ctx.firestore()
      await setDoc(doc(db, 'spaces/s1/members/kid'), { displayName: 'Kid', role: 'member', inviteCode: code, joinedAt: Timestamp.now() })
      await setDoc(doc(db, 'users/owner'), { spaceId: 's1', displayName: 'Dad', createdAt: Timestamp.now() })
      await setDoc(doc(db, 'users/kid'), { spaceId: 's1', displayName: 'Kid', createdAt: Timestamp.now() })
    })
  }
  const leave = (uid: string, newOwner?: string) => {
    const db = as(uid)
    const batch = writeBatch(db)
    if (newOwner) {
      batch.update(doc(db, 'spaces/s1'), { ownerUid: newOwner })
      batch.update(doc(db, `spaces/s1/members/${newOwner}`), { role: 'owner' })
    }
    batch.delete(doc(db, `spaces/s1/members/${uid}`))
    batch.delete(doc(db, `users/${uid}`))
    return batch.commit()
  }

  it('lets a member leave, but not forget the space while still in it', async () => {
    await seedFamily()
    await assertFails(deleteDoc(doc(as('kid'), 'users/kid')))
    await assertSucceeds(leave('kid'))
  })
  it('lets the owner leave only after handing the space to a member', async () => {
    await seedFamily()
    await assertFails(leave('owner'))
    await assertFails(leave('owner', 'stranger'))
    await assertSucceeds(leave('owner', 'kid'))
    await assertSucceeds(updateDoc(doc(as('kid'), 'spaces/s1'), { name: 'Kid runs it' }))
  })
  it('refuses taking or giving away ownership in any other way', async () => {
    await seedFamily()
    await assertFails(updateDoc(doc(as('kid'), 'spaces/s1'), { ownerUid: 'kid' }))
    await assertFails(updateDoc(doc(as('owner'), 'spaces/s1'), { ownerUid: 'kid' }))
    await assertFails(updateDoc(doc(as('owner'), 'spaces/s1/members/kid'), { role: 'owner' }))
  })
  it('lets only the owner remove someone, who can then forget the space', async () => {
    await seedFamily()
    await assertFails(deleteDoc(doc(as('kid'), 'spaces/s1/members/owner')))
    await assertFails(deleteDoc(doc(as('mallory'), 'spaces/s1/members/kid')))
    await assertSucceeds(deleteDoc(doc(as('owner'), 'spaces/s1/members/kid')))
    await assertFails(getDoc(doc(as('kid'), 'spaces/s1')))
    await assertSucceeds(getDoc(doc(as('kid'), 'spaces/s1/members/kid')))
    await assertFails(getDoc(doc(as('kid'), 'spaces/s1/members/owner')))
    await assertFails(deleteDoc(doc(as('owner'), 'users/kid')))
    await assertSucceeds(deleteDoc(doc(as('kid'), 'users/kid')))
  })
  it('lets only the owner delete the space', async () => {
    await seedFamily()
    await assertFails(deleteDoc(doc(as('kid'), 'spaces/s1')))
    const db = as('owner')
    const batch = writeBatch(db)
    batch.delete(doc(db, 'spaces/s1'))
    batch.delete(doc(db, 'spaces/s1/members/owner'))
    batch.delete(doc(db, 'users/owner'))
    await assertSucceeds(batch.commit())
  })
  it('stops invites made by someone who is no longer in the space', async () => {
    await seedFamily()
    await env.withSecurityRulesDisabled((ctx) => updateDoc(doc(ctx.firestore(), 'invites', code), { createdBy: 'kid' }))
    const join = () => {
      const db = as('friend')
      const batch = writeBatch(db)
      batch.set(doc(db, 'spaces/s1/members/friend'), { displayName: 'F', role: 'member', inviteCode: code, joinedAt: serverTimestamp() })
      batch.set(doc(db, 'users/friend'), { spaceId: 's1', displayName: 'F', createdAt: serverTimestamp() })
      return batch.commit()
    }
    await assertSucceeds(deleteDoc(doc(as('owner'), 'spaces/s1/members/kid')))
    await assertFails(join())
  })
})

describe('invites', () => {
  const join = (uid: string, inviteCode = code) => {
    const db = as(uid)
    const batch = writeBatch(db)
    batch.set(doc(db, `spaces/s1/members/${uid}`), { displayName: 'Kid', role: 'member', inviteCode, joinedAt: serverTimestamp() })
    batch.set(doc(db, `users/${uid}`), { spaceId: 's1', displayName: 'Kid', createdAt: serverTimestamp() })
    return batch.commit()
  }

  it('can be read by code but not listed', async () => {
    await seed()
    await assertSucceeds(getDoc(doc(as('kid'), 'invites', code)))
    await assertFails(getDocs(collection(as('kid'), 'invites')))
  })
  it('lets someone with a valid invite join', async () => {
    await seed()
    await assertSucceeds(join('kid'))
  })
  it('refuses a made-up, switched-off or expired invite', async () => {
    await seed()
    await assertFails(join('kid', 'doesnotexistdoesnotexist'))
    await env.withSecurityRulesDisabled((ctx) => updateDoc(doc(ctx.firestore(), 'invites', code), { active: false }))
    await assertFails(join('kid'))
    await env.withSecurityRulesDisabled((ctx) =>
      updateDoc(doc(ctx.firestore(), 'invites', code), { active: true, expiresAt: Timestamp.fromMillis(Date.now() - DAY) }),
    )
    await assertFails(join('kid'))
  })
  it('lets only members create invites, for their own space', async () => {
    await seed()
    const body = (spaceId: string, uid: string) => ({
      spaceId, spaceName: 'Family', createdBy: uid, createdAt: serverTimestamp(),
      expiresAt: Timestamp.fromMillis(Date.now() + 7 * DAY), active: true,
    })
    await assertSucceeds(setDoc(doc(as('owner'), 'invites', 'zzzzzzzzzzzzzzzzzzzzzzzz'), body('s1', 'owner')))
    await assertFails(setDoc(doc(as('mallory'), 'invites', 'yyyyyyyyyyyyyyyyyyyyyyyy'), body('s1', 'mallory')))
  })
})
