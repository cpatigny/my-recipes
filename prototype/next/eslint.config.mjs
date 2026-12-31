import { defineConfig, globalIgnores } from 'eslint/config';
import next from '@next/eslint-plugin-next';
import tseslint from 'typescript-eslint';

export default defineConfig([
  globalIgnores(['.next/', 'next-env.d.ts']),
  {
    files: ['server/**/*.ts', 'migration/**/*.ts', 'catalog/**/*.ts', 'editor/**/*.ts'],
    extends: [tseslint.configs.recommended],
  },
  {
    files: ['app/**/*.{ts,tsx}', 'next.config.ts'],
    extends: [tseslint.configs.recommended, next.configs['core-web-vitals']],
  },
]);
