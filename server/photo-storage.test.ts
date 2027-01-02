import assert from 'node:assert/strict';
import { test } from 'node:test';
import { GetObjectCommand, PutObjectCommand, S3Client } from '@aws-sdk/client-s3';
import { createRecipePhotoReader, uploadRecipePhoto } from './recipe-photos.ts';

const storage = {
  NEON_PHOTO_ENDPOINT: 'https://storage.example.test',
  NEON_PHOTO_BUCKET: 'fixture-photos',
  NEON_PHOTO_REGION: 'eu-central-1',
  NEON_PHOTO_READ_KEY_ID: 'fixture-read',
  NEON_PHOTO_READ_SECRET: 'fixture-read-secret',
  NEON_PHOTO_WRITE_KEY_ID: 'fixture-write',
  NEON_PHOTO_WRITE_SECRET: 'fixture-write-secret',
};

test('reads legacy JPEGs with the read credential and rejects missing bodies', async t => {
  const bytes = Uint8Array.of(1, 2, 3);
  const destroy = t.mock.method(S3Client.prototype, 'destroy');
  t.mock.method(S3Client.prototype, 'send', async function (this: S3Client, command: GetObjectCommand) {
    assert.ok(command instanceof GetObjectCommand);
    assert.equal((await this.config.credentials()).accessKeyId, 'fixture-read');
    assert.equal(command.input.Bucket, 'fixture-photos');
    if (command.input.Key === 'recipes/a/empty.webp') return {};
    return { Body: { transformToByteArray: async () => bytes } };
  });
  assert.deepEqual(await createRecipePhotoReader(storage)('recipes/a/photo.jpg'), { bytes, contentType: 'image/jpeg' });
  await assert.rejects(createRecipePhotoReader(storage)('recipes/a/empty.webp'), /Empty image/);
  assert.equal(destroy.mock.callCount(), 2);
});

test('replacement uploads use distinct private keys and release the client after provider errors', async t => {
  const previous = process.env;
  process.env = { ...previous, ...storage };
  t.after(() => { process.env = previous; });
  const bytes = Buffer.from([1, 2, 3]);
  const destroy = t.mock.method(S3Client.prototype, 'destroy');
  const keys: string[] = [];
  t.mock.method(S3Client.prototype, 'send', async function (this: S3Client, command: PutObjectCommand) {
    assert.ok(command instanceof PutObjectCommand);
    assert.equal((await this.config.credentials()).accessKeyId, 'fixture-write');
    assert.equal(command.input.CacheControl, 'private, no-store');
    assert.equal(command.input.ContentType, 'image/webp');
    assert.equal(command.input.Body, bytes);
    if (keys.length === 2) throw new Error('Storage unavailable');
    keys.push(command.input.Key!);
  });
  await assert.rejects(uploadRecipePhoto('../other', bytes), /Invalid recipe photo key/);
  const first = await uploadRecipePhoto('a', bytes);
  const second = await uploadRecipePhoto('a', bytes);
  assert.match(first, /^recipes\/a\/[a-f0-9-]+\.webp$/);
  assert.notEqual(first, second);
  assert.deepEqual(keys, [first, second]);
  await assert.rejects(uploadRecipePhoto('a', bytes), /Storage unavailable/);
  assert.equal(destroy.mock.callCount(), 3);
});
