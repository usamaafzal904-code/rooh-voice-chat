import { initializeApp } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import { FieldValue, Timestamp, getFirestore } from 'firebase-admin/firestore';
import { HttpsError, onCall } from 'firebase-functions/v2/https';
import { setGlobalOptions } from 'firebase-functions/v2';

initializeApp();
setGlobalOptions({ region: 'asia-south1', maxInstances: 10 });

const db = getFirestore();
const DAILY_COINS = 9_000_000n;
const VIP3_DAYS = 3;
const TIME_ZONE = 'Asia/Karachi';
const MAX_COIN_DIGITS = 100;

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

/** Use decimal strings at every Firestore/API boundary; never JS floating point. */
function coinInteger(value: unknown): bigint {
  if (typeof value === 'bigint') return value;
  if (typeof value === 'string' && /^\d{1,100}$/.test(value)) return BigInt(value);
  if (typeof value === 'number' && Number.isSafeInteger(value) && value >= 0) return BigInt(value);
  if (value === undefined || value === null) return 0n;
  throw new HttpsError('failed-precondition', 'Wallet balance is not a valid whole-coin amount.');
}

function assertOwner(request: { auth?: { token: Record<string, unknown> } | undefined }) {
  if (!request.auth?.token.owner || request.auth.token.email_verified !== true) {
    throw new HttpsError('permission-denied', 'Owner access is required.');
  }
  return request.auth.token;
}

/**
 * Idempotent daily reward. Amount, date, streak, VIP tier and expiry are
 * decided on the server. Wallet values are decimal strings for huge balances.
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
        coinsAdded: '0',
        reason: 'already-claimed',
      };
    }

    const previousStreak = Number(rewardData?.streak ?? 0);
    const lastClaimDate = rewardData?.lastClaimDate;
    const day = lastClaimDate === yesterday ? (previousStreak % 7) + 1 : 1;
    const wallet = walletSnap.data() ?? {};
    const nextCoins = coinInteger(wallet.coins) + DAILY_COINS;
    const currentVipLevel = vipLevel(wallet.vipTier);
    const grantVip3 = day === 3 && currentVipLevel < 3;

    const walletUpdate: Record<string, unknown> = {
      uid,
      coins: nextCoins.toString(),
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
      amount: DAILY_COINS.toString(),
      streakDay: day,
      vipGranted: grantVip3 ? 'vip3' : null,
      createdAt: FieldValue.serverTimestamp(),
    });

    return {
      granted: true,
      day,
      coinsAdded: DAILY_COINS.toString(),
      balance: nextCoins.toString(),
      vipGranted: grantVip3 ? 'vip3' : null,
      vipDurationDays: grantVip3 ? VIP3_DAYS : 0,
    };
  });
});

/** Owner-only coin adjustment. Accepts decimal strings up to 100 digits. */
export const ownerGrantCoins = onCall(async (request) => {
  assertOwner(request);
  const targetUid = request.data?.uid;
  const rawAmount = request.data?.amount;
  if (typeof targetUid !== 'string' || !/^[A-Za-z0-9_-]{1,128}$/.test(targetUid)) {
    throw new HttpsError('invalid-argument', 'A valid target user ID is required.');
  }
  if (typeof rawAmount !== 'string' || !/^\d{1,100}$/.test(rawAmount) || BigInt(rawAmount) <= 0n) {
    throw new HttpsError('invalid-argument', 'Coin amount must be a positive whole-number decimal string (up to 100 digits).');
  }

  const amount = BigInt(rawAmount);
  const walletRef = db.doc(`wallets/${targetUid}`);
  const txRef = db.collection('transactions').doc();
  return db.runTransaction(async (tx) => {
    const walletSnap = await tx.get(walletRef);
    const balance = coinInteger(walletSnap.data()?.coins) + amount;
    tx.set(walletRef, {
      uid: targetUid,
      coins: balance.toString(),
      updatedAt: FieldValue.serverTimestamp(),
    }, { merge: true });
    tx.create(txRef, {
      uid: targetUid,
      kind: 'owner_adjustment',
      amount: amount.toString(),
      balanceAfter: balance.toString(),
      actorUid: request.auth!.uid,
      actorEmail: request.auth!.token.email ?? null,
      createdAt: FieldValue.serverTimestamp(),
    });
    return { uid: targetUid, balance: balance.toString(), added: amount.toString() };
  });
});

/** Owner-only VIP assignment; tier 'none' removes VIP. */
export const ownerSetVip = onCall(async (request) => {
  assertOwner(request);
  const targetUid = request.data?.uid;
  const tier = request.data?.tier;
  const days = request.data?.days;
  if (typeof targetUid !== 'string' || !/^[A-Za-z0-9_-]{1,128}$/.test(targetUid)) {
    throw new HttpsError('invalid-argument', 'A valid target user ID is required.');
  }
  if (tier !== 'none' && (typeof tier !== 'string' || !/^vip[1-7]$/.test(tier))) {
    throw new HttpsError('invalid-argument', 'VIP tier must be none or vip1 through vip7.');
  }
  if (tier !== 'none' && (!Number.isInteger(days) || days < 1 || days > 3650)) {
    throw new HttpsError('invalid-argument', 'VIP duration must be 1 to 3650 days.');
  }

  const walletRef = db.doc(`wallets/${targetUid}`);
  const vipUntil = tier === 'none' ? null : Timestamp.fromDate(new Date(Date.now() + days * 86400000));
  await walletRef.set({
    uid: targetUid,
    vipTier: tier,
    vipUntil,
    updatedAt: FieldValue.serverTimestamp(),
  }, { merge: true });
  return { uid: targetUid, tier, vipUntil: vipUntil?.toDate().toISOString() ?? null };
});

/** Owner-only wallet lookup; balance is returned as an exact decimal string. */
export const ownerGetWallet = onCall(async (request) => {
  assertOwner(request);
  const targetUid = request.data?.uid;
  if (typeof targetUid !== 'string' || !/^[A-Za-z0-9_-]{1,128}$/.test(targetUid)) {
    throw new HttpsError('invalid-argument', 'A valid target user ID is required.');
  }
  const [walletSnap, userSnap] = await Promise.all([
    db.doc(`wallets/${targetUid}`).get(),
    db.doc(`users/${targetUid}`).get(),
  ]);
  const wallet = walletSnap.data() ?? {};
  return {
    uid: targetUid,
    displayName: userSnap.data()?.displayName ?? null,
    coins: coinInteger(wallet.coins).toString(),
    vipTier: wallet.vipTier ?? 'none',
    vipUntil: wallet.vipUntil instanceof Timestamp ? wallet.vipUntil.toDate().toISOString() : null,
  };
});
