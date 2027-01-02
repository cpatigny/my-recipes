import 'server-only';
import { createNeonAuth } from '@neon/auth/next/server';
import { redirect } from 'next/navigation';
import { connection } from 'next/server';
import { selectCatalogAdmin } from './catalog-access.ts';
import { isDemoBuild } from './catalog-mode.ts';

export function getCatalogAuth() {
  if (isDemoBuild()) return null;
  const { NEON_AUTH_BASE_URL, NEON_AUTH_COOKIE_SECRET, NEON_ADMIN_USER_ID } = process.env;
  const url = URL.parse(NEON_AUTH_BASE_URL ?? '');
  const adminId = NEON_ADMIN_USER_ID?.trim();
  if (url?.protocol !== 'https:' || !NEON_AUTH_COOKIE_SECRET || !adminId ||
      NEON_AUTH_COOKIE_SECRET.length < 32) {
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

  const { data, error } = await service.auth.getSession();
  return error ? null : selectCatalogAdmin(data, service.adminId);
}

export async function requireAdmin() {
  await connection();
  const user = await getCatalogAdmin();
  if (!user) redirect('/connexion');
  return user;
}
