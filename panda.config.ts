/* eslint-disable */
import { defineConfig } from '@pandacss/dev';
import { theme } from './prototype/next/panda-theme.mjs';

export default defineConfig({
  // Whether to use css reset
  preflight: true,
  presets: ['@pandacss/preset-base', '@pandacss/preset-panda'],

  // Where to look for your css declarations
  include: ['./src/**/*.{js,jsx,ts,tsx}', './pages/**/*.{js,jsx,ts,tsx}'],

  // Files to exclude
  exclude: [],

  jsxFramework: 'react',

  // Useful for theme customization
  theme,

  globalCss: {
    body: {
      fontFamily: 'default',
      bg: 'bg',
    },
    p: {
      fontSize: 'text',
      color: 'text',
    },
    h1: {
      fontWeight: '700',
    },
    button: {
      cursor: 'pointer',
      padding: '0.0625rem 0.375rem',
    },
    input: {
      color: 'text',
      w: '100%',
      WebkitAppearance: 'none',
      rounded: '0',
    },
    'h1, h2, h3, h4, h5, h6, label': {
      color: 'text',
    },
    'h2, h3, h4, h5, h6': {
      fontWeight: '600',
    },
    label: {
      display: 'block',
      fontSize: 'text',
    },
  },

  // The output directory for your css system
  outdir: 'styled-system',
});
