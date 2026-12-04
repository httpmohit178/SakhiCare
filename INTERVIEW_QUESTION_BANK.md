# MitraWell Interview Question Bank

Use these as answer structures, not memorized scripts. Point to the relevant component, route, test, or deployment behavior when you answer. Be clear that MitraWell is an educational project, not a clinical product.

## Project and product

### 1. What problem does MitraWell solve?

It brings wellness education, reflection, community support, clinic preparation, and short movement activities together in one approachable web app. It helps a user learn and prepare questions; it does not diagnose or treat.

### 2. Who are the users, and what can each role do?

Members use learning, journal, movement, games, clinics, and community features. Facilitators have designated question and poll workflows. Admins manage selected clinic and moderation workflows. The backend enforces role permissions, so the interface alone is not trusted.

### 3. What is your strongest end-to-end feature?

Pick a feature you can demonstrate. For example, a journal check-in travels from a React form through the shared API helper and Express route to the repository, then its response updates the UI. Explain whether its persistence uses MongoDB or the local JSON fallback.

### 4. What is the project’s biggest limitation?

There are several honest examples: the movement summary is browser-local; some live chat history is in memory; clinic data is community sourced; the AI safety logic is not clinical validation; and deployment defaults need tightening before public production use. Choose one and describe a practical next step.

## Architecture and APIs

### 5. Why did you choose the MERN stack?

React supports reusable interactive screens, Node and Express provide the server/API, and MongoDB/Mongoose fit the document-oriented data used by posts, guides, journals, and other project features. JavaScript is used across client and server, while the repository layer separates route behavior from storage details.

### 6. How does the frontend communicate with the backend?

The frontend uses a shared API helper for JSON HTTP requests and a separate Socket.IO client for real-time events. In development, Vite proxies `/api` and `/socket.io` to port 5000. In a single-service deployment, Express serves `frontend/dist` and the API from one origin.

### 7. Describe the request lifecycle.

The React view calls the API helper. The helper sets JSON headers and attaches a Bearer token when present. Express parses the request and applies security middleware. Route handlers perform access checks and call repository methods. The repository reads or writes MongoDB, or the JSON fallback if configured. Express returns JSON, and React updates its state.

### 8. Why use REST and Socket.IO together?

REST is a good fit for request-response operations such as loading data or saving a journal entry. Socket.IO is for server-initiated updates like chat messages, presence, and room events. Sockets avoid polling for live changes, while ordinary page data stays easy to reason about through REST.

### 9. What is the repository pattern doing here?

The repository exposes feature operations without making routes depend directly on whether data is in MongoDB or a JSON file. This supports local demos and keeps API handlers more focused. The fallback has limitations in concurrency and cloud durability, so MongoDB is the intended hosted persistence layer.

## Security and reliability

### 10. Explain authentication versus authorization.

Authentication verifies the account identity associated with a signed JWT. Authorization checks whether that identity can perform an operation. Token middleware handles authentication; route role checks and Socket.IO room policies handle authorization. Hiding a button is not authorization.

### 11. How are passwords protected?

The backend generates a salt, derives a password hash with Node's scrypt, and stores the hash instead of the plaintext password. At login, it derives a candidate and compares values with a constant-time helper. A production deployment must keep `JWT_SECRET` private and strong.

### 12. How do you prevent unauthorized room access?

The Socket.IO handshake can carry a token. The server verifies it and uses the resulting profile to check room policy on `room:join` and message actions. A denied user gets a denial event and is not added to the gated room. The tests and demo should verify both allowed and denied cases.

### 13. What do the AI safeguards do, and what do they not do?

The server applies configured emergency and diagnosis/prescription boundaries before optional provider inference, then can return a bounded educational or referral response. Pattern matching can miss context, and a generated answer can be wrong. These guards are not a substitute for a clinician, external safety evaluation, or emergency service.

### 14. What happens if MongoDB is unavailable?

In local development the backend can choose the JSON repository when MongoDB is not available. In production, the backend waits up to ten seconds and then fails startup if MongoDB cannot connect, so a cloud service does not silently appear healthy while writing to an ephemeral file. I check `/api/health` and the reported `dbMode` before presenting the deployment.

## Real-time, mobile, and location

### 15. What is and is not real time?

Socket.IO supports immediate room, presence, and messaging updates. The app's ordinary API features use HTTP. Some live chat state is in memory, so not every conversation has durable storage across backend restarts. I would add persistent history and a shared adapter before scaling horizontally.

### 16. How did you make the UI work on mobile?

The frontend uses a responsive viewport, fluid layouts, portrait breakpoints, compact landscape rules, flexible navigation, touch-sized controls, and reduced-motion handling. I would present screenshots or a live browser resize, and explain that a responsive web app is not the same as a packaged native mobile app or a fully installable PWA.

### 17. How does the nearby clinic search work?

After an explicit click, browser geolocation provides coordinates. The frontend sends coordinates in a POST body to MitraWell's validated nearby-search API; Express proxies a bounded query to OpenStreetMap Overpass. The frontend filters healthcare entries to the selected 3/5/10 km radius, estimates straight-line distance with Haversine math, and provides map/direction links. Results depend on community data coverage and are not verified referrals.

### 18. What happens to the user’s location?

Coordinates are held in the current view and are not saved in the MitraWell backend. They are sent to the external map/query services to retrieve and display nearby results. The location request is opt-in, the UI explains the data flow, and deployed browser geolocation requires HTTPS.

### 19. What local data is stored in the browser?

Selected preferences and the Wellness Studio's daily movement summary use browser localStorage. That summary does not synchronize across devices or appear as a server-backed user record. Journal check-ins submitted through the journal API are stored through the backend repository.

## Testing and deployment

### 20. How did you test the project?

`npm test` runs Node's built-in test runner against an isolated Express app and temporary JSON files. The current suite has nine integration tests covering bootstrap data, registration/login, AI boundaries, protected actions, facilitator/admin authorization, scoring, docs, and static client hosting. `npm run build` checks the Vite production bundle. These are not a complete UI, accessibility, performance, or security audit.

### 21. How does the recommended one-service deployment work?

The host runs `npm run deploy:build`, which installs both dependency sets and builds Vite assets into `frontend/dist`. `npm start` launches Express and Socket.IO; the server hosts that UI and its REST API. The host supplies `PORT`; Atlas URI, JWT secret, and optional Groq key are configured as host secrets. `/api/health` is the health check.

### 22. How would you deploy frontend and backend separately?

Host Express on a Node service that supports WebSocket upgrades. Host the built Vite site on a static platform and set `VITE_API_URL` to the backend HTTPS origin at build time. Restrict CORS and socket origins to the deployed frontend. Rebuild the frontend after changing that Vite environment value.

### 23. What would you check when chat fails in production?

Inspect browser network events and backend logs. Confirm the Socket.IO URL matches the API host, HTTPS/WSS is used, the host supports WebSocket upgrades, the proxy forwards `/socket.io/`, and CORS/origin policy includes the frontend. Then verify that the token handshake and room authorization succeed.

### 24. What would you harden before real users?

Remove public demo credentials, tighten CORS and socket origins, add comprehensive request schemas and rate limits, make chat and movement history durable, improve monitoring and backups, review privacy and retention, and perform accessibility and security audits. Any health claims require appropriate clinical review.

### 25. How would you scale it?

Use managed MongoDB with indexes and pagination, a Socket.IO adapter such as Redis for multi-instance event delivery, load balancing with the required session behavior, durable chat storage, centralized logs/metrics, rate limits, and backup/restore drills. Measure connection count, API latency, event latency, and database query time before choosing capacity.

## Behavioral prompts

### 26. Tell me about a difficult trade-off.

Discuss why different state belongs in different places: REST for durable requests, Socket.IO for immediate events, React state for active interaction, and localStorage for browser preferences and movement summary. Then mention the cost: multi-device consistency and restart durability are limited for local or in-memory data.

### 27. What would you build next, and why?

Choose a concrete improvement: account-linked movement history, stronger form validation, a more robust clinic data provider, durable chat, automated deployment checks, or accessibility audits. Explain which user need it addresses and how you would verify it.

### 28. How do you avoid overstating the project on your resume?

Describe shipped behavior and named technologies accurately. Do not claim clinical validation, production scale, verified provider coverage, user counts, performance gains, or appointment bookings unless they have been independently measured and implemented.

## Quick reference for the live interview

- **One-minute pitch:** See the opening of [INTERVIEW_GUIDE.md](INTERVIEW_GUIDE.md).
- **Five-minute feature walkthrough:** Use the demo sequence in [INTERVIEW_GUIDE.md](INTERVIEW_GUIDE.md).
- **Which file to show:** Start at `frontend/src/App.jsx`, then `frontend/src/api.js`, `backend/index.js`, `backend/routes/api.js`, and `backend/config/db.js`.
- **How to explain APIs and events:** Use [PROJECT_TECHNICAL_GUIDE.md](PROJECT_TECHNICAL_GUIDE.md).
- **How to reproduce the demo:** Follow [SETUP_GUIDE.md](SETUP_GUIDE.md) and [DEPLOYMENT_GUIDE.md](DEPLOYMENT_GUIDE.md).
