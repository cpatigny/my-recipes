import { Pool } from 'pg';

// Keep local targets independent from .env, DATABASE_URL and the deployment configuration.
export function localConfig(mode) {
  if (mode !== 'dev' && mode !== 'test') throw new Error('Invalid local target');
  const test = mode === 'test';
  const key = 'recipes-' + mode;
  const secret = key + '-local';
  return {
    url: `postgresql://recipes_${mode}:${secret}@127.0.0.1:${test ? 15433 : 15432}/my_recipes_${mode}`,
    photo: {
      NEON_PHOTO_ENDPOINT: 'http://127.0.0.1:' + (test ? 19002 : 19000),
      NEON_PHOTO_BUCKET: key,
      NEON_PHOTO_REGION: 'us-east-1',
      NEON_PHOTO_READ_KEY_ID: key,
      NEON_PHOTO_READ_SECRET: secret,
      NEON_PHOTO_WRITE_KEY_ID: key,
      NEON_PHOTO_WRITE_SECRET: secret,
    },
  };
}

export function localConnection(mode) {
  const pool = new Pool({ connectionString: localConfig(mode).url, allowExitOnIdle: true });
  return {
    // Neon HTTP returns text, including for JSON, timestamps and numeric values.
    async query(text, values) {
      const result = await pool.query({
        text, values, rowMode: 'array', types: { getTypeParser: () => value => value },
      });
      return { rows: result.rows, fields: result.fields, affectedRows: result.rowCount };
    },
  };
}
