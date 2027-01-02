import { expect, test } from '@playwright/test';

test('le catalogue et la connexion appliquent les protections HTTP sans bloquer le worker', async ({ request }) => {
  for (const path of ['/', '/connexion']) {
    const response = await request.get(path);
    expect(response.status()).toBe(200);
    const headers = response.headers();
    expect(headers['x-powered-by']).toBeUndefined();
    expect(headers['x-content-type-options']).toBe('nosniff');
    expect(headers['x-frame-options']).toBe('DENY');
    expect(headers['referrer-policy']).toBe('no-referrer');
    expect(headers['x-robots-tag']).toContain('noindex');
    const policy = headers['content-security-policy'].split('; ');
    expect(policy).toEqual(expect.arrayContaining([
      "frame-ancestors 'none'", "form-action 'self'", "base-uri 'none'", "worker-src 'self'",
    ]));
  }
  const worker = await request.get('/sw.js');
  expect(worker.headers()['cache-control']).toContain('no-cache');
});
