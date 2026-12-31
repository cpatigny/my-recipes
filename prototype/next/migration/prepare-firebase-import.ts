import { createHash } from 'node:crypto';
import { lstat, mkdir, mkdtemp, readFile, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { PGlite } from '@electric-sql/pglite';
import sharp from 'sharp';
import { readFirebaseSnapshot, type RecipePhoto } from './firebase-snapshot.ts';

async function readPhoto(folder: string, { recipeId, sourceName }: RecipePhoto) {
  if (!sourceName || sourceName === '.' || sourceName === '..' || /[/\\:\x00-\x1f]/.test(sourceName)) {
    throw new Error(`Invalid image filename for recipe ${recipeId}`);
  }

  const path = join(folder, sourceName);
  const file = await lstat(path).catch((error: NodeJS.ErrnoException) => {
    if (error.code === 'ENOENT') return null;
    throw error;
  });
  if (!file?.isFile()) throw new Error(`Missing regular image file "${sourceName}" for recipe ${recipeId}`);

  const bytes = await readFile(path);
  const image = sharp(bytes);
  const { format, compression } = await image.metadata();
  const extension = format === 'heif' && compression === 'av1' ? 'avif' : format;
  if (!extension || !['jpeg', 'png', 'webp', 'avif'].includes(extension)) {
    throw new Error(`Unsupported image format for "${sourceName}" in recipe ${recipeId}`);
  }
  await image.stats();
  const sha256 = createHash('sha256').update(bytes).digest('hex');
  const recipePath = createHash('sha256').update(recipeId).digest('hex');
  return {
    bytes,
    manifest: {
      recipeId,
      sourceName,
      key: `recipes/${recipePath}/${sha256}.${extension}`,
      sha256,
      bytes: bytes.length,
    },
  };
}

function createImportSql(tables: ReturnType<typeof readFirebaseSnapshot>['tables']) {
  const entries = Object.entries(tables);
  const names = entries.map(([name]) => `public.${name}`);
  const occupied = names.map(name => `EXISTS (SELECT 1 FROM ${name})`).join(' OR ');
  const inserts = entries.filter(([, rows]) => rows.length > 0).map(([name, rows]) => {
    const columns = Object.keys(rows[0]).join(', ');
    const json = JSON.stringify(rows);
    let tag = 'snapshot';
    while (json.includes(`$${tag}$`)) tag += '_';
    const literal = `$${tag}$${json}$${tag}$`;
    return `INSERT INTO public.${name} (${columns})
SELECT ${columns} FROM jsonb_populate_recordset(NULL::public.${name}, ${literal}::jsonb);`;
  });

  return [
    'BEGIN;',
    `LOCK TABLE ${names.join(', ')} IN SHARE ROW EXCLUSIVE MODE;`,
    `DO $$ BEGIN
  IF ${occupied} THEN
    RAISE EXCEPTION 'The Firebase import requires empty recipe tables';
  END IF;
END $$;`,
    ...inserts,
    'COMMIT;',
    '',
  ].join('\n');
}

export async function prepareFirebaseImport(snapshot: unknown, photosDirectory: string) {
  const { photos, tables } = readFirebaseSnapshot(snapshot);
  const images = [];
  for (const photo of photos) images.push(await readPhoto(photosDirectory, photo));

  const keys = new Map(images.map(({ manifest }) => [manifest.recipeId, manifest.key]));
  for (const recipe of tables.recipes) recipe.photo_key = keys.get(recipe.id) ?? null;

  const sql = createImportSql(tables);
  const db = new PGlite();
  try {
    const schema = await readFile(new URL('../db/001-recipes.sql', import.meta.url), 'utf8');
    await db.exec(schema);
    await db.exec(await readFile(new URL('../db/002-recipe-editor.sql', import.meta.url), 'utf8'));
    await db.exec(sql);
  } finally {
    await db.close();
  }

  const directory = await mkdtemp(join(tmpdir(), 'myrecipes-firebase-import-'));
  await writeFile(join(directory, 'import.sql'), sql, 'utf8');
  for (const { bytes, manifest } of images) {
    const destination = join(directory, 'objects', manifest.key);
    await mkdir(dirname(destination), { recursive: true });
    await writeFile(destination, bytes);
  }
  const manifest = {
    counts: Object.fromEntries(Object.entries(tables).map(([name, rows]) => [name, rows.length])),
    photos: images.map(image => image.manifest),
  };
  await writeFile(join(directory, 'manifest.json'), JSON.stringify(manifest, null, 2) + '\n', 'utf8');
  return { directory, manifest };
}
