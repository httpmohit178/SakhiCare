const express = require("express");
const { explainHealthTopic, getAiStatus, SUPPORTED_LANGUAGES } = require("../services/aiEngine");
const { ROOM_POLICIES, checkRoomAccess } = require("../services/chatRooms");
const { analyzeLabReport } = require("../services/labAnalyzer");
const {
  hashPassword,
  verifyPassword,
  signToken,
  optionalAuth,
  requireAuth,
  requireRole
} = require("../middleware/auth");

function createApiRouter(repo, io = null, { chatStore = null, listOnlineUsers = () => [] } = {}) {
  const router = express.Router();
  router.use(optionalAuth);

  // Auth routes
  router.post("/auth/register", async (req, res, next) => {
    try {
      const name = String(req.body?.name || "").trim();
      const email = String(req.body?.email || "").trim().toLowerCase();
      const password = String(req.body?.password || "");
      const role = req.body?.role === "facilitator" ? "facilitator" : "member";
      const gender = req.body?.gender;
      if (gender !== "women" && gender !== "men") {
        return res.status(400).json({ error: "Please select Men or Women." });
      }
      const preferredLanguage = SUPPORTED_LANGUAGES[req.body?.preferredLanguage]
        ? req.body.preferredLanguage
        : "en";

      if (name.length < 2) return res.status(400).json({ error: "Name must be at least 2 characters." });
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        return res.status(400).json({ error: "Please enter a valid email address." });
      }
      if (password.length < 6) {
        return res.status(400).json({ error: "Password must be at least 6 characters." });
      }

      const passwordHash = hashPassword(password);
      const created = await repo.createUser({ name, email, passwordHash, role, gender, preferredLanguage });
      if (created.error) return res.status(created.status || 400).json({ error: created.error });

      const token = signToken({
        userId: created.user.userId,
        email: created.user.email,
        name: created.user.name,
        role: created.user.role,
        gender: created.user.gender
      });
      res.status(201).json({ user: created.user, token });
    } catch (err) {
      next(err);
    }
  });

  router.post("/auth/login", async (req, res, next) => {
    try {
      const email = String(req.body?.email || "").trim().toLowerCase();
      const password = String(req.body?.password || "");
      const gender = req.body?.gender;
      if (!email || !password) {
        return res.status(400).json({ error: "Email and password are required." });
      }
      if (gender && gender !== "women" && gender !== "men") {
        return res.status(400).json({ error: "Please select Men or Women." });
      }
      const user = await repo.findUserByEmail(email);
      if (!user || !verifyPassword(password, user.passwordHash)) {
        return res.status(401).json({ error: "Invalid email or password." });
      }

      if (gender && gender !== user.gender) {
        return res.status(400).json({ error: `This account is registered for the ${user.gender === "men" ? "Men" : "Women"} track. Use that profile to sign in.` });
      }
      const { passwordHash, _id, __v, ...safeUser } = user;

      const token = signToken({
        userId: safeUser.userId,
        email: safeUser.email,
        name: safeUser.name,
        role: safeUser.role,
        gender: safeUser.gender
      });
      res.json({ user: safeUser, token });
    } catch (err) {
      next(err);
    }
  });

  router.get("/auth/me", requireAuth, async (req, res, next) => {
    try {
      const user = await repo.findUserById(req.user.userId);
      if (!user) return res.status(404).json({ error: "User not found." });
      res.json({ user });
    } catch (err) {
      next(err);
    }
  });

  router.get("/health", (_req, res) => {
    res.json({ ok: true, dbMode: repo.mode, languages: SUPPORTED_LANGUAGES });
  });

  router.get("/bootstrap", async (req, res, next) => {
    try {
      const profileKey = req.user?.userId || "default";
      const data = await repo.getBootstrap(profileKey);
      const currentUser = req.user ? await repo.findUserById(req.user.userId) : null;
      res.json({
        ...data,
        user: currentUser,
        dbMode: repo.mode,
        languages: SUPPORTED_LANGUAGES,
        aiStatus: getAiStatus(),
        chatRooms: ROOM_POLICIES
      });
    } catch (err) {
      next(err);
    }
  });

  router.get("/ai-status", (_req, res) => {
    res.json(getAiStatus());
  });

  router.post("/nearby-clinics", async (req, res) => {
    const lat = Number(req.body?.lat);
    const lon = Number(req.body?.lon);
    const radiusKm = Number(req.body?.radiusKm || 5);
    if (!Number.isFinite(lat) || lat < -90 || lat > 90 || !Number.isFinite(lon) || lon < -180 || lon > 180) {
      return res.status(400).json({ error: "A valid latitude and longitude are required." });
    }
    if (![3, 5, 10].includes(radiusKm)) return res.status(400).json({ error: "Radius must be 3, 5, or 10 km." });
    const query = `[out:json][timeout:20];(nwr[amenity~"^(clinic|hospital|doctors)$"](around:${radiusKm * 1000},${lat},${lon});nwr[healthcare~"^(clinic|hospital|doctor|centre|center|health_post)$"](around:${radiusKm * 1000},${lat},${lon}););out center tags;`;
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 25000);
    try {
      const upstream = await fetch("https://overpass-api.de/api/interpreter", {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded;charset=UTF-8", "User-Agent": "MitraWell student wellness project" },
        body: new URLSearchParams({ data: query }),
        signal: controller.signal
      });
      if (!upstream.ok) return res.status(503).json({ error: `OpenStreetMap search is temporarily unavailable (${upstream.status}). Please retry shortly.` });
      res.json(await upstream.json());
    } catch (error) {
      res.status(503).json({ error: error.name === "AbortError" ? "Nearby search timed out. Please retry." : "Could not reach the OpenStreetMap search service. Please retry." });
    } finally {
      clearTimeout(timeout);
    }
  });

  router.post("/ai-explain", async (req, res, next) => {
    try {
      const result = await explainHealthTopic({
        question: req.body?.question,
        language: req.body?.language,
        model: req.body?.model,
        userGender: req.body?.userGender || req.user?.gender || ""
      });
      res.json(result);
    } catch (err) {
      next(err);
    }
  });

  // Smart Lab Biomarker Analyzer & Conflict-Aware Medication Scheduler
  router.post("/analyze-report", (req, res) => {
    const analysis = analyzeLabReport({
      gender: req.body?.gender || req.user?.gender || "women",
      reportText: req.body?.reportText || "",
      values: req.body?.values || {}
    });
    res.json(analysis);
  });

  router.get("/meds", async (req, res, next) => {
    try {
      const profileKey = req.user?.userId || "default";
      const result = await repo.listMeds(profileKey);
      res.json(result);
    } catch (err) {
      next(err);
    }
  });

  router.post("/meds", async (req, res, next) => {
    try {
      const name = String(req.body?.name || "").trim();
      if (!name) return res.status(400).json({ error: "Medicine or supplement name is required." });
      const profileKey = req.user?.userId || "default";
      const result = await repo.addMed({
        profileKey,
        name,
        category: req.body?.category || "other",
        time24: req.body?.time24 || "08:00",
        notes: req.body?.notes || ""
      });
      res.status(201).json(result);
    } catch (err) {
      next(err);
    }
  });

  router.post("/meds/:medId/toggle", async (req, res, next) => {
    try {
      const profileKey = req.user?.userId || "default";
      const result = await repo.toggleMedDose(req.params.medId, profileKey);
      if (!result) return res.status(404).json({ error: "Medication item not found." });
      res.json(result);
    } catch (err) {
      next(err);
    }
  });

  router.delete("/meds/:medId", async (req, res, next) => {
    try {
      const profileKey = req.user?.userId || "default";
      const result = await repo.deleteMed(req.params.medId, profileKey);
      res.json(result);
    } catch (err) {
      next(err);
    }
  });

  // Friend Requests & Relationship Routes (Gated 1-on-1 Chat)
  router.get("/friends", requireAuth, async (req, res, next) => {
    try {
      const friendsState = await repo.getFriendsState(req.user.userId);
      const relationships = friendsState.relationships.filter((relation) => relation.fromGender === req.user.gender && relation.toGender === req.user.gender);
      res.json({
        relationships,
        friendIds: relationships.filter((relation) => relation.status === "accepted").map((relation) => relation.fromUserId === req.user.userId ? relation.toUserId : relation.fromUserId),
        incoming: relationships.filter((relation) => relation.status === "pending" && relation.toUserId === req.user.userId),
        outgoing: relationships.filter((relation) => relation.status === "pending" && relation.fromUserId === req.user.userId)
      });
    } catch (err) {
      next(err);
    }
  });

  router.post("/friends/request", requireAuth, async (req, res, next) => {
    try {
      const toUserId = String(req.body?.toUserId || "").trim();
      if (!toUserId) return res.status(400).json({ error: "toUserId is required." });
      const result = await repo.sendFriendRequest({ fromUser: req.user, toUserId });
      if (result.error) return res.status(result.status || 400).json({ error: result.error });
      io?.to(`user:${req.user.userId}`).to(`user:${toUserId}`).emit("friend:updated", {
        type: result.autoAccepted ? "accepted" : "requested",
        request: result.request
      });
      res.status(result.autoAccepted ? 200 : 201).json(result);
    } catch (err) {
      next(err);
    }
  });

  router.post("/friends/:requestId/respond", requireAuth, async (req, res, next) => {
    try {
      const action = String(req.body?.action || "").trim();
      if (!["accept", "decline", "cancel", "unfriend"].includes(action)) {
        return res.status(400).json({ error: "Action must be accept, decline, cancel, or unfriend." });
      }
      const result = await repo.respondFriendRequest({
        requestId: req.params.requestId,
        userId: req.user.userId,
        action
      });
      if (result.error) return res.status(result.status || 400).json({ error: result.error });
      if (result.request) {
        io?.to(`user:${result.request.fromUserId}`).to(`user:${result.request.toUserId}`).emit("friend:updated", {
          type: action,
          request: result.request
        });
      }
      res.json(result);
    } catch (err) {
      next(err);
    }
  });

  // Custom Friend Group Chat Routes (Women-Only, Men-Only, Open Both)
  router.get("/groups", async (req, res, next) => {
    try {
      const groups = await repo.listGroups();
      res.json({ groups });
    } catch (err) {
      next(err);
    }
  });

  router.post("/groups", requireAuth, async (req, res, next) => {
    try {
      const name = String(req.body?.name || "").trim();
      const audience = ["women", "men", "all"].includes(req.body?.audience) ? req.body.audience : "all";
      const memberIds = Array.isArray(req.body?.memberIds) ? req.body.memberIds : [];
      if (name.length < 2) return res.status(400).json({ error: "Group name must be at least 2 characters." });
      if (audience === "women" && req.user.gender !== "women") {
        return res.status(403).json({ error: "Men cannot create a Women-Only Group Chat." });
      }
      if (audience === "men" && req.user.gender !== "men") {
        return res.status(403).json({ error: "Women cannot create a Men-Only Group Chat." });
      }
      const group = await repo.createGroup({ name, audience, creator: req.user, memberIds });
      io?.emit("group:created", group);
      res.status(201).json({ group });
    } catch (err) {
      next(err);
    }
  });

  router.post("/groups/:groupId/join", requireAuth, async (req, res, next) => {
    try {
      const result = await repo.joinGroup(req.params.groupId, req.user);
      if (result.error) return res.status(result.status || 400).json({ error: result.error });
      res.json(result);
    } catch (err) {
      next(err);
    }
  });

  router.post("/groups/:groupId/messages", requireAuth, async (req, res, next) => {
    try {
      const result = await repo.addGroupMessage(req.params.groupId, req.user, req.body?.text);
      if (result.error) return res.status(result.status || 400).json({ error: result.error });
      io?.to(`group:${req.params.groupId}`).emit("group:message", result.message);
      res.status(201).json(result);
    } catch (err) {
      next(err);
    }
  });

  // Track-gated rooms & 1-on-1 Peer Chat REST endpoints (paired with Socket.IO)
  router.get("/chat/peers", async (req, res, next) => {
    try {
      const peers = await repo.listPeers();
      const onlineSet = new Set(listOnlineUsers().map((u) => u.userId));
      const relMap = new Map();
      if (req.user) {
        const fs = await repo.getFriendsState(req.user.userId);
        fs.relationships.forEach((r) => {
          const otherId = r.fromUserId === req.user.userId ? r.toUserId : r.fromUserId;
          if (r.status === "accepted") {
            relMap.set(otherId, { friendStatus: "accepted", requestId: r.requestId });
          } else if (r.status === "pending") {
            relMap.set(otherId, {
              friendStatus: r.fromUserId === req.user.userId ? "pending_outgoing" : "pending_incoming",
              requestId: r.requestId
            });
          }
        });
      }
      res.json({
        peers: req.user ? peers.filter((peer) => peer.userId !== req.user.userId && peer.gender === req.user.gender).map((p) => {
          const rel = relMap.get(p.userId) || { friendStatus: "none", requestId: null };
          return {
            ...p,
            online: onlineSet.has(p.userId),
            friendStatus: rel.friendStatus,
            requestId: rel.requestId
          };
        }) : []
      });
    } catch (err) {
      next(err);
    }
  });

  router.get("/chat/rooms/:roomId", (req, res) => {
    const access = checkRoomAccess(req.params.roomId, req.user);
    if (!access.ok) {
      return res.status(access.status).json({ error: access.reason, code: access.code });
    }
    res.json({
      room: access.policy,
      messages: chatStore ? chatStore.getRoomMessages(req.params.roomId) : []
    });
  });

  router.post("/chat/rooms/:roomId", requireAuth, (req, res) => {
    const access = checkRoomAccess(req.params.roomId, req.user, { requireWrite: true });
    if (!access.ok) {
      return res.status(access.status).json({ error: access.reason, code: access.code });
    }
    if (!chatStore) return res.status(500).json({ error: "Chat store unavailable." });
    const msg = chatStore.appendRoomMessage(req.params.roomId, req.user, req.body?.text);
    if (!msg) return res.status(400).json({ error: "Message text is required." });
    io?.to(req.params.roomId).emit("chat:message", msg);
    res.status(201).json({ message: msg });
  });

  router.get("/chat/dm/:peerId", requireAuth, async (req, res, next) => {
    try {
      const peerId = String(req.params.peerId || "").trim();
      if (!peerId) return res.status(400).json({ error: "peerId is required." });
      const friends = await repo.areFriends(req.user.userId, peerId);
      if (!friends) {
        return res.status(403).json({
          error: "Friend request must be accepted before chatting 1-on-1.",
          code: "FRIEND_REQUIRED"
        });
      }
      res.json({
        peerId,
        messages: chatStore ? chatStore.getDmMessages(req.user.userId, peerId) : []
      });
    } catch (err) {
      next(err);
    }
  });

  router.post("/chat/dm/:peerId", requireAuth, async (req, res, next) => {
    try {
      const peerId = String(req.params.peerId || "").trim();
      if (!peerId) return res.status(400).json({ error: "peerId is required." });
      const friends = await repo.areFriends(req.user.userId, peerId);
      if (!friends) {
        return res.status(403).json({
          error: "Send & accept a Friend Request first before sending 1-on-1 messages.",
          code: "FRIEND_REQUIRED"
        });
      }
      if (!chatStore) return res.status(500).json({ error: "Chat store unavailable." });
      const msg = chatStore.appendDmMessage(req.user, peerId, req.body?.text);
      if (!msg) return res.status(400).json({ error: "Message text is required." });
      io?.to(`user:${req.user.userId}`).to(`user:${peerId}`).emit("dm:message", msg);
      res.status(201).json({ message: msg });
    } catch (err) {
      next(err);
    }
  });

  router.get("/clinics", async (req, res, next) => {
    try {
      const q = String(req.query.q || "").toLowerCase().trim();
      const freeOnly = req.query.free === "true";
      const open24 = req.query.open24x7 === "true";
      const clinics = await repo.findClinics({ q, freeOnly, open24 });
      res.json({ clinics });
    } catch (err) {
      next(err);
    }
  });

  router.post("/circles/:circleId/toggle", requireAuth, async (req, res, next) => {
    try {
      const circle = await repo.toggleCircle(req.params.circleId);
      if (!circle) return res.status(404).json({ error: "Circle not found" });
      res.json({ circle });
    } catch (err) {
      next(err);
    }
  });

  router.post("/posts", requireAuth, async (req, res, next) => {
    try {
      const circleId = String(req.body?.circleId || "").trim();
      const title = String(req.body?.title || "").trim();
      const body = String(req.body?.body || "").trim();
      const isAnonymous = Boolean(req.body?.isAnonymous);
      if (!circleId || !title || !body) {
        return res.status(400).json({ error: "circleId, title, and body are required" });
      }
      const result = await repo.createPost({
        circleId,
        userId: req.user.userId,
        author: req.user.name,
        title,
        body,
        isAnonymous,
        profileKey: req.user.userId
      });
      if (result.error) return res.status(result.status || 400).json({ error: result.error });
      io?.emit("feed:post", result.post);
      res.status(201).json(result);
    } catch (err) {
      next(err);
    }
  });

  router.delete("/posts/:postId", requireAuth, async (req, res, next) => {
    try {
      const isAdmin = req.user.role === "admin";
      const result = await repo.deletePost(req.params.postId, req.user.userId, isAdmin);
      if (result.error) return res.status(result.status || 400).json({ error: result.error });
      io?.emit("feed:delete", result.postId);
      res.json(result);
    } catch (err) {
      next(err);
    }
  });

  router.post("/posts/:postId/react", async (req, res, next) => {
    try {
      const type = req.body?.type;
      if (!["helpful", "strength", "meToo"].includes(type)) {
        return res.status(400).json({ error: "Invalid reaction type" });
      }
      const post = await repo.reactToPost(req.params.postId, type);
      if (!post) return res.status(404).json({ error: "Post not found" });
      io?.emit("feed:react", post);
      res.json({ post });
    } catch (err) {
      next(err);
    }
  });

  router.post("/posts/:postId/reply", requireAuth, async (req, res, next) => {
    try {
      const text = String(req.body?.text || "").trim();
      if (!text) return res.status(400).json({ error: "Reply text is required" });
      const result = await repo.replyToPost(req.params.postId, {
        author: req.user.name,
        text,
        isAnonymous: Boolean(req.body?.isAnonymous),
        profileKey: req.user.userId
      });
      if (!result) return res.status(404).json({ error: "Post not found" });
      res.status(201).json(result);
    } catch (err) {
      next(err);
    }
  });

  router.post("/events/:eventId/rsvp", requireAuth, async (req, res, next) => {
    try {
      const event = await repo.toggleEventRsvp(req.params.eventId);
      if (!event) return res.status(404).json({ error: "Event not found" });
      res.json({ event });
    } catch (err) {
      next(err);
    }
  });

  router.post("/questions", async (req, res, next) => {
    try {
      const question = String(req.body?.question || "").trim();
      if (!question) return res.status(400).json({ error: "Question text is required" });
      const entry = await repo.createQuestion({
        alias: String(req.body?.alias || req.user?.name || "").trim(),
        category: String(req.body?.category || "").trim(),
        language: SUPPORTED_LANGUAGES[req.body?.language] ? req.body.language : "en",
        question,
        allowAnonymizedSharing: Boolean(req.body?.allowAnonymizedSharing)
      });
      res.status(201).json({ question: entry });
    } catch (err) {
      next(err);
    }
  });

  router.get("/questions", async (req, res, next) => {
    try {
      const code = String(req.query.code || "").trim().toUpperCase();
      const role = String(req.query.role || "").trim();
      if (role === "facilitator") {
        if (!req.user) return res.status(401).json({ error: "Sign in as a Trained Facilitator to view the queue." });
        if (req.user.role !== "facilitator") {
          return res.status(403).json({ error: "Facilitator role required to access the private inbox." });
        }
      }
      const result = await repo.getQuestions({ code, role });
      if (code && !result.question) {
        return res.status(404).json({ error: "Tracking code not found" });
      }
      res.json(result);
    } catch (err) {
      next(err);
    }
  });

  router.post("/questions/:questionId/answer", requireAuth, requireRole("facilitator"), async (req, res, next) => {
    try {
      const answer = String(req.body?.answer || "").trim();
      if (!answer) return res.status(400).json({ error: "Answer text is required" });
      const q = await repo.answerQuestion(req.params.questionId, {
        answer,
        facilitatorName: `${req.user.name} (Trained Facilitator)`
      });
      if (!q) return res.status(404).json({ error: "Question not found" });
      res.json({ question: q });
    } catch (err) {
      next(err);
    }
  });

  router.post("/games/score", async (req, res, next) => {
    try {
      const scoreState = await repo.recordGameScore({
        ...(req.body || {}),
        profileKey: req.user?.userId || "default"
      });
      res.json({ scoreState });
    } catch (err) {
      next(err);
    }
  });

  router.post("/stories/:storyId/applaud", async (req, res, next) => {
    try {
      const result = await repo.applaudStory(req.params.storyId, req.user?.userId || "default");
      if (!result) return res.status(404).json({ error: "Story not found" });
      res.json(result);
    } catch (err) {
      next(err);
    }
  });

  router.post("/polls/:pollId/vote", async (req, res, next) => {
    try {
      const optionId = String(req.body?.optionId || "").trim();
      if (!optionId) return res.status(400).json({ error: "optionId is required" });
      const result = await repo.votePoll(req.params.pollId, optionId, req.user?.userId || "default");
      if (!result) return res.status(404).json({ error: "Poll or option not found" });
      io?.emit("poll:updated", result.poll);
      res.json(result);
    } catch (err) {
      next(err);
    }
  });

  router.post("/journal", async (req, res, next) => {
    try {
      const mood = String(req.body?.mood || "Calm").trim();
      const energy = Number(req.body?.energy || 3);
      const note = String(req.body?.note || "").trim();
      const result = await repo.addJournalEntry({
        profileKey: req.user?.userId || "default",
        mood,
        energy,
        note
      });
      res.status(201).json(result);
    } catch (err) {
      next(err);
    }
  });

  router.post("/appointments", async (req, res, next) => {
    try {
      const clinicId = String(req.body?.clinicId || "").trim();
      const clinicName = String(req.body?.clinicName || "").trim();
      const visitType = String(req.body?.visitType || "").trim();
      if (!clinicId || !clinicName || !visitType) {
        return res.status(400).json({ error: "clinicId, clinicName, and visitType are required." });
      }
      const result = await repo.createAppointment({
        profileKey: req.user?.userId || "default",
        clinicId,
        clinicName,
        patientAlias: String(req.body?.patientAlias || req.user?.name || "Community Member").trim(),
        gender: req.body?.gender === "men" ? "men" : "women",
        visitType,
        preferredDate: String(req.body?.preferredDate || "").trim(),
        timeSlot: String(req.body?.timeSlot || "10:00 AM – 12:00 PM").trim(),
        notes: String(req.body?.notes || "").trim()
      });
      res.status(201).json(result);
    } catch (err) {
      next(err);
    }
  });

  router.get("/analytics", async (_req, res, next) => {
    try {
      const analytics = await repo.getAnalytics();
      res.json(analytics);
    } catch (err) {
      next(err);
    }
  });

  router.post("/clinics", requireAuth, requireRole("admin"), async (req, res, next) => {
    try {
      const name = String(req.body?.name || "").trim();
      if (!name) return res.status(400).json({ error: "Clinic name is required." });
      const clinic = await repo.createClinic({
        name,
        type: String(req.body?.type || "").trim(),
        district: String(req.body?.district || "").trim(),
        distanceKm: Number(req.body?.distanceKm || 2.0),
        freeCare: Boolean(req.body?.freeCare),
        open24x7: Boolean(req.body?.open24x7),
        hours: String(req.body?.hours || "").trim(),
        phone: String(req.body?.phone || "").trim(),
        services: Array.isArray(req.body?.services)
          ? req.body.services
          : String(req.body?.services || "")
              .split(",")
              .map((s) => s.trim())
              .filter(Boolean),
        notes: String(req.body?.notes || "").trim()
      });
      io?.emit("clinic:added", clinic);
      res.status(201).json({ clinic });
    } catch (err) {
      next(err);
    }
  });

  router.post("/polls", requireAuth, requireRole(["admin", "facilitator"]), async (req, res, next) => {
    try {
      const question = String(req.body?.question || "").trim();
      const options = Array.isArray(req.body?.options)
        ? req.body.options.filter((o) => String(o).trim())
        : [];
      if (!question || options.length < 2) {
        return res.status(400).json({ error: "Question and at least 2 options are required." });
      }
      const poll = await repo.createPoll({
        circleId: String(req.body?.circleId || "circle-partners"),
        question,
        options
      });
      io?.emit("poll:created", poll);
      res.status(201).json({ poll });
    } catch (err) {
      next(err);
    }
  });

  router.get("/docs", (_req, res) => {
    res.json({
      name: "MitraWell community API",
      version: "2.2.0",
      auth: "HS256 Bearer JWT + salted scrypt",
      roles: ["member", "facilitator", "admin"],
      realtimeEvents: ["room:join", "chat:send", "chat:message", "room:presence", "feed:post", "poll:updated", "clinic:added"],
      endpoints: [
        "POST /api/auth/register",
        "POST /api/auth/login",
        "GET /api/auth/me",
        "GET /api/bootstrap",
        "GET /api/ai-status",
        "POST /api/ai-explain",
        "POST /api/nearby-clinics",
        "GET|POST /api/clinics",
        "POST /api/circles/:id/toggle",
        "POST|DELETE /api/posts",
        "POST /api/posts/:id/react|reply",
        "POST /api/polls/:id/vote",
        "POST /api/polls",
        "POST /api/journal",
        "POST /api/appointments",
        "GET|POST /api/questions",
        "POST /api/questions/:id/answer",
        "POST /api/games/score",
        "POST /api/stories/:id/applaud",
        "GET /api/analytics"
      ]
    });
  });

  return router;
}

module.exports = { createApiRouter };
