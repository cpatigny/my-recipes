import { Catalog } from '../../catalog';

export default async function CategoryPage({ params }: PageProps<'/categorie/[slug]'>) {
  const { slug } = await params;
  return <Catalog categorySlug={slug} />;
}
