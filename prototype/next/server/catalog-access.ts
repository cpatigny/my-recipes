import 'server-only';

interface SessionUser {
  id: string;
  email: string;
}

interface AuthSession {
  session: { userId: string };
  user: SessionUser;
}

export interface CatalogAccess {
  adminId: string;
  readerIds: string[];
}

export function catalogRole(id: string, access: CatalogAccess): 'admin' | 'reader' | null {
  if (!id) return null;
  if (id === access.adminId) return 'admin';
  return access.readerIds.includes(id) ? 'reader' : null;
}

export function selectCatalogUser(session: AuthSession | null, access: CatalogAccess) {
  if (!session || session.session.userId !== session.user.id) return null;
  const { id, email } = session.user;
  const role = catalogRole(id, access);
  return role ? { id, email, role } : null;
}
