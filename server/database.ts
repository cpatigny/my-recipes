import 'server-only';
import { PrismaNeonHttp } from '@prisma/adapter-neon';
import { Prisma, PrismaClient } from '../generated/prisma/client.ts';
import { DatabaseFailure, timed } from './diagnostics.ts';


function connect(url: string) {
  return new PrismaClient({ adapter: new PrismaNeonHttp(url, {}) }).$extends({
    query: {
      async $allOperations({ args, query }) {
        try {
          return await timed('database.query', () => query(args));
        } catch (error) {
          if (error instanceof Prisma.PrismaClientKnownRequestError) {
            if (error.code === 'P2010') throw new DatabaseFailure({ code: error.meta?.code });
            if (error.code === 'P2002') throw new DatabaseFailure({ code: '23505' });
            if (error.code === 'P2003') throw new DatabaseFailure({ code: '23503' });
          }
          throw new DatabaseFailure(error);
        }
      },
    },
  });
}

export type Database = ReturnType<typeof connect>;
const clients = new Map<string, Database>();

export function database(databaseUrl = process.env.DATABASE_URL) {
  if (!databaseUrl) throw new Error('DATABASE_URL is required for the Neon recipe repository');
  let client = clients.get(databaseUrl);
  if (!client) {
    client = connect(databaseUrl);
    clients.set(databaseUrl, client);
  }
  return client;
}
