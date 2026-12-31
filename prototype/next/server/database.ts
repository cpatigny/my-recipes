import 'server-only';
import { neon } from '@neondatabase/serverless';

export type Query = <Row>(statement: string, parameters?: (string | number | null)[]) => Promise<Row[]>;

export function createNeonQuery(databaseUrl = process.env.DATABASE_URL): Query {
  if (!databaseUrl) throw new Error('DATABASE_URL is required for the Neon recipe repository');

  const sql = neon(databaseUrl);
  return async <Row>(statement: string, parameters: (string | number | null)[] = []) => {
    return await sql.query(statement, parameters) as Row[];
  };
}
