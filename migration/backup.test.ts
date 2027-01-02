import assert from 'node:assert/strict';
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { PGlite } from '@electric-sql/pglite';
import { applyMigrations } from '../db/apply-migrations.ts';
import { exportBackup, restoreBackup, snapshotSql, verifyBackup, type Statement } from './backup.ts';

test('blocks a backup inside the repository before reading storage', async () => {
  await assert.rejects(exportBackup(process.cwd(), {}, async () => assert.fail('Unexpected read')), /outside the repository/);
});

test('backs up and restores the entire catalogue, preserving precision and refusing nonempty targets', async t => {
  const parent = await mkdtemp(join(tmpdir(), 'recipes-test-'));
  const db = new PGlite();
  t.after(async () => {
    await db.close();
    await rm(parent, { recursive: true, force: true });
  });
  await applyMigrations(db);
  await db.exec(await readFile(new URL('../db/demo.sql', import.meta.url), 'utf8'));
  await db.exec('UPDATE recipe_ingredients SET quantity = 0.0001234567890123456789');
  const [snapshot] = (await db.query(snapshotSql)).rows;
  const photo = await readFile(new URL('../public/images/carottes-roties.webp', import.meta.url));
  const directory = await exportBackup(parent, snapshot, async () => photo);
  const transaction = (plan: Statement[]) => db.transaction(async tx => {
    for (const { sql, args } of plan) await tx.query(sql, args);
  });
  const files = new Map<string, Uint8Array>();
  const storage = {
    async read(key: string) { return files.get(key) ?? new Uint8Array(); },
    async putNew(key: string, bytes: Uint8Array) { files.set(key, bytes); },
  };
  await assert.rejects(restoreBackup(directory, storage, transaction), /Non-empty/);
  assert.equal(files.size, 0);
  await db.exec('TRUNCATE recipes, recipe_categories, ingredient_details, ingredient_units CASCADE');
  const manifest = await restoreBackup(directory, storage, transaction);
  assert.equal(manifest.counts.recipes, 2);
  assert.deepEqual(files.get('recipes/demo-carottes/photo.webp'), photo);
  assert.deepEqual((await db.query(snapshotSql)).rows[0], snapshot);
  await writeFile(join(directory, 'images', manifest.photos[0].sha256), 'broken');
  await assert.rejects(verifyBackup(directory), /Damaged image/);
  await writeFile(join(directory, 'database.json'), '{}');
  await assert.rejects(verifyBackup(directory), /Damaged database/);
});
