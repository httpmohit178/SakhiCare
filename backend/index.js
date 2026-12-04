require("dotenv").config();
const http = require("node:http");
const path = require("node:path");
const fs = require("node:fs");
const express = require("express");
const cors = require("cors");
const { Server } = require("socket.io");
const { initDatabase } = require("./config/db");
const { createApiRouter } = require("./routes/api");
const { securityHeaders, createRateLimiter } = require("./middleware/security");
const { verifyToken } = require("./middleware/auth");
const { ROOM_POLICIES, checkRoomAccess, createChatStore } = require("./services/chatRooms");

async function createExpressApp(options = {}) {
  const repo = await initDatabase(options);
  const chatStore = createChatStore();
  const app = express();
  const server = http.createServer(app);
  const io = new Server(server, {
    cors: { origin: "*", methods: ["GET", "POST", "DELETE"] }
  });

  // Map userId -> { profile, sockets: Set<socketId> } for live two-user presence
  const onlineUsers = new Map();

  const listOnlineUsers = () =>
    Array.from(onlineUsers.values()).map((entry) => ({
      ...entry.profile,
      socketsCount: entry.sockets.size
    }));

  const bindSocketUser = (socket, user) => {
    if (socket.user?.userId && onlineUsers.has(socket.user.userId)) {
      const prev = onlineUsers.get(socket.user.userId);
      prev.sockets.delete(socket.id);
      if (prev.sockets.size === 0) onlineUsers.delete(socket.user.userId);
      socket.leave(`user:${socket.user.userId}`);
    }
    socket.user = user || null;
    if (socket.user?.userId) {
      socket.join(`user:${socket.user.userId}`);
      const existing = onlineUsers.get(socket.user.userId);
      if (existing) {
        existing.profile = {
          userId: socket.user.userId,
          name: socket.user.name,
          role: socket.user.role || "member",
          gender: socket.user.gender || "women"
        };
        existing.sockets.add(socket.id);
      } else {
        onlineUsers.set(socket.user.userId, {
          profile: {
            userId: socket.user.userId,
            name: socket.user.name,
            role: socket.user.role || "member",
            gender: socket.user.gender || "women"
          },
          sockets: new Set([socket.id])
        });
      }
    }
    io.emit("presence:users", listOnlineUsers());
  };

  io.use((socket, next) => {
    const token = socket.handshake.auth?.token;
    if (token) {
      const decoded = verifyToken(token);
      if (decoded) {
        socket.user = {
          userId: decoded.userId,
          email: decoded.email,
          name: decoded.name,
          role: decoded.role || "member",
          gender: decoded.gender === "men" ? "men" : "women"
        };
      }
    }
    next();
  });

  io.on("connection", (socket) => {
    if (socket.user) bindSocketUser(socket, socket.user);
    socket.emit("presence:users", listOnlineUsers());

    socket.on("auth:sync", (token) => {
      const decoded = token ? verifyToken(token) : null;
      bindSocketUser(
        socket,
        decoded
          ? {
              userId: decoded.userId,
              email: decoded.email,
              name: decoded.name,
              role: decoded.role || "member",
              gender: decoded.gender === "men" ? "men" : "women"
            }
          : null
      );
      // Leave gated rooms if user no longer has access after role/gender switch
      for (const existing of Array.from(socket.rooms)) {
        if (ROOM_POLICIES[existing]) {
          const check = checkRoomAccess(existing, socket.user);
          if (!check.ok) socket.leave(existing);
        }
      }
    });

    socket.on("room:join", (roomId = "room-general") => {
      const target = ROOM_POLICIES[roomId] ? roomId : "room-general";
      const access = checkRoomAccess(target, socket.user);

      for (const existing of Array.from(socket.rooms)) {
        if (ROOM_POLICIES[existing]) socket.leave(existing);
      }

      if (!access.ok) {
        socket.emit("room:denied", {
          roomId: target,
          code: access.code,
          reason: access.reason
        });
        return;
      }

      socket.join(target);
      socket.emit("room:joined", { roomId: target, policy: access.policy });
      socket.emit("room:history", { roomId: target, messages: chatStore.getRoomMessages(target) });
      const count = io.sockets.adapter.rooms.get(target)?.size || 1;
      io.to(target).emit("room:presence", { roomId: target, onlineCount: count });
    });

    socket.on("chat:send", (payload = {}) => {
      const roomId = ROOM_POLICIES[payload.roomId] ? payload.roomId : "room-general";
      const access = checkRoomAccess(roomId, socket.user, { requireWrite: true });
      if (!access.ok) {
        socket.emit("chat:error", { roomId, code: access.code, error: access.reason });
        return;
      }
      const msg = chatStore.appendRoomMessage(roomId, socket.user, payload.text);
      if (!msg) return;
      io.to(roomId).emit("chat:message", msg);
    });

    socket.on("chat:typing", ({ roomId = "room-general" } = {}) => {
      const access = checkRoomAccess(roomId, socket.user, { requireWrite: true });
      if (!access.ok) return;
      socket.to(roomId).emit("chat:typing", {
        roomId,
        author: socket.user.name,
        gender: socket.user.gender
      });
    });

    // Direct 1-to-1 peer communication (Friend-Request Gated)
    socket.on("dm:join", async ({ peerId } = {}) => {
      if (!socket.user) {
        socket.emit("dm:denied", {
          peerId,
          code: "AUTH_REQUIRED",
          reason: "Sign in to chat 1-on-1 with friends."
        });
        return;
      }
      if (!peerId) return;
      const friends = await repo.areFriends(socket.user.userId, peerId);
      if (!friends) {
        socket.emit("dm:denied", {
          peerId,
          code: "FRIEND_REQUIRED",
          reason: "You must be accepted same-track friends to unlock private chat."
        });
        return;
      }
      socket.emit("dm:history", {
        peerId,
        messages: chatStore.getDmMessages(socket.user.userId, peerId)
      });
    });

    socket.on("dm:send", async ({ peerId, text } = {}) => {
      if (!socket.user) {
        socket.emit("dm:denied", { peerId, code: "AUTH_REQUIRED", reason: "Sign in to send direct messages." });
        return;
      }
      if (!peerId) return;
      const friends = await repo.areFriends(socket.user.userId, peerId);
      if (!friends) {
        socket.emit("dm:denied", {
          peerId,
          code: "FRIEND_REQUIRED",
          reason: "Send & accept a same-track Friend Request first before chatting 1-on-1."
        });
        return;
      }
      const msg = chatStore.appendDmMessage(socket.user, peerId, text);
      if (!msg) return;
      io.to(`user:${socket.user.userId}`).to(`user:${peerId}`).emit("dm:message", msg);
    });

    // Friend Group Chat Real-Time Socket.IO Handlers
    socket.on("group:join", async ({ groupId } = {}) => {
      if (!socket.user) {
        socket.emit("group:denied", {
          groupId,
          code: "AUTH_REQUIRED",
          reason: "Sign in to join Friend Group Chats."
        });
        return;
      }
      if (!groupId) return;
      const res = await repo.joinGroup(groupId, socket.user);
      if (res.error) {
        socket.emit("group:denied", {
          groupId,
          code: res.status === 403 ? "GROUP_GENDER_RESTRICTED" : "GROUP_ERROR",
          reason: res.error
        });
        return;
      }
      socket.join(`group:${groupId}`);
      socket.emit("group:history", { groupId, messages: res.group.messages || [] });
    });

    socket.on("group:send", async ({ groupId, text } = {}) => {
      if (!socket.user) {
        socket.emit("group:denied", { groupId, code: "AUTH_REQUIRED", reason: "Sign in to send group messages." });
        return;
      }
      if (!groupId) return;
      const res = await repo.addGroupMessage(groupId, socket.user, text);
      if (res.error) {
        socket.emit("group:denied", { groupId, reason: res.error });
        return;
      }
      io.to(`group:${groupId}`).emit("group:message", res.message);
    });

    // Real-Time WebRTC Peer Audio/Video Call Signaling (Friends-Only Verified)
    socket.on("rtc:call-invite", async ({ peerId, mode = "video" } = {}) => {
      if (!socket.user || !peerId) return;
      const friends = await repo.areFriends(socket.user.userId, peerId);
      if (!friends) {
        socket.emit("rtc:denied", { peerId, reason: "Accept a Friend Request before calling 1-on-1." });
        return;
      }
      io.to(`user:${peerId}`).emit("rtc:incoming-call", {
        fromUserId: socket.user.userId,
        fromName: socket.user.name,
        fromGender: socket.user.gender,
        mode
      });
    });

    socket.on("rtc:call-response", ({ peerId, accepted } = {}) => {
      if (!socket.user || !peerId) return;
      io.to(`user:${peerId}`).emit("rtc:call-response", {
        fromUserId: socket.user.userId,
        fromName: socket.user.name,
        accepted: Boolean(accepted)
      });
    });

    socket.on("rtc:offer", ({ peerId, sdp } = {}) => {
      if (!socket.user || !peerId || !sdp) return;
      io.to(`user:${peerId}`).emit("rtc:offer", { fromUserId: socket.user.userId, sdp });
    });

    socket.on("rtc:answer", ({ peerId, sdp } = {}) => {
      if (!socket.user || !peerId || !sdp) return;
      io.to(`user:${peerId}`).emit("rtc:answer", { fromUserId: socket.user.userId, sdp });
    });

    socket.on("rtc:ice", ({ peerId, candidate } = {}) => {
      if (!socket.user || !peerId || !candidate) return;
      io.to(`user:${peerId}`).emit("rtc:ice", { fromUserId: socket.user.userId, candidate });
    });

    socket.on("rtc:hangup", ({ peerId } = {}) => {
      if (!socket.user || !peerId) return;
      io.to(`user:${peerId}`).emit("rtc:hangup", { fromUserId: socket.user.userId });
    });

    socket.on("disconnecting", () => {
      for (const r of socket.rooms) {
        if (ROOM_POLICIES[r]) {
          const count = Math.max(0, (io.sockets.adapter.rooms.get(r)?.size || 1) - 1);
          socket.to(r).emit("room:presence", { roomId: r, onlineCount: count });
        }
      }
      if (socket.user?.userId && onlineUsers.has(socket.user.userId)) {
        const entry = onlineUsers.get(socket.user.userId);
        entry.sockets.delete(socket.id);
        if (entry.sockets.size === 0) onlineUsers.delete(socket.user.userId);
        io.emit("presence:users", listOnlineUsers());
      }
    });
  });

  app.use(securityHeaders);
  app.use(cors());
  app.use(express.json({ limit: "1mb" }));
  app.use(
    "/api",
    createRateLimiter({ windowMs: 60_000, maxRequests: 240 }),
    createApiRouter(repo, io, { chatStore, listOnlineUsers })
  );

  const frontendDist = path.join(__dirname, "..", "frontend", "dist");
  if (fs.existsSync(frontendDist)) {
    app.use(express.static(frontendDist));
    app.get("*", (req, res, next) => {
      if (req.path.startsWith("/api")) return next();
      res.sendFile(path.join(frontendDist, "index.html"));
    });
  }

  app.use((err, _req, res, _next) => {
    res.status(500).json({ error: err.message || "Internal server error" });
  });

  return { app, server, io, repo };
}

if (require.main === module) {
  const port = Number(process.env.PORT || 5000);
  createExpressApp({ mongoUri: process.env.MONGODB_URI || "mongodb://127.0.0.1:27017/sakhicare" })
    .then(({ server, repo }) => {
      server.listen(port, () => {
        console.log(`MitraWell + Socket.IO server running at http://localhost:${port} (DB mode: ${repo.mode})`);
      });
    })
    .catch((err) => {
      console.error("Failed to start server:", err);
      process.exit(1);
    });
}

module.exports = { createExpressApp };
