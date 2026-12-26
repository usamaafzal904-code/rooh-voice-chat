# ROOH owner setup checklist

This checklist is for the app owner. Do not paste secrets into GitHub source files or chat.

## First item: Firebase

1. Open Firebase Console and create/select the project owned by you.
2. Register an Android app with package name com.rooh.voicechat.
3. In Authentication → Sign-in method, enable Phone (the owner has confirmed this step is complete).
4. In Project settings → General → Your apps → Android app, add the Android signing certificate SHA-1 and SHA-256 fingerprints for each signing key used (EAS preview/debug and production/release keys may differ). Firebase uses these for Android app verification; keep both fingerprints registered when both builds are used.\n5. Under Authentication → Phone, add a development test number and test OTP. Use test OTPs only for development; real SMS verification requires app verification and an eligible Firebase billing/SMS setup.
5. In Project settings → Your apps → Android app, confirm the package is exactly `com.rooh.voicechat`.
6. Download the Android `google-services.json` for this exact Android app registration. Keep the exact filename and place it at the project root; the existing `google-services (2).json` filename is not the standard Android plugin filename.
7. Before committing configuration, check that the file contains only Firebase client configuration; never commit service-account JSON or private credentials.
8. Add Firestore and Storage only after reviewing the included security rules.

## Android signing fingerprints\n\nThe EAS keystore is managed by the app owner. From a computer with the repository checked out and EAS CLI installed, run `eas credentials -p android`, select the relevant build profile, and inspect the Android keystore details. Do not download or share the keystore. If a signed APK is available, `keytool -printcert -jarfile app.apk` prints its public SHA-1 and SHA-256 certificate fingerprints. Add those fingerprints in Firebase Project settings → Your apps → Android app. Send only the SHA-1 and SHA-256 fingerprint text here; never send the keystore, alias password, or credentials.json.\n\n## Next integrations

- Agora: share only the App ID (public client identifier) when asked. App Certificate remains server-side.
- Easypaisa: provide the official merchant integration guide and sandbox details, with credentials redacted.
- Binance Pay: provide the official merchant integration guide and webhook requirements, with credentials redacted.
- EAS: connect your Expo account to the repository using EAS/GitHub integration. Signing credentials must be stored in EAS.

## Never share

Passwords, OTP codes, API secrets, webhook secrets, merchant private keys, service-account private keys, Android keystore files, or keystore passwords.
