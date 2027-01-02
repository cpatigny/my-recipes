// Include page loads in the budget as well as form submissions.
export default function loginLimit() {
  return;
}

export const config = {
  path: '/connexion',
  rateLimit: {
    windowLimit: 20,
    windowSize: 60,
    aggregateBy: ['ip', 'domain'],
  },
};
