# SakhiCare - Wellness, in good company

SakhiCare is a responsive, full-stack wellness community for women and men, built as a final-year major project and interview-ready portfolio project. Its simple idea: connect privately with friends on the same wellness track, share openly in a mixed community lounge, or take a short guided movement break.

> **Scope:** SakhiCare is an educational demonstration. It is not a medical device, diagnosis service, treatment planner, or emergency service. Use sample information only.

<!-- Add a screenshot or a deployed demo URL here before publishing your repository. -->

## Project highlights

- **Responsive React app:** mobile portrait and landscape layouts, accessible touch targets, theme controls, motion preferences, and animated game feedback.
- **Simple home after sign-in:** a private one-tap check-in, an animated yoga illustration, and three clear paths. The main navigation is Home, Community, Move, and Nearby.
- **One community, two spaces:** one view for shared wellness thoughts and one for track-based friend requests/private chat plus the mixed Community Lounge.
- **Track-aware connection:** women can friend and privately chat with women; men can friend and privately chat with men. Women and men can talk together in the open Community Lounge. The backend enforces these rules.
- **Guided Move:** choose a two-minute illustrated yoga flow, desk reset, or low-impact exercise. Each has a timer, pause/reset controls, and a browser-local daily movement summary.
- **Nearby care search:** asks for location only after the visitor clicks, queries OpenStreetMap community listings for a 3/5/10 km radius, estimates straight-line distance, and links to directions. Results may be incomplete; they are not clinically verified.
- **Care Lab:** educational sample report explanations and supplement schedule conflict feedback.
- **Arogya educational assistant:** built-in topic responses and safety boundaries, with optional Groq integration configured server-side.
- **Community and roles:** member, facilitator, and admin workflows with server-side authentication and role checks.
- **Live communication:** Socket.IO room, group, presence, and friend-gated messaging flows.
- **Full-stack foundations:** React/Vite, Express REST API, MongoDB/Mongoose, local JSON fallback for development, JWT authentication, and 9 backend integration tests.

## Architecture

```text
React + Vite browser app
  | REST (JSON + Bearer token)      | Socket.IO (live events)
  +--------------------------> Express + Socket.IO server
                                 |             |
                          MongoDB/Mongoose   JSON demo fallback
```

The Express server can serve the compiled `frontend/dist` app and the `/api` endpoints from one origin. In development, Vite proxies API and Socket.IO traffic to the backend on port 5000.

## Quick start

### Requirements

- Node.js 18 or newer and npm.
- MongoDB is optional for local development. Without it, the backend uses `backend/data/db.json`; this fallback is useful for a demo but is not suitable as durable cloud storage.
- Optional: a Groq API key for provider-backed AI responses. The built-in educational response engine works without it. Configure `GROQ_API_KEY` in `backend/.env`; never expose it in Vite variables.

### Clone and install

```bash
git clone https://github.com/<your-username>/<your-repository>.git
cd <your-repository>
npm install --prefix backend
npm install --prefix frontend
```

Create `backend/.env` from `backend/.env.example` and set at least a strong `JWT_SECRET`. Set `MONGODB_URI` if you want MongoDB persistence. Keep `.env` files private; never commit real credentials.

For Atlas connection instructions, including the database user, IP allowlist, exact URI placement, and `/api/health` verification, follow [the MongoDB connection section in SETUP_GUIDE.md](SETUP_GUIDE.md#connect-this-app-to-mongodb-atlas).

### Run development mode

Start two terminals from the repository root:

```bash
# Terminal 1: Express API and Socket.IO on port 5000
npm --prefix backend start

# Terminal 2: Vite app on port 5173
npm --prefix frontend run dev
```

Open <http://localhost:5173>. For the production-style single-server run:

```bash
npm run build
npm start
```

Then open <http://localhost:5000>.

## Demo accounts

Seeded local demonstration accounts use password `SakhiDemo@123`:

| Role | Email |
| --- | --- |
| Member | `priya@sakhicare.org` |
| Member | `arjun@sakhicare.org` |
| Member | `rohan@sakhicare.org` |
| Facilitator | `kavita@sakhicare.org` |
| Admin | `admin@sakhicare.org` |

These credentials are public in the source. Change or remove demo accounts and rotate secrets before exposing a deployment to the public.

## Verify the project

```bash
npm run build
npm test
```

Build first so the static frontend hosting integration test can exercise `frontend/dist`. `npm test` runs the Node integration suite for bootstrap data, authentication, AI boundaries, protected routes, role checks, scoring, API docs, and static frontend hosting.

## Documentation

- [Setup guide](SETUP_GUIDE.md) - clone, configure, run, verify, and prepare the project.
- [GitHub publishing guide](GITHUB_GUIDE.md) - initialize Git, protect secrets, commit, and push to GitHub.
- [Deployment guide](DEPLOYMENT_GUIDE.md) - deploy the single-service app to Render, use a split Vercel/Render deployment, or run on a VPS.
- [Interview guide](INTERVIEW_GUIDE.md) - project pitch, architecture, demo plan, resume bullets, and answer patterns.
- [Interview question bank](INTERVIEW_QUESTION_BANK.md) - 28 project-specific technical, product, security, deployment, and behavioral questions with answer outlines.
- [Technical walkthrough](PROJECT_TECHNICAL_GUIDE.md) - screen map, API reference, auth, AI, persistence, Socket.IO, clinic search, and mobile behavior.
- The Markdown guides above are the current source of truth for setup, deployment, technical details, and interview preparation.

## Current limitations to explain honestly

- Movement summaries and some preferences are stored in the current browser, not synced to a user account.
- Nearby search asks permission on HTTPS, sends coordinates to the SakhiCare API, then queries community-maintained OpenStreetMap data; shared public Overpass availability is not guaranteed.
- Appointment requests are app demonstrations and do not book appointments with an external clinic.
- The AI safety behavior is a software boundary, not clinical validation. Groq is optional and configured only on the server.
- Some real-time chat history is in memory and does not survive a server restart.
- For public production use, tighten CORS/origin rules, validate request bodies, use persistent managed storage, remove demo credentials, and add operational monitoring.

## License

MIT. See [LICENSE](LICENSE).
