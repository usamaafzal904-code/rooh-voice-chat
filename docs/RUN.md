# Rooh Voice Chat — Run Guide (v3, Yolaa-style)

## What's inside

| Folder | What it is |
|---|---|
| `server/` | Node.js + Express + Socket.IO + SQLite API (auth, rooms, WebRTC signaling, VIP 1–8, coins, gifts, lucky gifts, invite codes, owner panel) |
| `web/` | React + Vite web app (Party / Events / Messages / Wallet / Me, bottom nav, dark + gold theme) |
| `mobile/` | Expo (React Native) Android app — same features |
| `docs/` | DEPLOYMENT, PLAY_STORE, GITHUB, RUN |

## 1. Run the server + web (local)

```bash
cd server
npm install
npm start            # http://localhost:4000
```

The server serves the built web app from `web/dist` automatically.

To rebuild the web app after changes:

```bash
cd web
npm install
npm run build        # writes web/dist
```

Then open **http://localhost:4000** in Chrome.

### Environment variables (server)

| Variable | Default | Notes |
|---|---|---|
| `PORT` | `4000` | HTTP port |
| `JWT_SECRET` | dev value | **Set a long random string in production** |
| `DATA_DIR` | `server/data` | Where `rooh.db` lives |
| `CORS_ORIGIN` | any | Set to your web origin in production |

## 2. First account = owner

The **first account created** (lowest user id) automatically becomes the **owner**:
- role `owner`, coin balance 1,000,000,000,000,000 (trillion+)
- can grant/deduct coins to any user, change roles, add offline merchants
- sees the **🛠️ Owner panel** tab inside Wallet

To make a different account owner, run once:

```bash
cd server
node -e "const D=require('better-sqlite3');const db=new D('data/rooh.db');db.prepare(\"UPDATE users SET role='owner' WHERE username=?\").run('YOUR_USERNAME')"
```

## 3. Economy rules (v3)

- **Daily task**: 500,000 coins per day, 7-day cycle; day 7 gives +1,000,000 bonus. One claim per day.
- **VIP 1–8**: bought with **coins only** (no free VIP), 30 days each. Prices: 1,000 → 2,500,000 coins.
- **Gifts**: 10 normal gifts (Rose 10 → Castle 30,000). Receiver gets 50% back as coins.
- **Lucky gifts**: 4 tiers (100 → 10,000 coins). Receiver wins value × random multiplier (0.5× to 100×).
- **Invitation code**: every user has a 6-char code. Invitee gets +50,000 coins, inviter gets +100,000 coins.
- **Recharge**: 5 demo packages (no real payment). Real coins are sold **only by offline merchants** listed in Wallet → Recharge (owner adds them in the Owner panel).
- **Emojis**: 12 reactions in voice rooms.

## 4. Mobile app (Android)

```bash
cd mobile
npm install
# set your server URL in app.json -> expo.extra.apiUrl (e.g. https://your-server.com)
npx expo start
```

Voice needs a dev build (not Expo Go):

```bash
npm install -g eas-cli
eas login
eas init
eas build --profile development --platform android   # dev client APK
eas build --profile preview --platform android       # installable APK
eas build --profile production --platform android    # AAB for Play Store
```

Full Play Store steps: `docs/PLAY_STORE.md`.

## 5. Deploy the server (public URL)

See `docs/DEPLOYMENT.md`. Minimum: a host with HTTPS (Render / Railway / Fly / VPS) + `JWT_SECRET` + persistent disk for `server/data`. WebRTC voice needs HTTPS in the browser.
