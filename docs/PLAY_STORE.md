# Publishing Rooh Voice Chat to Google Play (with your own Expo account)

This guide assumes you have:
- an **Expo account** (https://expo.dev)
- a **Google Play Console** account (one-time $25 fee)
- the server deployed over HTTPS (see `DEPLOYMENT.md`)

The app uses `react-native-webrtc`, a **native module**, so it cannot run voice inside Expo Go. You need a **development build** for testing and an **AAB** for the Play Store. Both are built in the cloud by **EAS Build** — no Android Studio required.

---

## 0. One-time setup

```bash
cd mobile
npm install
npm install -g eas-cli
eas login                 # your Expo account
eas init                  # links this project to your Expo account (creates/updates projectId)
```

Set your server URL in `mobile/app.json`:

```json
"extra": { "apiUrl": "https://rooh.yourdomain.com" }
```

Check the Android package name in `app.json` → `android.package` (`com.rooh.voicechat`). **It must be unique on Play** — change it to something you own, e.g. `com.yourname.roohvoicechat`.

---

## 1. Create `eas.json`

```json
{
  "cli": { "version": ">= 12.0.0", "appVersionSource": "remote" },
  "build": {
    "development": {
      "developmentClient": true,
      "distribution": "internal",
      "android": { "buildType": "apk" }
    },
    "preview": {
      "distribution": "internal",
      "android": { "buildType": "apk" }
    },
    "production": {
      "autoIncrement": true,
      "android": { "buildType": "app-bundle" }
    }
  },
  "submit": {
    "production": {}
  }
}
```

---

## 2. Test on a real phone (development build)

```bash
eas build --profile development --platform android
```

When the build finishes, EAS gives you a QR code / download link. Install the APK on your Android phone, then run:

```bash
npx expo start --dev-client
```

Scan the QR with the dev build. Sign up, create a room, join voice, and test a 1-on-1 call between two phones.

> **Microphone permission** is declared by the `@config-plugins/react-native-webrtc` plugin in `app.json` — the OS prompt appears the first time you join a room.

---

## 3. Build the release bundle (AAB)

```bash
eas build --profile production --platform android
```

EAS generates and stores the **upload keystore** for you (accept the prompt to let EAS manage credentials). The output is an `.aab` file.

---

## 4. Create the app in Google Play Console

1. Play Console → **Create app**
   - App name: **Rooh Voice Chat**
   - Default language, App or Game: **App**, Free/Paid: **Free**
2. **App content** — complete the declarations:
   - **Privacy policy** — you must host one (a simple page on your domain is fine). It should say you collect: username, email, display name, bio, room membership, call metadata (who called whom, duration). Audio is peer-to-peer and not recorded.
   - **Data safety** — declare: Email, User IDs, Name (collected, for account management); Audio (not collected — peer-to-peer, not stored).
   - **Permissions** — `RECORD_AUDIO` is a sensitive permission; explain it is used for voice chat.
   - Content rating questionnaire, target audience, ads declaration (No ads).
3. **Store listing**:
   - Short description (≤80 chars), full description
   - App icon: 512×512 PNG (use `mobile/assets/icon.png`, resized)
   - Feature graphic: 1024×500 PNG
   - At least 2 phone screenshots (take them from the running app)
4. **Release → Production → Create new release** → upload the `.aab` from step 3.

---

## 5. Submit from the command line (optional)

Create a Google Play **service account** JSON key (Play Console → Setup → API access), save it as `mobile/play-service-account.json` (do **not** commit it), then:

```bash
eas submit --platform android --profile production
```

Or upload the `.aab` manually in the Play Console.

---

## 6. Review & rollout

- First release goes through Google review (usually a few hours to a few days).
- After approval, roll out to **Internal testing** first, then **Production**.
- Every later release: bump `version` in `app.json` (or let `autoIncrement` handle the version code), run `eas build --profile production`, then `eas submit`.

---

## iOS (optional)

```bash
eas build --profile production --platform ios
eas submit --platform ios
```

You need an **Apple Developer Program** membership ($99/year). The `NSMicrophoneUsageDescription` and background-audio mode are already set in `app.json`.

---

## Checklist

- [ ] Server deployed on HTTPS, `JWT_SECRET` changed
- [ ] `app.json` → `extra.apiUrl` points to the live server
- [ ] `android.package` is unique and owned by you
- [ ] Development build tested on a real device (voice + 1-on-1 call)
- [ ] Privacy policy URL hosted
- [ ] Play Console: app content + data safety + store listing complete
- [ ] Production AAB uploaded and rolled out
