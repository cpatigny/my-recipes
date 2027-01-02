import { readdir, readFile } from 'node:fs/promises';
import type { PGlite } from '@electric-sql/pglite';

export async function applyMigrations(database: PGlite) {
  const directory = new URL('../prisma/migrations/', import.meta.url);
  const entries = await readdir(directory, { withFileTypes: true });
  const migrations = entries.filter(entry => entry.isDirectory()).map(entry => entry.name).sort();

  for (const migration of migrations) {
    const sql = await readFile(new URL(`${migration}/migration.sql`, directory), 'utf8');
    await database.exec(sql);
  }
}
