# AGENTS.md — ishettijdvoorhetkarretje

## What this is

A React SPA + Express API + ESP32 firmware project that tracks "karretje" (cart) time and location. The frontend shows whether it's "party time" (default: Friday 16:00). On Fridays, a CartMap component appears, showing the physical cart's location via WiFi fingerprinting from an ESP32 device.

## Dev commands

```bash
# Frontend dev server (Vite, port 5173, proxies /api → localhost:3001)
npm run dev

# Backend API server (Express, port 3001)
cd server && npm install && npm run dev   # --watch for hot reload

# Build for production
npm run build   # outputs to dist/

# Docker (frontend + backend + nginx on port 6969)
docker compose up --build
```

There is **no lint or typecheck** configured. There **are** unit tests for the tractor-pull physics and party time: `npm test` (Node's built-in runner, `tests/*.test.js`, zero extra dependencies). CI only validates `src/config.json` schema and builds the Docker image.

## Architecture

| Layer | Tech | Notes |
|-------|------|-------|
| Frontend | React 18 + Vite | Entry: `src/main.jsx` → `App.jsx`. No routing library — `App.jsx` checks `window.location.pathname` for `/waarishetkarretje` to render the standalone cart map. |
| Backend | Express (ESM) | `server/index.js`, port 3001. Two route modules: `routes/location.js` (cart position) and `routes/calibrate.js` (WiFi fingerprint management). All state is JSON files in `server/data/`. |
| ESP32 firmware | Arduino/C++ | `esp32_cart_tracker/esp32_cart_tracker.ino`. Connects to office WiFi, scans APs, matches fingerprints, POSTs zone to `/api/location`. Only active on Fridays. |
| Production | nginx + supervisord + node | Dockerfile builds frontend, installs backend deps, copies dist to nginx html, runs both via supervisord. Single port 80. |

### Key frontend contexts

- `src/contexts/ThemeContext.jsx` — theme switching (including seasonal: wintersport, christmas)
- `src/contexts/TimeContext.jsx` — party time logic, reads `src/config.json`. Party days are Fridays plus the Mon–Thu day before a Dutch national holiday (`utils/timeUtils.js`, `utils/holidays.js`)
- `src/contexts/CartLocationContext.jsx` — polls `/api/location`, drives CartMap

### Minigames

- **Duck hunt** — `GameOverlay.jsx` + `FlyingGameContext.jsx` + `useGameSounds.jsx`.
- **FULL PULL** (tractor pulling) — `PullOverlay.jsx` (UI + loop), `PullScene.jsx`
  (inline SVG side view), `utils/pullSim.js` (pure physics), `useEngineSound.js`
  (one persistent AudioContext for the whole run), `styles/pull-game.css`.
  Opened from the bottom-left FULL PULL button; overlay sits at z-index 10005 so the
  Friday `PartyExplosion` still paints over it. Keep the physics in `pullSim.js` and
  keep it framework-free — that is what makes it testable in `tests/pullSim.test.js`.
  Note: `useEngineSound` must return a memoised object; a fresh object per render
  makes cleanup effects re-run every frame and kills the animation loop.

### Party-time takeover

`src/components/PartyExplosion.jsx` + `src/styles/party-explosion.css` take over the
full viewport when `isPartyTime` flips false → true (strobe, `#root` earthquake,
shockwave rings, full-cart fly-by, `theme.partyImages` shrapnel, confetti, slamming
headline). Sound is synthesised in `src/utils/partySound.js` (no asset) and ducks the
background music. It does **not** fire when the page loads already in party time, it is
dismissable with click/Escape, and it is skipped for `prefers-reduced-motion`.

Preview it any day of the week with **Shift+K** — it toggles `TimeContext` testMode
*and* dispatches the `karretje-boom` window event (`BOOM_EVENT` in
`PartyExplosion.jsx`), which forces a takeover even when already in party time.
Press it again mid-explosion to restart the whole thing from zero. Manual booms
bypass the clock and `prefers-reduced-motion`; the automatic false → true flip
still respects both. Sound needs the "volledige ervaring" click (`initialized`).

### Config

- `src/config.json` — party time overrides + map zones. CI validates schema on every push/PR.
- `esp32_cart_tracker/config.h` — gitignored, contains WiFi credentials and server URL. Copy from `config.h.example`.

### Vite proxy

`vite.config.js` proxies `/api` → `http://localhost:3001`. During `npm run dev`, the frontend reaches the backend transparently.

## Deployment

Push to `main` triggers two workflows:
1. `docker-image.yml` — validates config.json, builds Docker image (no push)
2. `docker-publish.yml` — builds and pushes to `ghcr.io/smandersrockstars/ishettijdvoorhetkarretje-web` with `latest` + commit-based tags

## Data persistence

- `server/data/location.json` — current cart location (written by ESP32, read by frontend)
- `server/data/fingerprints.json` — WiFi AP fingerprints per zone (built via calibration flow)
- Both are gitignored. In Docker, `server/data` is mounted as a volume.
- `FINGERPRINTS_DATA` env var (base64) can seed fingerprints.json at server startup if file doesn't exist.

## ESP32 calibration flow

1. Set `CALIBRATION_MODE 1` in `config.h`, flash ESP32
2. Open calibration UI in browser, press BOOT button on ESP32 at each zone
3. Server stores pending scan at `/api/calibrate/pending`
4. Web UI assigns zone via `/api/calibrate/confirm`
5. Set `CALIBRATION_MODE 0`, reflash for normal operation

See `esp32_cart_tracker/README.md` for detailed instructions.
