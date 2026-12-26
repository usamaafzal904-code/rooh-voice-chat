import Constants from 'expo-constants';
import * as SecureStore from 'expo-secure-store';

/**
 * API base URL.
 * Set it in app.json -> expo.extra.apiUrl, or via EXPO_PUBLIC_API_URL env var.
 * Example: "https://rooh-api.yourdomain.com" (no trailing slash)
 */
export const API_URL: string = (
  process.env.EXPO_PUBLIC_API_URL ||
  (Constants.expoConfig?.extra as { apiUrl?: string } | undefined)?.apiUrl ||
  'http://localhost:4000'
).replace(/\/$/, '');

const TOKEN_KEY = 'rooh_token';

export async function getToken(): Promise<string | null> {
  try {
    return await SecureStore.getItemAsync(TOKEN_KEY);
  } catch {
    return null;
  }
}

export async function setToken(token: string | null) {
  try {
    if (token) await SecureStore.setItemAsync(TOKEN_KEY, token);
    else await SecureStore.deleteItemAsync(TOKEN_KEY);
  } catch {
    /* ignore */
  }
}

export class ApiError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

export async function api<T>(path: string, options: RequestInit = {}): Promise<T> {
  const token = await getToken();
  const res = await fetch(`${API_URL}/api${path}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(options.headers || {}),
    },
  });
  const text = await res.text();
  const data = text ? JSON.parse(text) : {};
  if (!res.ok) throw new ApiError(data.error || `Request failed (${res.status})`, res.status);
  return data as T;
}

export interface User {
  id: number;
  username: string;
  displayName: string;
  bio: string;
  avatarColor: string;
  createdAt: string;
}

export interface Room {
  id: number;
  name: string;
  description: string;
  topic: string;
  isPrivate: boolean;
  maxParticipants: number;
  createdAt: string;
  owner: User;
  isMember: boolean;
  isOwner: boolean;
  liveCount: number;
}

export interface RoomMember extends User {
  role: string;
  joinedAt: string;
}

export interface CallLog {
  id: number;
  callId: string;
  direction: 'incoming' | 'outgoing';
  status: string;
  durationSeconds: number;
  startedAt: string;
  peer: { id: number; username: string; displayName: string; avatarColor: string };
}
