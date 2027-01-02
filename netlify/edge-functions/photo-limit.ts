// Netlify enforces the rule before the request chain continues to Next.js.
export default function photoLimit() {
  return;
}

export const config = {
  path: '/photos/*',
  rateLimit: {
    windowLimit: 300,
    windowSize: 60,
    aggregateBy: ['ip', 'domain'],
  },
};
