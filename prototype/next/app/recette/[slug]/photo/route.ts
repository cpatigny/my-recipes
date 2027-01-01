import { getCatalogAdmin } from '../../../../server/catalog-auth';
import { usesNeonCatalog } from '../../../../server/catalog-mode';
import { privatePhotoResponse } from '../../../../server/private-photo-response';
import { createRecipePhotoSigner } from '../../../../server/recipe-photos';
import { createNeonRecipeRepository } from '../../../../server/recipe-repository';

export async function GET(_request: Request, { params }: RouteContext<'/recette/[slug]/photo'>) {
  const { slug } = await params;
  return privatePhotoResponse(slug, {
    isEnabled: usesNeonCatalog(),
    hasAccess: async () => Boolean(await getCatalogAdmin()),
    findPhotoKey: slug => createNeonRecipeRepository().findPhotoKey(slug),
    signPhoto: key => createRecipePhotoSigner()(key),
  });
}
