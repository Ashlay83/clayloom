import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    environment: 'node',
    setupFiles: ['./src/test/setup.ts'],
    fileParallelism: false, // test files share one database, so run them one at a time
    testTimeout: 15000, // Atlas is in the cloud, so allow for slower round trips
    hookTimeout: 30000,
    clearMocks:true,
  },
});