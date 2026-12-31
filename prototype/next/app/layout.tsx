import type { Metadata } from 'next';
import Link from 'next/link';
import type { ReactNode } from 'react';
import { usesNeonCatalog } from '../server/catalog-mode';
import './styles.css';

export const metadata: Metadata = {
  title: { default: 'MyRecipes', template: '%s | MyRecipes' },
  description: 'Carnet de recettes.',
  robots: { index: false, follow: false },
};

export default function RootLayout({ children }: { children: ReactNode }) {
  const privateCatalog = usesNeonCatalog();
  return (
    <html lang="fr">
      <body>
        <header className="site-header">
          <div className="header-content">
            <Link href="/" className="brand">
              MyRecipes
            </Link>
            <nav className="header-links" aria-label="Carnet">
              {privateCatalog && <Link href="/courses">Liste de courses</Link>}
              {privateCatalog ? <Link href="/compte">Mon compte</Link> : <Link href="/admin">Administration</Link>}
            </nav>
          </div>
        </header>
        <main className="content">{children}</main>
      </body>
    </html>
  );
}
