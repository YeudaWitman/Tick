import { defineConfig } from 'vitest/config'

// Security rules tests only. They need the Firestore emulator, so they run through
// `npm run test:rules` (which starts the emulator) and not through plain `npm test`.
export default defineConfig({
  test: { environment: 'node', include: ['tests/**/*.test.ts'], testTimeout: 20000 },
})
