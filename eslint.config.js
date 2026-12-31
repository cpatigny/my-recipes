import eslint from '@eslint/js';
import vitest from '@vitest/eslint-plugin';
// Remove the npm peer override after jsx-eslint/eslint-plugin-jsx-a11y#1075.
import jsxA11y from 'eslint-plugin-jsx-a11y';
import reactHooks from 'eslint-plugin-react-hooks';
import sonarjs from 'eslint-plugin-sonarjs';
import tseslint from 'typescript-eslint';

export default tseslint.config(
  { ignores: ['coverage/', 'test-results/', 'playwright-report/', '.vitest/', 'prototype/next/'] },
  {
    files: ['src/**/*.{js,ts,jsx,tsx}'],
    extends: [
      eslint.configs.recommended,
      ...tseslint.configs.recommended,
      jsxA11y.flatConfigs.recommended,
      sonarjs.configs.recommended,
    ],
    plugins: {
      'react-hooks': reactHooks,
      vitest,
    },
    rules: {
      ...vitest.configs.recommended.rules,
      'react-hooks/rules-of-hooks': 'error',
      'react-hooks/exhaustive-deps': 'warn',
      'react/no-unescaped-entities': 'off',
      '@typescript-eslint/no-unused-vars': ['error', { caughtErrors: 'none' }], // allow to not use error var in catch() statement
    },
  },
);
