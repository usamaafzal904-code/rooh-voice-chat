# Rooh Voice Chat — real app: backend + APK guide

Is folder mein **Rooh Voice Chat** ka poora source code hai (Expo / React Native, package id
`com.rooh.voicechat`). App ab **real** hai: asli accounts, asli multi-user voice rooms (WebRTC
audio), live chat, gifts, Rooh Coins ka offline agent system, aur invite link — sab ek backend
se chalta hai.

Do hisse hain:

1. **`rooh-voice-chat-backend/`** — Node.js server (REST + Socket.IO + WebRTC signalling).
   Isay kisi bhi free host par chalayein (Render / Railway / apna VPS).
2. **`rooh-voice-chat/`** (yeh folder) — mobile app. Isay apne free Expo account se APK banayein.

---

## Step 1 — Backend chalayein (5 minute)

Backend ko internet par hona chahiye taake doosre phone us se connect kar sakein.

### Option A: Render.com (free, sab se aasan)

1. https://render.com par free account banayein.
2. **New → Web Service** → apna GitHub repo connect karein (jis branch par backend push hua hai).
3. Settings:
   - **Root Directory:** `rooh-voice-chat-backend`
   - **Build Command:** `npm install`
   - **Start Command:** `npm start`
   - **Instance Type:** Free
4. **Environment variables** add karein:

   | Key | Value |
   |---|---|
   | `JWT_SECRET` | koi lamba random string (e.g. 40 random characters) |
   | `PUBLIC_URL` | apna Render URL, e.g. `https://rooh-backend.onrender.com` |
   | `ADMIN_EMAIL` | `usama.afzal.904@gmail.com` |
   | `ADMIN_PASSWORD` | apna strong admin password |
   | `APK_URL` | (baad mein) APK ka direct link — invite page par "Download APK" button ke liye |

5. Deploy ke baad `https://<your-service>.onrender.com/health` kholein — `{"ok":true}` aana chahiye.

> **Free plan note:** Render ka free instance 15 minute inactivity ke baad so jata hai; pehla
> request 30–60 second le sakta hai. App phir bhi connect ho jayega. Hamesha on rakhna ho to
> paid plan ya apna VPS.

### Option B: apna VPS / computer

```bash
cd rooh-voice-chat-backend
npm install
cp .env.example .env      # phir .env edit karein
npm start
```

Server port 4000 par sunta hai. Internet se reachable karne ke liye reverse proxy (nginx/Caddy)
ya tunnel (e.g. `cloudflared tunnel --url http://localhost:4000`) use karein, aur `PUBLIC_URL`
us public address par set karein.

### Pehli baar chalne par kya banta hai

- Admin account (`ADMIN_EMAIL` / `ADMIN_PASSWORD`)
- 3 sample **Rooh Coins agents**:
  - `usman@rooh.app` / `rooh-agent-123`
  - `sana@rooh.app` / `rooh-agent-123`
  - `bilal@rooh.app` / `rooh-agent-123`
- 6 sample voice rooms

**Zaroori:** production mein in agent passwords ko badal dein (ya naye agents banayein aur purane
disable kar dein). Naya agent banane ke liye admin se:

```bash
curl -X POST https://<your-backend>/api/admin/agents \
  -H "Authorization: Bearer <admin token>" -H "Content-Type: application/json" \
  -d '{"name":"Rooh Coins — Ali","email":"ali@rooh.app","password":"strong-pass","city":"Multan","rate":100,"paymentName":"Ali Raza","jazzcash":"03xx-xxxxxxx","easypaisa":"03xx-xxxxxxx"}'
```

Admin token lene ke liye `POST /api/auth/login` with `{"email":"<ADMIN_EMAIL>","password":"<ADMIN_PASSWORD>"}`.

---

## Step 2 — App ko backend se jodein aur APK banayein

Zaroori: ek computer (Windows/macOS/Linux) jis par **Node.js 20 ya naya** ho
(https://nodejs.org). Android Studio / Java ki zaroorat nahi.

1. Free Expo account: https://expo.dev/signup
2. `rooh-voice-chat` folder mein terminal kholein.
3. `.env` file banayein (`.env.example` copy karke) aur apna backend URL likhein:

   ```
   EXPO_PUBLIC_API_URL=https://rooh-backend.onrender.com
   ```

   (Aakhir mein `/` na lagayein. Yeh value app ke andar chali jati hai — koi secret na rakhein.)

4. Chalayein:

   ```bash
   npm install
   npm install -g eas-cli
   eas login
   eas init
   eas build --platform android --profile preview
   ```

   - `eas init` pehli baar project ko aapke account se link karta hai — **Yes**.
   - Naya Android keystore banane ka pooche — **Yes**. Expo usay save rakhta hai, is liye agla
     build usi key se sign hota hai aur update ki tarah install hota hai.
   - `eas.json` mein `preview` profile pehle se `buildType: apk` hai, is liye APK milega.

5. Build Expo ke cloud par chalta hai (free account low-priority queue; busy time par ek ghante
   se zyada). Khatam hone par terminal aur expo.dev par link + QR code aata hai. Usay Android
   phone par kholein, `.apk` download karein aur install karein (Android pooche to browser ko
   "install unknown apps" permission dein).

6. APK ka direct link mil jaye to usay backend ke `APK_URL` environment variable mein daal dein
   — phir invite link kholne wale ko seedha "Download APK" button dikhega.

> **Yeh build Expo Go mein nahi chalega.** Voice (WebRTC) native code hai, is liye APK zaroori
> hai. `npx expo start` sirf development ke liye hai (dev build ke saath).

---

## Step 3 — Invite link kaise kaam karta hai

- Har user ka apna **invite code** hota hai (My tab → "Invite friends").
- Wahan se **Share invite** dabayein — WhatsApp/SMS par yeh message jata hai:
  `Rooh Voice Chat par aa jao! Mera invite code: ABCD1234` + link
  `https://<your-backend>/invite/ABCD1234`
- Link kholne par ek simple page aata hai jis par invite code, "Download APK" (agar `APK_URL` set
  hai) aur "App mein kholen" button hota hai. "App mein kholen" app ko seedha sign-up screen par
  le jata hai aur code pehle se bhar deta hai.
- Naya user us code se sign-up kare to:
  - naye user ko **500 Rooh Coins** welcome bonus
  - invite karne wale ko **100 Rooh Coins** bonus
  - dono ko notification

---

## App mein kya kya hai

- **Sign up / Login** — asli accounts (email + password, bcrypt hash, JWT session).
- **Party tab** — sab rooms server se aate hain (live listener count), categories, **naya room
  banane ka button** (jo user banaye woh host hota hai).
- **Room screen** — 8 mic seats; seat par tap karke mic lein (microphone permission maangta hai),
  mic chhorne ke liye dobara tap; mute/unmute; **live chat**; **gifts** (Rose, Heart, Crown,
  Sports Car, Castle) jo Rooh Coins se kate jaate hain aur sab ko dikhte hain.
- **Voice** — WebRTC mesh: jo log mic seat par hain unki awaaz baaki sab ko aati hai. Ek room
  mein taqreeban 6–8 log tak aaram se chalega (mesh ki hadd).
- **Coins tab** — asli balance, coin packages, **Rooh Coins agents** ki list (server se).
  Koi online payment gateway nahi.
- **Agent screen** — agent ka JazzCash/Easypaisa number, package chunein, payment ke baad
  Transaction ID (TID) darj karein → order "Pending" ban jata hai.
- **Agent orders screen** (sirf agent/admin account par dikhta hai) — agent payment verify karke
  **Confirm** kare to coins user ke asli balance mein add ho jate hain; **Cancel** kare to order
  cancel. Har cheez ledger aur notification mein record hoti hai.
- **Discover tab** — country ke hisab se rooms.
- **Message tab** — notifications (rewards, order updates, invite bonus).
- **My tab** — profile edit, coin history, invite friends, agent orders (agent ke liye), logout.

---

## Backend API (reference)

| Method | Path | Kaam |
|---|---|---|
| POST | `/api/auth/register` | sign up (optional `inviteCode`) |
| POST | `/api/auth/login` | login → token |
| GET | `/api/me` | apna profile + invited users |
| PATCH | `/api/me` | naam/bio update |
| GET | `/api/invite` | invite code, link, invited list |
| GET | `/invite/:code` | public invite page (browser) |
| GET | `/api/rooms` | rooms list |
| POST | `/api/rooms` | naya room |
| GET | `/api/rooms/:id` | room detail |
| GET | `/api/rooms/:id/messages` | chat history |
| GET | `/api/agents` | agents list |
| GET | `/api/agents/:id` | agent detail |
| POST | `/api/orders` | coin order (agentId, coins, tid) |
| GET | `/api/orders` | apne orders |
| GET | `/api/agent/orders` | agent ke orders |
| POST | `/api/orders/:id/confirm` | agent confirm → coins add |
| POST | `/api/orders/:id/cancel` | agent cancel |
| GET | `/api/ledger` | coin history |
| GET | `/api/notifications` | notifications |
| POST | `/api/notifications/read` | sab read mark |
| POST | `/api/admin/agents` | admin naya agent banaye |

Socket.IO events: `room:join`, `room:leave`, `room:state`, `room:history`, `seat:take`,
`seat:leave`, `seat:mute`, `chat:send`, `chat:message`, `gift:send`, `coins:update`,
`rtc:signal`, `rtc:peers`.

---

## Kya check hua aur kya nahi

**Check hua (is build se pehle):**
- Backend ka poora flow script se test hua: signup, invite code se signup + bonus, room join,
  seat lena, chat, gift (coins katna), order place, agent confirm, coins add, ledger, notifications.
- App ka TypeScript type-check pass hua.
- Android ka JavaScript bundle compile hua (`expo export --platform android`).
- Expo config prebuild check pass hua (WebRTC plugin + permissions).

**Check nahi hua:**
- Asli phone par install aur do phone ke darmiyan live audio — yeh aapke APK build ke baad test
  karna hoga. Agar awaaz na aaye to pehle check karein: dono phone par mic permission di hai,
  dono ek hi room mein hain, aur backend reachable hai.
- Render/Railway par deploy — aapke account se hoga.

## Masla ho to

- **"Backend address set nahi hai"** → `.env` mein `EXPO_PUBLIC_API_URL` bharein aur build dobara
  karein (env build time par bake hoti hai).
- **Login par network error** → backend URL browser mein `/health` se check karein; Render free
  instance soya ho to pehla request 30–60s le sakta hai.
- **Awaaz nahi aa rahi** → mic permission, aur dono users ka ek hi room mein hona zaroori hai.
- **Coins add nahi hue** → agent account se login karke "Agent orders" → Confirm dabayein.
