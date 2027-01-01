import { readFile } from 'node:fs/promises';
import { prepareFirebaseImport } from './prepare-firebase-import.ts';

const [snapshotFile, photosDirectory, ...extra] = process.argv.slice(2);
if (!snapshotFile || !photosDirectory || extra.length) {
  throw new Error('Usage: npm run import:firebase -- <snapshot.json> <recipe-images-directory>');
}

const snapshot = JSON.parse((await readFile(snapshotFile, 'utf8')).replace(/^\uFEFF/, '')) as unknown;
const { directory, manifest } = await prepareFirebaseImport(snapshot, photosDirectory);
console.log(`Validated import bundle: ${directory}`);
console.table(manifest.counts);
console.log(`Photos: ${manifest.photos.length}`);
