import { servePhoto } from '../../../../server/recipe-photo-response';
import { createNeonRecipeRepository } from '../../../../server/recipe-repository';

export async function GET(request: Request, { params }: RouteContext<'/photos/[id]/[version]'>) {
  const { id, version } = await params;
  if (!/^[a-zA-Z0-9_-]{1,200}$/.test(id) || !/^[a-f0-9]{32}$/.test(version) || new URL(request.url).search) {
    return new Response(null, { status: 404, headers: { 'Cache-Control': 'private, no-store' } });
  }
  return servePhoto(() => createNeonRecipeRepository().findVersionedPhoto(id, version), { versioned: true });
}
