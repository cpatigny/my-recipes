import 'server-only';
import { createNeonAuth } from '@neon/auth/next/server';
import { redirect } from 'next/navigation';
import { connection } from 'next/server';
import { selectCatalogUser } from './catalog-access.ts';

export function getCatalogAuth() {
  const { NEON_AUTH_BASE_URL, NEON_AUTH_COOKIE_SECRET, NEON_ADMIN_USER_ID, NEON_READER_USER_IDS } = process.env;
  const url = URL.parse(NEON_AUTH_BASE_URL ?? '');
  const adminId = NEON_ADMIN_USER_ID?.trim();
  if (url?.protocol !== 'https:' || !NEON_AUTH_COOKIE_SECRET || !adminId ||
      NEON_AUTH_COOKIE_SECRET.length < 32) {
    return null;
  }

  return {
    access: {
      adminId,
      readerIds: (NEON_READER_USER_IDS ?? '').split(',').map(id => id.trim()).filter(Boolean),
    },
    auth: createNeonAuth({
      baseUrl: url.href,
      cookies: { secret: NEON_AUTH_COOKIE_SECRET, sessionDataTtl: 30 },
    }),
  };
}

export async function getCatalogUser() {
  const service = getCatalogAuth();
  if (!service) return null;

  const { data, error } = await service.auth.getSession();
  return error ? null : selectCatalogUser(data, service.access);
}

export async function requireCatalogUser() {
  await connection();
  const user = await getCatalogUser();
  if (!user) redirect('/connexion');
  return user;
}

export async function requireAdmin() {
  const user = await requireCatalogUser();
  if (user.role !== 'admin') redirect('/compte');
  return user;
}
