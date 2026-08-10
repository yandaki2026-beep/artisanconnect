import { defineConfig } from 'vitest/config';
import { TEST_DATABASE_URL } from './src/test/testDbUrl';

export default defineConfig({
  test: {
    environment: 'node',
    env: {
      DATABASE_URL: TEST_DATABASE_URL,
      NODE_ENV: 'test',
    },
    globalSetup: ['./src/test/globalSetup.ts'],
    setupFiles: ['./src/test/setup.ts'],
    testTimeout: 30000,
    hookTimeout: 60000,
    fileParallelism: false,
  },
});