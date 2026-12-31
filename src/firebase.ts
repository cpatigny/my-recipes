import { initializeApp } from 'firebase/app';
import { connectAuthEmulator, getAuth } from 'firebase/auth';
import { connectDatabaseEmulator, getDatabase } from 'firebase/database';
import { connectStorageEmulator, getStorage } from 'firebase/storage';
import { emulators } from '../firebase.emulators.json';
import demo from '../firebase/demo.json';

const productionConfig = __FIREBASE_PRODUCTION_CONFIG__;
const { databaseNamespace, ...demoConfig } = demo;
const firebaseConfig = productionConfig ?? {
  ...demoConfig,
  databaseURL: `http://${emulators.database.host}:${emulators.database.port}?ns=${databaseNamespace}`,
};

initializeApp(firebaseConfig);

if (!productionConfig) {
  connectAuthEmulator(
    getAuth(),
    `http://${emulators.auth.host}:${emulators.auth.port}`,
  );
  connectDatabaseEmulator(
    getDatabase(),
    emulators.database.host,
    emulators.database.port,
  );
  connectStorageEmulator(
    getStorage(),
    emulators.storage.host,
    emulators.storage.port,
  );
}

export const STORAGE_RECIPE_IMAGES_FOLDER = 'recipe-images';
export const STORAGE_MEDIA_BASE_URL = productionConfig
  ? `https://firebasestorage.googleapis.com/v0/b/${productionConfig.storageBucket}/o`
  : `http://${emulators.storage.host}:${emulators.storage.port}/v0/b/${demoConfig.storageBucket}/o`;
