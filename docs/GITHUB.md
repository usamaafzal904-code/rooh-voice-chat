# Pushing Rooh Voice Chat to your GitHub

The repository is already a clean git project (no `node_modules`, no `.env`, no database). Pick one of the two ways below.

## Option 1 — Push from your machine (recommended)

1. Download and unzip the project folder.
2. Create an **empty** repository on GitHub (no README, no .gitignore) — e.g. `rooh-voice-chat`.
3. In the project folder:

```bash
git init
git add .
git commit -m "Initial commit: Rooh Voice Chat (server + web + mobile)"
git branch -M main
git remote add origin https://github.com/<YOUR_USERNAME>/rooh-voice-chat.git
git push -u origin main
```

When git asks for a password, use a **Personal Access Token** (not your account password):

- GitHub → Settings → Developer settings → **Personal access tokens → Tokens (classic)**
- Generate new token → scope **`repo`** → copy it
- Username: your GitHub username, Password: paste the token

Or use the GitHub CLI:

```bash
gh auth login
gh repo create rooh-voice-chat --private --source=. --push
```

## Option 2 — Let the agent push for you

If you want me to push directly, I need:

1. **GitHub connected** to this workspace (Settings → Integrations → GitHub → connect your account), **or** a fine-grained Personal Access Token with `Contents: Read and write` on the target repo.
2. The **repository name** (e.g. `rooh-voice-chat`) and whether it should be **public or private**.

> Never paste a token into the chat if you can avoid it — connecting GitHub through the integration is safer. If a token is ever shared in chat, revoke it afterwards.

## What gets committed

```
server/   src/, package.json, package-lock.json, .env.example
web/      src/, index.html, vite.config.ts, package.json, package-lock.json
mobile/   App.tsx, src/, assets/, app.json, package.json, package-lock.json
docs/     DEPLOYMENT.md, PLAY_STORE.md, GITHUB.md
scripts/  e2e_test.py, webrtc_check.py
README.md, LICENSE, .gitignore, .github/workflows/ci.yml
```

Excluded by `.gitignore`: `node_modules/`, `dist/`, `.env`, `server/data/` (the SQLite database), `.expo/`, `android/`, `ios/`.

## CI (included)

`.github/workflows/ci.yml` runs on every push:

- **server** — `node --check` on every source file
- **web** — `tsc -b` + `vite build`
- **mobile** — `tsc --noEmit`

## After pushing

1. Add repository **Secrets** if you deploy from CI (e.g. `JWT_SECRET`).
2. Follow `docs/DEPLOYMENT.md` to get the server + web app online.
3. Follow `docs/PLAY_STORE.md` to build the Android app with your Expo account.
