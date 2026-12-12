import { initializeApp, type FirebaseApp } from 'firebase/app'
import { connectAuthEmulator, getAuth, type Auth } from 'firebase/auth'
import {
  connectFirestoreEmulator,
  getFirestore,
  initializeFirestore,
  persistentLocalCache,
  persistentMultipleTabManager,
  type Firestore,
} from 'firebase/firestore'
import { firebaseConfig, useEmulators } from './config'

interface Firebase {
  app: FirebaseApp
  auth: Auth
  db: Firestore
}

let instance: Firebase | null = null

/** Creates the Firebase app once. Only call this when `isFirebaseConfigured` is true. */
export function getFirebase(): Firebase {
  if (instance) return instance

  const app = initializeApp(firebaseConfig)
  const auth = getAuth(app)

  let db: Firestore
  try {
    // Keeps data in IndexedDB so the app keeps working offline and shares state across tabs.
    db = initializeFirestore(app, { localCache: persistentLocalCache({ tabManager: persistentMultipleTabManager() }) })
  } catch {
    db = getFirestore(app) // persistence is not available here (for example some private windows)
  }

  if (useEmulators) {
    connectAuthEmulator(auth, 'http://127.0.0.1:9099', { disableWarnings: true })
    connectFirestoreEmulator(db, '127.0.0.1', 8080)
  }

  instance = { app, auth, db }
  return instance
}
