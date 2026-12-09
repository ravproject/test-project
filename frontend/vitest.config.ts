import { defineConfig } from 'vitest/config';

export default defineConfig({
  esbuild: {
    tsconfigRaw: '{}',
  },
  test: {
    coverage: {
      provider: 'v8',
      include: ['utils/**/*.ts'],
      exclude: ['**/*.spec.ts'],
    },
  },
});
