const ROOM_POLICIES = {
  "room-general": {
    roomId: "room-general",
    name: "Community Lounge",
    access: "all",
    badge: "Women & Men Both",
    description: "Open community room where women and men support each other and share daily wellness wins."
  },
  "room-women": {
    roomId: "room-women",
    name: "Women-Only Sanctuary",
    access: "women",
    badge: "Women Only",
    description: "Verified private space strictly for women (cycles, maternity, peer support). Men cannot enter or read."
  },
  "room-men": {
    roomId: "room-men",
    name: "Men-Only Brotherhood",
    access: "men",
    badge: "Men Only",
    description: "Verified private space strictly for men (heart health, stress, fitness, open talk). Women cannot enter or read."
  },
  "room-parents": {
    roomId: "room-parents",
    name: "Partners & Family Bridge",
    access: "all",
    badge: "Women & Men Both",
    description: "Shared room for husbands, wives, parents, and families caring together."
  }
};

function checkRoomAccess(roomId, user, { requireWrite = false } = {}) {
  const policy = ROOM_POLICIES[roomId];
  if (!policy) {
    return { ok: false, status: 404, code: "ROOM_NOT_FOUND", reason: "Chat room does not exist." };
  }

  if (policy.access === "women") {
    if (!user) {
      return {
        ok: false,
        status: 401,
        code: "AUTH_REQUIRED",
        reason: "Please sign in with a Women profile to enter the Women-Only Sanctuary."
      };
    }
    if (user.gender !== "women") {
      return {
        ok: false,
        status: 403,
        code: "WOMEN_ONLY",
        reason: "Access blocked: Women-Only Sanctuary is restricted exclusively to Women accounts."
      };
    }
  }

  if (policy.access === "men") {
    if (!user) {
      return {
        ok: false,
        status: 401,
        code: "AUTH_REQUIRED",
        reason: "Please sign in with a Men profile to enter the Men-Only Brotherhood."
      };
    }
    if (user.gender !== "men") {
      return {
        ok: false,
        status: 403,
        code: "MEN_ONLY",
        reason: "Access blocked: Men-Only Brotherhood is restricted exclusively to Men accounts."
      };
    }
  }

  if (requireWrite && !user) {
    return {
      ok: false,
      status: 401,
      code: "AUTH_REQUIRED",
      reason: "Please sign in (select Men or Women) to send live chat messages."
    };
  }

  return { ok: true, policy };
}

function getDmKey(userIdA, userIdB) {
  return `dm:${[String(userIdA), String(userIdB)].sort().join("__")}`;
}

function createChatStore() {
  const rooms = {
    "room-general": [
      {
        id: "msg-init-gen-1",
        roomId: "room-general",
        userId: "user-kavita",
        author: "Kavita Didi",
        role: "facilitator",
        gender: "women",
        text: "Welcome to the Open Community Lounge! Both women and men can chat together here in real time.",
        time: "09:15 AM"
      },
      {
        id: "msg-init-gen-2",
        roomId: "room-general",
        userId: "user-arjun",
        author: "Arjun Verma",
        role: "member",
        gender: "men",
        text: "Happy to be here! Learned so much about supporting my family's iron nutrition and heart health.",
        time: "09:18 AM"
      }
    ],
    "room-women": [
      {
        id: "msg-init-w-1",
        roomId: "room-women",
        userId: "user-kavita",
        author: "Kavita Didi",
        role: "facilitator",
        gender: "women",
        text: "Women-Only Sanctuary: Strictly verified for Women profiles. Feel safe sharing period, maternal, or health questions.",
        time: "09:20 AM"
      }
    ],
    "room-men": [
      {
        id: "msg-init-m-1",
        roomId: "room-men",
        userId: "user-arjun",
        author: "Arjun Verma",
        role: "member",
        gender: "men",
        text: "Men-Only Brotherhood: Safe space for men to talk openly about BP/sugar checks, fitness, stress, and sleep.",
        time: "09:22 AM"
      }
    ],
    "room-parents": [
      {
        id: "msg-init-p-1",
        roomId: "room-parents",
        userId: "user-priya",
        author: "Priya Sharma",
        role: "member",
        gender: "women",
        text: "Partners & Family Bridge: How are everyone's morning walks and ANC checkup plans going this week?",
        time: "09:25 AM"
      }
    ]
  };

  const directMessages = {};

  const getRoomMessages = (roomId) => rooms[roomId] || [];

  const appendRoomMessage = (roomId, user, rawText) => {
    const text = String(rawText || "").trim().slice(0, 600);
    if (!text) return null;
    const msg = {
      id: `live-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      roomId,
      userId: user.userId,
      author: user.name,
      role: user.role || "member",
      gender: user.gender === "men" ? "men" : "women",
      text,
      time: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })
    };
    if (!rooms[roomId]) rooms[roomId] = [];
    rooms[roomId].push(msg);
    if (rooms[roomId].length > 60) rooms[roomId].shift();
    return msg;
  };

  const getDmMessages = (userA, userB) => {
    const key = getDmKey(userA, userB);
    return directMessages[key] || [];
  };

  const appendDmMessage = (sender, recipientId, rawText) => {
    const text = String(rawText || "").trim().slice(0, 600);
    if (!text) return null;
    const dmKey = getDmKey(sender.userId, recipientId);
    const msg = {
      id: `dm-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      dmKey,
      fromUserId: sender.userId,
      fromName: sender.name,
      fromGender: sender.gender === "men" ? "men" : "women",
      fromRole: sender.role || "member",
      toUserId: String(recipientId),
      text,
      time: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })
    };
    if (!directMessages[dmKey]) directMessages[dmKey] = [];
    directMessages[dmKey].push(msg);
    if (directMessages[dmKey].length > 80) directMessages[dmKey].shift();
    return msg;
  };

  return {
    getRoomMessages,
    appendRoomMessage,
    getDmMessages,
    appendDmMessage
  };
}

module.exports = {
  ROOM_POLICIES,
  checkRoomAccess,
  getDmKey,
  createChatStore
};
