import type { NextConfig } from 'next';

const config: NextConfig = {
  agentRules: false,
  experimental: { agentUpgrade: false, serverActions: { bodySizeLimit: '2mb' } },
  images: { localPatterns: [{ pathname: '/images/**', search: '' }] },
  turbopack: { root: __dirname },
};

export default config;
