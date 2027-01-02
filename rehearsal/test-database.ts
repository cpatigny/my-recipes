import assert from 'node:assert/strict';
import type { TestContext } from 'node:test';
import type { PGlite } from '@electric-sql/pglite';
import { database } from '../server/database.ts';
import { sqlResponse } from './sql-response.mjs';

export function testDatabase(t: TestContext, connection: PGlite) {
  t.mock.method(globalThis, 'fetch', async (input: RequestInfo | URL, init?: RequestInit) => {
    const request = new Request(input, init);
    assert.equal(request.url, 'https://api.example.test/sql');
    return sqlResponse(request, connection);
  });
  return database('postgresql://fixture:fixture@sql.example.test/demo');
}
