import Image from 'next/image';
import Link from 'next/link';
import type { ReactNode } from 'react';
import { css, cx } from '../../styled-system/css';
import { flex, hstack } from '../../styled-system/patterns';
import { catalogFields } from '../../catalog/admin-catalog';
import { usesNeonCatalog } from '../../server/catalog-mode';
import { SignOutForm } from './sign-out-form';
import { Container } from '../ui/container';
import { CarnetMenu, type MenuLink } from './carnet-menu';

export function AdminScreen({ children, current }: { children: ReactNode; current?: string }) {
  return (
    <div className="admin-screen">
      <CarnetHeader current={current} role="admin" />
      {children}
    </div>
  );
}

const menuItem = css({
  bg: 'transparent', transitionDuration: 'var(--interaction-duration)', fontSize: 'md',
  color: '#454B58', '&[aria-current=page]': { color: 'primary' }, _hover: { color: 'primary' },
});

export function CarnetHeader({ current, role }: { current?: string; role: 'admin' | 'reader' }) {
  const canManage = role === 'admin';
  const links: MenuLink[] = [
    { path: '/', title: 'Accueil', icon: 'home' },
    ...(canManage && usesNeonCatalog() ? [
      { ...catalogFields.categories, icon: 'category' },
      { ...catalogFields.ingredients, icon: 'restaurant_menu' },
      { ...catalogFields.units, icon: 'straighten' },
    ] : []),
    ...(canManage ? [{ path: '/admin', title: 'Administration', icon: 'settings' }] : []),
    ...(!canManage ? [
      { path: '/courses', title: 'Liste de courses', icon: 'list_alt' },
      { path: '/compte', title: 'Mon compte', icon: 'person' },
    ] : []),
  ];
  return (
    <header className={cx('panda-ui', css({
      pos: 'absolute', top: '0', left: '0', right: '0', zIndex: '9', bg: '#fcfcfc',
      boxShadow: 'rgba(0,0,0,.04) 0px 3px 5px', fontFamily: 'default', color: 'black',
    }))}>
      <Container className={flex({ justify: 'space-between', gap: '0 0.6rem', py: { base: '0.6rem', md: '1rem' } })}>
        <Link href="/" className={hstack({
          color: 'primary', fontWeight: '700', fontSize: { base: '1.3rem', xsm: '1.6rem' },
          gap: '0', md: { display: 'none' },
        })}>
          <Image src="/logo.svg" alt="" width={372} height={368} className={css({
            mr: '1.5', w: { base: '1.8rem', xsm: '2.2rem' }, h: 'auto',
          })} />
          My recipes
        </Link>
        <nav aria-label={canManage ? 'Gestion du catalogue' : 'Carnet'}
          className={hstack({ gap: '0 1.2rem', display: { base: 'none', md: 'flex' }, flexWrap: 'wrap' })}>
          {links.map(({ path, title }) => (
            <Link key={path} href={path} className={menuItem} aria-current={path === current ? 'page' : undefined}>{title}</Link>
          ))}
        </nav>
        <SignOutForm label="Déconnexion" withIcon formClassName={css({ display: { base: 'none', md: 'block' } })}
          className={cx(menuItem, hstack({ gap: '0 0.4rem', p: '0.0625rem 0.375rem', cursor: 'pointer' }))} />
        <CarnetMenu current={current} label={canManage ? 'Menu d’administration' : 'Menu du carnet'} links={links} />
      </Container>
    </header>
  );
}
