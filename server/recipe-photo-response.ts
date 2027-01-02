import 'server-only';
import { usesNeonCatalog } from './catalog-mode.ts';
import { createRecipePhotoReader } from './recipe-photos.ts';

interface PhotoSource {
  isEnabled: boolean;
  findKey: () => Promise<string | null>;
  read: (key: string) => Promise<{ bytes: Uint8Array; contentType: string }>;
}

export function servePhoto(findKey: PhotoSource['findKey']) {
  return recipePhotoResponse({
    isEnabled: usesNeonCatalog(),
    findKey,
    read: key => createRecipePhotoReader()(key),
  });
}

export async function recipePhotoResponse(source: PhotoSource) {
  const headers = { 'Cache-Control': 'private, no-store', 'X-Content-Type-Options': 'nosniff' };
  const missing = () => new Response(null, { status: 404, headers });
  if (!source.isEnabled) return missing();
  try {
    const key = await source.findKey();
    if (!key) return missing();
    const { bytes, contentType } = await source.read(key);
    return new Response(new Uint8Array(bytes), {
      headers: { ...headers, 'Content-Type': contentType },
    });
  } catch (error) {
    if (error instanceof Error && error.name === 'NoSuchKey') return missing();
    return new Response(null, { status: 503, headers });
  }
}
