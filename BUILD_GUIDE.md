# Rooh Voice Chat — apne phone par app kaise layein

Yeh folder **Rooh Voice Chat** ka poora source code hai (Expo / React Native app, package id
`com.rooh.voicechat`). Yahan installable APK nahi bana: Android/iOS app ko build aur sign karna
parta hai, aur woh build aapke apne free Expo account se hota hai.

Neeche ke steps ke liye ek computer chahiye (Windows, macOS ya Linux) jis par **Node.js 20 ya
us se naya** ho (https://nodejs.org). Android Studio, Java ya Mac ki zaroorat nahi.

## Android: installable APK banayein (free)

1. Free account banayein: https://expo.dev/signup
2. Is folder ko unzip karein, usme terminal kholein aur chalayein:

   ```bash
   npm install
   npm install -g eas-cli
   eas login
   eas init
   eas build --platform android --profile preview
   ```

   - `eas init` pehli baar project ko aapke account se link karta hai; **Yes** dabayein.
   - Jab naya Android keystore banane ka pooche, **Yes** dabayein. Expo usay save rakhta hai,
     is liye har agla build usi key se sign hota hai aur update ki tarah install hota hai.
3. Build Expo ke cloud par chalta hai. Free account low-priority queue mein hota hai, busy
   time par ek ghante se zyada lag sakta hai.
   Jab build khatam ho, terminal aur expo.dev par ek link aur QR code aata hai. Usay apne
   Android phone par kholein, `.apk` download karein aur install karein (Android pooche to
   browser ko "install unknown apps" ki permission dein).

Free plan mein mahine ke kuch builds milte hain (Android ke taqreeban 15, dekhein
https://expo.dev/pricing).

## iPhone aur app stores (optional)

- **iPhone** ke liye Apple Developer Program membership chahiye (99 USD/saal). Phir
  `eas build --platform ios --profile production` aur `eas submit --platform ios` chalayein,
  aur TestFlight se install karein. Tafseel: https://docs.expo.dev/submit/ios/
- **Google Play** ke liye developer account chahiye (one-time 25 USD). Phir
  `eas build --platform android --profile production` aur `eas submit --platform android`.
  Tafseel: https://docs.expo.dev/submit/android/

## App mein kya hai

- **Party tab**: voice chat rooms ki list, categories (Popular, New, Music, Family, Games,
  Chill), room cards par listeners aur seats.
- **Room screen**: 8 mic seats, mic par baithna / mic chhorna, mute, live chat, gifts
  (Rose, Heart, Crown, Sports Car, Castle) jo Rooh Coins se bheje jate hain.
- **Coins tab**: aapka Rooh Coins balance, coin packages (Rs mein), aur **Rooh Coins agents**
  ki list. Koi online payment gateway nahi hai — agent ko JazzCash/Easypaisa se payment
  bhejein, Transaction ID (TID) darj karein, agent confirm kare to coins balance mein add ho
  jate hain. Har order aur coin history save rehti hai.
- **Discover tab**: country ke hisab se rooms.
- **Message tab**: notices, rewards, family updates.
- **My tab**: profile (naam, bio, level, VIP), coin history, aur agent se coins lene ka link.

Sab data phone par (AsyncStorage) save hota hai. Abhi rooms, agents aur messages sample data
hain — asli users aur live voice ke liye ek backend chahiye hoga (neeche dekhein).

## Settings jo aap ko bharni par sakti hain

- `.env.example` → `.env` banayein aur `EXPO_PUBLIC_API_URL` bharein agar app kisi server se
  baat kare. `.env` ki values app ke andar chali jati hain aur koi bhi parh sakta hai:
  wahan passwords ya secret keys kabhi na rakhein.
- `app.json` → `name` (icon ke neeche dikhne wala naam), `version`, aur `assets/images/` ke
  icon files.
- Asli live voice chat aur multi-user rooms ke liye ek backend (jaise Agora, Zego ya apna
  WebSocket server) chahiye — abhi app ka voice/room hissa local demo hai.

## Kya check hua aur kya nahi

Delivery se pehle check hua: code type-check hota hai aur Android ka JavaScript bundle compile
hota hai. Check nahi hua: asli phone par chalana. Install ke baad app test karein, aur koi
masla ho to screenshot ke saath batayein.
