# Rooh Voice Chat 🎙️

A complete voice-chat app — **voice rooms**, **1-on-1 voice calls**, **accounts**, **profiles**, **room create/join** — with a **web app (Chrome)** and a **mobile app (Expo / React Native)**, backed by one Node.js server.

> Original codebase written from scratch. No third-party app was decompiled or copied.

```
rooh-voice-chat/
├── server/     Node.js + Express + Socket.IO + SQLite  (REST API + WebRTC signaling)
├── web/        React + Vite + TypeScript                (browser app, Chrome)
├── mobile/     Expo (React Native) + react-native-webrtc (Android / iOS)
├── docs/       Deployment, Play Store, GitHub guides
└── scripts/    End-to-end browser tests (Playwright)
```

## Features

| Feature | Where |
|---|---|
| Email/password signup + login (JWT, bcrypt) | server + web + mobile |
| Account data stored on the server → same account on every device | server (`server/data/rooh.db`) |
| Voice rooms (multi-user, full-mesh WebRTC audio) | web + mobile |
| Live participant list, mute, speaking indicator | web + mobile |
| 1-on-1 voice call (ring / accept / decline / hang up) | web + mobile |
| Call history | web + mobile |
| Room list, create room, join/leave, private rooms, max participants | web + mobile |
| Profile edit (display name, bio, avatar colour) | web + mobile |
| **VIP system** — 4 paid levels (Bronze / Silver / Gold / Diamond) with badges, bigger room limits, higher daily bonus, VIP-only rooms | server + web + mobile |
| **Coins** — balance, daily bonus, coin history, top-up packages, gifts (7 gifts, receiver gets 50% back) | server + web + mobile |
| **Gift sending** in a voice room with a live gift banner for everyone in the room | web + mobile |

### VIP levels

| Level | Name | Price (coins / 30 days) | Daily bonus | Room limit |
|---|---|---|---|---|
| 0 | Member | free | 20 | 12 |
| 1 | 🥉 VIP Bronze | 500 | 40 | 20 |
| 2 | 🥈 VIP Silver | 1,500 | 80 | 30 |
| 3 | 🥇 VIP Gold | 4,000 | 150 | 50 |
| 4 | 💎 VIP Diamond | 10,000 | 300 | 100 |

- New accounts get a **100 coin welcome bonus**.
- VIP-only rooms can be created by VIP members and only joined by users at or above the room's minimum VIP level (enforced in the REST API **and** the Socket.IO join handler).
- **Recharge is a demo top-up**: coins are credited instantly, no real payment is taken, and the order is stored with status `demo_completed`. Wire Stripe / Google Play Billing before charging real money.

## How the voice works

- **WebRTC full mesh**: every participant in a room holds a peer connection to every other participant. Audio is **peer-to-peer** — it never passes through the server.
- **Socket.IO** is used only for signaling (SDP offers/answers, ICE candidates), presence, and the 1-on-1 call handshake.
- **STUN** servers (Google / Twilio) are used for NAT traversal. For users behind strict/symmetric NATs, add a **TURN** server (see `docs/DEPLOYMENT.md` → "Adding TURN").

## Quick start (local)

Requirements: **Node.js 20+** (22 LTS recommended for Expo).

### 1. Server

```bash
cd server
cp .env.example .env        # set JWT_SECRET to a long random string
npm install
npm start                   # http://localhost:4000
```

### 2. Web app

```bash
cd web
npm install
npm run dev                 # http://localhost:5173  (proxies /api and /socket.io to :4000)
```

Open **http://localhost:5173** in Chrome. Sign up, create a room, open the same room in a second browser/incognito window with another account, and join voice.

> Chrome requires a **secure context** for the microphone: `localhost` works, but any other host must be **HTTPS**.

### 3. Mobile app

```bash
cd mobile
npm install
# point the app at your server:
#   app.json -> expo.extra.apiUrl   (or EXPO_PUBLIC_API_URL env var)
npx expo start
```

Scan the QR with **Expo Go** for UI testing. Voice (WebRTC) needs a **development build** because `react-native-webrtc` is a native module:

```bash
npx expo run:android        # local Android build (needs Android Studio)
# or cloud build:
eas build --profile development --platform android
```

See **`docs/PLAY_STORE.md`** for the full Expo → Play Store guide.

## Production build (single origin)

The server serves `web/dist` automatically when it exists, so one deploy hosts both the API and the web app:

```bash
cd web && npm run build
cd ../server && npm start     # serves API + web on :4000
```

## Environment variables

### server/.env

| Variable | Default | Purpose |
|---|---|---|
| `PORT` | `4000` | HTTP + Socket.IO port |
| `JWT_SECRET` | dev fallback | **Change in production.** Signs login tokens |
| `DATA_DIR` | `server/data` | Where `rooh.db` (SQLite) is stored |
| `CORS_ORIGIN` | allow all | Comma-separated allowed web origins |

### web/.env (optional)

| Variable | Default | Purpose |
|---|---|---|
| `VITE_API_URL` | same origin | API base URL when the web app is hosted separately |

### mobile

| Where | Key | Purpose |
|---|---|---|
| `app.json` → `expo.extra.apiUrl` | e.g. `https://api.yourdomain.com` | Server URL used by the app |
| or env `EXPO_PUBLIC_API_URL` | same | Overrides `extra.apiUrl` |

## API overview

| Method | Path | Auth | Description |
|---|---|---|---|
| POST | `/api/auth/signup` | – | Create account → `{ token, user }` |
| POST | `/api/auth/login` | – | Login → `{ token, user }` |
| GET | `/api/auth/me` | ✅ | Current user |
| PATCH | `/api/users/me` | ✅ | Update display name / bio / avatar colour |
| GET | `/api/users/search?q=` | ✅ | Find users |
| GET | `/api/rooms` | ✅ | Public rooms + rooms you belong to |
| POST | `/api/rooms` | ✅ | Create room |
| GET | `/api/rooms/:id` | ✅ | Room + members + live presence |
| POST | `/api/rooms/:id/join` | ✅ | Join room membership |
| POST | `/api/rooms/:id/leave` | ✅ | Leave room membership |
| DELETE | `/api/rooms/:id` | ✅ owner | Delete room |
| GET | `/api/calls/history` | ✅ | Recent 1-on-1 calls |
| GET | `/api/economy/overview` | ✅ | Coins, VIP status, VIP levels, gifts, packages, transactions |
| POST | `/api/economy/daily-bonus` | ✅ | Claim once-per-day coin bonus |
| POST | `/api/economy/vip/upgrade` | ✅ | Buy the next VIP level with coins (30 days) |
| POST | `/api/economy/recharge` | ✅ | Demo coin top-up (no real payment) |
| POST | `/api/economy/gifts/send` | ✅ | Send a gift to a user (optionally in a room) |
| GET | `/api/economy/gifts/recent` | ✅ | Recent gifts (global or `?roomId=`) |
| GET | `/api/economy/transactions` | ✅ | Coin transaction history |

### Socket.IO events

Client → server: `room:join`, `room:leave`, `room:mute`, `room:speaking`, `room:gift`, `rtc:offer`, `rtc:answer`, `rtc:ice`, `call:invite`, `call:accept`, `call:reject`, `call:end`

Server → client: `room:members`, `room:peers`, `room:peer-joined`, `room:peer-left`, `room:speaking`, `room:gift`, `rtc:offer`, `rtc:answer`, `rtc:ice`, `call:incoming`, `call:accepted`, `call:rejected`, `call:ended`

## Tests

`scripts/e2e_test.py` and `scripts/webrtc_check.py` drive two real Chrome contexts through signup → room → voice join → 1-on-1 call and assert the WebRTC peer connections reach `connected` with live remote audio tracks.

```bash
pip install playwright && playwright install chromium
python3 scripts/e2e_test.py
```

## Security notes

- Passwords are hashed with bcrypt; tokens are JWTs signed with `JWT_SECRET`.
- Change `JWT_SECRET` before deploying. Never commit `.env`.
- The server trusts the JWT for identity; all room/user queries are scoped to the authenticated user.
- For public deployments, put the server behind HTTPS (a reverse proxy or a platform that terminates TLS).

## License

MIT — see `LICENSE`.
