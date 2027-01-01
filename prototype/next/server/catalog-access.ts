import 'server-only';

interface SessionUser {
  id: string;
  email: string;
}

interface AuthSession {
  session: { userId: string };
  user: SessionUser;
}

export function selectCatalogAdmin(session: AuthSession | null, adminId: string) {
  if (!adminId || session?.session.userId !== adminId || session.user.id !== adminId) return null;
  return session.user;
}
