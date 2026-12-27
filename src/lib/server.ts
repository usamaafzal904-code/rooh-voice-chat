import AsyncStorage from '@react-native-async-storage/async-storage';

import { API_URL as DEFAULT_API_URL } from './config';

const KEY = 'rooh:apiUrl';

let current = DEFAULT_API_URL;

/** The backend address the app is talking to right now. */
export function getApiUrl(): string {
  return current;
}

/** Load a saved server address (set from the login screen) if there is one. */
export async function loadApiUrl(): Promise<string> {
  try {
    const saved = await AsyncStorage.getItem(KEY);
    if (saved && saved.trim()) current = saved.trim().replace(/\/+$/, '');
  } catch {
    // keep the built-in default
  }
  return current;
}

/** Save a new server address. Empty string falls back to the built-in default. */
export async function setApiUrl(value: string): Promise<string> {
  const next = value.trim().replace(/\/+$/, '');
  current = next || DEFAULT_API_URL;
  try {
    if (next) await AsyncStorage.setItem(KEY, next);
    else await AsyncStorage.removeItem(KEY);
  } catch {
    // ignore storage errors
  }
  return current;
}
