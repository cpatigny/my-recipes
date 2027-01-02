import 'server-only';

interface PhotoSource {
  isEnabled: boolean;
  findPhotoKey: (slug: string) => Promise<string | null>;
  signPhoto: (key: string) => Promise<string>;
}

export async function recipePhotoResponse(slug: string, source: PhotoSource) {
  const headers = { 'Cache-Control': 'private, no-store' };
  if (!source.isEnabled) return new Response(null, { status: 404, headers });

  const key = await source.findPhotoKey(slug);
  if (!key) return new Response(null, { status: 404, headers });

  return new Response(null, {
    status: 307,
    headers: { ...headers, Location: await source.signPhoto(key) },
  });
}
