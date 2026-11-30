import { initializeApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';

/**
 * Centralized Firebase configuration for MyVault (Project ID: myvault-70fab).
 * Reads values from `.env` using `import.meta.env.VITE_FIREBASE_*`.
 */
const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId: import.meta.env.VITE_FIREBASE_APP_ID,
  ...(import.meta.env.VITE_FIREBASE_MEASUREMENT_ID
    ? { measurementId: import.meta.env.VITE_FIREBASE_MEASUREMENT_ID }
    : {}),
};

const REQUIRED_KEYS = [
  ['apiKey', 'VITE_FIREBASE_API_KEY'],
  ['authDomain', 'VITE_FIREBASE_AUTH_DOMAIN'],
  ['projectId', 'VITE_FIREBASE_PROJECT_ID'],
  ['storageBucket', 'VITE_FIREBASE_STORAGE_BUCKET'],
  ['messagingSenderId', 'VITE_FIREBASE_MESSAGING_SENDER_ID'],
  ['appId', 'VITE_FIREBASE_APP_ID'],
];

const missingEnvKeys = REQUIRED_KEYS.filter(([prop]) => {
  const val = firebaseConfig[prop];
  return !val || String(val).startsWith('REPLACE_WITH_');
}).map(([, envName]) => envName);

export const isFirebaseConfigured = missingEnvKeys.length === 0;
export const firebaseConfigError = isFirebaseConfigured
  ? null
  : `Missing or placeholder Firebase environment variables in .env: ${missingEnvKeys.join(', ')}`;

if (!isFirebaseConfigured) {
  console.error(firebaseConfigError);
}

const app = initializeApp(firebaseConfig);

export const auth = getAuth(app);
export const db = getFirestore(app);
export default app;
