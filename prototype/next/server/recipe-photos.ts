import 'server-only';
import { GetObjectCommand, S3Client } from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';

const recipePhotoKey = /^recipes\/[A-Za-z0-9_-]+\/[A-Za-z0-9_.-]+\.(webp|avif|jpeg|jpg|png)$/;
const downloadExpirationSeconds = 120;

/** Call only after authorizing access to the recipe that owns the stored key. */
export function createRecipePhotoSigner(env: Record<string, string | undefined> = process.env) {
  const { AWS_ENDPOINT_URL_S3, AWS_REGION, AWS_ACCESS_KEY_ID, AWS_SECRET_ACCESS_KEY, NEON_PHOTO_BUCKET } = env;
  if (!AWS_ENDPOINT_URL_S3 || !AWS_REGION || !AWS_ACCESS_KEY_ID || !AWS_SECRET_ACCESS_KEY || !NEON_PHOTO_BUCKET) {
    throw new Error('Neon photo storage is not configured');
  }

  const endpoint = new URL(AWS_ENDPOINT_URL_S3);
  if (endpoint.protocol !== 'https:' || endpoint.pathname !== '/' ||
      endpoint.username || endpoint.password || endpoint.search || endpoint.hash) {
    throw new Error('Neon photo storage requires an HTTPS endpoint origin');
  }

  const client = new S3Client({
    endpoint: endpoint.origin,
    region: AWS_REGION,
    credentials: {
      accessKeyId: AWS_ACCESS_KEY_ID,
      secretAccessKey: AWS_SECRET_ACCESS_KEY,
    },
    forcePathStyle: true,
  });

  return (key: string) => {
    if (!recipePhotoKey.test(key)) throw new Error('Invalid recipe photo key');
    return getSignedUrl(client, new GetObjectCommand({
      Bucket: NEON_PHOTO_BUCKET,
      Key: key,
      ResponseCacheControl: 'private, no-store',
    }), {
      expiresIn: downloadExpirationSeconds,
    });
  };
}
