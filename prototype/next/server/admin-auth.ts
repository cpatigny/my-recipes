import 'server-only';
import { createNeonAuth } from '@neon/auth/next/server';
import { redirect } from 'next/navigation';
import { connection } from 'next/server';
import { selectAdminUser } from './admin-access.ts';

export function getAdminAuth() {
  const { NEON_AUTH_BASE_URL, NEON_AUTH_COOKIE_SECRET, NEON_ADMIN_USER_ID } = process.env;
  const url = URL.parse(NEON_AUTH_BASE_URL ?? '');
  if (url?.protocol !== 'https:' || !NEON_AUTH_COOKIE_SECRET || !NEON_ADMIN_USER_ID ||
      NEON_AUTH_COOKIE_SECRET.length < 32) {
    return null;
  }

  return {
    adminId: NEON_ADMIN_USER_ID,
    auth: createNeonAuth({
      baseUrl: url.href,
      cookies: { secret: NEON_AUTH_COOKIE_SECRET, sessionDataTtl: 30 },
    }),
  };
}

export async function getAdminUser() {
  const service = getAdminAuth();
  if (!service) return null;

  const { data, error } = await service.auth.getSession();
  return error ? null : selectAdminUser(data, service.adminId);
}

export async function requireAdmin() {
  await connection();
  const admin = await getAdminUser();
  if (!admin) redirect('/connexion');

  return admin;
}
