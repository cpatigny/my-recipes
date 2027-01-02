import { createHash } from 'node:crypto';
import { readFile, realpath, writeFile } from 'node:fs/promises';
import { isAbsolute, join, relative, sep } from 'node:path';
import { neon } from '@neondatabase/serverless';
import { DeleteObjectCommand, HeadObjectCommand, paginateListObjectsV2, S3Client } from '@aws-sdk/client-s3';
import { auditPhotos, cleanPhotos, type PhotoObject } from './photo-audit.ts';

function required(name: string) {
  const value = process.env[name]?.trim();
  if (!value) throw new Error('Missing configuration');
  return value;
}

async function main() {
  const [action, path, confirmation, ...extra] = process.argv.slice(2);
  const cleanup = action === 'cleanup';
  if ((!cleanup && action !== 'audit') || extra.length || (cleanup
    ? !path || confirmation !== '--confirm-delete-orphans'
    : confirmation !== undefined)) {
    console.error('Use photos:audit [directory] or photos:cleanup <report.json> --confirm-delete-orphans');
    process.exitCode = 1;
    return;
  }
  const location = path && await realpath(path);
  if (location) {
    const rel = relative(await realpath(process.cwd()), location);
    if (!isAbsolute(rel) && rel !== '..' && !rel.startsWith('..' + sep)) throw new Error('Unsafe path');
  }
  const url = new URL(required('DATABASE_URL'));
  const db = neon(url.href);
  const endpoint = new URL(required('NEON_PHOTO_ENDPOINT'));
  if (endpoint.protocol !== 'https:' || endpoint.href !== endpoint.origin + '/') throw new Error('Invalid endpoint');
  const Bucket = required('NEON_PHOTO_BUCKET');
  const region = required('NEON_PHOTO_REGION');
  const target = createHash('sha256').update(JSON.stringify([
    url.host, url.pathname, endpoint.origin, region, Bucket,
  ])).digest('hex');
  function client(scope: 'READ' | 'DELETE') {
    return new S3Client({
      endpoint: endpoint.origin, region, forcePathStyle: true, requestChecksumCalculation: 'WHEN_REQUIRED',
      credentials: {
        accessKeyId: required('NEON_PHOTO_' + scope + '_KEY_ID'),
        secretAccessKey: required('NEON_PHOTO_' + scope + '_SECRET'),
      },
    });
  }
  const reader = client('READ');
  try {
    const objects: PhotoObject[] = [];
    for await (const page of paginateListObjectsV2({ client: reader }, { Bucket, Prefix: 'recipes/' })) {
      if (page.IsTruncated && !page.NextContinuationToken) throw new Error('Incomplete listing');
      for (const object of page.Contents ?? []) {
        if (!object.Key || object.Size === undefined) throw new Error('Missing metadata');
        objects.push({ key: object.Key, size: object.Size, modified: object.LastModified?.getTime(), etag: object.ETag });
      }
    }
    const rows = await db`SELECT photo_key FROM public.recipes WHERE photo_key IS NOT NULL`;
    const report = auditPhotos(target, rows.map(row => row.photo_key), objects);
    console.table({ ...report.summary, possibleDuplicateGroups: report.possibleDuplicates.length });
    if (!cleanup) {
      if (location) {
        const file = 'photo-audit-' + report.observed + '.json';
        await writeFile(join(location, file), JSON.stringify(report, null, 2), { flag: 'wx', mode: 0o600 });
        console.log(file);
      }
      return;
    }
    const previous = JSON.parse(await readFile(location!, 'utf8'));
    const writer = client('DELETE');
    try {
      const count = await cleanPhotos(previous, report, {
        async inspect(Key) {
          const head = await reader.send(new HeadObjectCommand({ Bucket, Key }));
          return { key: Key, size: head.ContentLength ?? -1, modified: head.LastModified?.getTime(), etag: head.ETag };
        },
        async referenced(key) {
          const rows = await db`SELECT 1 FROM public.recipes WHERE photo_key = ${key} LIMIT 1`;
          return rows.length !== 0;
        },
        async remove(Key, IfMatch) {
          await writer.send(new DeleteObjectCommand({ Bucket, Key, IfMatch }));
        },
      });
      console.log('Deletion requests accepted:', count);
    } finally {
      writer.destroy();
    }
  } finally {
    reader.destroy();
  }
}

main().catch(() => {
  console.error('Photo operation stopped. Check configuration, permissions, external path and report. Re-audit before retrying.');
  process.exitCode = 1;
});
