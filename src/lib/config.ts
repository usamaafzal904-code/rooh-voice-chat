/**
 * Runtime configuration. EXPO_PUBLIC_* values are inlined at build time from .env
 * (or the EAS build environment) and are readable by anyone holding the app, so
 * nothing secret may come through here.
 */
export const API_URL = (process.env.EXPO_PUBLIC_API_URL ?? '').replace(/\/+$/, '');

/** True when the app was built without a backend address. */
export const hasBackend = API_URL.length > 0;

/** Base URL of the download page the invite link opens. */
export const INVITE_BASE_URL = (
  process.env.EXPO_PUBLIC_INVITE_BASE_URL ?? 'https://roohvoicechat.example.com/download'
).replace(/\/+$/, '');

/** Google OAuth client IDs (Google Cloud console -> Credentials -> OAuth client ID). */
export const GOOGLE_WEB_CLIENT_ID = process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID ?? '';
export const GOOGLE_ANDROID_CLIENT_ID = process.env.EXPO_PUBLIC_GOOGLE_ANDROID_CLIENT_ID ?? '';
export const GOOGLE_IOS_CLIENT_ID = process.env.EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID ?? '';
export const googleConfigured = Boolean(GOOGLE_WEB_CLIENT_ID || GOOGLE_ANDROID_CLIENT_ID);

/** Facebook app id (developers.facebook.com -> your app -> Settings -> Basic). */
export const FACEBOOK_APP_ID = process.env.EXPO_PUBLIC_FACEBOOK_APP_ID ?? '';
export const facebookConfigured = FACEBOOK_APP_ID.length > 0;
