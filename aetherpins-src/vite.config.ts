import { defineConfig } from 'vitest/config';
export default defineConfig({
  base: './',
  build: { target: 'es2020', chunkSizeWarningLimit: 1500 },
  test: { environment: 'node', include: ['tests/**/*.test.ts'], exclude: process.env.SIM ? [] : ['tests/sim.test.ts', 'node_modules/**'] },
});
 
