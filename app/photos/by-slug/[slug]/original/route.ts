import { servePhoto } from '../../../../../server/recipe-photo-response';
import { createNeonRecipeRepository } from '../../../../../server/recipe-repository';

// Keep older tabs working without redirecting the browser to the storage provider.
export async function GET(request: Request, { params }: RouteContext<'/photos/by-slug/[slug]/original'>) {
  // The old client used v as a cache buster. Always serve the current photo.
  const { searchParams } = new URL(request.url);
  if (searchParams.size > 1 || (searchParams.size === 1 && !/^\d+$/.test(searchParams.get('v') ?? ''))) {
    return new Response(null, { status: 404, headers: { 'Cache-Control': 'private, no-store' } });
  }
  const { slug } = await params;
  return servePhoto(() => createNeonRecipeRepository().findPhotoKey(slug));
}
