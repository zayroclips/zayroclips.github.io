import { defineConfig } from 'vitest/config';
/* مفتاح QA (‎?level=‎ / ‎?qa=1‎) بيتولّد من إعداد البناء:
   `QA=0 npm run build` بيطلّعه برّه الباندل خالص (حزمة كريزى جيم)، والافتراضى إنه موجود للموقع. */
const QA = process.env.QA === '0' ? 'false' : 'true';
export default defineConfig({
  base: './',
  define: { __QA__: QA },
  build: { target: 'es2020', chunkSizeWarningLimit: 1500 },
  test: { environment: 'node', include: ['tests/**/*.test.ts'], exclude: process.env.SIM ? [] : ['tests/sim.test.ts', 'node_modules/**'] },
});
 
