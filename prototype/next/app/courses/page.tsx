import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { connection } from 'next/server';
import { requireCatalogUser } from '../../server/catalog-auth';
import { usesNeonCatalog } from '../../server/catalog-mode';
import { css, cx } from '../../styled-system/css';
import { ShoppingList } from './shopping-list';
import { Container } from '../ui/container';

export const metadata: Metadata = { title: 'Liste de courses' };

export default async function ShoppingPage() {
  await connection();
  if (!usesNeonCatalog()) notFound();
  await requireCatalogUser();
  return (
    <Container className={cx('panda-ui', css({ fontFamily: 'default' }))}>
      <h1 className={css({ fontSize: 'pageTitle', fontWeight: '700', mb: '1rem' })}>Liste de courses</h1>
      <ShoppingList />
    </Container>
  );
}
