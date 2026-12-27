import { getApp, getApps, initializeApp, type FirebaseApp } from 'firebase/app';
import { getAuth, type Auth } from 'firebase/auth';
import { getFirestore, type Firestore } from 'firebase/firestore';
import { getDownloadURL, getStorage, ref, uploadBytes, type FirebaseStorage } from 'firebase/storage';

/**
 * Firebase is configured from EXPO_PUBLIC_FIREBASE_* environment variables (see
 * .env.example). Nothing is hardcoded: when the variables are missing the app runs in
 * local mode and every helper below returns null instead of throwing.
 */
const config = {
  apiKey: process.env.EXPO_PUBLIC_FIREBASE_API_KEY ?? '',
  authDomain: process.env.EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN ?? '',
  projectId: process.env.EXPO_PUBLIC_FIREBASE_PROJECT_ID ?? '',
  storageBucket: process.env.EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET ?? '',
  messagingSenderId: process.env.EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID ?? '',
  appId: process.env.EXPO_PUBLIC_FIREBASE_APP_ID ?? '',
};

export const firebaseReady = Boolean(config.apiKey && config.projectId && config.appId);

let app: FirebaseApp | null = null;
let auth: Auth | null = null;
let db: Firestore | null = null;
let storage: FirebaseStorage | null = null;

if (firebaseReady) {
  try {
    app = getApps().length ? getApp() : initializeApp(config);
    auth = getAuth(app);
    db = getFirestore(app);
    storage = getStorage(app);
  } catch {
    app = null;
  }
}

export { app, auth, db, storage };

/**
 * Uploads a local photo to Cloud Storage and returns its download URL.
 * Returns null when Firebase Storage is not configured or the upload fails.
 */
export async function uploadAvatar(localUri: string, userId: string): Promise<string | null> {
  if (!storage) return null;
  try {
    const res = await fetch(localUri);
    const blob = await res.blob();
    const path = `avatars/${userId}/${Date.now()}.jpg`;
    const fileRef = ref(storage, path);
    await uploadBytes(fileRef, blob, { contentType: 'image/jpeg' });
    return await getDownloadURL(fileRef);
  } catch {
    return null;
  }
}
