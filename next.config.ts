import type { NextConfig } from 'next';

const config: NextConfig = {
  distDir: process.env.MYRECIPES_PLAYWRIGHT === '1' ? '.next-playwright' : '.next',
  agentRules: false,
  experimental: { agentUpgrade: false, serverActions: { bodySizeLimit: '2mb' } },
  images: { localPatterns: [{ pathname: '/images/**', search: '' }] },
  async headers() {
    return [{ source: '/sw.js', headers: [{ key: 'Cache-Control', value: 'no-cache' }] }];
  },
  async rewrites() {
    return [
      { source: '/unit%C3%A9s', destination: '/unites' },
      { source: '/unités', destination: '/unites' },
    ];
  },
  turbopack: { root: __dirname },
};

export default config;
