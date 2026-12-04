# MitraWell Full Deployment Guide

This walkthrough takes MitraWell from a GitHub repository to a live app backed by MongoDB Atlas. It covers two hosting layouts:

1. **Simplest demo:** Render serves the React app, Express API, and Socket.IO from one service; Atlas stores data.
2. **Split hosting:** Vercel serves the React/Vite frontend; Render serves Express and Socket.IO; Atlas stores data.

For this repository, the split Vercel + Render setup is the recommended portfolio option because it demonstrates separate static frontend and API hosting. Do not deploy the Socket.IO backend as a Vercel static site. The backend should run on a persistent Node web service that supports WebSocket connections.

> MitraWell is an educational project, not a clinical service. Do not use real health data in demos. Remove or rotate seeded demo accounts before making a public deployment available to others.

## 1. How the deployed pieces connect

### One Render service

```text
Phone / browser
      | HTTPS REST and Socket.IO
      v
Render web service: Express + Socket.IO + frontend/dist
      |
      | MongoDB connection string over TLS
      v
MongoDB Atlas
```

### Vercel frontend plus Render backend

```text
Phone / browser
      | HTTPS page and static JS/CSS
      v
Vercel: Vite-built React frontend
      |                         \
      | HTTPS /api requests      \ Socket.IO over WSS
      +---------------------------> Render: Express + Socket.IO API
                                             |
                                             | MongoDB connection string over TLS
                                             v
                                        MongoDB Atlas
```

In split mode, `VITE_API_URL` tells both `frontend/src/api.js` and `frontend/src/socket.js` which Render origin to use. Set it to the backend origin only, such as `https://sakhicare-api.onrender.com`. Do not append `/api` or `/socket.io` to this variable. Vite embeds it during the build, so a change requires a new Vercel deployment.

## 2. Accounts, repository, and required settings

Before starting, have:

- A GitHub repository containing this project. The root `README.md` is the repository landing page; use [GITHUB_GUIDE.md](GITHUB_GUIDE.md) to push the local project.
- A MongoDB Atlas account and project.
- A Render account connected to the GitHub repository.
- A Vercel account connected to the same repository if using split hosting.
- Node.js 18+ and npm for local builds.

The backend reads `PORT`, `MONGODB_URI`, `JWT_SECRET`, and optional `GROQ_API_KEY` / `GROQ_MODEL`. Render supplies `PORT`; do not hard-code the public service port. `JWT_SECRET`, the database URI, and the Groq key stay on Render. The frontend reads only `VITE_API_URL`, which is a public URL and is compiled into the frontend; never put secrets in any `VITE_*` variable.

## 3. Create and configure MongoDB Atlas

### 3.1 Create a database deployment

1. Sign in to MongoDB Atlas and create an Atlas project for MitraWell.
2. Create a cluster/database deployment. A free development cluster is adequate for a student demo; choose the cloud and region closest to the Render region you plan to use.
3. Create a **database user** for the app. This is separate from your Atlas website login. Give it read/write access to the MitraWell database rather than Atlas project-owner privileges.
4. Keep the database username and password private. Use a unique password.

### 3.2 Allow Render to reach Atlas

Atlas only accepts connections from addresses on the project's IP Access List. Render services have outbound IP ranges that vary by region:

1. Create the Render backend service first (Section 4 or 5), even if its first boot cannot connect to Atlas.
2. In the Render service details, open **Connect** and its **Outbound** tab. Copy the current outbound CIDR ranges for that service/region.
3. In Atlas, open **Network Access / IP Access List**, choose **Add IP Address**, and add the Render outbound ranges. Add your current computer IP temporarily only if you need to connect from local development.
4. If the Render plan or environment does not expose a range you can use, check the provider's current networking options. A broad `0.0.0.0/0` rule allows connections from anywhere; avoid it where possible. If it is unavoidable for a short student demo, use a strong unique database password, minimal database-user permissions, no real health information, and remove the rule afterward.
5. If Render changes region or its egress ranges, update Atlas's list. Recheck the ranges from Render rather than copying a stale range from an old guide.

See [Render's outbound IP documentation](https://render.com/docs/outbound-ip-addresses) and [MongoDB Atlas IP Access List documentation](https://www.mongodb.com/docs/atlas/security/ip-access-list/).

### 3.3 Copy the Atlas application connection string

1. In Atlas, choose the cluster's **Connect** action and select the option for connecting an application/driver.
2. Copy the provided `mongodb+srv://...` connection string.
3. Replace the username and password placeholders with the database user's values. Percent-encode reserved characters in the username/password when they appear inside the URI.
4. Select a database name, for example `sakhicare`, while preserving any query options Atlas generated. The resulting format resembles:

```text
mongodb+srv://<db-user>:<encoded-password>@<cluster-host>/sakhicare?retryWrites=true&w=majority
```

Do not copy this example literally. Use the URI for your own cluster and never place it in Git, frontend source, a screenshot, or a public chat. MongoDB documents the required IP access list and [reserved URI characters](https://www.mongodb.com/docs/atlas/troubleshoot-connection/).

## 4. Deploy the complete app as one Render service

This option uses the root-level `render.yaml` Blueprint. Render builds both parts of the monorepo, then Express serves `frontend/dist`, `/api`, and Socket.IO from one HTTPS origin.

### 4.1 Create the Render service

1. Push the project to GitHub and confirm the default branch is `main`.
2. In Render, choose **New > Blueprint** (or the current dashboard option for creating a Blueprint) and connect the GitHub repository.
3. Select the repository and branch. Render reads the root `render.yaml`; keep the root directory at the repository root.
4. Confirm the Blueprint uses:

| Setting | Value |
| --- | --- |
| Service type | Web service |
| Runtime | Node |
| Root directory | repository root |
| Build command | `npm run deploy:build` |
| Start command | `npm start` |
| Health check path | `/api/health` |

`deploy:build` installs backend and frontend dependencies and runs the Vite production build. `npm start` launches `backend/index.js`; Render provides the `PORT` value. The service binds through Node's server listener and Express serves the compiled `frontend/dist` directory when present.

### 4.2 Add environment variables

The Blueprint defines `NODE_ENV=production`, generates a `JWT_SECRET`, and asks for `MONGODB_URI`. In the Render service's **Environment** page, verify these values:

| Variable | Value | Required? |
| --- | --- | --- |
| `NODE_ENV` | `production` | Blueprint sets it |
| `MONGODB_URI` | Your Atlas application URI | Yes for persistent deployment |
| `JWT_SECRET` | A unique long random secret | Yes; Blueprint can generate it |
| `GROQ_API_KEY` | Provider key | Optional; omit to use built-in educational responses |
| `GROQ_MODEL` | `openai/gpt-oss-20b` or `openai/gpt-oss-120b` | Optional; defaults to the 20B model |
| `PORT` | Supplied by Render | Do not set a hard-coded port |

Add secrets through the Render dashboard, not source files. When saving environment changes, choose the option that redeploys/rebuilds the service. See [Render environment variables documentation](https://render.com/docs/configure-environment-variables).

In production, the backend now waits up to 10 seconds for MongoDB and fails startup if it cannot connect. This prevents a cloud deployment from appearing healthy while silently writing to an ephemeral JSON file. Check Render logs, correct Atlas's allowlist or URI, and redeploy.

### 4.3 Deploy and verify

1. Start the Blueprint deploy and watch the build and runtime logs.
2. Wait for Render's health check to pass.
3. Open the service root URL; the MitraWell UI should load over HTTPS.
4. Open `<render-service-url>/api/health`. Expect `ok: true` and `dbMode: "mongodb"`.
5. Open `<render-service-url>/api/ai-status` to see whether the optional provider key is configured.
6. Sign in with a demo account, save a journal check-in, open a learning game, and run a movement timer.
7. Open the app in two browser sessions and verify a live chat message reaches both. Render supports WebSocket connections; both REST and Socket.IO use the same origin in this setup.
8. Inspect the browser console and Render logs for failed requests. Confirm Atlas shows the expected application data.

The test accounts/passwords are documented in the root README. They are public demo credentials: rotate/delete them or use a private demo database before enabling an unrestricted public showcase.

## 5. Deploy Vercel frontend + Render backend + Atlas

Use this layout when you want Vercel to serve the React frontend and Render to run the API. Create two deployments from the same GitHub repository.

### 5.1 Deploy the API backend to Render

1. In Render, choose **New > Web Service** and connect the GitHub repository.
2. Set the branch to `main` and set **Root Directory** to `backend`. Build and start commands run from that directory.
3. Use the Node runtime with these commands:

| Setting | Value |
| --- | --- |
| Root directory | `backend` |
| Build command | `npm install` |
| Start command | `npm start` |
| Health check path | `/api/health` |

4. Add `MONGODB_URI` and a strong `JWT_SECRET` under the Render service's Environment page. Add `GROQ_API_KEY` only if desired. `PORT` is supplied by Render.
5. Create/deploy the service. Copy its public HTTPS origin, for example `https://sakhicare-api.onrender.com`.
6. From the Render service details, copy its current **Connect > Outbound** IP ranges and add them to Atlas's IP Access List as described in Section 3.
7. Save/redeploy after the Atlas allowlist and `MONGODB_URI` are correct.
8. Check `https://<render-service>/api/health`; continue only when it reports `ok: true` and `dbMode: "mongodb"`.

Because the Render root directory is `backend`, it deploys the API and Socket.IO but not the Vite frontend. That is expected for this split layout.

### 5.2 Deploy the Vite frontend to Vercel

1. In Vercel, choose **Add New > Project** and import the same GitHub repository.
2. In the project configuration, set **Root Directory** to `frontend`. This limits the Vercel project to the frontend package, which is all the static site needs.
3. Select the Vite framework preset (or set the following build values explicitly):

| Setting | Value |
| --- | --- |
| Framework preset | Vite |
| Root directory | `frontend` |
| Install command | `npm install` (or Vercel's detected default) |
| Build command | `npm run build` |
| Output directory | `dist` |
| Node.js | 20 or a supported Node version compatible with the project |

4. Before deploying, add this Vercel environment variable in **Project Settings > Environment Variables**:

```text
VITE_API_URL=https://<your-render-backend>.onrender.com
```

Use the Render origin only: no trailing slash, `/api`, `/socket.io`, database URI, or secret. Apply it to **Production**. Add it to **Preview** only if preview deployments should use the same API/database; otherwise keep preview usage deliberate.

5. Save the variable, then deploy. If you added or changed the variable after a deployment, trigger a new deployment because Vite reads it at build time. See [Vercel's Vite guide](https://vercel.com/docs/frameworks/frontend/vite) and [environment variable guide](https://vercel.com/docs/environment-variables).
6. Open the Vercel deployment URL. Confirm the page loads, sign-in and an API-backed feature work, and Socket.IO messages connect to the Render backend.

### 5.3 Cross-origin and socket notes

The current Express app uses permissive `cors()` defaults, and Socket.IO is created without an explicit origin allowlist. This allows the split demo to connect, but it is not a hardened production policy. Before inviting real users, update the backend to allow only the Vercel production domain (and any intended preview domain) for both HTTP and Socket.IO, then redeploy. Do not assume Vercel's static hosting provides or secures the Render API.

Do not put `MONGODB_URI`, `JWT_SECRET`, or `GROQ_API_KEY` in Vercel. The browser bundle is public, and every variable exposed with a `VITE_` prefix is included in client-side code. Keep all private keys on Render.

## 6. Local pre-deployment checks

From a fresh clone, install dependencies, build the static frontend, then run tests. The build comes first because the backend integration suite checks that Express can serve the generated frontend.

```bash
npm install --prefix backend
npm install --prefix frontend
npm run build
npm test
```

For a local production-style run, set `backend/.env` using `backend/.env.example`, then run:

```bash
npm start
```

Open <http://localhost:5000> and check <http://localhost:5000/api/health>. For two-process hot reload, run `npm --prefix backend start` and `npm --prefix frontend run dev` in separate terminals, then open <http://localhost:5173>.

## 7. After deployment: end-to-end checklist

- **Web:** open the HTTPS site on desktop and phone; inspect portrait and landscape layouts.
- **API:** `GET /api/health` reports `ok: true`; `dbMode` is `mongodb` for the persistent deployment.
- **Auth:** demo login works; protected API actions fail when unauthenticated.
- **Database:** perform a harmless journal or demo action, check expected records in Atlas, and confirm they remain after a service redeploy.
- **AI:** `GET /api/ai-status` reports whether Groq is configured; without it the built-in educational engine should still respond.
- **Socket.IO:** use two sessions, send a room message, verify the other session receives it, and check WebSocket/network logs.
- **Clinic map:** use HTTPS, grant location only when prompted, and explain that the browser sends coordinates to OpenStreetMap query/map services.
- **Safety:** use fictional demo inputs; explain this is not medical advice, diagnosis, treatment, or a real clinic booking system.
- **Credentials:** remove/rotate seeded demo accounts before an unrestricted public demonstration.

## 8. Troubleshooting

| Symptom | Likely cause | What to check |
| --- | --- | --- |
| Render service fails startup before health check | Atlas URI or network access failed | Render logs; `MONGODB_URI`; Atlas database user; Atlas IP list includes current Render outbound ranges; redeploy. Production fails fast instead of switching to a temporary JSON file. |
| Atlas says IP is not allowed | Render egress range missing or stale | Render service **Connect > Outbound**; allow the current region's ranges in Atlas. |
| Atlas authentication failed | Wrong database user, password, or URI encoding | Confirm this is a database user, not Atlas website credentials; encode reserved URI characters in username/password. |
| Vercel page loads but API requests fail | Missing/wrong Vite API origin | `VITE_API_URL` is the Render origin with no `/api`; check browser Network tab and redeploy Vercel after variable edits. |
| API works but live chat is disconnected | Socket URL, WebSocket proxy, or origin issue | Check `frontend/src/socket.js`, HTTPS/WSS URL, Render logs, and whether the host supports WebSocket upgrades. |
| Vercel is calling localhost | Frontend built without production `VITE_API_URL` | Set it in Vercel Production environment and create a new deployment. The deployed browser cannot call your laptop's localhost. |
| Build says it cannot find `vite` | Wrong Vercel root or install settings | Root must be `frontend`; install dependencies there; build with `npm run build`; output `dist`. |
| Render reports no open port | Start command or `PORT` issue | Start command must be `npm start`; let Render set `PORT`; review deploy/runtime logs. |
| First Render request is slow | Service may be waking after inactivity on a low/free plan | Wait for it to start, then check `/api/health`; confirm plan behavior in the current Render dashboard. |
| AI provider is not used | Optional key is missing or invalid | Render Environment page and `/api/ai-status`; built-in responses remain available. |
| Mobile clinic location is unavailable | Page is not HTTPS or permission is blocked | Use the hosted HTTPS page, allow browser location, and click **Use my location**. |

## 9. Security and operational boundaries

- Keep `.env` private; commit only blank `.env.example` templates.
- Store `MONGODB_URI`, `JWT_SECRET`, and optional Groq credentials on Render, never in Vercel or frontend source.
- Use Atlas network allowlists and a least-privilege database user. Avoid a world-open IP range except as a temporary, deliberate demo workaround.
- This repository currently permits broad CORS and does not set a Socket.IO origin allowlist. Restrict both in code before production use.
- JSON fallback files and in-memory chat state are not durable cloud storage. Check the live `dbMode`; use Atlas for records that must survive deploys.
- Free or low-cost hosting plans can change, sleep, or have resource limits. Check current provider terms and plan settings before an interview or public demo.
- Nearby OpenStreetMap data is community maintained, and the public Overpass service has fair-use and availability limits. Treat it as a demonstration lookup, not a verified clinic directory.
- Remove or rotate known demo account passwords before exposing the app publicly. Do not input personal health data.

## 10. Official provider references

- [MongoDB Atlas: connect to a cluster](https://www.mongodb.com/docs/atlas/connect-to-database-deployment/)
- [MongoDB Atlas: IP access list](https://www.mongodb.com/docs/atlas/security/ip-access-list/)
- [MongoDB: troubleshoot connection strings and URI characters](https://www.mongodb.com/docs/atlas/troubleshoot-connection/)
- [Render: deploy a Node/Express service](https://render.com/docs/deploy-node-express-app)
- [Render: configure environment variables](https://render.com/docs/configure-environment-variables)
- [Render: outbound IP ranges](https://render.com/docs/outbound-ip-addresses)
- [Vercel: deploy a Vite frontend](https://vercel.com/docs/frameworks/frontend/vite)
- [Vercel: environment variables](https://vercel.com/docs/environment-variables)
