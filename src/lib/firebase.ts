import AsyncStorage from '@react-native-async-storage/async-storage';
import { getApp, getApps, initializeApp } from 'firebase/app';
import { initializeAuth, type User as FirebaseUser } from 'firebase/auth';
// Firebase 12.7's React Native runtime exports this from its RN entrypoint,
// but its shared TypeScript declarations omit the symbol. Metro resolves the RN bundle.
// @ts-expect-error React Native-only export missing from Firebase 12.7 shared typings.
import { getReactNativePersistence } from 'firebase/auth';

const firebaseConfig = {
  apiKey: 'AIzaSyCz0Eq69pEd9DZ-f16OsfLEUAUKkfu5D7A',
  authDomain: 'rooh-voice-chat-e8e00.firebaseapp.com',
  projectId: 'rooh-voice-chat-e8e00',
  storageBucket: 'rooh-voice-chat-e8e00.firebasestorage.app',
  messagingSenderId: '201813235948',
  appId: '1:201813235948:android:e9cedb2d4c349050606dc9',
};

const app = getApps().length ? getApp() : initializeApp(firebaseConfig);

export const firebaseAuth = initializeAuth(app, {
  persistence: getReactNativePersistence(AsyncStorage),
});

export function authFromFirebaseUser(user: FirebaseUser, displayName?: string) {
  const name = displayName || user.displayName || user.email?.split('@')[0] || 'ROOH User';
  let hash = 0;
  for (let i = 0; i < user.uid.length; i += 1) hash = (hash * 31 + user.uid.charCodeAt(i)) % 90000000;
  return {
    loggedIn: true,
    method: 'email' as const,
    phone: user.phoneNumber,
    name,
    at: user.metadata.lastSignInTime || new Date().toISOString(),
    email: user.email,
    uid: String(10000000 + hash),
    roomId: null,
  };
}
