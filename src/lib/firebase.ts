import { getApp, getApps, initializeApp, type FirebaseApp } from "firebase/app";
import { connectAuthEmulator, getAuth, type Auth } from "firebase/auth";
import {
  connectFirestoreEmulator,
  getFirestore,
  initializeFirestore,
  persistentLocalCache,
  persistentMultipleTabManager,
  type Firestore,
} from "firebase/firestore";

const config = {
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
  authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
  appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID,
  messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
};

export const VAPID_KEY = process.env.NEXT_PUBLIC_FIREBASE_VAPID_KEY ?? "";
export const BASE_PATH = process.env.NEXT_PUBLIC_BASE_PATH ?? "";
const USE_EMULATORS = process.env.NEXT_PUBLIC_USE_EMULATORS === "1";

export function isConfigured(): boolean {
  return Boolean(config.apiKey && config.projectId);
}

export function firebaseApp(): FirebaseApp {
  return getApps().length ? getApp() : initializeApp(config);
}

let db: Firestore | null = null;

export function firestore(): Firestore {
  if (db) return db;
  const app = firebaseApp();
  try {
    db = initializeFirestore(app, { localCache: persistentLocalCache({ tabManager: persistentMultipleTabManager() }) });
  } catch {
    db = getFirestore(app);
  }
  if (USE_EMULATORS) connectFirestoreEmulator(db, "127.0.0.1", 8080);
  return db;
}

let authInstance: Auth | null = null;

export function auth(): Auth {
  if (authInstance) return authInstance;
  authInstance = getAuth(firebaseApp());
  if (USE_EMULATORS) connectAuthEmulator(authInstance, "http://127.0.0.1:9099", { disableWarnings: true });
  return authInstance;
}
