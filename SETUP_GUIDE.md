# MitraWell Setup Guide

This is the hands-on path from a GitHub clone to a local run, a checked build, and a cloud deployment. For exact host settings and troubleshooting, continue to [DEPLOYMENT_GUIDE.md](DEPLOYMENT_GUIDE.md). For pushing a workspace to GitHub, see [GITHUB_GUIDE.md](GITHUB_GUIDE.md).

## 1. What you need

- Node.js 18+ and npm.
- Git, if cloning from GitHub.
- MongoDB Community Server or MongoDB Atlas for persistent database mode. MongoDB is optional for a local demonstration because the backend can use a JSON file fallback.
- Optional Groq API key for provider-backed assistant responses. The built-in educational engine works without it. Keep the key on the backend only.

## 2. Get the source

Clone the repository you published to GitHub:

```bash
git clone https://github.com/<your-username>/<your-repository>.git
cd <your-repository>
```

Or open the project directory you already have. Install frontend and backend dependencies from the project root:

```bash
npm install --prefix backend
npm install --prefix frontend
```

## 3. Configure the backend

Create a private backend environment file from the example. On Windows PowerShell, run this from the repository root:

```powershell
Copy-Item backend/.env.example backend/.env
notepad backend/.env
```

Set local values in the file:

```env
PORT=5000
MONGODB_URI=mongodb://127.0.0.1:27017/sakhicare
JWT_SECRET=replace-with-a-long-random-secret
GROQ_API_KEY=
GROQ_MODEL=openai/gpt-oss-20b
```

For live AI answers, create an API key in the [Groq developer console](https://console.groq.com/keys) and paste it after `GROQ_API_KEY=` in `backend/.env`. Restart the backend after saving. You can leave the key blank and use the offline topic engine, or set `GROQ_MODEL=openai/gpt-oss-120b` to select the larger supported model. Never name this variable `VITE_GROQ_API_KEY`: Vite variables are visible to every browser user.

During local development, if MongoDB is unavailable, the app can select the JSON fallback at `backend/data/db.json`. That allows a demo but is not durable cloud persistence. In production (`NODE_ENV=production`), a configured MongoDB connection failure now stops startup instead of silently using the fallback. Check `/api/health` and confirm `dbMode` before relying on saved records. For a lasting deployment, connect MongoDB Atlas.

### Connect this app to MongoDB Atlas

1. In Atlas, create a project, a database deployment, and a **database user**. Give that database user read/write access to the MitraWell database; an Atlas website login is not a database user.
2. In Atlas **Network Access / IP Access List**, add the IP address of the computer running the backend. For a cloud Render backend, add the current outbound CIDR ranges shown in Render under **Service > Connect > Outbound**. Atlas rejects connections from unlisted IPs.
3. In Atlas, open the deployment's **Connect** dialog and copy the application/driver URI, which begins with `mongodb+srv://`.
4. Replace the URI's username and password placeholders with the database user's credentials and set the database path to `sakhicare`. Percent-encode reserved characters in credentials when they appear inside a URI. Keep Atlas's query options. It will look similar to:

   ```text
   mongodb+srv://<db-user>:<encoded-password>@<cluster-host>/sakhicare?retryWrites=true&w=majority
   ```

5. Put that complete URI in `MONGODB_URI` in `backend/.env`. Do not put it in the frontend or commit it to Git.
6. Stop and restart the backend so it reads the environment file. Check the health response:

   ```powershell
   Invoke-RestMethod http://localhost:5000/api/health | ConvertTo-Json -Depth 4
   ```

   The response should show `ok: true` and `dbMode: "mongodb"`. If it shows `json-fallback`, the app could not connect to Atlas and is using the local demo file instead. Read the backend terminal for the connection error before continuing.

   For a local MongoDB Community Server, start the MongoDB service and use `mongodb://127.0.0.1:27017/sakhicare` as `MONGODB_URI`. If your local MongoDB runs on a different host or port, use that address instead.

For a detailed cloud setup, including Render's Atlas allowlist and Vercel's frontend environment variable, continue to [DEPLOYMENT_GUIDE.md](DEPLOYMENT_GUIDE.md). Atlas requires both a valid database user and an allowed source IP; having only the connection URI is not enough.

Keep `backend/.env` private. It is ignored by Git. Never put a Groq key, database URI, or JWT secret in a frontend file, README, screenshot, or public issue. Groq uses its OpenAI-compatible Chat Completions API; Express calls Groq so the browser never receives the key. The default model is `openai/gpt-oss-20b`; `openai/gpt-oss-120b` is selectable in Arogya settings.

## 4. Run in development mode

Open two terminals in the repository root.

Terminal 1 - backend API and Socket.IO:

```bash
npm --prefix backend start
```

Terminal 2 - frontend with Vite hot reload:

```bash
npm --prefix frontend run dev
```

Open <http://localhost:5173>. Vite proxies `/api` and `/socket.io` requests to the backend at port 5000. The API health endpoint is <http://localhost:5000/api/health>.

## 5. Check the app

Run the automated backend integration suite and create a production frontend build:

```bash
npm run build
npm test
```

Build first so the static frontend hosting integration test can exercise `frontend/dist`. Start the production-style single service after verification:

```bash
npm start
```

Open <http://localhost:5000>. Express serves both the API and the built React app from `frontend/dist`.

### Local demonstration accounts

| Role | Email | Password |
| --- | --- | --- |
| Member | `priya@sakhicare.org` | `SakhiDemo@123` |
| Member | `arjun@sakhicare.org` | `SakhiDemo@123` |
| Member | `rohan@sakhicare.org` | `SakhiDemo@123` |
| Facilitator | `kavita@sakhicare.org` | `SakhiDemo@123` |
| Admin | `admin@sakhicare.org` | `SakhiDemo@123` |

The seed accounts are for a local demonstration. Do not leave public demo accounts with known passwords on a public deployment.

## 6. Preview on a phone

For responsive layout review, connect the phone and development computer to the same trusted Wi-Fi. Start both development processes, find the computer's private IPv4 address (`ipconfig` on Windows), then open `http://<computer-ip>:5173` on the phone. For example: `http://192.168.1.25:5173`. Allow Vite through the firewall only on a trusted private network if prompted.

This lets you inspect portrait and landscape layouts. Browser location APIs generally require HTTPS outside localhost, so use the HTTPS deployment URL to try nearby search on a phone. The visitor's location is requested only after clicking **Use my location**. Coordinates are sent to the MitraWell API to query OpenStreetMap and are not saved by MitraWell. Public community map data can be incomplete or temporarily unavailable.

## 7. Deploy from GitHub

The simplest demonstration deployment is one Render web service plus MongoDB Atlas:

1. Push the project to GitHub using [GITHUB_GUIDE.md](GITHUB_GUIDE.md).
2. Create a MongoDB Atlas database and a database user. Copy the connection string; encode reserved password characters.
3. In Render, create a Blueprint from the GitHub repository so it reads `render.yaml`, or create a Node web service with the repository root as its root directory.
4. Use `npm run deploy:build` as the build command and `npm start` as the start command. Configure `/api/health` as the health check.
5. Add `MONGODB_URI` and a unique `JWT_SECRET` as host environment variables. Add `GROQ_API_KEY` only if provider-backed AI is desired. Never add secrets to GitHub.
6. Deploy, open the public HTTPS service URL, and verify `/api/health` reports `ok: true` and `dbMode: "mongodb"`.
7. Test sign-in, a journal entry, one game, a wellness timer, one admin/facilitator workflow, and a two-browser live chat session.

Full host steps and alternatives are in [DEPLOYMENT_GUIDE.md](DEPLOYMENT_GUIDE.md). A deployment is not ready to present until it is on HTTPS, reports the intended MongoDB mode, and has no production secrets in the repository.

## 8. Common problems

| Symptom | What to check |
| --- | --- |
| `npm` is not recognized | Install Node.js 18+ and reopen the terminal. |
| Vite opens but shows no app data | Confirm backend runs at port 5000 and `/api/health` responds. |
| Port 5000 is busy | Set another `PORT` in `backend/.env` and update `frontend/vite.config.js` proxy target for development. |
| `dbMode` is `json-fallback` | Check Atlas URI, username/password encoding, network access, and backend logs. |
| Socket.IO stays disconnected | Ensure the browser uses the right API origin and the hosting proxy supports WebSocket upgrades. |
| Location permission is missing | Use HTTPS (or localhost), allow location in browser settings, then click **Use my location**. |
| Cloud AI is unavailable | Check `GROQ_API_KEY` in the backend host settings and `/api/ai-status`; built-in responses remain available. |

## 9. Before a portfolio presentation

- Run `npm test` and `npm run build` from the repository root.
- Check the deployed `/api/health` and confirm database mode.
- Rotate/remove public demo credentials and use a strong deployment JWT secret.
- Use fictional health data only. Describe the assistant and Care Lab as educational demonstrations.
- Explain honestly which values are browser-local, which use the backend, and which use public OpenStreetMap services.
- Prepare a five-minute demo and review the [interview guide](INTERVIEW_GUIDE.md) and [technical walkthrough](PROJECT_TECHNICAL_GUIDE.md).
