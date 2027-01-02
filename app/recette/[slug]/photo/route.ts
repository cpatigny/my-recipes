import { servePhoto } from '../../../../server/recipe-photo-response';
import { createNeonRecipeRepository } from '../../../../server/recipe-repository';

// Keep older tabs working without redirecting the browser to the storage provider.
export async function GET(_request: Request, { params }: RouteContext<'/recette/[slug]/photo'>) {
  const { slug } = await params;
  return servePhoto(() => createNeonRecipeRepository().findPhotoKey(slug));
}
