import type { NextConfig } from 'next';

const config: NextConfig = {
  poweredByHeader: false,
  // Netlify exposes CONTEXT at build time. Inline only the isolation flag.
  env: {
    MYRECIPES_DEMO_BUILD: process.env.NETLIFY === 'true' && process.env.CONTEXT !== 'production' ? '1' : '0',
  },
  distDir: process.env.MYRECIPES_PLAYWRIGHT === '1' ? '.next-playwright'
    : process.env.MYRECIPES_DOCKER === '1' ? '.next-local' : '.next',
  agentRules: false,
  experimental: { agentUpgrade: false, serverActions: { bodySizeLimit: '2mb' } },
  images: {
    qualities: [75, 85],
    localPatterns: [{ pathname: '/images/**', search: '' }, { pathname: '/photos/*/*', search: '' }],
    deviceSizes: [384, 480, 520, 640, 750, 960, 1200, 1600],
    imageSizes: [80, 160, 240, 320],
  },
  async headers() {
    return [
      {
        source: '/:path*',
        headers: [
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'X-Frame-Options', value: 'DENY' },
          { key: 'Referrer-Policy', value: 'no-referrer' },
          { key: 'Permissions-Policy', value: 'geolocation=(), microphone=(), camera=()' },
          { key: 'X-Robots-Tag', value: 'noindex, nofollow' },
          {
            key: 'Content-Security-Policy',
            // Next streams inline scripts. Restrict other resources independently.
            value: [
              "base-uri 'none'", "object-src 'none'", "frame-ancestors 'none'", "frame-src 'none'",
              "form-action 'self'", "worker-src 'self'", "manifest-src 'self'",
              "img-src 'self' blob: data:", "font-src 'self' https://fonts.gstatic.com data:",
              "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
              "script-src-attr 'none'",
            ].join('; '),
          },
        ],
      },
      { source: '/sw.js', headers: [{ key: 'Cache-Control', value: 'no-cache' }] },
    ];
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
