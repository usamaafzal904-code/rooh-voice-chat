# Deploying Rooh Voice Chat

You need **one server** (API + signaling + web app) reachable over **HTTPS**. The mobile app and the web app both talk to it.

## Option A — One box (VPS / Render / Railway / Fly.io)

The server serves the built web app from `web/dist`, so a single process hosts everything.

### 1. Build the web app

```bash
cd web
npm install
npm run build          # outputs web/dist
```

### 2. Run the server

```bash
cd server
npm install
cp .env.example .env
# edit .env:  JWT_SECRET=<long random string>   PORT=4000
npm start
```

Open `http://<server-ip>:4000` — the web app loads and the API is on the same origin.

### 3. Put HTTPS in front

Chrome only allows the microphone on **HTTPS** (or `localhost`). Use a reverse proxy such as Caddy or Nginx.

**Caddy (simplest — automatic TLS):**

```
rooh.yourdomain.com {
    reverse_proxy localhost:4000
}
```

**Nginx:**

```nginx
server {
    listen 443 ssl;
    server_name rooh.yourdomain.com;
    # ssl_certificate ... (use certbot)

    location / {
        proxy_pass http://localhost:4000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection "upgrade";
        proxy_set_header Host $host;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
    }
}
```

> The `Upgrade` / `Connection` headers are required for Socket.IO WebSockets.

### 4. Point the mobile app at it

In `mobile/app.json`:

```json
"extra": { "apiUrl": "https://rooh.yourdomain.com" }
```

## Option B — Split hosting

- **API/signaling** on Render / Railway / Fly.io (Node service, set `JWT_SECRET`, `PORT`).
- **Web** on Vercel / Netlify / Cloudflare Pages: build `web/` with `VITE_API_URL=https://api.yourdomain.com`, and set `CORS_ORIGIN=https://rooh.yourdomain.com` on the server.

## Data & backups

- All data lives in **SQLite** at `server/data/rooh.db` (override with `DATA_DIR`).
- Back up that file (plus `-wal` / `-shm` if present) — it holds users, rooms, memberships and call logs.
- To move to Postgres later, swap `server/src/db.js` for a Postgres client; the SQL is standard.

## Adding TURN (important for real-world calls)

STUN alone works for most home/mobile networks, but users behind **symmetric NAT** (some corporate Wi-Fi, some mobile carriers) need a **TURN relay**. Add a TURN server (e.g. coturn, Metered, Twilio) and put its credentials in the ICE list:

- Web: `web/src/lib/voice.ts` → `ICE_SERVERS`
- Mobile: `mobile/src/lib/voice.ts` → `ICE_SERVERS`

```ts
const ICE_SERVERS = [
  { urls: 'stun:stun.l.google.com:19302' },
  {
    urls: ['turn:turn.yourdomain.com:3478', 'turns:turn.yourdomain.com:5349'],
    username: 'rooh',
    credential: 'your-turn-password',
  },
];
```

> TURN credentials are visible to clients — use short-lived credentials from your TURN provider where possible.

## Scaling notes

- Room voice is a **full mesh**: each participant connects to every other. That is ideal up to ~6–8 people per room. For larger rooms, switch to an SFU (e.g. LiveKit, mediasoup) — the signaling layer here already separates room membership from media, so the swap is contained in `voice.ts`.
- Socket.IO presence is in-memory (`server/src/presence.js`). Running multiple server instances needs a Socket.IO adapter (e.g. `@socket.io/redis-adapter`) and sticky sessions.
