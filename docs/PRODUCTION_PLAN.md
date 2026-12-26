# ROOH Voice Chat — production implementation plan

## Product baseline

ROOH is an original voice-community app. The Yolaa APK was inspected only as a feature reference; no third-party source code, private assets, credentials, backend endpoints, or signing material are copied.

## Existing repository baseline

The current app is an Expo Router / React Native preview. It has local AsyncStorage state and demo screens for rooms, profile, VIP, coins, tasks, gifts, and admin. The current room microphone flow records and plays a local audio clip; it is not a multi-user live voice room. Do not describe the current build as production-ready.

## Agreed demo rules

- Daily sign-in reward: 9,000,000 coins.
- Seven-day streak; missing a calendar day resets the next claim to Day 1.
- Day 3 grants VIP 3 for 3 days.
- Coin purchase UI stays hidden in the demo.
- These demo rewards are currently client-side preview logic. Before public launch, move all reward and wallet mutations to trusted Cloud Functions with idempotency and server timestamps.

## Target architecture

- Mobile: Expo / React Native Android app.
- Authentication: Firebase Phone Authentication; normalize Pakistani numbers to E.164 (+92...). No local or client-generated identity is trusted.
- Profiles and social data: Cloud Firestore.
- User media: Firebase Storage with authenticated ownership rules.
- Server logic: Firebase Cloud Functions for daily claims, streak resets, wallet ledger, gifts, VIP grants, moderation, and admin operations.
- Live audio: Agora RTC. A trusted Cloud Function issues short-lived channel tokens after checking room membership and permissions. Never embed an Agora App Certificate in the app.
- Payments: Easypaisa Merchant and Binance Pay through server-side order creation, signed webhook verification, duplicate-event protection, and ledger crediting. Payment secrets stay in server environment secrets.
- Admin: Firebase custom claims assigned only by a trusted owner/admin process. Never use a client PIN as production authorization.
- Android release: EAS Build with a dedicated upload/signing key; keep keystore and passwords in EAS credentials or GitHub Actions secrets, never in source control.

## Firestore security baseline

firestore.rules is deliberately restrictive:
- Users can update only their public profile fields.
- Wallets, transactions, and daily reward records cannot be written directly by clients.
- Wallet and reward writes must be performed by trusted server code.
- Admin access is based on a verified Firebase custom claim, not a hard-coded PIN.

Review and test rules in the Firebase Emulator Suite before connecting real users.

## Required owner-provided setup (do not send secrets in chat)

1. Firebase project ID and Android app registration for package com.rooh.voicechat.
2. Enable Phone sign-in and add authorized test phone numbers for development.
3. Confirm billing plan and quotas appropriate for Phone Auth, Firestore, Storage, and Cloud Functions.
4. Agora project App ID. Keep App Certificate server-side only.
5. Easypaisa Merchant API documentation and sandbox/production onboarding details.
6. Binance Pay merchant API documentation and webhook/signature requirements.
7. Owner-controlled Google Play Console account (when publishing).
8. EAS account access through a scoped project connection. Store signing credentials in EAS, not this repository.

Only public identifiers or redacted screenshots should be shared here. Never send passwords, OTPs, private keys, API secrets, merchant signing keys, recovery codes, or keystore files in chat.

## Release gates

A build is not release-ready until:
- Firebase phone OTP is verified on a physical Android device.
- Firestore and Storage rules pass emulator tests.
- Two or more devices can join the same Agora room and hear each other.
- Reconnect, mute, speaker route, background/foreground, and permission flows pass.
- Daily reward and wallet functions are idempotent and tested against timezone/day-boundary cases.
- Payment webhooks verify signatures and cannot double-credit.
- Admin custom claims, audit logs, rate limits, and abuse controls are tested.
- Android 15+ install, launch, audio permissions, and signed APK checks pass.
