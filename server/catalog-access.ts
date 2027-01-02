import 'server-only';

interface SessionUser {
  id: string;
  email: string;
}

interface AuthSession {
  session?: { userId: string } | null;
  user?: SessionUser | null;
}

export function selectCatalogAdmin(session: AuthSession | null, adminId: string) {
  if (!adminId.trim() || session?.session?.userId !== adminId || session.user?.id !== adminId) return null;
  return session.user;
}
