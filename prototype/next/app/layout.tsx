import type { Metadata, Viewport } from 'next';
import Link from 'next/link';
import type { ReactNode } from 'react';
import { usesNeonCatalog } from '../server/catalog-mode';
import { RegisterWorker } from './register-worker';
import './panda.css';
import './styles.css';
import './recipe-appearance.css';
import './admin-appearance.css';

export const metadata: Metadata = {
  title: { default: 'MyRecipes', template: '%s | MyRecipes' },
  description: 'Carnet de recettes.',
  icons: { apple: '/logo192.png' },
  robots: { index: false, follow: false },
};

export const viewport: Viewport = { themeColor: '#f97316' };

export default function RootLayout({ children }: { children: ReactNode }) {
  const privateCatalog = usesNeonCatalog();
  return (
    <html lang="fr">
      <head>
        {/* eslint-disable-next-line @next/next/no-page-custom-font -- The App Router root layout loads this font on every page. */}
        <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Nunito:wght@300;400;600;700&display=swap" />
        <link rel="stylesheet" href="https://fonts.googleapis.com/icon?family=Material+Icons+Round" />
      </head>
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
        <RegisterWorker />
      </body>
    </html>
  );
}
