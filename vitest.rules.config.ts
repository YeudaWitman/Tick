import { defineConfig } from 'vitest/config'

// Security rules and demo cleanup tests. They need the emulators, so they run through `npm run test:rules`
// (which starts them) and not through plain `npm test`. They share the emulator data: one file at a time.
export default defineConfig({
  test: { environment: 'node', include: ['tests/**/*.test.ts'], testTimeout: 20000, fileParallelism: false },
})
