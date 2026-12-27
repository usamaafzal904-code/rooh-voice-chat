import { createHash } from 'node:crypto';
import { initializeApp } from 'firebase-admin/app';
import { FieldValue, Timestamp, getFirestore } from 'firebase-admin/firestore';
import { HttpsError, onCall } from 'firebase-functions/v2/https';
import { setGlobalOptions } from 'firebase-functions/v2';
import { defineSecret } from 'firebase-functions/params';
import { RtcRole, RtcTokenBuilder } from 'agora-token';

initializeApp();
setGlobalOptions({ region: 'asia-south1', maxInstances: 10 });

const db = getFirestore();
const DAILY_COINS = 9_000_000;
const VIP3_DAYS = 3;
const TIME_ZONE = 'Asia/Karachi';
const agoraAppId = defineSecret('AGORA_APP_ID');
const agoraAppCertificate = defineSecret('AGORA_APP_CERTIFICATE');

function pakistanDateKey(date: Date): string {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: TIME_ZONE,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(date);
  const part = (type: string) => parts.find((item) => item.type === type)?.value ?? '';
  return `${part('year')}-${part('month')}-${part('day')}`;
}

function previousDateKey(date: Date): string {
  return pakistanDateKey(new Date(date.getTime() - 24 * 60 * 60 * 1000));
}

function vipLevel(value: unknown): number {
  if (typeof value !== 'string') return 0;
  const match = /^vip([1-7])$/.exec(value);
  return match ? Number(match[1]) : 0;
}

/**
 * Authenticated users receive short-lived RTC publisher tokens.
 * The numeric Agora UID is derived server-side from Firebase Auth UID so a
 * client cannot choose another user's Agora identity. App Certificate never
 * leaves Secret Manager. Room IDs are validated before becoming channel names.
 */
export const generateAgoraRtcToken = onCall(
  { secrets: [agoraAppId, agoraAppCertificate] },
  async (request) => {
    const firebaseUid = request.auth?.uid;
    if (!firebaseUid) throw new HttpsError('unauthenticated', 'Please sign in first.');

    const roomId = request.data?.roomId;
    if (typeof roomId !== 'string' || !/^[A-Za-z0-9_-]{1,48}$/.test(roomId)) {
      throw new HttpsError('invalid-argument', 'A valid roomId is required.');
    }

    const appId = agoraAppId.value();
    const certificate = agoraAppCertificate.value();
    if (!appId || !certificate) {
      throw new HttpsError('failed-precondition', 'Agora credentials are not configured on the server.');
    }

    const channelName = `rooh-${roomId}`;
    const uid = createHash('sha256').update(firebaseUid).digest().readUInt32BE(0) || 1;
    const tokenTtlSeconds = 60 * 60;
    const token = RtcTokenBuilder.buildTokenWithUid(
      appId,
      certificate,
      channelName,
      uid,
      RtcRole.PUBLISHER,
      tokenTtlSeconds,
      tokenTtlSeconds,
    );
    if (!token) throw new HttpsError('internal', 'Agora token generation failed.');

    return {
      appId,
      channelName,
      uid,
      token,
      expiresIn: tokenTtlSeconds,
    };
  },
);

/**
 * Idempotent daily reward. The client cannot choose the amount, date, streak,
 * VIP tier, or expiry; all decisions are made inside this Firestore transaction.
 */
export const claimDailyReward = onCall(async (request) => {
  const uid = request.auth?.uid;
  if (!uid) throw new HttpsError('unauthenticated', 'Please sign in first.');

  const now = new Date();
  const today = pakistanDateKey(now);
  const yesterday = previousDateKey(now);
  const rewardRef = db.doc(`dailyRewards/${uid}`);
  const walletRef = db.doc(`wallets/${uid}`);
  const transactionRef = db.doc(`transactions/daily-${uid}-${today}`);

  return db.runTransaction(async (tx) => {
    const [rewardSnap, walletSnap, priorTransaction] = await Promise.all([
      tx.get(rewardRef),
      tx.get(walletRef),
      tx.get(transactionRef),
    ]);

    const rewardData = rewardSnap.data();
    if (rewardData?.lastClaimDate === today || priorTransaction.exists) {
      return {
        granted: false,
        day: Number(rewardData?.streak ?? 0),
        coinsAdded: 0,
        reason: 'already-claimed',
      };
    }

    const previousStreak = Number(rewardData?.streak ?? 0);
    const lastClaimDate = rewardData?.lastClaimDate;
    const day = lastClaimDate === yesterday ? (previousStreak % 7) + 1 : 1;
    const wallet = walletSnap.data() ?? {};
    const currentCoins = Number(wallet.coins ?? 0);
    const currentVipLevel = vipLevel(wallet.vipTier);
    const grantVip3 = day === 3 && currentVipLevel < 3;

    const walletUpdate: Record<string, unknown> = {
      uid,
      coins: currentCoins + DAILY_COINS,
      updatedAt: FieldValue.serverTimestamp(),
    };
    if (grantVip3) {
      walletUpdate.vipTier = 'vip3';
      walletUpdate.vipUntil = Timestamp.fromDate(new Date(now.getTime() + VIP3_DAYS * 86400000));
    }

    tx.set(walletRef, walletUpdate, { merge: true });
    tx.set(rewardRef, {
      uid,
      lastClaimDate: today,
      streak: day,
      updatedAt: FieldValue.serverTimestamp(),
    }, { merge: true });
    tx.create(transactionRef, {
      uid,
      kind: 'daily_reward',
      amount: DAILY_COINS,
      streakDay: day,
      vipGranted: grantVip3 ? 'vip3' : null,
      createdAt: FieldValue.serverTimestamp(),
    });

    return {
      granted: true,
      day,
      coinsAdded: DAILY_COINS,
      vipGranted: grantVip3 ? 'vip3' : null,
      vipDurationDays: grantVip3 ? VIP3_DAYS : 0,
    };
  });
});
