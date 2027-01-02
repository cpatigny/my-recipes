import 'server-only';
import { usesNeonCatalog } from './catalog-mode.ts';
import { createRecipePhotoReader } from './recipe-photos.ts';
import { reportFailure, timed } from './diagnostics.ts';

interface PhotoSource {
  versioned?: boolean;
  isEnabled: boolean;
  findKey: () => Promise<string | null>;
  read: (key: string) => Promise<{ bytes: Uint8Array; contentType: string }>;
}

// Share only concurrent reads of an already authorized key in this process.
export function coalescePhotoReads(read: PhotoSource['read']): PhotoSource['read'] {
  const pending = new Map<string, ReturnType<PhotoSource['read']>>();
  return key => {
    const active = pending.get(key);
    if (active) return active;
    const request = read(key).finally(() => pending.delete(key));
    pending.set(key, request);
    return request;
  };
}

const readPhoto = coalescePhotoReads(async key => createRecipePhotoReader()(key));

export function servePhoto(findKey: PhotoSource['findKey'], { versioned = false } = {}) {
  return recipePhotoResponse({
    versioned,
    isEnabled: usesNeonCatalog(),
    findKey,
    read: readPhoto,
  });
}

export async function recipePhotoResponse(source: PhotoSource) {
  const headers = { 'Cache-Control': 'private, no-store', 'X-Content-Type-Options': 'nosniff' };
  const missing = () => new Response(null, { status: 404, headers });
  if (!source.isEnabled) return missing();
  let operation: 'database.query' | 'photo.read' = 'database.query';
  try {
    const key = await source.findKey();
    if (!key) return missing();
    operation = 'photo.read';
    const { bytes, contentType } = await timed(operation, () => source.read(key));
    if (source.versioned) headers['Cache-Control'] = 'public, max-age=2592000, immutable';
    return new Response(new Uint8Array(bytes), {
      headers: { ...headers, 'Content-Type': contentType },
    });
  } catch (error) {
    const eventId = reportFailure(operation, error);
    if (error instanceof Error && error.name === 'NoSuchKey') return missing();
    return new Response(null, { status: 503, headers: { ...headers, 'X-Event-Id': eventId } });
  }
}
