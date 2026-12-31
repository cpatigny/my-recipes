import { initializeApp } from 'firebase/app';
import {
  connectAuthEmulator,
  createUserWithEmailAndPassword,
  getAuth,
  signInWithEmailAndPassword,
} from 'firebase/auth';
import emulatorConfig from '../firebase.emulators.json' with { type: 'json' };
import demo from './demo.json' with { type: 'json' };
import fixtures from './recipes.demo.json' with { type: 'json' };

const email = 'admin@example.com';
const password = 'password';
const { emulators } = emulatorConfig;
const { databaseNamespace, ...demoConfig } = demo;

if (
  !demoConfig.projectId.startsWith('demo-') ||
  ![emulators.auth, emulators.database, emulators.storage, emulators.hub].every(
    ({ host }) => host === '127.0.0.1',
  )
) {
  throw new Error(
    'Demo data can only be seeded into loopback Firebase emulators.',
  );
}

const hub = await fetch(
  `http://${emulators.hub.host}:${emulators.hub.port}/emulators`,
  { redirect: 'error', signal: AbortSignal.timeout(5000) },
);
if (!hub.ok) throw new Error('The local Firebase Emulator Hub is unavailable.');
const running = await hub.json();
for (const name of ['auth', 'database', 'storage']) {
  if (
    running[name]?.host !== emulators[name].host ||
    running[name]?.port !== emulators[name].port
  ) {
    throw new Error(
      `The ${name} emulator is unavailable at its configured address.`,
    );
  }
}

const app = initializeApp(demoConfig);
const auth = getAuth(app);
connectAuthEmulator(
  auth,
  `http://${emulators.auth.host}:${emulators.auth.port}`,
  {
    disableWarnings: true,
  },
);
let credentials;
try {
  credentials = await createUserWithEmailAndPassword(auth, email, password);
} catch (error) {
  if (error.code !== 'auth/email-already-in-use') throw error;
  credentials = await signInWithEmailAndPassword(auth, email, password);
}

async function seedRecord(path, value) {
  const url = `http://${emulators.database.host}:${emulators.database.port}/${path}.json?ns=${databaseNamespace}`;
  const headers = { Authorization: 'Bearer owner' };
  const existing = await fetch(url, { headers, redirect: 'error' });
  if (!existing.ok)
    throw new Error(`Could not read ${path}: ${existing.status}`);
  if ((await existing.json()) !== null) return;

  const created = await fetch(url, {
    method: 'PUT',
    headers: { ...headers, 'Content-Type': 'application/json' },
    body: JSON.stringify(value),
    redirect: 'error',
  });
  if (!created.ok) throw new Error(`Could not seed ${path}: ${created.status}`);
}

await seedRecord(`users/${credentials.user.uid}/role`, 'admin');
for (const [collection, records] of Object.entries(fixtures)) {
  for (const [id, record] of Object.entries(records)) {
    await seedRecord(`${collection}/${id}`, record);
  }
}
console.log('Firebase demo data is ready.');
