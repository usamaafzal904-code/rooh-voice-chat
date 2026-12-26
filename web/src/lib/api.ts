export const API_URL: string =
  (import.meta.env.VITE_API_URL as string | undefined)?.replace(/\/$/, '') || '';

const TOKEN_KEY = 'rooh_token';

export function getToken(): string | null {
  return localStorage.getItem(TOKEN_KEY);
}
export function setToken(token: string | null) {
  if (token) localStorage.setItem(TOKEN_KEY, token);
  else localStorage.removeItem(TOKEN_KEY);
}

export class ApiError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

export async function api<T>(path: string, options: RequestInit = {}): Promise<T> {
  const token = getToken();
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
