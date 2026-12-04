import { defineConfig } from 'vitest/config';

// Browser tests: they build the game, serve it, and drive it in Chromium (run with `npm run test:e2e`).
// Kept apart from `npm test`, which stays fast and needs no browser.
export default defineConfig({
  test: { include: ['tests/e2e/**/*.e2e.ts'], testTimeout: 180_000, hookTimeout: 180_000, fileParallelism: false },
});
