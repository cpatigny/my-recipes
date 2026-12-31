import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';
import { defineConfig } from 'vitest/config';

const firebaseWebVariables = {
  apiKey: 'FIREBASE_WEB_API_KEY',
  authDomain: 'FIREBASE_WEB_AUTH_DOMAIN',
  databaseURL: 'FIREBASE_WEB_DATABASE_URL',
  projectId: 'FIREBASE_WEB_PROJECT_ID',
  storageBucket: 'FIREBASE_WEB_STORAGE_BUCKET',
  messagingSenderId: 'FIREBASE_WEB_MESSAGING_SENDER_ID',
  appId: 'FIREBASE_WEB_APP_ID',
};

function getNetlifyFirebaseConfig() {
  if (process.env.CONTEXT !== 'production') {
    throw new Error(
      'Firebase is only configured for Netlify production. Use the local emulators to test the app.',
    );
  }

  const variables = Object.entries(firebaseWebVariables);
  const missing = variables
    .map(([, name]) => name)
    .filter(name => !process.env[name]?.trim());
  if (missing.length > 0) {
    throw new Error(
      `Missing production Firebase configuration: ${missing.join(', ')}`,
    );
  }

  return Object.fromEntries(
    variables.map(([key, name]) => [key, process.env[name]!.trim()]),
  );
}

export default defineConfig(({ command }) => ({
  build: {
    // Keep the browser targets used by the previous Vite build.
    target: ['es2020', 'edge88', 'firefox78', 'chrome87', 'safari14'],
  },
  define: {
    __FIREBASE_PRODUCTION_CONFIG__: JSON.stringify(
      process.env.NETLIFY === 'true' && command === 'build'
        ? getNetlifyFirebaseConfig()
        : null,
    ),
  },
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      manifest: {
        name: 'My Recipes',
        short_name: 'My Recipes',
        description: "Liste des recettes que j'aime",
        theme_color: '#ffffff',
        icons: [
          {
            src: 'logo192.png',
            sizes: '192x192',
            type: 'image/png',
          },
          {
            src: 'logo512.png',
            sizes: '512x512',
            type: 'image/png',
          },
          {
            src: 'favicon.ico',
            sizes: '64x64 32x32 24x24 16x16',
            type: 'image/x-icon',
          },
        ],
      },
    }),
  ],
  test: {
    include: ['src/**/*.{test,spec}.{ts,tsx}'],
    globals: true,
    environment: 'jsdom',
    setupFiles: ['./src/setupTests.ts'],
  },
}));
