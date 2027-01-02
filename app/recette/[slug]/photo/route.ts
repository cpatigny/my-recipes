import { usesNeonCatalog } from '../../../../server/catalog-mode';
import { recipePhotoResponse } from '../../../../server/recipe-photo-response';
import { createRecipePhotoSigner } from '../../../../server/recipe-photos';
import { createNeonRecipeRepository } from '../../../../server/recipe-repository';

export async function GET(_request: Request, { params }: RouteContext<'/recette/[slug]/photo'>) {
  const { slug } = await params;
  return recipePhotoResponse(slug, {
    isEnabled: usesNeonCatalog(),
    findPhotoKey: slug => createNeonRecipeRepository().findPhotoKey(slug),
    signPhoto: key => createRecipePhotoSigner()(key),
  });
}
