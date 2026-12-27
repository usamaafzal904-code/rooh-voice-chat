# Agora live voice setup

The room microphone uses Agora RTC live audio. The previous local audio recorder/player flow has been removed from the room screen; this app does not save microphone clips or upload recordings.

## Secrets

Never add the Agora App Certificate to the Android app, Expo public environment, GitHub build variables, or source code. The App ID is public client configuration; the Certificate must stay in Firebase Secret Manager.

From the repository root, with Firebase CLI authenticated and project `rooh-voice-chat-e8e00` selected, run:

```sh
firebase use rooh-voice-chat-e8e00
firebase functions:secrets:set AGORA_APP_ID
firebase functions:secrets:set AGORA_APP_CERTIFICATE
firebase deploy --only functions
```

Paste each value only into the Firebase CLI secure prompt. Do not put either value in a command-line argument, commit, issue, screenshot, or chat. If an App Certificate was previously shared in chat, rotate it in Agora Console before setting the new value here.

The Android APK workflow reads the existing GitHub Actions secret `AGORA_APP_ID` and exposes it to Expo as `EXPO_PUBLIC_AGORA_APP_ID` at build time. It does not expose the App Certificate.

## Runtime flow

1. A signed-in Firebase user taps the room microphone.
2. Android asks for microphone permission.
3. The app sends its Firebase ID token and room ID to the `generateAgoraRtcToken` callable endpoint.
4. The Firebase Function derives a stable numeric Agora UID from the Firebase UID and creates a one-hour RTC publisher token using the server-only App Certificate.
5. The app joins the Agora channel and publishes live microphone audio; the mic button toggles mute/unmute.
6. Leaving the room releases the RTC engine.

## Important release note

The current app still seeds room records locally; it does not yet persist room membership/seat grants in Firestore. The token endpoint therefore currently requires Firebase authentication and validates the room ID, but does not enforce host/co-host seat membership. Before opening public production rooms, add Firestore-backed room membership and enforce publisher/audience roles in the token function. Test with two separately signed-in Android devices after deploying the function and building a fresh APK.
