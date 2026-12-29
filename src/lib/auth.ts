import * as Crypto from 'expo-crypto';

import { API_URL, hasBackend } from '@/lib/config';
import { auth } from '@/lib/firebase';
import { GoogleAuthProvider, signInWithCredential } from 'firebase/auth';
import { readJSON, writeJSON } from '@/lib/storage';

/**
 * Sign-in for Rooh Voice Chat.
 *
 * Three ways to create an ID, like the reference app:
 *   1. Phone number -> SMS/OTP code -> set a password -> ID created.
 *   2. Google (Gmail) -> the phone's account chooser opens, tap an email -> ID created.
 *   3. Facebook -> Facebook login sheet -> ID created.
 *
 * Accounts are kept on this phone (AsyncStorage). When EXPO_PUBLIC_API_URL is set, the
 * phone OTP is requested from that backend instead of being shown on screen.
 */
export type AuthMethod = 'phone' | 'google' | 'facebook';

export type Account = {
  id: string;
  method: AuthMethod;
  phone?: string;
  email?: string;
  name: string;
  /** SHA-256 of the password (phone accounts only). */
  passwordHash?: string;
  createdAt: string;
};

export type CodeResult = {
  ok: boolean;
  /** Only set in local mode — the code is shown on screen instead of being texted. */
  localCode?: string;
  message: string;
};

const ACCOUNTS_KEY = 'accounts';
const PHONE_RE = /^\+?\d{9,15}$/;

export function normalizePhone(input: string): string {
  const digits = input.replace(/[^\d+]/g, '');
  return digits.startsWith('+') ? `+${digits.slice(1).replace(/\+/g, '')}` : digits;
}

export function isValidPhone(input: string): boolean {
  return PHONE_RE.test(normalizePhone(input));
}

export function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
}

export function isValidPassword(pw: string): boolean {
  return pw.length >= 6;
}

async function hashPassword(password: string): Promise<string> {
  return Crypto.digestStringAsync(Crypto.CryptoDigestAlgorithm.SHA256, `rooh:${password}`);
}

function newId(): string {
  return `u_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
}

export async function listAccounts(): Promise<Account[]> {
  return readJSON<Account[]>(ACCOUNTS_KEY, []);
}

async function saveAccount(account: Account): Promise<Account> {
  const all = await listAccounts();
  const next = [account, ...all.filter((a) => a.id !== account.id)];
  await writeJSON(ACCOUNTS_KEY, next);
  return account;
}

export async function findAccountByPhone(phone: string): Promise<Account | null> {
  const p = normalizePhone(phone);
  const all = await listAccounts();
  return all.find((a) => a.phone === p) ?? null;
}

export async function findAccountByEmail(email: string): Promise<Account | null> {
  const e = email.trim().toLowerCase();
  const all = await listAccounts();
  return all.find((a) => (a.email ?? '').toLowerCase() === e) ?? null;
}

async function post<T>(path: string, body: unknown): Promise<T> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 15000);
  try {
    const res = await fetch(`${API_URL}${path}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
      signal: controller.signal,
    });
    if (!res.ok) throw new Error(`Request failed (${res.status})`);
    return (await res.json()) as T;
  } finally {
    clearTimeout(timer);
  }
}

/* ------------------------------- Phone + OTP ------------------------------- */

export async function requestPhoneOtp(phone: string): Promise<CodeResult> {
  const p = normalizePhone(phone);
  if (!isValidPhone(p)) return { ok: false, message: 'Enter a valid phone number with country code, e.g. +923001234567.' };
  if (!hasBackend) {
    const code = String(Math.floor(100000 + Math.random() * 900000));
    return {
      ok: true,
      localCode: code,
      message: 'Local mode: no SMS server is connected, so the code is shown here.',
    };
  }
  try {
    await post('/auth/phone/request-otp', { phone: p });
    return { ok: true, message: `We sent a 6-digit code to ${p}.` };
  } catch (e) {
    return { ok: false, message: `Could not send the code: ${String(e)}` };
  }
}

export async function verifyPhoneOtp(phone: string, code: string): Promise<CodeResult> {
  const p = normalizePhone(phone);
  if (!/^\d{6}$/.test(code.trim())) return { ok: false, message: 'The code is 6 digits.' };
  if (!hasBackend) return { ok: true, message: 'Verified.' };
  try {
    await post('/auth/phone/verify-otp', { phone: p, code: code.trim() });
    return { ok: true, message: 'Verified.' };
  } catch (e) {
    return { ok: false, message: `Verification failed: ${String(e)}` };
  }
}

/** Creates the phone account after the OTP was verified. */
export async function createPhoneAccount(phone: string, password: string, name?: string): Promise<Account> {
  const p = normalizePhone(phone);
  const existing = await findAccountByPhone(p);
  if (existing) return existing;
  const account: Account = {
    id: newId(),
    method: 'phone',
    phone: p,
    name: name?.trim() || `Rooh ${p.slice(-4)}`,
    passwordHash: await hashPassword(password),
    createdAt: new Date().toISOString(),
  };
  return saveAccount(account);
}

export async function loginWithPhonePassword(phone: string, password: string): Promise<{ ok: boolean; account?: Account; message: string }> {
  const account = await findAccountByPhone(phone);
  if (!account) return { ok: false, message: 'No account found for this number. Create a new ID first.' };
  const hash = await hashPassword(password);
  if (account.passwordHash !== hash) return { ok: false, message: 'Wrong password. Try again.' };
  return { ok: true, account, message: 'Welcome back.' };
}

/* --------------------------------- Google --------------------------------- */

/** Reads the payload of a Google ID token (JWT) without verifying it. */
export function decodeJwtPayload(token: string): Record<string, unknown> | null {
  try {
    const part = token.split('.')[1];
    if (!part) return null;
    const base64 = part.replace(/-/g, '+').replace(/_/g, '/');
    const padded = base64 + '='.repeat((4 - (base64.length % 4)) % 4);
    const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
    let bits = 0;
    let value = 0;
    let out = '';
    for (const ch of padded) {
      if (ch === '=') break;
      const idx = chars.indexOf(ch);
      if (idx < 0) continue;
      value = (value << 6) | idx;
      bits += 6;
      if (bits >= 8) {
        bits -= 8;
        out += String.fromCharCode((value >> bits) & 0xff);
      }
    }
    const json = decodeURIComponent(
      out
        .split('')
        .map((c) => `%${c.charCodeAt(0).toString(16).padStart(2, '0')}`)
        .join(''),
    );
    return JSON.parse(json) as Record<string, unknown>;
  } catch {
    return null;
  }
}

/** Verify Google's ID token with Firebase Auth before creating a local profile. */
export async function accountFromGoogleIdToken(idToken: string): Promise<{ ok: boolean; account?: Account; message: string }> {
  if (!auth) {
    return { ok: false, message: 'Firebase Authentication is not configured in this build. Add the Firebase web app settings to the build environment and enable Google sign-in in Firebase Console.' };
  }
  try {
    const credential = GoogleAuthProvider.credential(idToken);
    const result = await signInWithCredential(auth, credential);
    const user = result.user;
    const email = user.email?.trim().toLowerCase() ?? '';
    if (!email || !user.emailVerified) {
      return { ok: false, message: 'Google account email is missing or not verified. Verify the Gmail address and try again.' };
    }
    const existing = await findAccountByEmail(email);
    const account: Account = {
      id: user.uid,
      method: 'google',
      email,
      name: user.displayName?.trim() || email.split('@')[0],
      createdAt: existing?.createdAt || user.metadata.creationTime || new Date().toISOString(),
    };
    return { ok: true, account: await saveAccount(account), message: existing ? 'Welcome back.' : 'Verified account created.' };
  } catch (error) {
    const code = (error as { code?: string })?.code ?? '';
    const detail = error instanceof Error ? error.message : String(error);
    if (code === 'auth/operation-not-allowed') return { ok: false, message: 'Google sign-in is disabled in Firebase Console. Enable Authentication → Sign-in method → Google.' };
    if (code === 'auth/invalid-credential') return { ok: false, message: 'Firebase rejected the Google credential. Check the Android/Web OAuth client IDs and SHA-1/SHA-256 fingerprints.' };
    return { ok: false, message: `Firebase Google sign-in failed (${code || 'unknown'}): ${detail}` };
  }
}

/* -------------------------------- Facebook -------------------------------- */

export async function accountFromFacebookToken(accessToken: string): Promise<{ ok: boolean; account?: Account; message: string }> {
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 15000);
    const res = await fetch(
      `https://graph.facebook.com/me?fields=id,name,email&access_token=${encodeURIComponent(accessToken)}`,
      { signal: controller.signal },
    );
    clearTimeout(timer);
    if (!res.ok) return { ok: false, message: `Facebook did not return a profile (${res.status}).` };
    const data = (await res.json()) as { id?: string; name?: string; email?: string };
    const email = data.email ?? '';
    if (email) {
      const existing = await findAccountByEmail(email);
      if (existing) return { ok: true, account: existing, message: 'Welcome back.' };
    }
    const account: Account = {
      id: newId(),
      method: 'facebook',
      email: email || undefined,
      name: data.name?.trim() || 'Rooh User',
      createdAt: new Date().toISOString(),
    };
    return { ok: true, account: await saveAccount(account), message: 'ID created.' };
  } catch (e) {
    return { ok: false, message: `Facebook login failed: ${String(e)}` };
  }
}
