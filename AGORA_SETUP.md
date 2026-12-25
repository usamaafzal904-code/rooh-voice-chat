# Agora voice rooms setup

The app now uses the native `react-native-agora` SDK for RTC audio. This requires a fresh native Android build; Expo Go is not supported for this native module.

## Required one-time Firebase setup

Run these commands from the repository root after signing in with the Firebase owner account:

```bash
firebase use rooh-voice-chat-e8e00
firebase functions:secrets:set AGORA_APP_CERTIFICATE
```

When prompted, paste the **Agora App Certificate** directly into the terminal prompt. Do not paste it into chat, source code, GitHub, app config, or the APK.

Set the public Agora App ID as the Functions parameter when prompted at first deploy, or configure it in the Functions environment parameter file. Set the same public App ID in the Android build environment as `EXPO_PUBLIC_AGORA_APP_ID`.

Then deploy:

```bash
npm --prefix functions install
npm --prefix functions run build
firebase deploy --only functions:createAgoraRtcToken
```

## Android build environment

Set `EXPO_PUBLIC_AGORA_APP_ID` to the public App ID in the EAS/CI environment, then build a new Android APK. The App Certificate is never required by the Android app.

The callable function requires Firebase Authentication, validates the channel name, derives a stable numeric Agora UID from the authenticated Firebase UID, and issues a one-hour publisher token. Production room membership/role authorization should be added before public launch.
