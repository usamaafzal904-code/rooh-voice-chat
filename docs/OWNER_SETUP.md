# ROOH owner setup checklist

This checklist is for the app owner. Do not paste secrets into GitHub source files or chat.

## First item: Firebase

1. Open Firebase Console and create/select the project owned by you.
2. Register an Android app with package name com.rooh.voicechat.
3. In Authentication → Sign-in method, enable Phone (the owner has confirmed this step is complete).
4. Add your own development test numbers in Firebase Phone Auth test numbers. Use test OTPs only for development; real SMS verification also requires the app's signing fingerprints and Firebase app verification configuration.
5. In Project settings → Your apps → Android app, confirm the package is exactly `com.rooh.voicechat`.
6. Download the Android `google-services.json` for this exact Android app registration. Keep the exact filename and place it at the project root; the existing `google-services (2).json` filename is not the standard Android plugin filename.
7. Before committing configuration, check that the file contains only Firebase client configuration; never commit service-account JSON or private credentials.
8. Add Firestore and Storage only after reviewing the included security rules.

## Next integrations

- Agora: share only the App ID (public client identifier) when asked. App Certificate remains server-side.
- Easypaisa: provide the official merchant integration guide and sandbox details, with credentials redacted.
- Binance Pay: provide the official merchant integration guide and webhook requirements, with credentials redacted.
- EAS: connect your Expo account to the repository using EAS/GitHub integration. Signing credentials must be stored in EAS.

## Never share

Passwords, OTP codes, API secrets, webhook secrets, merchant private keys, service-account private keys, Android keystore files, or keystore passwords.
