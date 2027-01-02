import type { Metadata } from 'next';
import { connection } from 'next/server';
import { css, cx } from '../../styled-system/css';
import { flex } from '../../styled-system/patterns';
import { getCatalogAuth } from '../../server/catalog-auth';
import { Container } from '../ui/container';
import { SignInForm } from './sign-in-form';

export const metadata: Metadata = { title: 'Connexion' };

export default async function SignInPage() {
  await connection();
  return (
    <Container type="admin" className={cx('panda-ui sign-in-screen', flex({
      pos: 'fixed',
      inset: '0',
      overflowX: 'hidden',
      overflowY: 'auto',
      zIndex: '10',
      align: 'center',
      justify: 'center',
      fontFamily: 'default',
      p: '1.25',
    }))}>
      <div className={css({
        rounded: '2xl',
        maxW: '23.75rem',
        w: '100%',
        p: '1.125rem 1.6rem',
        shadow: 'rgba(149, 157, 165, 0.2) 0px 8px 24px',
        bg: '#fefefe',
      })}>
        <h1 className={css({ fontSize: '2.4rem', fontWeight: '700', mb: '1rem' })}>Login</h1>
        {getCatalogAuth(true) ? <SignInForm /> : <p>La connexion est indisponible.</p>}
      </div>
    </Container>
  );
}
