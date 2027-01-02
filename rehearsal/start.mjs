import { spawn } from 'node:child_process';
import { readFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { parseArgs } from 'node:util';
import { fileURLToPath } from 'node:url';
import { accounts, previewPassword } from './accounts.mjs';
import { localConfig } from './local.mjs';
import { prepareSessions, sessionDuration } from './sessions.mjs';

const { values } = parseArgs({ options: { port: { type: 'string', default: '15371' }, docker: { type: 'boolean' } } });
const test = process.env.MYRECIPES_PLAYWRIGHT === '1';
const port = Number(values.port);
if (!Number.isInteger(port) || port < 1024 || port > 65535) throw new Error('Invalid rehearsal port');
if (values.docker) {
  sessionDuration(process.env.MYRECIPES_LOCAL_SESSION_HOURS);
  await prepareSessions(test ? 'test' : 'dev');
}

const demoPhoto = await readFile(new URL('../public/images/carottes-roties.webp', import.meta.url));
const photos = new Map([['/demo-photos/recipes/demo-carottes/photo.webp', demoPhoto]]);
const storage = createServer(async (request, response) => {
  const url = new URL(request.url, 'http://127.0.0.1');
  if (!/^\/demo-photos\/recipes\/[A-Za-z0-9_-]+\/[A-Za-z0-9_.-]+\.webp$/.test(url.pathname)) {
    response.writeHead(404).end();
    return;
  }

  if (request.method === 'PUT' && request.headers.authorization?.includes('Credential=fixture-write-key/')) {
    try {
      const chunks = [];
      let size = 0;
      for await (const chunk of request) {
        size += chunk.length;
        if (size > 2 * 1024 * 1024) {
          response.writeHead(413).end();
          return;
        }
        chunks.push(chunk);
      }
      photos.set(url.pathname, Buffer.concat(chunks));
      response.writeHead(200).end();
    } catch {
      response.writeHead(400).end();
    }
    return;
  }

  if (request.method === 'GET' && request.headers.authorization?.includes('Credential=fixture-read-key/')) {
    const photo = photos.get(url.pathname);
    if (photo) {
      response.writeHead(200, {
        'Content-Type': 'image/webp',
        'Cache-Control': 'private, no-store',
      }).end(photo);
      return;
    }
    response.writeHead(404).end();
    return;
  }

  response.writeHead(403).end();
});

if (!values.docker) await new Promise((resolve, reject) => {
  storage.once('error', reject);
  storage.listen(0, '127.0.0.1', resolve);
});
const storagePort = storage.address()?.port;

const nextCli = fileURLToPath(new URL('../node_modules/next/dist/bin/next', import.meta.url));
const preload = new URL('./mock-services.mjs', import.meta.url).href;
const [admin] = accounts;
const child = spawn(process.execPath, [nextCli, 'dev', '--hostname', '127.0.0.1', '--port', String(port)], {
  cwd: fileURLToPath(new URL('..', import.meta.url)),
  stdio: 'inherit',
  env: {
    ...process.env,
    NODE_OPTIONS: `--import=${preload}`,
    NEXT_TELEMETRY_DISABLED: '1',
    MYRECIPES_LOCAL_PREVIEW: '1',
    MYRECIPES_DOCKER: values.docker ? '1' : '0',
    MYRECIPES_CATALOG: 'neon',
    DATABASE_URL: 'postgresql://fixture:fixture@sql.example.test/demo',
    NEON_AUTH_BASE_URL: 'https://auth.example.test/auth',
    NEON_AUTH_COOKIE_SECRET: 'rehearsal-cookie-secret-for-local-fixtures-only',
    NEON_ADMIN_USER_ID: admin.id,
    NEON_PHOTO_ENDPOINT: `http://127.0.0.1:${storagePort}`,
    NEON_PHOTO_REGION: 'eu-central-1',
    NEON_PHOTO_READ_KEY_ID: 'fixture-read-key',
    NEON_PHOTO_READ_SECRET: 'fixture-read-secret',
    NEON_PHOTO_BUCKET: 'demo-photos',
    NEON_PHOTO_WRITE_KEY_ID: 'fixture-write-key',
    NEON_PHOTO_WRITE_SECRET: 'fixture-write-secret',
    ...(values.docker ? localConfig(test ? 'test' : 'dev').photo : {}),
  },
});

console.log(`Essai local sur http://127.0.0.1:${port}/connexion`);
console.log(`Admin fictif : ${admin.email}`);
console.log(`Mot de passe des comptes fictifs : ${previewPassword}`);

for (const signal of ['SIGINT', 'SIGTERM']) {
  process.once(signal, () => {
    child.kill(signal);
    storage.close();
  });
}
child.once('error', error => {
  console.error(error.message);
  storage.close();
  process.exitCode = 1;
});
child.once('exit', code => {
  storage.close();
  process.exitCode = code ?? 0;
});
