import 'server-only';

interface SessionUser {
  id: string;
  email: string;
}

interface AuthSession {
  session: { userId: string };
  user: SessionUser;
}

export function selectAdminUser(session: AuthSession | null, adminId: string | undefined) {
  if (!adminId || session?.session.userId !== adminId || session.user.id !== adminId) {
    return null;
  }
  return session.user;
}
