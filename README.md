# Gartic Phone (classroom edition)

A real-time drawing game with two frontends:

- **TV / host app** (`client-tv`) — creates a room, shows a QR code, lists players, starts the game, shows the gallery and controls the next round.
- **Phone app** (`client-mobile`) — joins via QR code or room code, draws a vocabulary word in 20 seconds, then browses the gallery.

The vocabulary pool is Units 1–5 (see `client-tv/src/types.ts`). The authoritative copy lives in `server/index.js`.

## Run locally

```bash
# Terminal 1 — game server (http://localhost:3000)
cd server
npm install
npm run start

# Terminal 2 — TV host app (http://localhost:5173)
cd client-tv
npm install
cp .env.example .env
npm run dev

# Terminal 3 — phone app (http://localhost:5174)
cd client-mobile
npm install
cp .env.example .env
npm run dev -- --port 5174
```

Open the TV app on the big screen and the phone app on your phone (both machines must reach the server URL). The TV's QR code encodes the phone app URL with `?room=XXXXXXXX`.

> **Testing on a real phone:** `localhost` points to the phone itself, so replace it with your computer's LAN IP (e.g. `http://192.168.1.10:3000`) in both `.env` files and in `VITE_MOBILE_URL`.

## Environment variables

| Variable | Used by | Purpose |
| --- | --- | --- |
| `VITE_SERVER_URL` | both clients | Socket.io server URL. Defaults to `http://localhost:3000`. |
| `VITE_MOBILE_URL` | `client-tv` | Public phone-app URL encoded in the QR code. If empty, the TV app's own origin is used. |
| `PORT` | `server` | Server port (default `3000`). |
| `ROUND_DURATION` | `server` | Seconds per drawing round (default `20`). |

## Game flow

1. Host picks one of the five vocabulary units and creates a room.
2. Players scan the QR code (or type the room code) and enter a name.
3. Host presses **Play**. Every player receives a word privately and has 20 seconds to draw it.
4. Drawings are sent to the server when the player taps **Send** or when the timer expires.
5. The TV shows the gallery; tap a drawing to enlarge it.
6. Host presses **Next Round** to hand out new words and start again.

## Deploy gratuito en la nube (sin abrir puertos)

Incluí un Blueprint de Render que despliega las 3 piezas en plan **Free**:

- `gartic-socket-aula` → servidor Node/Socket.io (`https://gartic-socket-aula.onrender.com`)
- `gartic-tv-aula` → sitio estático de la TV
- `gartic-mobile-aula` → sitio estático del celular

### Pasos

1. Subí esta carpeta `gartic-clone/` a un repositorio nuevo de GitHub (el `render.yaml` queda en la raíz).
2. En Render: **New → Blueprint** → conectá el repo → Apply. Se crean los 3 servicios.
3. En el repo de GitHub, creá la variable de Actions `RENDER_URL` con valor `https://gartic-socket-aula.onrender.com` (**Settings → Secrets and variables → Actions → Variables**). El workflow `.github/workflows/keep-alive.yml` hace `GET /health` cada 8 minutos para que el plan Free no se duerma.
4. Abrí `https://gartic-tv-aula.onrender.com` en la TV y `https://gartic-mobile-aula.onrender.com` en el celular. El QR ya apunta al sitio móvil correcto.

> Si alguno de los nombres `*-aula` ya está ocupado en Render, cambialo en `render.yaml` **y** actualizá las URLs en `VITE_SERVER_URL` / `VITE_MOBILE_URL` del mismo archivo. Luego editá también `RENDER_URL` en GitHub.

### Límites del plan Free (verificado en nov 2026)

- Render Free: 750 horas/mes de instancia. El ping cada 8 min mantiene el servidor despierto ~720 h/mes, dentro del límite. Puede reiniciarse ocasionalmente → las salas en memoria se pierden (volvé a crear la sala).
- Sin tarjeta de crédito. Los sitios estáticos no duermen.
- GitHub Actions: los cron son gratuitos (ilimitados en repo público, 2000 min/mes en privado; este workflow consume ~10 min/mes). Si GitHub desactiva los cron por inactividad del repo, podés reemplazar el workflow por un ping gratuito en `cron-job.org`.

Para producción real (sin sleeps ni reinicios) hace falta un plan de pago; este setup es ideal para demo/aula.
