import { execFileSync } from 'node:child_process';
import { readFile } from 'node:fs/promises';
import { Client } from 'pg';
import { CreateBucketCommand, GetObjectCommand, HeadBucketCommand, PutObjectCommand, S3Client } from '@aws-sdk/client-s3';
import { localConfig } from './local.mjs';

const [action, directory] = process.argv.slice(2);
const test = action === 'integration';
const { url, photo } = localConfig(test ? 'test' : 'dev');

function run(script, ...args) {
  execFileSync(process.execPath, [script, ...args], {
    stdio: 'inherit',
    env: { ...process.env, DIRECT_URL: url, DATABASE_URL: url, MYRECIPES_INTEGRATION: test ? '1' : '0' },
  });
}

async function populate() {
  const db = new Client({ connectionString: url });
  const Bucket = photo.NEON_PHOTO_BUCKET;
  const storage = new S3Client({
    region: photo.NEON_PHOTO_REGION, endpoint: photo.NEON_PHOTO_ENDPOINT, forcePathStyle: true,
    credentials: { accessKeyId: photo.NEON_PHOTO_WRITE_KEY_ID, secretAccessKey: photo.NEON_PHOTO_WRITE_SECRET },
  });
  async function read(Key) {
    const result = await storage.send(new GetObjectCommand({ Bucket, Key }));
    return result.Body.transformToByteArray();
  }
  async function putNew(Key, Body) {
    try {
      if (!Buffer.from(Body).equals(await read(Key))) throw new Error('Different local photo already exists');
      return;
    } catch (error) {
      if (error.name !== 'NoSuchKey') throw error;
    }
    await storage.send(new PutObjectCommand({ Bucket, Key, Body, IfNoneMatch: '*' }));
  }
  try {
    await db.connect();
    try {
      await storage.send(new HeadBucketCommand({ Bucket }));
    } catch (error) {
      if (error.$metadata?.httpStatusCode !== 404) throw error;
      await storage.send(new CreateBucketCommand({ Bucket }));
    }
    if (action === 'restore') {
      const { restoreBackup } = await import('../migration/backup.ts');
      const result = await restoreBackup(directory, { read, putNew }, async statements => {
        await db.query('BEGIN');
        try {
          for (const { sql, args } of statements) await db.query(sql, args);
          await db.query('COMMIT');
        } catch (error) {
          await db.query('ROLLBACK');
          throw error;
        }
      });
      console.table(result.counts);
      return;
    }
    const occupied = await db.query(`
      SELECT 1 WHERE EXISTS (SELECT FROM recipes) OR EXISTS (SELECT FROM recipe_categories)
        OR EXISTS (SELECT FROM ingredient_details) OR EXISTS (SELECT FROM ingredient_units)
    `);
    if (occupied.rowCount) {
      if (test) throw new Error('Expected a new test database');
      console.log('Catalogue local déjà initialisé, données conservées.');
      return;
    }
    await putNew('recipes/demo-carottes/photo.webp', await readFile('public/images/carottes-roties.webp'));
    await db.query(await readFile('db/demo.sql', 'utf8'));
    if (test) await db.query(await readFile('rehearsal/scroll.sql', 'utf8'));
  } finally {
    await db.end();
    storage.destroy();
  }
}

if (test) {
  const host = process.env.DOCKER_HOST || execFileSync('docker', ['context', 'inspect', '--format',
    '{{.Endpoints.docker.Host}}'], { encoding: 'utf8' }).trim();
  if (!/^(unix|npipe):\/\//.test(host)) throw new Error('Tests require a local Docker socket');
  execFileSync('docker', ['compose', '-p', 'my-recipes-local', '-f', 'compose.yaml', 'up', '-d', '--wait', '--force-recreate',
    'test-db', 'test-storage'], { stdio: 'inherit' });
}
if (test || action === 'migrate') run('node_modules/prisma/build/index.js', 'migrate', 'deploy');
if (test || action === 'seed' || (action === 'restore' && directory)) await populate();
else if (action !== 'migrate') throw new Error('Expected migrate, seed, integration or restore <directory>');
if (test) {
  run('--test', 'rehearsal/sessions.test.mjs');
  run('node_modules/@playwright/test/cli.js', 'test');
}
