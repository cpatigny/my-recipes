import { createHash } from 'node:crypto';
import { mkdir, mkdtemp, readFile, realpath, writeFile } from 'node:fs/promises';
import { isAbsolute, join, relative, sep } from 'node:path';
import { PGlite } from '@electric-sql/pglite';
import { z } from 'zod';
import { applyMigrations } from '../db/apply-migrations.ts';

const tables = ['recipe_categories', 'ingredient_details', 'ingredient_units', 'recipes',
  'recipe_groups', 'recipe_ingredients', 'recipe_steps'] as const;
type Table = typeof tables[number];
export type Statement = { sql: string; args: string[] };
export type Storage = {
  read(key: string): Promise<Uint8Array>;
  putNew(key: string, bytes: Uint8Array): Promise<void>;
};

// One statement gives every table the same snapshot. Keep PostgreSQL numeric values
// as JSON text all the way to jsonb_populate_recordset, without JS number coercion.
export const snapshotSql = 'SELECT ' + tables.map(table =>
  `(SELECT coalesce(json_agg(t), '[]'::json)::text FROM public.${table} t) AS ${table}`
).join(', ');

const digest = (data: Uint8Array | string) => createHash('sha256').update(data).digest('hex');
const checksum = z.string().regex(/^[a-f0-9]{64}$/);
const photoKey = z.string().regex(/^recipes\/[A-Za-z0-9_-]+\/[A-Za-z0-9_.-]+\.(webp|avif|jpeg|jpg|png)$/);
const manifestSchema = z.object({
  version: z.literal(1),
  database: checksum,
  counts: z.record(z.enum(tables), z.number().int().nonnegative()),
  photos: z.array(z.object({ key: photoKey, sha256: checksum })),
});

function describe(data: string) {
  const snapshot = z.record(z.enum(tables), z.string()).parse(JSON.parse(data));
  const counts = {} as Record<Table, number>;
  const photos = new Set<string>();
  for (const table of tables) {
    const rows = z.array(z.record(z.string(), z.unknown())).parse(JSON.parse(snapshot[table]));
    counts[table] = rows.length;
    if (table === 'recipes') {
      for (const row of rows) if (row.photo_key !== null) photos.add(photoKey.parse(row.photo_key));
    }
  }
  return { snapshot, counts, photos };
}

function restorePlan(snapshot: Record<Table, string>): Statement[] {
  const names = tables.map(t => 'public.' + t);
  const occupied = names.map(name => `EXISTS (SELECT 1 FROM ${name})`).join(' OR ');
  return [
    { sql: `LOCK TABLE ${names.join(', ')} IN SHARE ROW EXCLUSIVE MODE`, args: [] },
    { sql: `DO $$ BEGIN IF ${occupied} THEN RAISE EXCEPTION 'Non-empty catalogue'; END IF; END $$`, args: [] },
    ...tables.map(t => ({
      sql: `INSERT INTO public.${t} SELECT * FROM jsonb_populate_recordset(NULL::public.${t}, $1::jsonb)`,
      args: [snapshot[t]],
    })),
  ];
}

export async function exportBackup(parent: string, snapshot: unknown, read: Storage['read']) {
  const dest = await realpath(parent);
  const location = relative(await realpath(process.cwd()), dest);
  if (!isAbsolute(location) && location !== '..' && !location.startsWith('..' + sep)) {
    throw new Error('Choose a directory outside the repository');
  }
  const data = JSON.stringify(snapshot);
  const { counts, photos } = describe(data);
  const directory = await mkdtemp(join(dest, 'myrecipes-' + new Date().toISOString().slice(0, 10) + '-'));
  await mkdir(join(directory, 'images'));
  await writeFile(join(directory, 'database.json'), data, { mode: 0o600 });
  const files = [];
  for (const key of photos) {
    const bytes = await read(key);
    if (!bytes.length) throw new Error('Empty image');
    const sha256 = digest(bytes);
    await writeFile(join(directory, 'images', sha256), bytes, { mode: 0o600 });
    files.push({ key, sha256 });
  }
  // The manifest is written last so interrupted exports cannot pass verification.
  await writeFile(join(directory, 'manifest.json'), JSON.stringify({
    version: 1, database: digest(data), counts, photos: files,
  }, null, 2), { mode: 0o600 });
  return directory;
}

async function image(directory: string, sha256: string) {
  const bytes = await readFile(join(directory, 'images', sha256));
  if (!bytes.length || digest(bytes) !== sha256) throw new Error('Damaged image');
  return bytes;
}

export async function verifyBackup(directory: string) {
  const manifest = manifestSchema.parse(JSON.parse(await readFile(join(directory, 'manifest.json'), 'utf8')));
  const data = await readFile(join(directory, 'database.json'), 'utf8');
  if (digest(data) !== manifest.database) throw new Error('Damaged database');
  const { snapshot, counts, photos } = describe(data);
  if (tables.some(t => manifest.counts[t] !== counts[t])) throw new Error('Incorrect row counts');
  for (const file of manifest.photos) {
    if (!photos.delete(file.key)) throw new Error('Unexpected image');
    await image(directory, file.sha256);
  }
  if (photos.size) throw new Error('Missing image');
  const plan = restorePlan(snapshot);
  const db = new PGlite();
  try {
    await applyMigrations(db);
    await db.transaction(async tx => {
      for (const { sql, args } of plan) await tx.query(sql, args);
    });
  } finally {
    await db.close();
  }
  return { manifest, plan };
}

export async function restoreBackup(directory: string, storage: Storage,
  transaction: (statements: Statement[]) => Promise<void>) {
  const { manifest, plan } = await verifyBackup(directory);
  await transaction(plan.slice(0, 2)); // Check before uploads, then again under lock at commit.
  for (const { key, sha256 } of manifest.photos) {
    const bytes = await image(directory, sha256);
    await storage.putNew(key, bytes);
    if (digest(await storage.read(key)) !== sha256) throw new Error('Remote image mismatch');
  }
  await transaction(plan);
  return manifest;
}
