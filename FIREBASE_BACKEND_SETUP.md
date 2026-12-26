# Rooh Voice Chat — Firebase backend foundation

This branch adds the first server-side Firebase layer. It is **not deployed** and the mobile app is **not yet switched** from AsyncStorage to Firebase. Do not publish this branch as a production release yet.

## Firebase project
The Android Firebase config already present in the repository identifies project `rooh-voice-chat-e8e00` and Android package `com.rooh.voicechat`. Keep this project; do not create another one unless the owner decides to.

## Services to enable in Firebase Console
1. Authentication → Phone provider (SMS region policy and test numbers must be configured by the owner).
2. Firestore Database → create the database in a supported region.
3. Functions → enable billing/Blaze if Firebase requires it for deployment.
4. App Check → configure before public launch.

## Deploy
Install Firebase CLI and sign in with the Firebase owner account. From repository root:
```sh
npm --prefix functions install
npm --prefix functions run build
firebase use rooh-voice-chat-e8e00
firebase deploy --only firestore:rules,firestore:indexes,functions
```

## Callable functions added
- `claimDailyReward`: one 500,000-coin claim per Pakistan calendar day; a missed day resets the 7-day streak; VIP 3 for 7 days on Day 3.
- `sellerTransferCoins`: seller can issue coins only from their own assigned stock, after manually checking the offline Easypaisa/JazzCash payment. Repeated seller/payment references are rejected.
- `adminAssignSellerCoins`: admin-only stock replenishment.
- `adminSetSellerStatus`: admin-only seller enable/disable.
- `sellerUpsertListing`: seller publishes their Easypaisa/JazzCash receiving number and note.

## Important security setup before use
- These functions require Firebase Authentication. Seller/admin roles are checked using custom claims: `seller: true` and `admin: true`.
- Do not set these claims from the mobile app. A trusted owner-controlled Admin SDK process must assign them.
- Do not put service-account JSON, private keys, API secrets, OTPs, or recovery codes in this repository or in the app.
- Firestore rules deny direct client writes. All balance changes must go through callable functions.
- Before launch, add rate limits, abuse monitoring, App Check enforcement, audit exports/backups, support workflows, and tests for every money/coin path.
- Offline payment is not verified by Firebase. The seller must confirm the payment in their own payment app before issuing coins.

## Remaining integration work
The current React Native screens still use local AsyncStorage state. They must be migrated to Firebase Auth/Firestore callable functions, and the Android Firebase config filename/native build settings must be normalized. Voice-room audio/chat services also need production credentials and integration. No APK/AAB or Play Store submission is produced by this branch.
