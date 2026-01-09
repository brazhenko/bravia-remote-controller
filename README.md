# Bravia Remote Controller

Free, self-hosted Sony Bravia remote as a PWA — a no-BS replacement for the crappy paid App Store remotes. Works on iOS and Android (installable to Home Screen). Runs on your local network.

## Features
- PWA (iOS/Android home screen install)
- Power, navigation (D-pad), volume, playback controls, YouTube quick launch
- Sleep timer (auto power-off)
- Optional TV discovery on Linux (host networking)

## Requirements
- Sony Bravia with **IP Control** enabled + **PSK** (Pre-Shared Key)
- Docker (recommended) OR Python 3 + Node.js (for local dev)

## TV setup (PSK)
On the TV:
1. **Settings → Network → IP Control**
2. Enable **Simple IP Control**
3. Enable **Authentication**
4. Set **Pre-Shared Key (PSK)** (example: `4395`)

## Run (Docker)
```bash
docker compose up --build -d
# open
http://localhost:8000
```

Config is persisted in a Docker volume at `/app/config/config.json`.

Logs:
```bash
docker logs -f bravia_remote
```

Stop:
```bash
docker compose down
```

## Run (local dev)
```bash
pip install -r requirements.txt
npm install

# backend
python3 -m uvicorn backend.app:asgi_app --host 0.0.0.0 --port 8000

# frontend (separate terminal)
npm run dev
```

## Configure the app
Open the **Config** tab and set:
- TV IP address
- PSK (Security Token)
- Default volume (optional)

## Install as PWA
- **iOS (Safari):** Share → **Add to Home Screen**
- **Android (Chrome):** Menu → **Install App**

## API (quick reference)
- `GET /api/status`
- `GET/POST /api/config`
- `POST /api/action/{action}`
- `POST/DELETE /api/timer`
- `POST /api/discover`

## Network discovery note
Discovery requires host networking:
- **Linux:** works with `network_mode: host`
- **macOS/Windows:** host networking won’t work; enter TV IP manually. You can switch to port mapping in `docker-compose.yml`:
```yaml
services:
  web:
    ports:
      - "8000:8000"
```

## License
MIT