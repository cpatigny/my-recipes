import { defineConfig } from '@pandacss/dev';
import { theme } from './panda-theme.mjs';

export default defineConfig({
  preflight: { scope: '.panda-ui', level: 'parent' },
  presets: ['@pandacss/preset-base', '@pandacss/preset-panda'],
  include: ['./app/**/*.{ts,tsx}'],
  jsxFramework: 'react',
  theme,
  outdir: 'styled-system',
});
