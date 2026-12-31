import type { Metadata } from 'next';
import Link from 'next/link';
import type { ReactNode } from 'react';
import './styles.css';

export const metadata: Metadata = {
  title: { default: 'MyRecipes', template: '%s | MyRecipes' },
  description: 'Carnet de recettes de démonstration.',
  robots: { index: false, follow: false },
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="fr">
      <body>
        <header className="site-header">
          <div className="header-content">
            <Link href="/" className="brand">
              MyRecipes
            </Link>
            <Link href="/admin" className="demo-label">Administration</Link>
          </div>
        </header>
        <main className="content">{children}</main>
      </body>
    </html>
  );
}
