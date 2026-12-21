import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';

const base = process.env.GITHUB_PAGES_BASE || './';

export default defineConfig({
  base,
  plugins: [react()],
  worker: {
    format: 'es',
  },
  build: {
    target: 'es2022',
    outDir: 'dist',
    assetsInlineLimit: 4096,
  },
  test: {
    environment: 'node',
    include: ['src/__tests__/**/*.test.ts'],
  },
});
