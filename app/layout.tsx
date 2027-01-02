import type { Metadata, Viewport } from 'next';
import Link from 'next/link';
import type { ReactNode } from 'react';
import { usesNeonCatalog } from '../server/catalog-mode';
import { RegisterWorker } from './register-worker';
import './panda.css';
import './styles.css';
import './admin-appearance.css';

export const metadata: Metadata = {
  title: { default: 'MyRecipes', template: '%s | MyRecipes' },
  description: 'Carnet de recettes.',
  icons: { apple: '/logo192.png' },
  robots: { index: false, follow: false },
};

export const viewport: Viewport = { themeColor: '#f97316' };

export default function RootLayout({ children }: { children: ReactNode }) {
  const hasCatalog = usesNeonCatalog();
  return (
    <html lang="fr">
      <head>
        {/* Netlify inserts a newline after charset. Remove only that text node before hydration. */}
        <script dangerouslySetInnerHTML={{ __html: `
          for (const node of document.head.childNodes) {
            if (node.nodeType !== 8 || !node.data.startsWith(' This site is hosted on Netlify')) continue;
            const space = node.previousSibling;
            if (space?.nodeType === 3 && !space.data.trim()) space.remove();
            break;
          }
        ` }} />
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
              {hasCatalog && <Link href="/courses">Liste de courses</Link>}
              <Link href="/admin">Administration</Link>
            </nav>
          </div>
        </header>
        <main className="content">{children}</main>
        <RegisterWorker />
      </body>
    </html>
  );
}
