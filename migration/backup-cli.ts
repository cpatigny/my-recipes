import { neon } from '@neondatabase/serverless';
import { GetObjectCommand, PutObjectCommand, S3Client } from '@aws-sdk/client-s3';
import { exportBackup, restoreBackup, snapshotSql, verifyBackup } from './backup.ts';

const [action, path, confirmation, ...extra] = process.argv.slice(2);
function required(name: string) {
  const value = process.env[name]?.trim();
  if (!value) throw new Error('Missing ' + name);
  return value;
}

async function main() {
  if (!path || extra.length || !['export', 'restore', 'verify'].includes(action) ||
      (action === 'restore' ? confirmation !== '--confirm-empty-target' : confirmation !== undefined)) {
    throw new Error('Check command arguments');
  }
  if (action === 'verify') return (await verifyBackup(path)).manifest;

  const prefix = action === 'restore' ? 'RESTORE_' : '';
  const db = neon(required(prefix + 'DATABASE_URL'));
  const Bucket = required(prefix + 'NEON_PHOTO_BUCKET');
  const endpoint = new URL(required(prefix + 'NEON_PHOTO_ENDPOINT'));
  if (endpoint.protocol !== 'https:' || endpoint.href !== endpoint.origin + '/') throw new Error('Invalid endpoint');
  function client(scope: 'READ' | 'WRITE') {
    return new S3Client({
      endpoint: endpoint.origin, region: required(prefix + 'NEON_PHOTO_REGION'),
      forcePathStyle: true, requestChecksumCalculation: 'WHEN_REQUIRED',
      credentials: {
        accessKeyId: required(prefix + 'NEON_PHOTO_' + scope + '_KEY_ID'),
        secretAccessKey: required(prefix + 'NEON_PHOTO_' + scope + '_SECRET'),
      },
    });
  }
  const reader = client('READ');
  async function read(Key: string) {
    const result = await reader.send(new GetObjectCommand({ Bucket, Key }));
    if (!result.Body) throw new Error('Missing image');
    return result.Body.transformToByteArray();
  }
  const writer = action === 'restore' ? client('WRITE') : null;
  try {
    if (!writer) {
      const [snapshot] = await db.query(snapshotSql);
      const directory = await exportBackup(path, snapshot, read);
      console.log(directory);
      return (await verifyBackup(directory)).manifest;
    }
    return await restoreBackup(path, {
      read,
      async putNew(Key, Body) {
        try {
          const existing = await read(Key);
          if (!Buffer.from(Body).equals(existing)) throw new Error('Different image already exists');
          return;
        } catch (error) {
          if (!(error instanceof Error && error.name === 'NoSuchKey')) throw error;
        }
        const ext = Key.split('.').at(-1);
        await writer.send(new PutObjectCommand({
          Bucket, Key, Body, IfNoneMatch: '*', CacheControl: 'private, no-store',
          ContentType: 'image/' + (ext === 'jpg' ? 'jpeg' : ext),
        }));
      },
    }, async statements => {
      await db.transaction(statements.map(({ sql, args }) => db.query(sql, args)));
    });
  } finally {
    reader.destroy();
    writer?.destroy();
  }
}

main().then(manifest => {
  console.table(manifest.counts);
  console.log('Verified photos:', manifest.photos.length);
}).catch(error => {
  // Provider exceptions may include credentials, SQL or a signed URL.
  const message = error instanceof Error ? error.message : '';
  console.error('Backup operation failed.', /^(Missing (RESTORE_)?(DATABASE_URL|NEON_PHOTO_[A-Z_]+)|Check command arguments|Choose a directory outside the repository|Damaged (image|database)|Different image already exists|Non-empty catalogue)$/.test(message)
    ? message : 'Check the backup, permissions and target configuration.');
  process.exitCode = 1;
});
