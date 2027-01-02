import type { NextConfig } from 'next';

const config: NextConfig = {
  // Netlify exposes CONTEXT at build time. Inline only the isolation flag.
  env: {
    MYRECIPES_DEMO_BUILD: process.env.NETLIFY === 'true' && process.env.CONTEXT !== 'production' ? '1' : '0',
  },
  distDir: process.env.MYRECIPES_PLAYWRIGHT === '1' ? '.next-playwright' : '.next',
  agentRules: false,
  experimental: { agentUpgrade: false, serverActions: { bodySizeLimit: '2mb' } },
  images: {
    localPatterns: [{ pathname: '/images/**', search: '' }, { pathname: '/photos/*/*', search: '' }],
    deviceSizes: [384, 480, 640, 750, 960, 1200, 1600],
    imageSizes: [80, 160, 240, 320],
  },
  async headers() {
    return [{ source: '/sw.js', headers: [{ key: 'Cache-Control', value: 'no-cache' }] }];
  },
  async redirects() {
    // Older clients must also go through the public photo rate limit.
    return [{ source: '/recette/:slug/photo', destination: '/photos/by-slug/:slug/original', permanent: false }];
  },
  async rewrites() {
    return [
      // Older Vite tabs can still request these two illustrations after the switch.
      { source: '/assets/undraw-empty-:hash.svg', destination: '/undraw-empty.svg' },
      { source: '/assets/undraw-lost-online-:hash.svg', destination: '/undraw-lost-online.svg' },
      { source: '/unit%C3%A9s', destination: '/unites' },
      { source: '/unités', destination: '/unites' },
    ];
  },
  turbopack: { root: __dirname },
};

export default config;
