import 'server-only';

interface PhotoAccess {
  isEnabled: boolean;
  hasAccess: () => Promise<boolean>;
  findPhotoKey: (slug: string) => Promise<string | null>;
  signPhoto: (key: string) => Promise<string>;
}

export async function privatePhotoResponse(slug: string, access: PhotoAccess) {
  const headers = { 'Cache-Control': 'private, no-store' };
  if (!access.isEnabled) return new Response(null, { status: 404, headers });
  if (!await access.hasAccess()) return new Response(null, { status: 401, headers });

  const key = await access.findPhotoKey(slug);
  if (!key) return new Response(null, { status: 404, headers });

  return new Response(null, {
    status: 307,
    headers: { ...headers, Location: await access.signPhoto(key) },
  });
}
