import { defineConfig } from 'vitest/config';
import { fileURLToPath } from 'node:url';

// The RGS client is the official Stake Engine TypeScript client vendored at
// vendor/ts-client; it is consumed through its committed dist build (dist/index.js + .d.ts).
export default defineConfig({
  base: './',
  resolve: {
    alias: {
      'stake-engine': fileURLToPath(new URL('../vendor/ts-client/dist/index.js', import.meta.url)),
    },
  },
  server: { fs: { allow: ['..'] } },
  build: { target: 'es2022', assetsInlineLimit: 0, chunkSizeWarningLimit: 1500 },
  test: { environment: 'node', include: ['tests/**/*.test.ts'] },
});
