# Secure Owner setup

The app has exactly one initial Owner account, selected by the project operator.
The Owner role is a Firebase custom claim and is never granted by a client request,
a Firestore profile field, or an email string typed into the app.

## Assign the Owner once

1. Confirm the chosen Gmail is a verified user in Firebase Authentication.
2. On a trusted computer with Google Cloud CLI installed, authenticate Application Default
   Credentials for the same Firebase project:
   `gcloud auth application-default login`
   `gcloud config set project rooh-voice-chat-e8e00`
3. From the repository root, run:

   ```sh
   cd functions
   npm install
   OWNER_EMAIL="exact-owner@gmail.com" node scripts/set-owner.js
   ```

   On PowerShell set the environment variable first:
   ```powershell
   $env:OWNER_EMAIL="exact-owner@gmail.com"
   node scripts/set-owner.js
   ```

4. The owner must sign out and sign in again so Firebase refreshes the ID token.
5. Deploy backend and rules from the repository root:
   ```sh
   firebase deploy --only functions,firestore:rules
   ```

Do not commit service-account JSON files, API keys, or passwords. Do not run the
bootstrap script on an untrusted computer. The script requires a verified Firebase
user and uses Admin SDK credentials outside the mobile app.

## Owner callable functions

- `ownerGrantCoins({ uid, amount })`: adds an exact positive decimal-string amount.
  Balances support up to 100 decimal digits; this covers quintillions and far beyond.
- `ownerSetVip({ uid, tier, days })`: sets vip1-vip7 for 1-3650 days, or removes VIP
  with tier `none`.
- `ownerGetWallet({ uid })`: reads one user's exact balance and VIP state.

All wallet mutations happen in Cloud Functions; Firestore client writes remain denied.
Every owner coin adjustment creates an immutable transaction/audit record.

## Important integration note

The callable endpoints and rules are the secure backend foundation. The existing
local-demo Admin screen and client wallet UI still need to be replaced/wired to these
callables before the owner controls appear in the installed app. The functions and
Firestore rules must be deployed to Firebase before these endpoints take effect.
