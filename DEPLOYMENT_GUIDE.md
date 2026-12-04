# SakhiCare Deployment Guide

This guide explains how the app runs locally and how to publish it for a project demonstration. SakhiCare is a React single-page app served by an Express API. The same Express process owns the Socket.IO server, so REST requests and real-time chat share one backend and one deployment URL.

## 1. Architecture at deployment time

```text
Browser
  ├─ React + Vite build (frontend/dist)
  ├─ HTTPS JSON requests ────────────┐
  └─ Socket.IO / WebSocket connection ├─ Express + Socket.IO (backend/index.js)
                                      ├─ MongoDB Atlas (preferred persistent DB)
                                      └─ JSON fallback (local/demo only)
```

The UI uses `frontend/src/api.js` for REST requests and `frontend/src/socket.js` for live events. In a single-service deployment, an empty `VITE_API_URL` sends both to the same origin. In split deployments, set `VITE_API_URL` to the backend's public HTTPS URL. `backend/index.js` serves `frontend/dist` when that directory exists, and serves API health at `/api/health`.

The nearby clinic feature is browser-side: after a visitor explicitly presses **Use my location**, the browser Geolocation API obtains a position and the frontend queries the public OpenStreetMap Overpass endpoint for mapped healthcare features within a selected 3, 5, or 10 km radius. The coordinates are not stored by SakhiCare, but they are sent to the map data service and included in the embedded map URL. Explain this clearly during a demo. Community map data can be incomplete, and distances are straight-line estimates. Public Overpass instances have fair-use limits and no availability guarantee; for a larger public product, use a contracted provider or operate a suitable service rather than relying on the shared public endpoint. See [OpenStreetMap Overpass instance guidance](https://wiki.openstreetmap.org/wiki/Overpass_API#Public_Overpass_API_instances).

## 2. Requirements and configuration

- Node.js 18 or newer and npm.
- A MongoDB Atlas database for persistent cloud data. The JSON fallback is useful for local demos but is stored on the service filesystem and may be lost when a cloud host replaces an instance.
- A long random `JWT_SECRET` for signed login tokens.
- Optional `GEMINI_API_KEY` for cloud AI responses. The built-in educational engine remains available without it.

Never commit `.env` files or paste production keys into screenshots, source files, or a public repository. Root and backend `.env.example` files show the expected names. `MONGODB_URI`, `JWT_SECRET`, and `PORT` are read by the backend; the frontend reads `VITE_API_URL` at build time.

## 3. Run locally

From the repository root:

```bash
npm install --prefix backend
npm install --prefix frontend
```

Create `backend/.env` from `backend/.env.example`, then set at least:

```env
PORT=5000
MONGODB_URI=mongodb://127.0.0.1:27017/sakhicare
JWT_SECRET=use-a-long-random-secret-here
GEMINI_API_KEY=
```

If MongoDB is not available, the app falls back to `backend/data/db.json`. For development, run the backend and frontend in separate terminals:

```bash
npm --prefix backend start
npm --prefix frontend run dev
```

Open `http://localhost:5173`. Vite proxies `/api` and `/socket.io` to `http://localhost:5000`. For a production-like local run, use:

```bash
npm run build
npm start
```

Then open `http://localhost:5000`.

## 4. Prepare MongoDB Atlas

1. Create a cluster and a database user with only the permissions this project needs.
2. In Network Access, allow the deployment host's outbound IP addresses when the host provides them. If it does not, use a narrowly scoped network rule supported by your provider and review it after deployment; avoid leaving a broad public rule enabled as a default.
3. Copy the Node.js connection string and substitute the database username/password. URL-encode reserved characters in the password.
4. Add the connection string as `MONGODB_URI` in the hosting provider's secret environment-variable settings.
5. On startup, the repository layer connects to MongoDB and seeds initial demo content when the database is empty. If MongoDB cannot be reached, startup can select the JSON fallback, so check `/api/health` and confirm the reported `dbMode` before using the deployment as a persistent demo.

## 5. Recommended: one Render web service

The repository includes `render.yaml` for a Render Blueprint.

1. Push the repository to a Git provider and create a Render Blueprint from it, or create a Node web service with the repository root as its root directory.
2. Use build command `npm run deploy:build` and start command `npm start`. The build command installs backend/frontend dependencies and creates `frontend/dist`.
3. Set the health-check path to `/api/health`.
4. Configure `MONGODB_URI` and a unique `JWT_SECRET`. Add `GEMINI_API_KEY` only if cloud AI answers are wanted. `PORT` is supplied by Render.
5. Deploy and wait for the build and health check to pass.
6. Open the service URL. Confirm the UI loads, `/api/health` reports `ok: true` and `dbMode: "mongodb"`, and `/api/ai-status` shows whether the optional AI key is configured.
7. Sign in with a demo account and check both a normal API action and a live chat room. Socket.IO uses the same service URL and needs WebSocket upgrade support from the host.

Render free services can sleep while idle, so the first request after a quiet period may take longer. For a public showcase, mention that database persistence depends on Atlas being connected and that free hosting has cold starts.

## 6. Split deployment: Vercel frontend + Render backend

Use this when the frontend and API need independent hosting.

### Backend

1. Create a Render Node web service with root directory `backend`.
2. Use `npm install` as the build command and `npm start` as the start command.
3. Set `MONGODB_URI`, `JWT_SECRET`, and optional `GEMINI_API_KEY`; configure `/api/health` as the health check.
4. Deploy and copy the backend's HTTPS origin, such as `https://your-api.onrender.com`.

### Frontend

1. Import the same repository into Vercel and set the project root directory to `frontend`.
2. Choose Vite, build with `npm run build`, and publish `dist`.
3. Set `VITE_API_URL` to the backend HTTPS origin, without a trailing slash. This variable is embedded when Vite builds, so redeploy after changing it.
4. Deploy. Test sign-in, API calls, and live Socket.IO communication from the hosted page.

The current Express app enables permissive CORS. For a production service that handles real users, restrict CORS to the deployed frontend origin and review Socket.IO's origin policy before launch. This sample is an educational wellness product and must not be presented as a clinical diagnosis or emergency service.

## 7. Ubuntu VPS outline

1. Install Node.js 18+, clone the repository, and run `npm run deploy:build`.
2. Store production variables outside the repository or in a restricted service environment file. Do not put secrets in the frontend.
3. Run `node backend/index.js` under a process manager such as systemd or PM2.
4. Put Nginx in front of port 5000 and enable HTTP/1.1 WebSocket upgrade headers for `/socket.io/`; proxy other paths to Express.
5. Configure TLS with a maintained certificate, then test HTTPS API requests and WSS connections.
6. Configure process restart, log rotation, backups for MongoDB, and firewall rules before sharing the URL.

## 8. Post-deployment walkthrough

- `GET /api/health`: service and database mode.
- `GET /api/ai-status`: optional AI configuration status.
- Sign in with a demo member account; check dashboard navigation, journal saving, guided yoga/exercise timer, and one learning game.
- Open Live Chat in two browser sessions and verify a message arrives in both. Check a women-only/men-only room with the corresponding profile to demonstrate server-side access rules.
- Use an admin account to demonstrate an admin-only action. Do not use real patient information in the demo.
- Check browser console/network panel for failed requests and verify the live socket is connected.

## 9. Troubleshooting

| Symptom | Likely cause | Check |
| --- | --- | --- |
| App shell loads but data fails | API URL or backend unavailable | `/api/health`, `VITE_API_URL`, service logs |
| `dbMode` is `json-fallback` in cloud | Atlas URI, credentials, network access, or DNS | Backend logs and Atlas allowlist; restore MongoDB before relying on persistence |
| Socket remains disconnected | Wrong origin, proxy, or WebSocket upgrade | Same API origin, TLS URL, host WebSocket support, `/socket.io/` proxy |
| Vercel build has the wrong API URL | `VITE_API_URL` changed after build | Set it in the Vercel environment and redeploy |
| AI is in offline mode | `GEMINI_API_KEY` missing or invalid | `/api/ai-status` and server environment configuration |
| Demo user/password fails | Seed data already exists or credentials changed | Inspect the target database; avoid resetting production data casually |

## 10. Before presenting publicly

Use HTTPS, persistent MongoDB, a unique secret, restricted database/network access, and a restricted CORS origin. Remove or rotate demo credentials if they are reachable on a public deployment. Explain that the journal and movement summary are currently local browser data, while journal check-ins submitted through the journal form use the backend repository. Keep the demo free of personal health information.
