import Image from 'next/image';
import Link from 'next/link';
import type { ReactNode } from 'react';
import { catalogFields } from '../../catalog/admin-catalog';
import { usesNeonCatalog } from '../../server/catalog-mode';
import { SignOutForm } from './sign-out-form';

export function AdminScreen({ children, current }: { children: ReactNode; current?: string }) {
  return (
    <div className="admin-screen">
      <CarnetHeader current={current} role="admin" />
      {children}
    </div>
  );
}

export function CarnetHeader({ current, role }: { current?: string; role: 'admin' | 'reader' | 'demo' }) {
  const canManage = role === 'admin';
  const showAccount = role === 'reader';
  const links = [
    { path: '/', title: 'Accueil' },
    ...(canManage || role === 'demo' ? [{ path: '/admin', title: 'Administration' }] : []),
    ...(canManage && usesNeonCatalog() ? Object.values(catalogFields) : []),
    ...(showAccount ? [{ path: '/courses', title: 'Liste de courses' }, { path: '/compte', title: 'Mon compte' }] : []),
  ];
  const navigation = (
    <nav aria-label={canManage ? 'Gestion du catalogue' : 'Carnet'}>
      {links.map(({ path, title }) => (
        <Link key={path} href={path} aria-current={path === current ? 'page' : undefined}>{title}</Link>
      ))}
    </nav>
  );
  return (
    <header className="admin-header">
      <div className="admin-header-content">
        <Link className="admin-brand" href="/">
          <Image src="/logo.svg" alt="" width={30} height={30} />
          My recipes
        </Link>
        <div className="admin-desktop-menu">{navigation}{role !== 'demo' && <SignOutForm />}</div>
        <details className="admin-mobile-menu">
          <summary aria-label={canManage ? 'Menu d’administration' : 'Menu du carnet'}><span aria-hidden="true" /></summary>
          <div className="admin-mobile-links">{navigation}{role !== 'demo' && <SignOutForm />}</div>
        </details>
      </div>
    </header>
  );
}
