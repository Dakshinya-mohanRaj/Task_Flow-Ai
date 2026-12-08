import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import admin from 'firebase-admin';
import { env } from './env.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const BACKEND_ROOT = path.resolve(__dirname, '..');

let firestoreInstance = null;
let initError = null;
let settingsApplied = false;

function resolveCredentialsPath(configuredPath) {
  if (!configuredPath) return null;
  if (path.isAbsolute(configuredPath)) return configuredPath;

  const fromCwd = path.resolve(process.cwd(), configuredPath);
  if (fs.existsSync(fromCwd)) return fromCwd;

  return path.resolve(BACKEND_ROOT, configuredPath);
}

function attachFirestoreSettings(db) {
  if (!settingsApplied) {
    try {
      db.settings({ ignoreUndefinedProperties: true });
    } catch {
      // Ignore if Firestore settings were already locked by a prior call
    }
    settingsApplied = true;
  }
  return db;
}

function initFirebase() {
  if (firestoreInstance) return firestoreInstance;
  if (initError) return null;

  try {
    if (admin.apps.length > 0) {
      firestoreInstance = attachFirestoreSettings(admin.firestore());
      return firestoreInstance;
    }

    // 1. Local Firestore Emulator mode
    if (env.firestoreEmulatorHost) {
      admin.initializeApp({
        projectId: env.firebaseProjectId || 'taskflow-ai-local',
      });
      firestoreInstance = attachFirestoreSettings(admin.firestore());
      return firestoreInstance;
    }

    // 2. Service account JSON file via GOOGLE_APPLICATION_CREDENTIALS (preferred)
    if (env.googleApplicationCredentials) {
      const resolvedPath = resolveCredentialsPath(env.googleApplicationCredentials);
      if (!resolvedPath || !fs.existsSync(resolvedPath)) {
        initError =
          'Firebase service account file not found at the path configured in GOOGLE_APPLICATION_CREDENTIALS. Place your JSON key at backend/service-account.json.';
        return null;
      }

      let serviceAccount;
      try {
        serviceAccount = JSON.parse(fs.readFileSync(resolvedPath, 'utf8'));
      } catch {
        initError =
          'Firebase service account file is not valid JSON. Re-download the Admin SDK JSON from Firebase Console.';
        return null;
      }

      if (
        !serviceAccount?.project_id ||
        !serviceAccount?.client_email ||
        !serviceAccount?.private_key
      ) {
        initError =
          'Firebase service account JSON is missing required fields (project_id, client_email, or private_key).';
        return null;
      }

      admin.initializeApp({
        credential: admin.credential.cert(serviceAccount),
        projectId: serviceAccount.project_id,
      });
      firestoreInstance = attachFirestoreSettings(admin.firestore());
      return firestoreInstance;
    }

    // 3. Fallback: auto-detect backend/service-account.json if present
    const defaultServiceAccountPath = path.join(BACKEND_ROOT, 'service-account.json');
    if (fs.existsSync(defaultServiceAccountPath)) {
      const serviceAccount = JSON.parse(
        fs.readFileSync(defaultServiceAccountPath, 'utf8')
      );
      if (
        serviceAccount?.project_id &&
        serviceAccount?.client_email &&
        serviceAccount?.private_key
      ) {
        admin.initializeApp({
          credential: admin.credential.cert(serviceAccount),
          projectId: serviceAccount.project_id,
        });
        firestoreInstance = attachFirestoreSettings(admin.firestore());
        return firestoreInstance;
      }
    }

    // 4. Individual Firebase environment variables
    if (
      env.firebaseProjectId &&
      env.firebaseClientEmail &&
      env.firebasePrivateKey &&
      !env.firebaseProjectId.startsWith('your_') &&
      !env.firebasePrivateKey.includes('YOUR_PRIVATE_KEY_HERE')
    ) {
      admin.initializeApp({
        credential: admin.credential.cert({
          projectId: env.firebaseProjectId,
          clientEmail: env.firebaseClientEmail,
          privateKey: env.firebasePrivateKey,
        }),
        projectId: env.firebaseProjectId,
      });
      firestoreInstance = attachFirestoreSettings(admin.firestore());
      return firestoreInstance;
    }

    initError =
      'Firebase Firestore is not configured. Save your Admin SDK key as backend/service-account.json and set GOOGLE_APPLICATION_CREDENTIALS=./service-account.json in backend/.env.';
    return null;
  } catch (err) {
    initError = `Firebase initialization failed: ${err.message}`;
    return null;
  }
}

export function getDb() {
  const instance = initFirebase();
  if (!instance) {
    const err = new Error(
      initError || 'Firebase Firestore is not configured.'
    );
    err.statusCode = 503;
    throw err;
  }
  return instance;
}

export function isFirestoreConfigured() {
  return Boolean(initFirebase());
}

export function getFirestoreStatusMessage() {
  initFirebase();
  return initError || 'Connected';
}

export const db = initFirebase();
export { admin };
