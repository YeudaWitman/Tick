// Command line entry: `npm run cleanup:demos` only counts, `npm run cleanup:demos -- --delete` really deletes.
// Needs GOOGLE_APPLICATION_CREDENTIALS (see README). Prints only numbers, because the logs of a public
// repository can be read by everyone.
import { applicationDefault, initializeApp } from 'firebase-admin/app'
import { getAuth } from 'firebase-admin/auth'
import { getFirestore } from 'firebase-admin/firestore'
import { DEMO_UNUSED_DAYS, cleanUpDemos } from './demoCleanup.ts'

/** The message of a Google error can hold ids, so only its code is printed. */
const fail = (e: unknown) => {
  console.error(`Cleanup failed: ${(e as { code?: string | number }).code ?? 'unknown error'}`)
  process.exit(1)
}
process.on('unhandledRejection', fail)

const remove = process.argv.includes('--delete')
const app = initializeApp({ credential: applicationDefault(), projectId: 'tick-main' })

try {
  const { demos, unused, removed } = await cleanUpDemos(getFirestore(app), getAuth(app), { remove })
  console.log(`Demo spaces: ${demos}. Not used for ${DEMO_UNUSED_DAYS} days: ${unused}. Deleted: ${removed}.`)
  if (!remove) console.log('Report only: nothing was deleted.')
} catch (e) {
  fail(e)
}
