import { defineConfig, globalIgnores } from 'eslint/config';
import next from '@next/eslint-plugin-next';
import tseslint from 'typescript-eslint';

export default defineConfig([
  globalIgnores(['.next/', '.next-playwright/', '.next-local/', '.netlify/', 'next-env.d.ts', 'test-results/', 'styled-system/', 'generated/']),
  {
    files: ['server/**/*.ts', 'netlify/edge-functions/**/*.ts', 'migration/**/*.ts', 'db/**/*.ts', 'catalog/**/*.ts', 'editor/**/*.ts', 'rehearsal/**/*.mts', 'playwright.config.ts', 'prisma.config.ts'],
    extends: [tseslint.configs.recommended],
  },
  {
    files: ['app/**/*.{ts,tsx}', 'next.config.ts'],
    extends: [tseslint.configs.recommended, next.configs['core-web-vitals']],
  },
]);
