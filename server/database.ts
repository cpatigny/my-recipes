import 'server-only';
import { PrismaNeonHttp } from '@prisma/adapter-neon';
import { Prisma, PrismaClient } from '../generated/prisma/client.ts';
import { DatabaseFailure, timed } from './diagnostics.ts';

export type Query = <Row>(statement: string, parameters?: (string | number | null)[]) => Promise<Row[]>;

const clients = new Map<string, PrismaClient>();

export function createNeonQuery(databaseUrl = process.env.DATABASE_URL): Query {
  if (!databaseUrl) throw new Error('DATABASE_URL is required for the Neon recipe repository');

  let client = clients.get(databaseUrl);
  if (!client) {
    client = new PrismaClient({ adapter: new PrismaNeonHttp(databaseUrl, {}) });
    clients.set(databaseUrl, client);
  }
  const database = client;

  // The repositories use internal SQL statements with separately bound values.
  return async <Row>(statement: string, parameters: (string | number | null)[] = []) => {
    try {
      return await timed('database.query', () => database.$queryRawUnsafe<Row[]>(statement, ...parameters));
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError &&
          error.code === 'P2010' && typeof error.meta?.code === 'string') {
        throw new DatabaseFailure({ code: error.meta.code });
      }
      throw new DatabaseFailure(error);
    }
  };
}
