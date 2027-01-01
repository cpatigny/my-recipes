import Image from 'next/image';
import Link from 'next/link';
import type { ReactNode } from 'react';
import { catalogFields } from '../../catalog/admin-catalog';
import { usesNeonCatalog } from '../../server/catalog-mode';
import { SignOutForm } from './sign-out-form';

export function AdminScreen({ children, current }: { children: ReactNode; current?: string }) {
  const links = [
    { path: '/', title: 'Accueil' },
    { path: '/admin', title: 'Administration' },
    ...(usesNeonCatalog() ? Object.values(catalogFields) : []),
  ];
  const navigation = (
    <nav aria-label="Gestion du catalogue">
      {links.map(({ path, title }) => (
        <Link key={path} href={path} aria-current={path === current ? 'page' : undefined}>{title}</Link>
      ))}
    </nav>
  );
  return (
    <div className="admin-screen">
      <header className="admin-header">
        <div className="admin-header-content">
          <Link className="admin-brand" href="/">
            <Image src="/logo.svg" alt="" width={30} height={30} />
            My recipes
          </Link>
          <div className="admin-desktop-menu">{navigation}<SignOutForm /></div>
          <details className="admin-mobile-menu">
            <summary aria-label="Menu d’administration"><span aria-hidden="true" /></summary>
            <div className="admin-mobile-links">{navigation}<SignOutForm /></div>
          </details>
        </div>
      </header>
      {children}
    </div>
  );
}
