import { createContext, useContext } from 'react'
import type { Firestore } from 'firebase/firestore'
import type { AuthUser } from './auth/AuthContext'
import type { Member, SpaceInfo } from './data/spaces'

/** Who is signed in and which family space they are working in. */
export interface Session {
  user: AuthUser
  space: SpaceInfo
  members: Member[]
  db: Firestore
}

export const SessionContext = createContext<Session | null>(null)

/** Returns the session, or null in local-only mode (no Firebase configured). */
export const useSession = () => useContext(SessionContext)
