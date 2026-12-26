import { createHash } from "node:crypto";
import { initializeApp } from "firebase-admin/app";
import { getFirestore, FieldValue } from "firebase-admin/firestore";
import { setGlobalOptions } from "firebase-functions/v2";
import { onCall, HttpsError } from "firebase-functions/v2/https";

initializeApp();
const db = getFirestore();
setGlobalOptions({ region: "asia-south1", maxInstances: 10 });

function uidOf(request: { auth?: { uid: string } | null }): string {
  if (!request.auth?.uid) throw new HttpsError("unauthenticated", "Please sign in.");
  return request.auth.uid;
}
function requireAdmin(request: { auth?: { token: Record<string, unknown> } | null }) {
  if (request.auth?.token.admin !== true) throw new HttpsError("permission-denied", "Admin access required.");
}
function positiveCoins(value: unknown): number {
  if (!Number.isSafeInteger(value) || (value as number) <= 0) {
    throw new HttpsError("invalid-argument", "Coins must be a positive whole number.");
  }
  return value as number;
}
function pakistanDateKey(now = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Karachi", year: "numeric", month: "2-digit", day: "2-digit" }).format(now);
}
function dayDifference(a: string, b: string): number {
  return Math.round((Date.parse(a + "T00:00:00Z") - Date.parse(b + "T00:00:00Z")) / 86400000);
}

/** One daily reward per Pakistan calendar day. Seven-day cycle; missed day resets. */
export const claimDailyReward = onCall(async (request) => {
  const uid = uidOf(request);
  const today = pakistanDateKey();
  const claimRef = db.collection("dailyClaims").doc(uid);
  const walletRef = db.collection("wallets").doc(uid);
  return db.runTransaction(async (tx) => {
    const [claimSnap, walletSnap] = await Promise.all([tx.get(claimRef), tx.get(walletRef)]);
    const previous = claimSnap.exists ? claimSnap.data()! : {};
    if (previous.lastDate === today) throw new HttpsError("already-exists", "Today's reward has already been claimed.");
    const gap = typeof previous.lastDate === "string" ? dayDifference(today, previous.lastDate) : 99;
    const day = gap === 1 ? ((Number(previous.streak || 0) % 7) + 1) : 1;
    const reward = 500_000;
    const wallet = walletSnap.exists ? walletSnap.data()! : {};
    tx.set(walletRef, { balance: Number(wallet.balance || 0) + reward, updatedAt: FieldValue.serverTimestamp() }, { merge: true });
    tx.set(claimRef, { uid, lastDate: today, streak: day, updatedAt: FieldValue.serverTimestamp() });
    const ledgerRef = db.collection("coinLedger").doc();
    tx.set(ledgerRef, { ownerUid: uid, amount: reward, type: "daily_reward", day, createdAt: FieldValue.serverTimestamp() });
    if (day === 3) {
      tx.set(db.collection("users").doc(uid), { vipTier: "vip3", vipUntil: new Date(Date.now() + 7 * 86400000).toISOString() }, { merge: true });
    }
    return { reward, day, vipGranted: day === 3 };
  });
});

/** Seller sends coins directly after independently confirming the offline payment. */
export const sellerTransferCoins = onCall(async (request) => {
  const sellerUid = uidOf(request);
  if (request.auth?.token.seller !== true) throw new HttpsError("permission-denied", "Seller account required.");
  const buyerUid = String(request.data?.buyerUid || "").trim();
  const amount = positiveCoins(request.data?.amount);
  const paymentReference = String(request.data?.paymentReference || "").trim().slice(0, 100);
  if (!buyerUid || buyerUid === sellerUid || !paymentReference) throw new HttpsError("invalid-argument", "Buyer and payment reference are required.");
  const sellerRef = db.collection("sellerWallets").doc(sellerUid);
  const buyerRef = db.collection("wallets").doc(buyerUid);
  const saleId = createHash("sha256").update(sellerUid + ":" + paymentReference).digest("hex");
  const sellerLedger = db.collection("sellerSales").doc(saleId);
  const buyerLedger = db.collection("coinLedger").doc(saleId);
  await db.runTransaction(async (tx) => {
    const [sellerSnap, buyerSnap, existingSale] = await Promise.all([tx.get(sellerRef), tx.get(buyerRef), tx.get(sellerLedger)]);
    if (existingSale.exists) throw new HttpsError("already-exists", "This payment reference has already been used.");
    if (!sellerSnap.exists || sellerSnap.data()?.active !== true) throw new HttpsError("permission-denied", "Seller is disabled.");
    const stock = Number(sellerSnap.data()?.balance || 0);
    if (stock < amount) throw new HttpsError("failed-precondition", "Insufficient seller coin stock.");
    tx.update(sellerRef, { balance: stock - amount, updatedAt: FieldValue.serverTimestamp() });
    tx.set(buyerRef, { balance: Number(buyerSnap.data()?.balance || 0) + amount, updatedAt: FieldValue.serverTimestamp() }, { merge: true });
    tx.set(sellerLedger, { sellerUid, buyerUid, amount, paymentReference, status: "issued", createdAt: FieldValue.serverTimestamp() });
    tx.set(buyerLedger, { ownerUid: buyerUid, sellerUid, amount, type: "seller_transfer", referenceId: sellerLedger.id, createdAt: FieldValue.serverTimestamp() });
  });
  return { success: true, saleId: sellerLedger.id };
});

/** Admin assigns/replenishes seller inventory. Only a server-verified admin claim can do this. */
export const adminAssignSellerCoins = onCall(async (request) => {
  uidOf(request); requireAdmin(request);
  const sellerUid = String(request.data?.sellerUid || "").trim();
  const amount = positiveCoins(request.data?.amount);
  if (!sellerUid) throw new HttpsError("invalid-argument", "Seller UID is required.");
  const ref = db.collection("sellerWallets").doc(sellerUid);
  await db.runTransaction(async (tx) => {
    const snap = await tx.get(ref);
    if (!snap.exists) throw new HttpsError("not-found", "Create the seller account first.");
    tx.set(ref, { balance: Number(snap.data()?.balance || 0) + amount, active: true, updatedAt: FieldValue.serverTimestamp() }, { merge: true });
    const ledger = db.collection("sellerSales").doc();
    tx.set(ledger, { sellerUid, amount, type: "admin_stock_assignment", createdAt: FieldValue.serverTimestamp() });
  });
  return { success: true };
});

/** Admin creates or disables a seller. Account creation/authentication is done separately. */
export const adminSetSellerStatus = onCall(async (request) => {
  uidOf(request); requireAdmin(request);
  const sellerUid = String(request.data?.sellerUid || "").trim();
  const active = request.data?.active;
  if (!sellerUid || typeof active !== "boolean") throw new HttpsError("invalid-argument", "Seller UID and active status are required.");
  await db.collection("sellerWallets").doc(sellerUid).set({ active, updatedAt: FieldValue.serverTimestamp() }, { merge: true });
  return { success: true };
});

/** Public seller offer; offline payment details are displayed to signed-in users. */
export const sellerUpsertListing = onCall(async (request) => {
  const sellerUid = uidOf(request);
  if (request.auth?.token.seller !== true) throw new HttpsError("permission-denied", "Seller account required.");
  const method = request.data?.method;
  const paymentNumber = String(request.data?.paymentNumber || "").trim();
  const note = String(request.data?.note || "").trim().slice(0, 240);
  if (!["Easypaisa", "JazzCash"].includes(method) || paymentNumber.length < 8 || paymentNumber.length > 20) {
    throw new HttpsError("invalid-argument", "Choose Easypaisa or JazzCash and enter a valid receiving number.");
  }
  const ref = db.collection("sellerListings").doc(sellerUid);
  await ref.set({ sellerUid, method, paymentNumber, note, active: true, updatedAt: FieldValue.serverTimestamp() }, { merge: true });
  return { success: true };
});
