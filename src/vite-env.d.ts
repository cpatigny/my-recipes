/// <reference types="vite/client" />

declare const __FIREBASE_PRODUCTION_CONFIG__:
  | (import('firebase/app').FirebaseOptions & { storageBucket: string })
  | null;
