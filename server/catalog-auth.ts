import 'server-only';
import { createNeonAuth } from '@neon/auth/next/server';
import { redirect } from 'next/navigation';
import { connection } from 'next/server';
import { selectCatalogAdmin } from './catalog-access.ts';
import { isDemoBuild } from './catalog-mode.ts';
import { authRequest, reportFailure } from './diagnostics.ts';

export function getCatalogAuth(reportMissing = false) {
  if (isDemoBuild()) return null;
  const { NEON_AUTH_BASE_URL, NEON_AUTH_COOKIE_SECRET, NEON_ADMIN_USER_ID } = process.env;
  const url = URL.parse(NEON_AUTH_BASE_URL ?? '');
  const adminId = NEON_ADMIN_USER_ID?.trim();
  if (url?.protocol !== 'https:' || !NEON_AUTH_COOKIE_SECRET || !adminId ||
      NEON_AUTH_COOKIE_SECRET.length < 32) {
    if (reportMissing) reportFailure('auth.config', { code: 'NOT_CONFIGURED' });
    return null;
  }

  return {
    adminId,
    auth: createNeonAuth({
      baseUrl: url.href,
      cookies: { secret: NEON_AUTH_COOKIE_SECRET, sessionDataTtl: 30 },
    }),
  };
}

export async function getCatalogAdmin() {
  const service = getCatalogAuth();
  if (!service) return null;

  const result = await authRequest('auth.session', () => service.auth.getSession());
  return selectCatalogAdmin(result?.data ?? null, service.adminId);
}

export async function requireAdmin() {
  await connection();
  const user = await getCatalogAdmin();
  if (!user) redirect('/connexion');
  return user;
}
