import 'server-only';
import { randomUUID } from 'node:crypto';
import { GetObjectCommand, PutObjectCommand, S3Client } from '@aws-sdk/client-s3';
import sharp from 'sharp';

const recipePhotoKey = /^recipes\/[A-Za-z0-9_-]+\/[A-Za-z0-9_.-]+\.(webp|avif|jpeg|jpg|png)$/;

function photoStorage(
  env: Record<string, string | undefined>,
  accessKeyId: string | undefined,
  secretAccessKey: string | undefined,
) {
  const { NEON_PHOTO_ENDPOINT, NEON_PHOTO_REGION, NEON_PHOTO_BUCKET } = env;
  if (!NEON_PHOTO_ENDPOINT || !NEON_PHOTO_REGION || !accessKeyId || !secretAccessKey || !NEON_PHOTO_BUCKET) {
    throw new Error('Neon photo storage is not configured');
  }

  const endpoint = new URL(NEON_PHOTO_ENDPOINT);
  const localPreview = process.env.NODE_ENV === 'development' && env.MYRECIPES_LOCAL_PREVIEW === '1' &&
    endpoint.protocol === 'http:' && endpoint.hostname === '127.0.0.1';
  if ((endpoint.protocol !== 'https:' && !localPreview) || endpoint.pathname !== '/' ||
      endpoint.username || endpoint.password || endpoint.search || endpoint.hash) {
    throw new Error('Neon photo storage requires an HTTPS endpoint origin');
  }

  const client = new S3Client({
    endpoint: endpoint.origin,
    region: NEON_PHOTO_REGION,
    credentials: { accessKeyId, secretAccessKey },
    forcePathStyle: true,
    requestChecksumCalculation: 'WHEN_REQUIRED',
  });
  return { client, bucket: NEON_PHOTO_BUCKET };
}

/** Call only after authorizing access to the recipe that owns the stored key. */
export function createRecipePhotoReader(env: Record<string, string | undefined> = process.env) {
  const { client, bucket } = photoStorage(env, env.NEON_PHOTO_READ_KEY_ID, env.NEON_PHOTO_READ_SECRET);

  return async (key: string) => {
    if (!recipePhotoKey.test(key)) throw new Error('Invalid recipe photo key');
    try {
      const { Body } = await client.send(new GetObjectCommand({ Bucket: bucket, Key: key }));
      if (!Body) throw new Error('Empty image');
      const bytes = await Body.transformToByteArray();
      const extension = key.split('.').at(-1);
      return { bytes, contentType: 'image/' + (extension === 'jpg' ? 'jpeg' : extension) };
    } finally {
      client.destroy();
    }
  };
}

export async function encodeRecipePhoto(file: File) {
  if (!file.size || file.size > 1024 * 1024) throw new Error('Choisis une photo de 1 Mo maximum.');
  const image = sharp(Buffer.from(await file.arrayBuffer()), { limitInputPixels: 24_000_000 });
  const { format, compression } = await image.metadata();
  if (!['jpeg', 'png', 'webp'].includes(format ?? '') && !(format === 'heif' && compression === 'av1')) {
    throw new Error('Choisis une photo JPEG, PNG, WebP ou AVIF.');
  }
  return image.rotate().resize({ width: 1600, height: 1600, fit: 'inside', withoutEnlargement: true })
    .webp({ quality: 84 }).toBuffer();
}

export async function uploadRecipePhoto(id: string, bytes: Buffer) {
  const key = `recipes/${id}/${randomUUID()}.webp`;
  if (!recipePhotoKey.test(key)) throw new Error('Invalid recipe photo key');
  const env = process.env;
  const { client, bucket } = photoStorage(env, env.NEON_PHOTO_WRITE_KEY_ID, env.NEON_PHOTO_WRITE_SECRET);
  try {
    await client.send(new PutObjectCommand({
      Bucket: bucket,
      Key: key,
      Body: bytes,
      ContentType: 'image/webp',
      CacheControl: 'private, no-store',
    }));
    return key;
  } finally {
    client.destroy();
  }
}
