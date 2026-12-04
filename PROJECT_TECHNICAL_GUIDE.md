# SakhiCare Technical Walkthrough

This is the implementation map for the repository: which source area owns each feature, how a screen calls the backend, what each API does, how authentication and real-time delivery work, and what data stays in the browser. It complements the shorter [Interview Guide](INTERVIEW_GUIDE.md) and [Deployment Guide](DEPLOYMENT_GUIDE.md).

## 1. Start at the application entry points

| File | Responsibility |
| --- | --- |
| `frontend/index.html` | Browser document, responsive viewport declaration, title, and font preconnect/import. |
| `frontend/src/main.jsx` | Mounts React `App` under `React.StrictMode` and imports the global stylesheet. |
| `frontend/src/App.jsx` | Application shell, tab routing, global bootstrap data, socket event listeners, theme/language state, authentication, command palette, dialogs, and toasts. This is a lightweight in-app tab switcher rather than a URL router. |
| `frontend/src/index.css` | Theme variables, common components, responsive breakpoints, motion, and reduced-motion handling. |
| `frontend/src/api.js` | Adds the stored Bearer token to JSON requests, applies `VITE_API_URL`, parses responses, and throws useful errors. |
| `frontend/src/socket.js` | Creates the shared Socket.IO client, supplies the current token, and updates socket auth after login/logout. |
| `backend/index.js` | Builds Express and Socket.IO on one HTTP server, verifies socket JWTs, binds event handlers, applies middleware, mounts routes, and serves `frontend/dist` if it exists. |
| `backend/routes/api.js` | Express route handlers, validation, optional/required authentication, role checks, and repository calls. |
| `backend/config/db.js` | Implements Mongo and JSON repositories behind a shared async method interface, initializes MongoDB, seeds initial content, uses JSON fallback for local development, and fails fast on a production database connection error. |

At runtime, the frontend first calls `GET /api/bootstrap`. The returned object populates the top-level `state` in `App.jsx`: user, circles, posts, events, clinics, stories, polls, journal entries, appointments, guides, games, score state, questions, AI status, chat-room policies, and database mode. Feature components receive only the values and state-update callbacks they need.

## 2. Screen and component map

| Screen/component | What it does | Main data path |
| --- | --- | --- |
| `SimpleHomeView.jsx` | Focused home with a one-tap private check-in, animated yoga illustration, and three quick actions. | Check-in posts to `POST /api/journal`; community shortcuts open a selected view inside `CommunityHubView`. |
| `CommunityHubView.jsx` | Two simple community spaces: shared thought boards and live conversation/friend chat. | Uses existing circles/feed APIs for shared posts and Messenger REST/Socket.IO flows for track-filtered friends and the mixed Lounge. |
| `SimpleMoveView.jsx` | Three focused two-minute sessions: track-aware illustrated yoga, a desk reset, and low-impact exercise. | Routine, pose, and timer state are in React; daily movement minutes are saved in browser `localStorage`. |
| `AiExplainerView.jsx` | Multilingual educational chat, prompt chips, voice input/output where browser APIs support it, reading-size option, Groq model choice, and safety explanation. | `POST /api/ai-explain`; AI status comes from bootstrap/`GET /api/ai-status`. |
| `HealthGuidesView.jsx` | Health guide, cycle, maternal milestone, and screening content. | Guide collections from bootstrap. |
| `BioMedLabView.jsx` | Sample report translator, medication/supplement schedule, timing-conflict notices, and browser notification preview. | `POST /api/analyze-report`, `GET/POST /api/meds`, `POST /api/meds/:medId/toggle`, `DELETE /api/meds/:medId`. |
| `WellnessStudioView.jsx` | Extended wellness toolkit retained as an advanced view and source for the animated yoga illustration. | The primary Move section uses the simpler `SimpleMoveView`; the advanced toolkit remains available to developers for future additions. |
| `GamesView.jsx` | Myth/fact quiz, nutrition plate builder, memory match, and spin-and-learn. | Game data from bootstrap; score updates use `POST /api/games/score`. |
| `CirclesView.jsx` | Community circles, member posts, reactions/replies, events, polls, friend relationships. | Bootstrap plus REST mutations; updates arrive via Socket.IO for supported feed/poll/friend events. |
| `MessengerView.jsx` | Same-track friend requests, accepted-friend DMs, friend groups, presence, shared community/private track rooms, and WebRTC signaling. | `/api/chat/peers` returns same-track peers only; Socket.IO verifies same-track friendship before DM join/send. |
| `SupportView.jsx` | Browser-geolocation clinic discovery, sample clinic booking, pre-clinic question card, anonymous facilitator Q&A, facilitator inbox. | Nearby lookup is client-to-OpenStreetMap after a click; sample clinic booking and Q&A use Express APIs. |
| `InsightsAdminView.jsx` | Metrics, API documentation display, clinic management, and poll creation. | `GET /api/analytics`, `GET /api/docs`, admin clinic and facilitator/admin poll APIs. |
| `AuthModal.jsx` | Login/registration form and token handoff. | `POST /api/auth/login` or `/api/auth/register`. |
| `UserAvatar.jsx` | Shared initials/profile/AI avatar presentation. | Component props; no backend call. |

## 3. How an HTTP request travels

1. A component calls `apiRequest(path, options)` in `frontend/src/api.js`.
2. The helper reads `sakhi_auth_token` from localStorage. If present, it adds `Authorization: Bearer <token>` and JSON content type.
3. In local Vite development, `/api` is proxied to port 5000. In split deployment, `VITE_API_URL` selects the API origin. In single-service production, an empty base URL keeps the request same-origin.
4. `backend/index.js` applies security headers, CORS, the JSON body parser, and a per-IP in-memory API limiter (240 requests/minute in this project).
5. `createApiRouter` applies `optionalAuth` to all `/api` routes. Individual handlers call `requireAuth`/`requireRole` where required, validate fields, and call repository methods.
6. The repository uses Mongoose when MongoDB connects; otherwise startup can select the JSON repository.
7. The route returns JSON. `apiRequest` parses it, throws an `Error` for non-2xx status, and the component updates its state or presents a toast.

`optionalAuth` means the token is attached to `req.user` when valid, but it does not by itself protect an endpoint. The route-specific middleware determines whether sign-in or a particular role is mandatory. Review each handler before adding sensitive data to an endpoint.

## 4. API reference

All endpoints are mounted under `/api`. “Optional identity” means the global middleware reads a token when present, but the route does not require one. The actual handler and repository behavior determine how anonymous requests are scoped.

### Startup, auth, assistant, and lab tools

| Method and path | Access | Purpose / typical request and response |
| --- | --- | --- |
| `GET /health` | Public | Returns `ok`, `dbMode`, and supported language identifiers. Use it to confirm Mongo versus JSON fallback. |
| `GET /bootstrap` | Optional identity | Loads the startup payload for the current user/profile, including feature seed content, score, AI status, and room policies. |
| `POST /auth/register` | Public | Body: name, email, password, gender, optional role/language. Validates basic fields, hashes password, creates user, returns safe user plus token. A public registration cannot create admin role. |
| `POST /auth/login` | Public | Body: email/password and optional selected gender. Verifies salted hash and returns user plus signed token. |
| `GET /auth/me` | Required identity | Resolves current user from the valid token. |
| `GET /ai-status` | Public | Returns configured AI name, supported models/languages, and environment-key readiness. |
| `POST /ai-explain` | Optional identity | Body: question, language, model, optional user profile context. Applies deterministic emergency and non-diagnosis boundaries before the optional Groq request or built-in topic engine. |
| `POST /nearby-clinics` | Optional identity | Body contains latitude, longitude, and radius. Validates coordinates/radius, proxies a bounded OpenStreetMap Overpass query, and returns mapped healthcare listings. |
| `POST /analyze-report` | Optional identity | Body: report text/values and optional profile. Runs the local sample lab-value analyzer and returns explanatory flags; it does not call a clinician or diagnose. |

### Medication schedule

| Method and path | Access | Purpose |
| --- | --- | --- |
| `GET /meds` | Optional identity | Returns schedule rows and detected timing conflicts for the current/default profile. |
| `POST /meds` | Optional identity | Adds a named medicine/supplement with category, time, and note; returns updated schedule/conflicts. |
| `POST /meds/:medId/toggle` | Optional identity | Toggles today's taken state and returns schedule/conflicts/score. |
| `DELETE /meds/:medId` | Optional identity | Deletes the requested schedule item and returns the refreshed schedule. |

### Friends, groups, and chat

| Method and path | Access | Purpose |
| --- | --- | --- |
| `GET /friends` | Required identity | Loads friend requests and accepted relationship state. |
| `POST /friends/request` | Required identity | Sends a request to `toUserId`; emits a friend-update socket event to the affected users. |
| `POST /friends/:requestId/respond` | Required identity | Body action: accept, decline, cancel, or unfriend; notifies the two users. |
| `GET /groups` | Optional identity | Lists custom groups. |
| `POST /groups` | Required identity | Creates a group with a validated audience and membership list. |
| `POST /groups/:groupId/join` | Required identity | Joins when the audience policy allows it. |
| `POST /groups/:groupId/messages` | Required identity | Adds a group message over HTTP and emits the corresponding room event. |
| `GET /chat/peers` | Optional identity | Lists peers with online and relationship state. |
| `GET /chat/rooms/:roomId` | Policy checked | Reads room metadata/history only if the current identity may access the room. |
| `POST /chat/rooms/:roomId` | Signed-in and policy checked | Sends a message to a permitted room and emits `chat:message`. |
| `GET /chat/dm/:peerId` | Required identity + accepted friend | Loads direct-message history. |
| `POST /chat/dm/:peerId` | Required identity + accepted friend | Sends a direct message and notifies the two user rooms. |

### Community, clinics, Q&A, and scores

| Method and path | Access | Purpose |
| --- | --- | --- |
| `GET /clinics?q=&free=&open24x7=` | Optional identity | Searches stored SakhiCare clinic records; it is separate from the client-side OpenStreetMap nearby lookup. |
| `POST /clinics` | Admin | Creates a clinic directory entry and emits `clinic:added`. |
| `POST /circles/:circleId/toggle` | Required identity | Joins/leaves a community circle. |
| `POST /posts` | Required identity | Creates a circle post and emits `feed:post`. |
| `DELETE /posts/:postId` | Required identity; owner/admin rules in repository | Deletes a post and emits `feed:delete`. |
| `POST /posts/:postId/react` | Optional identity | Applies one of the accepted reaction types and emits `feed:react`. |
| `POST /posts/:postId/reply` | Required identity | Adds a reply. |
| `POST /events/:eventId/rsvp` | Required identity | Toggles event RSVP state. |
| `POST /polls/:pollId/vote` | Optional identity | Records a poll vote and emits `poll:updated`. |
| `POST /polls` | Admin or facilitator | Creates a poll with a prompt and at least two options; emits `poll:created`. |
| `POST /questions` | Optional identity | Submits a facilitator question using alias/category/language and optional anonymous-public sharing consent. Returns a tracking code. |
| `GET /questions?code=...` | Public tracking-code lookup | Retrieves a question by code. Treat the tracking code as private access information. |
| `GET /questions?role=facilitator` | Facilitator | Returns the facilitator queue; handler explicitly checks role. |
| `POST /questions/:questionId/answer` | Facilitator | Saves an answer and facilitator label. |
| `POST /games/score` | Optional identity | Records a game result/points for the current/default profile and returns score state. Current client-supplied scoring is demonstration logic; do not treat it as tamper-resistant rewards. |
| `POST /stories/:storyId/applaud` | Optional identity | Adds appreciation and returns updated story/score. |
| `POST /journal` | Optional identity | Saves mood, energy, and note to the current/default profile and returns refreshed entries/score. |
| `POST /appointments` | Optional identity | Body includes clinic ID/name, visit type/date/time, alias/gender, and note; returns a simulated booking code, not a confirmed external clinic appointment. |
| `GET /analytics` | Public in current route code | Returns dashboard aggregates. Add role protection before using sensitive real-user analytics. |
| `GET /docs` | Public | Lists metadata, roles, event names, and endpoint paths for the app's API info panel. |

## 5. AI request and response flow

`AiExplainerView` sends `{ question, language, model, userGender }` to `POST /api/ai-explain` and appends the returned object to its local conversation. The server reads `GROQ_API_KEY` from its environment; the key is never sent by the client. `backend/services/aiEngine.js` checks the prompt in this order:

1. Normalize and validate question/language inputs.
2. Check emergency/red-flag patterns. A match returns `mode: "emergency_referral"` with urgent-care guidance and clinic/facilitator links.
3. Check diagnosis/prescription intent. A match returns `mode: "boundary_redirect"` without calling the model.
4. For supported educational topics, try Groq Chat Completions using the backend-only `GROQ_API_KEY`.
5. If no provider is configured or the provider cannot answer, use the built-in multilingual topic library and safe fallback response.
6. Return structured title, answer, next steps, disclaimer, provider, mode, and engine metadata for the UI to render and optionally read aloud.

`GROQ_API_KEY` is server-side configuration and is never sent from the browser. Set it in `backend/.env` locally or in the Render service environment. Never ship a provider key in a Vite `VITE_*` variable because frontend build variables are public to browsers.

The boundary matching is deterministic pattern matching plus authored fallback content. It is not clinical validation and can miss phrasing or context; personal diagnosis, medication selection, and emergency triage must be handled by qualified services.

## 6. API request examples

These examples assume the backend is available at port 5000. Login returns a token; pass that token only to protected endpoints. A real deployment should use HTTPS.

```bash
# Health and data-mode check
curl http://localhost:5000/api/health

# Sign in and inspect the JSON response, including the Bearer token
curl -X POST http://localhost:5000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"priya@sakhicare.org","password":"SakhiDemo@123","gender":"women"}'

# Load the signed-in user's bootstrap payload
curl http://localhost:5000/api/bootstrap \
  -H "Authorization: Bearer <TOKEN>"

# Save a journal check-in using the current identity
curl -X POST http://localhost:5000/api/journal \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer <TOKEN>" \
  -d '{"mood":"Calm","energy":4,"note":"Example only"}'
```

The browser helper performs the same work automatically: token lookup, header creation, fetch, JSON parsing, error conversion, then component state update.

## 7. Games and score flow

Game prompts/data arrive in bootstrap. Local React state manages quiz index, selected nutrition foods, memory cards, wheel rotation, answers, and feedback. The score flow calls `POST /api/games/score` with a game name and earned-score payload; the repository updates `ScoreState`, and the API response refreshes the top-level React score state. Points unlock UI badges and confetti in `App.jsx` when the score rises. The server does not independently verify every client answer or impose a score cap, so this is engagement/demo gamification rather than secure competitive scoring.

New movement and game animations are CSS-based and honor `prefers-reduced-motion`: quiz feedback entrance, completion card/trophy, nutrition tile selection, memory-pair match, wheel movement, and assistant response reveal. CSS transitions do not change the underlying score or feature rules.

## 8. Real-time event flow

The frontend creates a Socket.IO connection to the same service origin (or `VITE_API_URL`) and sends the auth token in the handshake. `io.use` verifies the token when present; authenticated sockets are associated with `user:<userId>` rooms and appear in presence lists. After login/logout the client emits `auth:sync` with the new token, and the server rebinds the socket and removes it from rooms the profile may no longer access.

### Room chat

`room:join` requests a room. The server uses `checkRoomAccess` from `backend/services/chatRooms.js`, leaves prior gated rooms, and either emits `room:denied` or joins and emits `room:joined`, `room:history`, and `room:presence`. `chat:send` rechecks the room/write policy, appends a message to the chat store, and broadcasts `chat:message`; `chat:typing` broadcasts a transient typing event. Women/men-only access is checked on the backend; hiding a room in React is not the security boundary.

### Other events

- Presence: `presence:users` is sent on connect and updated when users arrive/leave.
- Group rooms: `group:join`, `group:history`, `group:send`, `group:message`, and `group:denied`.
- Direct messages: `dm:join`, `dm:history`, `dm:send`, `dm:message`, and `dm:denied`; accepted friendship is checked through the repository.
- Friends: `friend:updated` notifies the involved user rooms after request actions.
- Feed: `feed:post`, `feed:delete`, and `feed:react` update clients after REST mutations.
- Polls: `poll:created` and `poll:updated` refresh clients after creation/voting.
- Clinics: `clinic:added` refreshes connected clinic lists after an admin creates an entry.
- WebRTC signaling: `rtc:call-invite`, `rtc:call-response`, `rtc:offer`, `rtc:answer`, `rtc:ice`, `rtc:hangup`, and `rtc:denied` relay negotiation messages between accepted friends. Media streams are exchanged peer-to-peer by the browser; Socket.IO relays signaling, not the audio/video stream.

Room/group/DM persistence varies by flow: some histories are repository-backed, while the base room chat store is in process memory. Document this distinction; do not promise restart-safe chat history unless that flow uses durable storage.

## 9. Nearby provider lookup flow

1. `SupportView` displays what location is used for and does nothing with geolocation until the visitor clicks **Use my location**.
2. The browser prompts for permission. `Permissions-Policy` in `backend/middleware/security.js` allows geolocation for this same origin (`geolocation=(self)`); other origins are not granted this page permission by that header.
3. On approval, the component holds coordinates in React memory and sends them in a `POST /api/nearby-clinics` body. Express validates coordinates and radius, then sends a bounded Overpass QL query to `https://overpass-api.de/api/interpreter` for mapped clinic/hospital/doctor features.
4. `distanceBetweenKm` computes Haversine straight-line distance. Results are sorted nearest-first and filtered to the selected radius.
5. The map iframe shows an OpenStreetMap view centered on the search position. Overlay pins use relative lat/lon offsets; listing cards show available tags, distance, phone, opening hours, source record, and route link.
6. SakhiCare does not save the coordinates. The Overpass service and map page receive the location; location permission must be explicit and the external request disclosed. OSM data is community maintained and can be incomplete. The demo clinic database is presented separately as sample app data and its fixed distance values are not claimed as the visitor's real distance.

The public Overpass endpoint has fair-use limits and can be slow/unavailable. A production service should use a provider with appropriate usage rights/availability or operate a maintained service. Direction distance shown in SakhiCare is straight-line; route distance/time belongs to the external directions provider.

## 10. Persistence and state ownership

| State/data | Where it lives now | Practical consequence |
| --- | --- | --- |
| User, posts, circles, clinics, journal entries, appointments, score, etc. | Mongo repository when configured; otherwise JSON fallback | Mongo is the intended persistent deployment database. JSON fallback supports demos and may live on ephemeral storage in cloud. |
| Active tab, dialogs, open selections, current chat view, game attempt | React component/app state | Reload normally resets the active interaction. |
| Auth token, theme, accent/font, local home check-ins, saved clinics, movement daily summary | Browser localStorage | Browser-specific; clear site storage and the value is gone. |
| Groq API key | Backend environment only | Never included in browser storage or the frontend bundle. |
| Nearby coordinates | React memory while `SupportView` is mounted | Not saved by SakhiCare; sent in a request body to the API and then to external OSM services for results/map. |
| Some Socket.IO room history/presence | Backend process memory | Lost on process restart and not shared across multiple backend processes without an adapter/store. |
| Static frontend | `frontend/dist` | Built by Vite and served by Express in single-service deployment. |

### Mongoose model inventory

The Mongoose schemas in `backend/models/` are `User`, `Circle`, `Post`, `Poll`, `JournalEntry`, `Appointment`, `Event`, `Clinic`, `Question`, `ScoreState`, `Story`, `FriendRequest`, `GroupChat`, and `MedSchedule`. The JSON repository implements corresponding data operations for a lightweight demo. The model layer describes storage fields; repository methods in `config/db.js` define the read/write behavior consumed by the route handlers.

## 11. Mobile behavior and motion

The document includes a responsive viewport meta tag. The CSS uses fluid widths, wrapping, horizontal scroll for navigation/subtabs, one-column phone portrait layouts, stacked AI form controls, constrained chat windows, accessible touch-sized controls, and reduced-motion rules. Landscape phone media queries keep the header compact and can show the AI conversation/settings and nearby map/list side by side when width allows. `frontend/vite.config.js` binds the dev server to network interfaces so a phone on the same Wi-Fi can open `http://<computer-ip>:5173`; the development computer's firewall may need to allow the private-network connection. Browser geolocation requires a secure context (normally HTTPS), so use the HTTPS deployment to try nearby search on a phone ([MDN Geolocation API](https://developer.mozilla.org/en-US/docs/Web/API/Geolocation_API)). The app is a responsive web app; it is not packaged as a native Android/iOS application or installable PWA in the current repository.

## 12. Run, build, and inspect

- Development: `npm --prefix backend start` and `npm --prefix frontend run dev`; Vite proxies `/api` and `/socket.io` to port 5000.
- Production-like single service: `npm run build`, then `npm start` at the repository root.
- Integration suite: `npm test` runs Node's built-in test runner over `backend/tests/api.test.js`.
- Runtime health: `/api/health`; optional AI readiness: `/api/ai-status`; endpoint list: `/api/docs`.
- Cloud deployment walkthrough: see `DEPLOYMENT_GUIDE.md`.

## 13. Important demo boundaries

Use fictional/sample input only. Current report ranges, educational content, emergency patterns, example clinics, game score handling, and simulated appointment code are project demonstrations. Do not describe the product as medically validated, claim all nearby providers appear in OpenStreetMap, or treat a local demo booking as a confirmed external appointment. For production readiness, review data privacy, consent, CORS, server-side schema validation, rate limits, score verification, durable chat storage, backups, monitoring, and clinical review.
