import { useSession } from '../session'

/** The current name of a person: members can rename themselves, so prefer the live name. */
export const usePersonName = () => {
  const members = useSession()?.members
  return (uid: string | undefined, fallback: string | undefined) =>
    members?.find((m) => m.uid === uid)?.displayName || fallback
}
