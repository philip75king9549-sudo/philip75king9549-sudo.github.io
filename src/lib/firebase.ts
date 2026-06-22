import { initializeApp, getApps, getApp } from 'firebase/app';
import { initializeFirestore, memoryLocalCache } from 'firebase/firestore';
import { getAuth } from 'firebase/auth';
import config from '../../firebase-applet-config.json';

// Safe initialization
const app = getApps().length === 0 ? initializeApp(config) : getApp();

// Use memoryLocalCache to prevent QuotaExceededError inside iframe sandboxes
const db = initializeFirestore(app, {
  localCache: memoryLocalCache(),
}, config.firestoreDatabaseId);

const auth = getAuth(app);

export { app, db, auth };
export default db;
