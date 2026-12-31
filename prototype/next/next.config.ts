import type { NextConfig } from 'next';

const config: NextConfig = {
  agentRules: false,
  experimental: { agentUpgrade: false, serverActions: { bodySizeLimit: '2mb' } },
  images: { localPatterns: [{ pathname: '/images/**', search: '' }] },
  async rewrites() {
    return [
      { source: '/unit%C3%A9s', destination: '/unites' },
      { source: '/unités', destination: '/unites' },
    ];
  },
  turbopack: { root: __dirname },
};

export default config;
