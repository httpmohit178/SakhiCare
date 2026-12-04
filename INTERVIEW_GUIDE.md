# SakhiCare: Final-Year Project & Interview Guide

## 1. Project in one minute

**SakhiCare** is a full-stack community wellness and health-literacy platform built with MongoDB, Express, React, and Node.js. It brings preventive-care learning, a multilingual educational assistant, guided breathing and movement, a private wellness journal, community support, clinic preparation, and real-time chat into one experience. The project demonstrates a React single-page application, REST API design, persistence, authentication and role checks, Socket.IO events, responsive interaction design, and an optional external AI integration.

The aim is to help people prepare for conversations with health professionals and build everyday wellness habits. It is an educational demo, not a clinical system; the assistant is designed not to diagnose or prescribe.

## 2. Elevator pitch

> “I built SakhiCare, a full-stack wellness and health-literacy platform using React, Express, Node.js, MongoDB, and Socket.IO. Users can explore preventive-care guides, use a multilingual educational assistant, track a private mood and energy journal, follow short yoga, mobility, and low-impact exercise sessions, play learning games, prepare for clinic visits, and communicate in moderated real-time rooms. I focused on making the experience approachable while demonstrating practical full-stack patterns such as REST APIs, signed authentication tokens, role-based route checks, persistence, and WebSocket events.”

## 3. Problem, users, and scope

Health information can be hard to navigate, and people may need help turning a concern into a useful question for a clinician. SakhiCare groups learning, preparation, personal reflection, and peer support in one app.

- **Members** explore guides, journal check-ins, use movement and breathing activities, join allowed circles, play educational games, and prepare appointment requests.
- **Facilitators** can respond to designated community questions and publish learning polls.
- **Admins** can manage clinic listings and moderation workflows.
- The women/men audience profile changes relevant content and controls access to specific chat rooms. Server checks use the authenticated profile rather than trusting a UI selection.

Do not claim that the product is validated by doctors or suitable for clinical decisions unless that validation is actually completed.

## 4. Technology map

| Layer | Technology | What it does here |
| --- | --- | --- |
| Client | React 18 | Renders the dashboard and feature views; local state handles selections, timers, dialogs, and optimistic UI updates. |
| Build and development | Vite 5 | Runs the frontend development server, proxies API/socket requests locally, and builds static assets into `frontend/dist`. |
| Styling and icons | Custom CSS, CSS variables, Lucide React | Shared theme, responsive layouts, dark/light mode, and consistent interface icons. |
| HTTP API | Node.js and Express | Validates incoming requests, applies middleware, exposes `/api` endpoints, and serves the built frontend in single-service mode. |
| Live communication | Socket.IO | Maintains chat connections, broadcasts messages, presence, poll and feed updates, and supports signaling events. |
| Data | MongoDB and Mongoose | Stores users and feature data through schemas and repository methods. |
| Local/demo persistence | JSON repository fallback | Lets the backend run when MongoDB is unavailable; it is not a substitute for durable production database hosting. |
| Authentication | Node crypto, scrypt, HMAC-SHA256 JWT | Hashes passwords with per-user salts and signs/validates bearer tokens used by HTTP and socket connections. |
| Optional AI | Groq Chat Completions API plus built-in rules/educational engine | Adds generated educational responses when configured; safety boundary checks run before provider inference. The key remains server-side. |
| Browser features | Web Speech API and localStorage | Reads text aloud where supported, remembers presentation preferences, and keeps the movement-session daily summary on that browser. |
| Nearby clinic search | Browser Geolocation API + SakhiCare API proxy + OpenStreetMap Overpass | Requests location after an explicit click, calls `POST /api/nearby-clinics`, searches mapped providers within 3/5/10 km, computes Haversine distances, and links to directions. |

## 5. Architecture and request flow

```text
React view
   ├─ apiRequest() + bearer token ──> Express middleware ──> route handler
   │                                                          └─ repository ──> MongoDB / JSON fallback
   └─ Socket.IO client + token ─────> Socket.IO auth ──> room policy ──> event broadcast

Express also serves frontend/dist when a production build is present.
```

### Example: signing in

1. The login form sends email and password to the auth endpoint.
2. The server finds the user and verifies the password against the stored salted scrypt hash using a constant-time comparison.
3. The server signs a JWT containing the user's identity and role/profile claims.
4. The client stores the token and attaches it as a Bearer token to API requests.
5. The socket client presents the same token in its handshake; the server verifies it and uses the resulting user profile for room authorization.

### Example: posting a live room message

1. The client connects to Socket.IO and requests a room.
2. The backend checks the authenticated profile against that room's policy.
3. On an allowed join, the server adds the socket to the room and sends history/presence.
4. A submitted message is validated and stored by the chat repository/store, then the server emits `chat:message` to the room.
5. Each connected client updates its message list when the event arrives.

### Example: journal check-in

1. The wellness form sends mood, energy, and an optional note to `POST /api/journal`.
2. Express reads the bearer identity when available and delegates to the repository.
3. The repository saves the entry and updates the user's score state.
4. The response returns the updated journal and points, which React uses to refresh the screen.

### Example: guided movement

The Move page offers yoga, a desk reset, and low-impact exercise as focused two-minute sessions. Each session has four 30-second cues, pause and reset controls. Yoga uses an animated SVG guide with cues that vary for the women's and men's tracks. Completed sessions update a date-keyed localStorage summary on that browser; this is not a server-synced fitness record.

## 6. Key features to demonstrate

1. **Start at Home:** show the private daily check-in, animated home illustration, and shortcuts to the Community and Move sections.
2. **Friend request and private chat:** sign in as Arjun, send a friend request to Rohan, accept from the second session, and exchange a private Socket.IO message. Explain that cross-track requests are blocked by the API.
3. **Shared Lounge:** open the Community Lounge and explain that women and men can share wellness ideas there. Compare this with the private track rooms.
4. **Yoga for both tracks:** start the illustrated flow and show the animated pose guide, step timer, and track-specific cues.
5. **Arogya AI:** try a safe education prompt; explain the built-in fallback, optional Groq integration, and pre-inference safety rules.
6. **Learning Arcade:** myth/fact quiz, nutrition plate, memory match, and daily learning challenge.
7. **Care Lab:** load a sample report and explain the range-warning UI; then add a sample supplement schedule and show timing-conflict feedback. Explain that the report examples are educational and not a diagnosis.
8. **Nearby care:** choose a 3/5/10 km radius, click “Use my location,” review the permission/privacy copy, inspect the map and distance-sorted OpenStreetMap listings, then open directions. Results use community map data and are not verified referrals.
9. **Accessibility and presentation:** resize to mobile portrait and landscape, switch theme, use language selection and text-to-speech where supported, and honor reduced-motion settings.

Use sample data only. Do not enter real personal health information during an interview.

## 7. Suggested five-minute demo

- **0:00–0:30:** State the problem, intended users, and the platform's educational scope.
- **0:30–1:10:** Show the overview and explain the React/Vite client plus Express API.
- **1:10–2:00:** Run a movement routine and save one mood/energy journal check-in. Explain which values are browser-local and which go to the backend.
- **2:00–2:40:** Ask the educational assistant a general question and describe the safety boundary and optional provider integration.
- **2:40–3:30:** Open two sessions and send a Socket.IO message; show a room access denial for a disallowed profile.
- **3:30–4:10:** Show one role-specific admin/facilitator workflow and a learning game.
- **4:10–5:00:** Sketch the architecture and discuss one concrete next step: persistent movement history, tighter origin policies, and improved deployment observability.

## 8. Resume bullets

Choose bullets that match the work you can explain and demonstrate:

- Built **SakhiCare**, a responsive MERN wellness platform with preventive-care learning, clinic preparation, personal journal check-ins, guided yoga/exercise routines, and educational games.
- Implemented a modular React/Vite client and Express API with MongoDB/Mongoose persistence, repository methods, and a JSON fallback for local demonstration.
- Added Socket.IO room messaging and presence events with server-side room access policies tied to verified bearer-token identity.
- Implemented password hashing with salted scrypt, signed JWT authentication, role-gated endpoints, security middleware, and pre-inference safety checks for an optional multilingual AI assistant.
- Designed interactive guided wellness sessions with timed steps, pause/skip controls, responsive UI states, and a local daily progress summary.

Do not add performance numbers, user counts, clinical outcomes, or claims of medical validation unless measured and documented.

## 9. Common interview questions

### Why did you choose the MERN stack?
React supports reusable interactive views, Node/Express provides a straightforward API layer, and MongoDB/Mongoose fit the document-shaped content such as posts, guides, and journal entries. The stack also allowed one JavaScript language across the client and server.

### Why use Socket.IO in addition to REST?
REST is appropriate for request/response operations such as loading bootstrap data, saving a journal entry, or creating an appointment request. Socket.IO is useful when several connected clients need immediate updates, such as room messages, presence, and live feed changes.

### Where is authorization enforced?
The client controls what it displays, but sensitive permissions belong on the server. Express middleware validates bearer tokens and roles for protected routes. Socket.IO validates the handshake token and applies shared room access rules before joining or sending into gated rooms.

### How are passwords handled?
The backend stores a salted scrypt hash rather than a plaintext password. During login, it derives a candidate hash and compares it using a constant-time comparison. The server then issues a signed token for later authenticated requests. Production deployments must provide a strong secret and protect it as a host secret.

### What does the AI safety layer do?
The server checks requests for emergency patterns and diagnosis/prescription requests before optional model inference, and returns bounded educational responses or a referral message for those cases. This is a software guardrail and not a substitute for professional clinical review or an emergency service.

### What happens when MongoDB is unavailable?
The database initializer can select a JSON-backed repository so local demos can still start. This behavior improves development convenience but may hide a cloud database configuration issue. The deployment guide therefore asks presenters to inspect `/api/health` and confirm MongoDB mode before relying on persistence.

### What data is saved where?
Backend repository methods persist accounts and server-backed features such as journal entries, points, posts, appointments, and other content. Theme/preferences and the movement daily summary are stored in browser localStorage. Some Socket.IO chat store behavior is in-memory; check the implementation before describing chat history as durable across server restarts.

### How would you scale real-time delivery?
For multiple backend instances, add a Socket.IO adapter backed by a shared message bus such as Redis, use sticky sessions where required by the transport setup, and move transient/in-memory histories to durable storage. Add pagination and indexes for growing feeds, and monitor connection counts and event latency.

### What would you improve next?
Persist movement sessions per authenticated user, add stronger request schemas and rate limits for sensitive routes, restrict CORS and socket origins, add deployment monitoring/backups, improve accessibility audits, and evaluate the AI guardrails with a maintained safety test set and clinical reviewers.

## 10. Honest current limitations

- The movement session summary is local to one browser and is not connected to a user account.
- Nearby provider results come from OpenStreetMap and may be incomplete, stale, or missing contact/opening-hour details. Distance is a straight-line estimate, not road travel distance. The public Overpass endpoint is suitable for a small demonstration, not guaranteed high-volume production traffic.
- The JSON fallback is not durable cloud storage and should not be treated as production persistence.
- Some live chat state is managed in memory, so restart durability depends on the specific flow/repository.
- Groq is optional; availability and answer quality depend on its configuration and service.
- The AI and wellness content are educational examples. They are not diagnoses, treatment plans, or proof of clinical safety.
- The deployment currently uses broad CORS defaults; restrict allowed origins before a public production launch.

## 11. Source map

- `frontend/src/App.jsx` — app state, navigation, theme, and feature composition.
- `frontend/src/components/CommunityHubView.jsx` — two focused community spaces for shared posts and live chats.
- `frontend/src/components/SimpleMoveView.jsx` — timed guided yoga with an animated pose illustration.
- `frontend/src/components/WellnessStudioView.jsx` — extended wellness toolkit retained for future expansion.
- `frontend/src/components/BioMedLabView.jsx` — sample lab literacy and medicine/supplement schedule UI.
- `frontend/src/components/SimpleHomeView.jsx` — clean community-first home.
- `frontend/src/api.js` and `frontend/src/socket.js` — browser API and socket clients.
- `backend/index.js` — Express app, Socket.IO server, middleware, and static frontend hosting.
- `backend/routes/api.js` — REST endpoints and role checks.
- `backend/middleware/auth.js` and `backend/middleware/security.js` — token verification and HTTP security controls.
- `backend/config/db.js` — MongoDB/JSON repository implementations and initialization.
- `backend/services/aiEngine.js` — educational AI response flow and safety checks.
- `backend/services/chatRooms.js` — room policies and chat helpers.
- `backend/tests/api.test.js` — Node integration tests.

For the complete component-by-component and API-by-API reference, see `PROJECT_TECHNICAL_GUIDE.md`. For setup and live hosting instructions, see `SETUP_GUIDE.md` and `DEPLOYMENT_GUIDE.md`.
