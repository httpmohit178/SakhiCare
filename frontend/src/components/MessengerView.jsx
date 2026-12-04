import React, { useCallback, useEffect, useRef, useState } from "react";
import { io } from "socket.io-client";
import {
  Check,
  CheckCircle2,
  Clock,
  Columns2,
  Lock,
  MessageSquareHeart,
  Mic,
  MicOff,
  Phone,
  PhoneOff,
  Plus,
  Radio,
  Send,
  Shield,
  ShieldAlert,
  Sparkles,
  UserCheck,
  UserMinus,
  UserPlus,
  Users,
  Video,
  VideoOff,
  X
} from "lucide-react";
import { apiRequest } from "../api";
import { getSocket } from "../socket";
import UserAvatar, { AvatarGroup } from "./UserAvatar";

const API_BASE = (import.meta.env.VITE_API_URL || "").replace(/\/$/, "");
const SOCKET_URL = API_BASE;

const CHANNELS = [
  {
    id: "room-general",
    label: "Community Lounge",
    badge: "Women & Men Both",
    access: "all",
    desc: "Shared open room where women and men collaborate & share daily wins."
  },
  {
    id: "room-parents",
    label: "Partners & Family Bridge",
    badge: "Women & Men Both",
    access: "all",
    desc: "Husbands, wives, parents, and caregivers supporting family health together."
  },
  {
    id: "room-women",
    label: "Women's private room",
    badge: "Women only · private",
    access: "women",
    desc: "A quieter women-only space for cycles, maternity, support, and everyday wellness."
  },
  {
    id: "room-men",
    label: "Men's private room",
    badge: "Men only · private",
    access: "men",
    desc: "A private room for men's heart health, sleep, stress, movement, and open conversation."
  }
];

const QUICK_REPLIES = [
  "Great health tip! Thank you.",
  "Just completed my daily water & walk goal!",
  "Anyone joining this weekend's audio Q&A?",
  "Sending strength & encouragement!"
];

async function paneApi(path, token, options = {}) {
  const res = await fetch(`${API_BASE}${path}`, {
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {})
    },
    ...options
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || `Request failed (${res.status})`);
  return data;
}

function DualUserPane({ demoEmail, demoGender, titleLabel, badgeClass, channelOrDm, peerId, showToast }) {
  const [status, setStatus] = useState("Connecting real Socket.IO...");
  const [user, setUser] = useState(null);
  const [token, setToken] = useState("");
  const [messages, setMessages] = useState([]);
  const [denied, setDenied] = useState(null);
  const [dmDenied, setDmDenied] = useState(null);
  const [peerRel, setPeerRel] = useState({ friendStatus: "none", requestId: null });
  const [draft, setDraft] = useState("");
  const sockRef = useRef(null);
  const endRef = useRef(null);

  const refreshPeerRel = useCallback(
    async (tok) => {
      if (!tok) return;
      try {
        const data = await paneApi("/api/chat/peers", tok);
        const target = (data.peers || []).find((p) => p.userId === peerId);
        setPeerRel({
          friendStatus: target?.friendStatus || "none",
          requestId: target?.requestId || null
        });
      } catch {
        // ignore
      }
    },
    [peerId]
  );

  useEffect(() => {
    let cancelled = false;
    let sock = null;

    async function boot() {
      try {
        const res = await apiRequest("/api/auth/login", {
          method: "POST",
          body: JSON.stringify({ email: demoEmail, password: "SakhiDemo@123", gender: demoGender })
        });
        if (cancelled) return;
        setUser(res.user);
        setToken(res.token);
        await refreshPeerRel(res.token);

        sock = io(SOCKET_URL || undefined, {
          transports: ["websocket", "polling"],
          forceNew: true,
          auth: { token: res.token }
        });
        sockRef.current = sock;

        sock.on("connect", () => setStatus("Socket.IO Connected"));
        sock.on("disconnect", () => setStatus("Disconnected"));

        sock.on("room:joined", () => setDenied(null));
        sock.on("room:denied", (err) => {
          setMessages([]);
          setDenied(err);
        });
        sock.on("room:history", (payload) => {
          setDenied(null);
          setMessages(Array.isArray(payload?.messages) ? payload.messages : Array.isArray(payload) ? payload : []);
        });
        sock.on("chat:message", (msg) => {
          setMessages((prev) => (prev.some((m) => m.id === msg.id) ? prev : [...prev, msg]));
        });
        sock.on("dm:denied", (err) => {
          setMessages([]);
          setDmDenied(err);
        });
        sock.on("dm:history", (payload) => {
          setDmDenied(null);
          setMessages(Array.isArray(payload?.messages) ? payload.messages : []);
        });
        sock.on("dm:message", (msg) => {
          setMessages((prev) => (prev.some((m) => m.id === msg.id) ? prev : [...prev, msg]));
        });
        sock.on("friend:updated", async () => {
          await refreshPeerRel(res.token);
          if (sockRef.current && channelOrDm === "dm") {
            sockRef.current.emit("dm:join", { peerId });
          }
        });
      } catch (err) {
        if (!cancelled) setStatus(`Error: ${err.message}`);
      }
    }

    boot();
    return () => {
      cancelled = true;
      if (sock) sock.disconnect();
    };
  }, [demoEmail, demoGender, refreshPeerRel]);

  useEffect(() => {
    const sock = sockRef.current;
    if (!sock || !user) return;
    setDenied(null);
    setDmDenied(null);
    setMessages([]);
    if (channelOrDm === "dm") {
      refreshPeerRel(token);
      sock.emit("dm:join", { peerId });
    } else {
      sock.emit("room:join", channelOrDm);
    }
  }, [channelOrDm, peerId, user, token, refreshPeerRel]);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const sendMsg = (e) => {
    e.preventDefault();
    const sock = sockRef.current;
    if (!sock || !draft.trim()) return;
    if (channelOrDm === "dm") {
      sock.emit("dm:send", { peerId, text: draft.trim() });
    } else {
      sock.emit("chat:send", { roomId: channelOrDm, text: draft.trim() });
    }
    setDraft("");
    showToast(`${user?.name || "User"} sent live message via Socket.IO`);
  };

  const handlePaneFriendAction = async (actionType) => {
    try {
      if (actionType === "send") {
        await paneApi("/api/friends/request", token, {
          method: "POST",
          body: JSON.stringify({ toUserId: peerId })
        });
        showToast(`${user?.name} sent a Friend Request!`);
      } else if (peerRel.requestId) {
        await paneApi(`/api/friends/${peerRel.requestId}/respond`, token, {
          method: "POST",
          body: JSON.stringify({ action: actionType })
        });
        showToast(actionType === "accept" ? `${user?.name} accepted Friend Request! DM Unlocked!` : "Updated friend status.");
      }
      await refreshPeerRel(token);
      if (channelOrDm === "dm" && sockRef.current) {
        sockRef.current.emit("dm:join", { peerId });
      }
    } catch (err) {
      showToast(err.message);
    }
  };

  const isLocked = channelOrDm === "dm" ? Boolean(dmDenied || peerRel.friendStatus !== "accepted") : Boolean(denied);

  return (
    <div className="phone-pane">
      <div className="phone-header" style={{ background: "var(--surface-soft)" }}>
        <div style={{ display: "flex", alignItems: "center", gap: "0.55rem" }}>
          <UserAvatar name={titleLabel} gender={demoGender} size={36} online />
          <div>
            <strong style={{ fontSize: "0.88rem" }}>{titleLabel}</strong>
            <div className="muted" style={{ fontSize: "0.73rem" }}>{status}</div>
          </div>
        </div>
        <span className={`badge ${badgeClass}`}>{demoGender === "men" ? "Men JWT" : "Women JWT"}</span>
      </div>

      {channelOrDm !== "dm" && denied ? (
        <div className="chat-lock-box" style={{ height: "255px", margin: "0.65rem" }}>
          <ShieldAlert size={26} color="var(--danger)" />
          <strong style={{ fontSize: "0.9rem" }}>Server Blocked (403 Forbidden)</strong>
          <p className="muted" style={{ fontSize: "0.8rem", margin: 0 }}>{denied.reason}</p>
        </div>
      ) : channelOrDm === "dm" && peerRel.friendStatus !== "accepted" ? (
        <div className="chat-lock-box" style={{ height: "255px", margin: "0.65rem" }}>
          <UserPlus size={26} color="var(--plum)" />
          <strong style={{ fontSize: "0.9rem" }}>
            {peerRel.friendStatus === "pending_incoming"
              ? "Incoming Friend Request!"
              : peerRel.friendStatus === "pending_outgoing"
              ? "Friend Request Pending..."
              : "Friends-Only Direct Chat"}
          </strong>
          <p className="muted" style={{ fontSize: "0.79rem", margin: 0 }}>
            {peerRel.friendStatus === "pending_incoming"
              ? "Accept the request below to unlock 1-on-1 messaging."
              : peerRel.friendStatus === "pending_outgoing"
              ? "Waiting for acceptance in the opposite pane."
              : "Send a Friend Request before starting 1-on-1 DM."}
          </p>
          <div style={{ display: "flex", gap: "0.4rem", marginTop: "0.25rem" }}>
            {peerRel.friendStatus === "none" && (
              <button type="button" className="btn btn-primary btn-sm" onClick={() => handlePaneFriendAction("send")}>
                <UserPlus size={13} /> Send Friend Request
              </button>
            )}
            {peerRel.friendStatus === "pending_outgoing" && (
              <button type="button" className="btn btn-secondary btn-sm" onClick={() => handlePaneFriendAction("cancel")}>
                <X size={13} /> Cancel Request
              </button>
            )}
            {peerRel.friendStatus === "pending_incoming" && (
              <>
                <button type="button" className="btn btn-sage btn-sm" onClick={() => handlePaneFriendAction("accept")}>
                  <Check size={13} /> Accept &amp; Chat
                </button>
                <button type="button" className="btn btn-secondary btn-sm" onClick={() => handlePaneFriendAction("decline")}>
                  Decline
                </button>
              </>
            )}
          </div>
        </div>
      ) : (
        <div className="live-chat-box" style={{ height: "255px", margin: "0.65rem" }}>
          {messages.length === 0 ? (
            <div className="muted" style={{ textAlign: "center", marginTop: "2.4rem", fontSize: "0.82rem" }}>
              {channelOrDm === "dm" ? "Friends connected! Say hello 1-on-1." : "Connected! Type below to test live 2-user WebSocket sync."}
            </div>
          ) : (
            messages.map((m) => {
              const senderId = m.userId || m.fromUserId;
              const senderName = m.author || m.fromName;
              const senderGender = m.gender || m.fromGender;
              const senderRole = m.role || m.fromRole || "member";
              const isMine = user?.userId && senderId === user.userId;
              return (
                <div key={m.id} className={`chat-msg-row ${isMine ? "mine" : ""}`}>
                  <UserAvatar name={senderName} gender={senderGender} role={senderRole} size={30} online />
                  <div className={`live-msg ${isMine ? "mine" : ""}`}>
                    <div className="post-meta" style={{ marginBottom: "0.14rem" }}>
                      <strong style={{ fontSize: "0.8rem" }}>
                        {isMine ? "You" : senderName}{" "}
                        <span
                          className={`badge ${senderGender === "men" ? "badge-indigo" : "badge-plum"}`}
                          style={{ fontSize: "0.64rem", padding: "0.06rem 0.35rem" }}
                        >
                          {senderGender === "men" ? "Man" : "Woman"}
                        </span>
                      </strong>
                      <span className="muted" style={{ fontSize: "0.7rem" }}>{m.time}</span>
                    </div>
                    <div style={{ fontSize: "0.84rem" }}>{m.text}</div>
                  </div>
                </div>
              );
            })
          )}
          <div ref={endRef} />
        </div>
      )}

      <form onSubmit={sendMsg} style={{ display: "flex", gap: "0.4rem", padding: "0 0.65rem 0.65rem" }}>
        <input
          type="text"
          disabled={isLocked}
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          placeholder={isLocked ? "Locked — Friends / Track verification required" : `Type as ${user?.name || "..."}...`}
        />
        <button type="submit" disabled={isLocked} className="btn btn-primary btn-sm">
          <Send size={13} />
        </button>
      </form>
    </div>
  );
}

export default function MessengerView({ state, onOpenAuth, showToast, showDemo = true }) {
  const [viewMode, setViewMode] = useState("messenger");
  const [chatKind, setChatKind] = useState("channel"); // "channel" | "dm" | "group"
  const [activeChannelId, setActiveChannelId] = useState("room-general");
  const [messages, setMessages] = useState([]);
  const [denied, setDenied] = useState(null);
  const [dmDenied, setDmDenied] = useState(null);
  const [groupDenied, setGroupDenied] = useState(null);
  const [onlineCount, setOnlineCount] = useState(1);
  const [typingAuthor, setTypingAuthor] = useState("");
  const [draft, setDraft] = useState("");
  const [peers, setPeers] = useState([]);
  const [onlineUserIds, setOnlineUserIds] = useState([]);
  const [activePeerId, setActivePeerId] = useState("");
  const [dmMessages, setDmMessages] = useState([]);
  const [groups, setGroups] = useState([]);
  const [activeGroupId, setActiveGroupId] = useState("");
  const [groupMessages, setGroupMessages] = useState([]);
  const [splitTarget, setSplitTarget] = useState("dm");

  // Create Friend Group Modal
  const [groupModalOpen, setGroupModalOpen] = useState(false);
  const [newGroupName, setNewGroupName] = useState("");
  const [newGroupAudience, setNewGroupAudience] = useState("all");
  const [newGroupMemberIds, setNewGroupMemberIds] = useState([]);

  // WebRTC Peer Audio/Video Consult State
  const [callState, setCallState] = useState("idle"); // "idle" | "calling" | "ringing" | "active"
  const [callPeer, setCallPeer] = useState(null);
  const [callMode, setCallMode] = useState("video");
  const [callSeconds, setCallSeconds] = useState(0);
  const [micMuted, setMicMuted] = useState(false);
  const [camOff, setCamOff] = useState(false);
  const [mediaNotice, setMediaNotice] = useState("");
  const pcRef = useRef(null);
  const localStreamRef = useRef(null);
  const localVideoRef = useRef(null);
  const remoteVideoRef = useRef(null);

  const feedEndRef = useRef(null);

  const loadPeers = useCallback(async () => {
    try {
      const data = await apiRequest("/api/chat/peers");
      const list = (data.peers || []).filter((p) => p.userId !== state.user?.userId);
      setPeers(list);
      setActivePeerId((prev) => (prev && list.some((p) => p.userId === prev) ? prev : list[0]?.userId || ""));
    } catch {
      // ignore offline
    }
  }, [state.user?.userId]);

  const loadGroups = useCallback(async () => {
    try {
      const data = await apiRequest("/api/groups");
      const list = data.groups || [];
      setGroups(list);
      setActiveGroupId((prev) => (prev && list.some((g) => g.groupId === prev) ? prev : list[0]?.groupId || ""));
    } catch {
      // ignore offline
    }
  }, []);

  useEffect(() => {
    loadPeers();
    loadGroups();
  }, [loadPeers, loadGroups]);

  useEffect(() => {
    const socket = getSocket();
    if (chatKind === "channel") {
      setDenied(null);
      socket.emit("room:join", activeChannelId);
    }

    const onJoined = () => setDenied(null);
    const onDenied = (err) => {
      if (err?.roomId === activeChannelId) {
        setMessages([]);
        setDenied(err);
      }
    };
    const onHistory = (payload) => {
      if (Array.isArray(payload)) setMessages(payload);
      else if (payload?.roomId === activeChannelId) {
        setDenied(null);
        setMessages(Array.isArray(payload.messages) ? payload.messages : []);
      }
    };
    const onMsg = (msg) => {
      if (msg.roomId === activeChannelId) {
        setMessages((prev) => (prev.some((m) => m.id === msg.id) ? prev : [...prev, msg]));
      }
    };
    const onPresence = (data) => {
      if (data.roomId === activeChannelId) setOnlineCount(data.onlineCount || 1);
    };
    const onTyping = ({ roomId, author }) => {
      if (roomId && roomId !== activeChannelId) return;
      setTypingAuthor(author);
      setTimeout(() => setTypingAuthor(""), 1600);
    };
    const onUsers = (list) => setOnlineUserIds(Array.isArray(list) ? list.map((u) => u.userId) : []);

    const onDmDenied = (err) => {
      if (!err?.peerId || err.peerId === activePeerId) {
        setDmMessages([]);
        setDmDenied(err);
      }
    };
    const onDmHistory = (payload) => {
      if (payload?.peerId === activePeerId) {
        setDmDenied(null);
        setDmMessages(Array.isArray(payload.messages) ? payload.messages : []);
      }
    };
    const onDmMsg = (msg) => {
      const matches =
        (msg.fromUserId === activePeerId && msg.toUserId === state.user?.userId) ||
        (msg.fromUserId === state.user?.userId && msg.toUserId === activePeerId);
      if (matches) {
        setDmMessages((prev) => (prev.some((m) => m.id === msg.id) ? prev : [...prev, msg]));
      } else if (msg.toUserId === state.user?.userId) {
        showToast(`New message from friend ${msg.fromName}`);
      }
    };

    const onGroupCreated = (grp) => {
      setGroups((prev) => (prev.some((g) => g.groupId === grp.groupId) ? prev : [grp, ...prev]));
    };
    const onGroupDenied = (err) => {
      if (!err?.groupId || err.groupId === activeGroupId) {
        setGroupMessages([]);
        setGroupDenied(err);
      }
    };
    const onGroupHistory = (payload) => {
      if (payload?.groupId === activeGroupId) {
        setGroupDenied(null);
        setGroupMessages(Array.isArray(payload.messages) ? payload.messages : []);
      }
    };
    const onGroupMsg = (msg) => {
      if (msg.groupId === activeGroupId) {
        setGroupMessages((prev) => (prev.some((m) => m.id === msg.id) ? prev : [...prev, msg]));
      }
    };

    const onFriendUpdated = (evt) => {
      loadPeers();
      if (chatKind === "dm" && activePeerId) {
        setDmDenied(null);
        socket.emit("dm:join", { peerId: activePeerId });
      }
      if (evt?.type === "requested" && evt.request?.toUserId === state.user?.userId) {
        showToast(`${evt.request.fromName} sent you a Friend Request!`);
      } else if (evt?.type === "accept") {
        showToast("Friend Request accepted! 1-on-1 chat unlocked.");
      }
    };

    socket.on("room:joined", onJoined);
    socket.on("room:denied", onDenied);
    socket.on("room:history", onHistory);
    socket.on("chat:message", onMsg);
    socket.on("room:presence", onPresence);
    socket.on("chat:typing", onTyping);
    socket.on("presence:users", onUsers);
    socket.on("dm:denied", onDmDenied);
    socket.on("dm:history", onDmHistory);
    socket.on("dm:message", onDmMsg);
    socket.on("group:created", onGroupCreated);
    socket.on("group:denied", onGroupDenied);
    socket.on("group:history", onGroupHistory);
    socket.on("group:message", onGroupMsg);
    socket.on("friend:updated", onFriendUpdated);

    if (chatKind === "dm" && state.user && activePeerId) {
      setDmDenied(null);
      socket.emit("dm:join", { peerId: activePeerId });
    }
    if (chatKind === "group" && state.user && activeGroupId) {
      setGroupDenied(null);
      socket.emit("group:join", { groupId: activeGroupId });
    }

    return () => {
      socket.off("room:joined", onJoined);
      socket.off("room:denied", onDenied);
      socket.off("room:history", onHistory);
      socket.off("chat:message", onMsg);
      socket.off("room:presence", onPresence);
      socket.off("chat:typing", onTyping);
      socket.off("presence:users", onUsers);
      socket.off("dm:denied", onDmDenied);
      socket.off("dm:history", onDmHistory);
      socket.off("dm:message", onDmMsg);
      socket.off("group:created", onGroupCreated);
      socket.off("group:denied", onGroupDenied);
      socket.off("group:history", onGroupHistory);
      socket.off("group:message", onGroupMsg);
      socket.off("friend:updated", onFriendUpdated);
    };
  }, [chatKind, activeChannelId, activePeerId, activeGroupId, state.user?.userId, state.user?.gender, loadPeers, showToast]);

  const cleanupCall = useCallback(() => {
    if (pcRef.current) {
      try { pcRef.current.close(); } catch {}
      pcRef.current = null;
    }
    if (localStreamRef.current) {
      localStreamRef.current.getTracks().forEach((tr) => tr.stop());
      localStreamRef.current = null;
    }
    setCallState("idle");
    setCallPeer(null);
    setCallSeconds(0);
    setMicMuted(false);
    setCamOff(false);
  }, []);

  useEffect(() => {
    if (callState !== "active") return undefined;
    const id = setInterval(() => setCallSeconds((s) => s + 1), 1000);
    return () => clearInterval(id);
  }, [callState]);

  const acquireMediaOrFallback = useCallback(async (mode) => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: true,
        video: mode === "video"
      });
      setMediaNotice("Live Hardware Camera & Mic Connected");
      return stream;
    } catch {
      setMediaNotice("Virtual P2P Canvas Stream (No Camera/Mic Hardware)");
      if (typeof document !== "undefined") {
        const canvas = document.createElement("canvas");
        canvas.width = 320;
        canvas.height = 180;
        const ctx = canvas.getContext("2d");
        if (ctx) {
          ctx.fillStyle = "#0f172a";
          ctx.fillRect(0, 0, 320, 180);
          ctx.fillStyle = "#2dd4bf";
          ctx.font = "bold 18px sans-serif";
            ctx.fillText("SakhiCare · peer call", 44, 96);
        }
        if (typeof canvas.captureStream === "function") {
          return canvas.captureStream(10);
        }
      }
      return null;
    }
  }, []);

  const createPeerConnection = useCallback((targetPeerId, localStream) => {
    const pc = new RTCPeerConnection({
      iceServers: [{ urls: "stun:stun.l.google.com:19302" }]
    });
    if (localStream) {
      localStream.getTracks().forEach((track) => pc.addTrack(track, localStream));
    }
    pc.onicecandidate = (evt) => {
      if (evt.candidate) {
        getSocket().emit("rtc:ice", { peerId: targetPeerId, candidate: evt.candidate });
      }
    };
    pc.ontrack = (evt) => {
      if (remoteVideoRef.current && evt.streams?.[0]) {
        remoteVideoRef.current.srcObject = evt.streams[0];
      }
    };
    pcRef.current = pc;
    return pc;
  }, []);

  const startCall = async (mode = "video") => {
    if (!state.user || !activePeer || activePeer.friendStatus !== "accepted") {
      showToast("Accept a Friend Request first before starting a voice/video call.");
      return;
    }
    setCallMode(mode);
    setCallPeer({ userId: activePeer.userId, name: activePeer.name, gender: activePeer.gender });
    setCallState("calling");
    getSocket().emit("rtc:call-invite", { peerId: activePeer.userId, mode });
    showToast(`Calling ${activePeer.name} via WebRTC...`);
  };

  const acceptIncomingCall = async () => {
    if (!callPeer) return;
    setCallState("active");
    const stream = await acquireMediaOrFallback(callMode);
    localStreamRef.current = stream;
    if (localVideoRef.current && stream) localVideoRef.current.srcObject = stream;
    createPeerConnection(callPeer.userId, stream);
    getSocket().emit("rtc:call-response", { peerId: callPeer.userId, accepted: true });
  };

  const endCall = () => {
    if (callPeer?.userId) {
      getSocket().emit("rtc:hangup", { peerId: callPeer.userId });
    }
    cleanupCall();
    showToast("Call ended cleanly.");
  };

  useEffect(() => {
    const socket = getSocket();
    const onIncoming = (payload) => {
      setCallPeer({ userId: payload.fromUserId, name: payload.fromName, gender: payload.fromGender });
      setCallMode(payload.mode || "video");
      setCallState("ringing");
      showToast(`Incoming WebRTC ${payload.mode} call from ${payload.fromName}`);
    };
    const onResp = async ({ fromUserId, accepted }) => {
      if (!accepted) {
        cleanupCall();
        showToast("Call was declined.");
        return;
      }
      setCallState("active");
      const stream = await acquireMediaOrFallback(callMode);
      localStreamRef.current = stream;
      if (localVideoRef.current && stream) localVideoRef.current.srcObject = stream;
      const pc = createPeerConnection(fromUserId, stream);
      const offer = await pc.createOffer();
      await pc.setLocalDescription(offer);
      socket.emit("rtc:offer", { peerId: fromUserId, sdp: offer });
    };
    const onOffer = async ({ fromUserId, sdp }) => {
      let pc = pcRef.current;
      if (!pc) {
        const stream = await acquireMediaOrFallback(callMode);
        localStreamRef.current = stream;
        if (localVideoRef.current && stream) localVideoRef.current.srcObject = stream;
        pc = createPeerConnection(fromUserId, stream);
      }
      await pc.setRemoteDescription(new RTCSessionDescription(sdp));
      const answer = await pc.createAnswer();
      await pc.setLocalDescription(answer);
      socket.emit("rtc:answer", { peerId: fromUserId, sdp: answer });
      setCallState("active");
    };
    const onAnswer = async ({ sdp }) => {
      if (pcRef.current) {
        await pcRef.current.setRemoteDescription(new RTCSessionDescription(sdp));
      }
    };
    const onIce = async ({ candidate }) => {
      if (pcRef.current && candidate) {
        try { await pcRef.current.addIceCandidate(new RTCIceCandidate(candidate)); } catch {}
      }
    };
    const onHangup = () => {
      cleanupCall();
      showToast("Peer ended the call.");
    };
    const onRtcDenied = (err) => {
      cleanupCall();
      if (err?.reason) showToast(err.reason);
    };

    socket.on("rtc:incoming-call", onIncoming);
    socket.on("rtc:call-response", onResp);
    socket.on("rtc:offer", onOffer);
    socket.on("rtc:answer", onAnswer);
    socket.on("rtc:ice", onIce);
    socket.on("rtc:hangup", onHangup);
    socket.on("rtc:denied", onRtcDenied);

    return () => {
      socket.off("rtc:incoming-call", onIncoming);
      socket.off("rtc:call-response", onResp);
      socket.off("rtc:offer", onOffer);
      socket.off("rtc:answer", onAnswer);
      socket.off("rtc:ice", onIce);
      socket.off("rtc:hangup", onHangup);
      socket.off("rtc:denied", onRtcDenied);
    };
  }, [callMode, acquireMediaOrFallback, createPeerConnection, cleanupCall, showToast]);

  useEffect(() => {
    feedEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, dmMessages, groupMessages, chatKind]);

  const handleSend = (textOverride) => {
    if (!state.user) {
      showToast("Sign in as Women or Men to send messages.");
      onOpenAuth();
      return;
    }
    const text = (textOverride ?? draft).trim();
    if (!text) return;
    if (chatKind === "channel") {
      getSocket().emit("chat:send", { roomId: activeChannelId, text });
    } else if (chatKind === "dm" && activePeerId) {
      getSocket().emit("dm:send", { peerId: activePeerId, text });
    } else if (chatKind === "group" && activeGroupId) {
      getSocket().emit("group:send", { groupId: activeGroupId, text });
    }
    if (!textOverride) setDraft("");
  };

  const sendFriendRequest = async (peerId) => {
    if (!state.user) {
      onOpenAuth();
      return;
    }
    try {
      const res = await apiRequest("/api/friends/request", {
        method: "POST",
        body: JSON.stringify({ toUserId: peerId })
      });
      await loadPeers();
      showToast(res.autoAccepted ? "Friend request mutually accepted!" : "Friend Request sent!");
    } catch (err) {
      showToast(err.message);
    }
  };

  const respondFriend = async (requestId, action) => {
    try {
      await apiRequest(`/api/friends/${requestId}/respond`, {
        method: "POST",
        body: JSON.stringify({ action })
      });
      await loadPeers();
      if (action === "accept" && activePeerId) {
        setDmDenied(null);
        getSocket().emit("dm:join", { peerId: activePeerId });
      }
      showToast(
        action === "accept"
          ? "Friend Request accepted! You can chat 1-on-1 now."
          : action === "unfriend"
          ? "Removed friend connection."
          : "Friend request updated."
      );
    } catch (err) {
      showToast(err.message);
    }
  };

  const handleCreateGroup = async (e) => {
    e.preventDefault();
    if (!state.user) {
      onOpenAuth();
      return;
    }
    if (newGroupName.trim().length < 2) {
      showToast("Enter a group name (2+ characters).");
      return;
    }
    try {
      const data = await apiRequest("/api/groups", {
        method: "POST",
        body: JSON.stringify({
          name: newGroupName.trim(),
          audience: newGroupAudience,
          memberIds: newGroupMemberIds
        })
      });
      setGroups((prev) => (prev.some((g) => g.groupId === data.group.groupId) ? prev : [data.group, ...prev]));
      setChatKind("group");
      setActiveGroupId(data.group.groupId);
      setGroupModalOpen(false);
      setNewGroupName("");
      setNewGroupMemberIds([]);
      showToast(`Created Friend Group "${data.group.name}"!`);
    } catch (err) {
      showToast(err.message);
    }
  };

  const activeChannel = CHANNELS.find((c) => c.id === activeChannelId) || CHANNELS[0];
  const activePeer = peers.find((p) => p.userId === activePeerId);
  const activeGroup = groups.find((g) => g.groupId === activeGroupId);
  const shownMessages = chatKind === "channel" ? messages : chatKind === "dm" ? dmMessages : groupMessages;

  const incomingRequests = peers.filter((p) => p.friendStatus === "pending_incoming");
  const outgoingRequests = peers.filter((p) => p.friendStatus === "pending_outgoing");
  const acceptedFriends = peers.filter((p) => p.friendStatus === "accepted");
  const unconnectedPeers = peers.filter((p) => p.friendStatus === "none");
  const isDmUnlocked = Boolean(state.user && activePeer?.friendStatus === "accepted" && !dmDenied);

  return (
    <>
      <div className="card" style={{ marginBottom: "1rem", display: "flex", flexWrap: "wrap", justifyContent: "space-between", alignItems: "center", gap: "0.75rem" }}>
        <div>
          <span className="badge badge-sage">
            <Radio size={12} /> SAME-TRACK FRIENDS · COMMUNITY FOR EVERYONE
          </span>
          <h2 className="gradient-display" style={{ marginTop: "0.35rem", marginBottom: "0.15rem" }}>
            Your conversations
          </h2>
          <p className="muted" style={{ margin: 0, fontSize: "0.88rem" }}>
            Private friend requests connect people on the same track. The Community Lounge is shared by women and men.
          </p>
        </div>

        <div className="subtab-bar" style={{ margin: 0 }}>
          <button
            type="button"
            className={`subtab ${viewMode === "messenger" ? "active" : ""}`}
            onClick={() => setViewMode("messenger")}
          >
            <MessageSquareHeart size={14} /> Chats {incomingRequests.length > 0 ? `· ${incomingRequests.length} requests` : ""}
          </button>
          {showDemo && <button
            type="button"
            className={`subtab ${viewMode === "split-lab" ? "active" : ""}`}
            onClick={() => setViewMode("split-lab")}
          >
            <Columns2 size={14} /> Interview demo
          </button>}
        </div>
      </div>

      {viewMode === "split-lab" ? (
        <div className="card">
          <div className="section-header" style={{ marginBottom: "0.75rem" }}>
            <div>
              <h3 style={{ display: "flex", alignItems: "center", gap: "0.45rem" }}>
                <Sparkles size={18} color="var(--plum)" /> Live Two-User Friend Request &amp; Room Lab
              </h3>
              <p className="muted" style={{ margin: 0, fontSize: "0.85rem" }}>
                See how same-track friend approval unlocks private Socket.IO chat, while shared Community chat stays open to both tracks.
              </p>
            </div>
            <div className="chip-row" style={{ margin: 0 }}>
              {[
                ["dm", "Private same-track chat"],
                ["room-general", "Community Lounge · everyone"],
                ["room-women", "Women's private room"],
                ["room-men", "Men's private room"]
              ].map(([id, label]) => (
                <button
                  key={id}
                  type="button"
                  className={`chip ${splitTarget === id ? "active" : ""}`}
                  onClick={() => setSplitTarget(id)}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          <div className="split-lab-grid">
            <DualUserPane
                demoEmail="arjun@sakhicare.org"
                demoGender="men"
                titleLabel="Arjun Verma (Man)"
                badgeClass="badge-indigo"
              channelOrDm={splitTarget}
                peerId="user-rohan"
              showToast={showToast}
            />
            <DualUserPane
                demoEmail="rohan@sakhicare.org"
              demoGender="men"
                titleLabel="Rohan Mehta (Man)"
              badgeClass="badge-indigo"
              channelOrDm={splitTarget}
                peerId="user-arjun"
              showToast={showToast}
            />
          </div>
        </div>
      ) : (
        <div className="messenger-shell">
          <aside className="messenger-rail">
            {/* Dedicated Friend Requests Box */}
            <div className="card-soft" style={{ padding: "0.78rem", background: "var(--surface-solid)" }}>
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "0.45rem" }}>
                <strong style={{ fontSize: "0.82rem", display: "flex", alignItems: "center", gap: "0.35rem" }}>
                  <UserPlus size={14} color="var(--plum)" /> Friend requests
                </strong>
                <span className={`badge ${incomingRequests.length > 0 ? "badge-gold" : ""}`} style={{ fontSize: "0.68rem" }}>
                  {incomingRequests.length} incoming
                </span>
              </div>

              {!state.user ? (
                <button type="button" className="btn btn-primary btn-sm" style={{ width: "100%" }} onClick={onOpenAuth}>
                  <Lock size={13} /> Sign In to View Requests
                </button>
              ) : (
                <div style={{ display: "grid", gap: "0.45rem" }}>
                  {incomingRequests.map((reqPeer) => (
                    <div
                      key={reqPeer.userId}
                      style={{
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "space-between",
                        gap: "0.4rem",
                        padding: "0.4rem",
                        borderRadius: "10px",
                        background: "var(--gold-soft)"
                      }}
                    >
                      <div style={{ display: "flex", alignItems: "center", gap: "0.4rem" }}>
                        <UserAvatar name={reqPeer.name} gender={reqPeer.gender} role={reqPeer.role} size={26} />
                        <span style={{ fontSize: "0.78rem", fontWeight: 700 }}>{reqPeer.name}</span>
                      </div>
                      <div style={{ display: "flex", gap: "0.25rem" }}>
                        <button
                          type="button"
                          className="btn btn-sage btn-sm"
                          style={{ padding: "0.22rem 0.45rem", fontSize: "0.72rem" }}
                          onClick={() => respondFriend(reqPeer.requestId, "accept")}
                          title="Accept Friend Request"
                        >
                          <Check size={12} />
                        </button>
                        <button
                          type="button"
                          className="btn btn-secondary btn-sm"
                          style={{ padding: "0.22rem 0.45rem", fontSize: "0.72rem" }}
                          onClick={() => respondFriend(reqPeer.requestId, "decline")}
                          title="Decline"
                        >
                          <X size={12} />
                        </button>
                      </div>
                    </div>
                  ))}

                  {outgoingRequests.map((sentPeer) => (
                    <div
                      key={sentPeer.userId}
                      style={{
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "space-between",
                        gap: "0.4rem",
                        padding: "0.35rem 0.45rem",
                        borderRadius: "10px",
                        background: "var(--surface-soft)"
                      }}
                    >
                      <span style={{ fontSize: "0.76rem" }}>Sent to <strong>{sentPeer.name}</strong></span>
                      <button
                        type="button"
                        className="btn btn-secondary btn-sm"
                        style={{ padding: "0.18rem 0.42rem", fontSize: "0.7rem" }}
                        onClick={() => respondFriend(sentPeer.requestId, "cancel")}
                      >
                        Cancel
                      </button>
                    </div>
                  ))}

                  {incomingRequests.length === 0 && outgoingRequests.length === 0 && (
                    <div className="muted" style={{ fontSize: "0.76rem" }}>
                      No pending requests right now.
                    </div>
                  )}

                  {unconnectedPeers.length > 0 && (
                    <div style={{ display: "flex", flexWrap: "wrap", gap: "0.3rem", marginTop: "0.15rem" }}>
                      {unconnectedPeers.slice(0, 3).map((p) => (
                        <button
                          key={p.userId}
                          type="button"
                          className="chip"
                          style={{ padding: "0.22rem 0.55rem", fontSize: "0.72rem" }}
                          onClick={() => sendFriendRequest(p.userId)}
                        >
                          <UserPlus size={11} /> Add {p.name.split(" ")[0]}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Friend Group Chats */}
            <div>
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "0.35rem" }}>
                <div className="sidebar-group-title" style={{ padding: 0 }}>
                  Small groups ({groups.length})
                </div>
                <button
                  type="button"
                  className="btn btn-primary btn-sm"
                  style={{ padding: "0.22rem 0.55rem", fontSize: "0.73rem" }}
                  onClick={() => {
                    if (!state.user) onOpenAuth();
                    else setGroupModalOpen(true);
                  }}
                >
                  <Plus size={12} /> Group
                </button>
              </div>
              <div style={{ display: "grid", gap: "0.38rem" }}>
                {groups.map((g) => {
                  const locked =
                    (g.audience === "women" && state.user?.gender !== "women") ||
                    (g.audience === "men" && state.user?.gender !== "men");
                  const isActive = chatKind === "group" && activeGroupId === g.groupId;
                  return (
                    <button
                      key={g.groupId}
                      type="button"
                      className={`messenger-item ${isActive ? "active" : ""}`}
                      onClick={() => {
                        setChatKind("group");
                        setActiveGroupId(g.groupId);
                      }}
                    >
                      <div>
                        <strong style={{ display: "block", fontSize: "0.82rem" }}>{g.name}</strong>
                        <span
                          className={`badge ${
                            g.audience === "women" ? "badge-plum" : g.audience === "men" ? "badge-indigo" : "badge-sage"
                          }`}
                          style={{ fontSize: "0.66rem", padding: "0.08rem 0.4rem", marginTop: "0.14rem" }}
                        >
                          {g.audience === "women" ? "Women Group 🔒" : g.audience === "men" ? "Men Group 🔒" : "Friends Group"} · {g.memberIds?.length || 1}
                        </span>
                      </div>
                      {locked ? <Lock size={13} color="var(--muted)" /> : <Users size={13} color="var(--plum)" />}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* 1-on-1 Direct Friends List */}
            <div>
              <div className="sidebar-group-title" style={{ paddingLeft: 0 }}>
                Friends on your track ({acceptedFriends.length})
              </div>
              <div style={{ display: "grid", gap: "0.38rem" }}>
                {peers.map((p) => {
                  const online = onlineUserIds.includes(p.userId);
                  const isActive = chatKind === "dm" && activePeerId === p.userId;
                  const relTag =
                    p.friendStatus === "accepted"
                      ? ["Chat ✓", "badge-sage"]
                      : p.friendStatus === "pending_incoming"
                      ? ["Accept?", "badge-gold"]
                      : p.friendStatus === "pending_outgoing"
                      ? ["Sent", "badge-indigo"]
                      : ["Request", ""];
                  return (
                    <button
                      key={p.userId}
                      type="button"
                      className={`messenger-item ${isActive ? "active" : ""}`}
                      onClick={() => {
                        setChatKind("dm");
                        setActivePeerId(p.userId);
                      }}
                    >
                      <div style={{ display: "flex", alignItems: "center", gap: "0.52rem" }}>
                        <UserAvatar name={p.name} gender={p.gender} role={p.role} size={32} online={online} />
                        <div>
                          <strong style={{ display: "block", fontSize: "0.81rem" }}>{p.name}</strong>
                          <span className="muted" style={{ fontSize: "0.71rem" }}>
                            {p.gender === "men" ? "Man" : "Woman"} · {online ? "Online" : "Offline"}
                          </span>
                        </div>
                      </div>
                      <span className={`badge ${relTag[1]}`} style={{ fontSize: "0.65rem", padding: "0.1rem 0.42rem" }}>
                        {relTag[0]}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Track-Gated Community Rooms */}
            <div>
              <div className="sidebar-group-title" style={{ paddingLeft: 0 }}>
                Shared and private rooms
              </div>
              <div style={{ display: "grid", gap: "0.38rem" }}>
                {CHANNELS.map((ch) => {
                  const locked =
                    (ch.access === "women" && state.user?.gender !== "women") ||
                    (ch.access === "men" && state.user?.gender !== "men");
                  const isActive = chatKind === "channel" && activeChannelId === ch.id;
                  return (
                    <button
                      key={ch.id}
                      type="button"
                      className={`messenger-item ${isActive ? "active" : ""}`}
                      onClick={() => {
                        setChatKind("channel");
                        setActiveChannelId(ch.id);
                      }}
                    >
                      <div>
                        <strong style={{ display: "block", fontSize: "0.82rem" }}>{ch.label}</strong>
                        <span
                          className={`badge ${
                            ch.access === "women" ? "badge-plum" : ch.access === "men" ? "badge-indigo" : "badge-sage"
                          }`}
                          style={{ fontSize: "0.66rem", padding: "0.08rem 0.4rem", marginTop: "0.14rem" }}
                        >
                          {ch.badge}
                        </span>
                      </div>
                      {locked ? <Lock size={13} color="var(--muted)" /> : <CheckCircle2 size={13} color="var(--sage)" />}
                    </button>
                  );
                })}
              </div>
            </div>
          </aside>

          <section className="messenger-canvas">
            <div className="messenger-header">
              <div style={{ display: "flex", alignItems: "center", gap: "0.7rem" }}>
                {chatKind === "dm" && activePeer ? (
                  <UserAvatar
                    name={activePeer.name}
                    gender={activePeer.gender}
                    role={activePeer.role}
                    size={40}
                    online={onlineUserIds.includes(activePeer.userId)}
                  />
                ) : (
                  <AvatarGroup
                    size={30}
                    users={[
                      { name: "Priya Sharma", gender: "women", role: "member", online: true },
                      { name: "Arjun Verma", gender: "men", role: "member", online: true },
                      { name: "Kavita Didi", gender: "women", role: "facilitator", online: true }
                    ]}
                  />
                )}
                <div>
                  <h3 style={{ margin: 0 }}>
                    {chatKind === "channel"
                      ? activeChannel.label
                      : chatKind === "group"
                      ? `Group: ${activeGroup?.name || "Friend Group"}`
                      : `1-on-1 Chat: ${activePeer?.name || "Member"}`}
                  </h3>
                  <div className="muted" style={{ fontSize: "0.8rem" }}>
                    {chatKind === "channel"
                      ? activeChannel.desc
                      : chatKind === "group"
                      ? `${activeGroup?.memberIds?.length || 1} members · ${
                          activeGroup?.audience === "women"
                            ? "Women-Only Group"
                            : activeGroup?.audience === "men"
                            ? "Men-Only Group"
                            : "Open Friends Group (Women & Men)"
                        }`
                      : activePeer?.friendStatus === "accepted"
                      ? "Friends ✓ · Private 1-on-1 conversation"
                      : "Friend Request required before sending private 1-on-1 messages"}
                  </div>
                </div>
              </div>
              <div style={{ display: "flex", gap: "0.45rem", alignItems: "center" }}>
                {state.user ? (
                  <span className={`badge ${state.user.gender === "men" ? "badge-indigo" : "badge-plum"}`}>
                    Signed in: {state.user.name} ({state.user.gender === "men" ? "Man" : "Woman"})
                  </span>
                ) : (
                  <button type="button" className="btn btn-primary btn-sm" onClick={onOpenAuth}>
                    <Lock size={13} /> Sign In to Chat
                  </button>
                )}
                {chatKind === "dm" && activePeer?.friendStatus === "accepted" && activePeer.requestId && (
                  <>
                    <button
                      type="button"
                      className="btn btn-sage btn-sm"
                      onClick={() => startCall("audio")}
                      title="Start Live WebRTC Voice Call"
                    >
                      <Phone size={13} /> Voice
                    </button>
                    <button
                      type="button"
                      className="btn btn-primary btn-sm"
                      onClick={() => startCall("video")}
                      title="Start Live WebRTC Video Call"
                    >
                      <Video size={13} /> Video
                    </button>
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm"
                      onClick={() => respondFriend(activePeer.requestId, "unfriend")}
                      title="Remove Friend"
                    >
                      <UserMinus size={13} /> Unfriend
                    </button>
                  </>
                )}
                {chatKind === "channel" && (
                  <span className="badge badge-sage tabular">
                    <span className="live-dot" /> {onlineCount} active
                  </span>
                )}
              </div>
            </div>

            {callState !== "idle" && (
              <div className="card-soft" style={{ margin: "0.75rem 1.1rem 0", borderColor: "var(--plum)", background: "var(--plum-soft)" }}>
                {callState === "ringing" ? (
                  <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: "0.6rem" }}>
                    <div style={{ display: "flex", alignItems: "center", gap: "0.6rem" }}>
                      <UserAvatar name={callPeer?.name || "Friend"} gender={callPeer?.gender} size={36} online />
                      <div>
                        <strong>Incoming WebRTC {callMode === "video" ? "Video" : "Voice"} Call from {callPeer?.name}</strong>
                        <div className="muted" style={{ fontSize: "0.78rem" }}>Encrypted Peer-to-Peer Session</div>
                      </div>
                    </div>
                    <div style={{ display: "flex", gap: "0.45rem" }}>
                      <button type="button" className="btn btn-sage btn-sm" onClick={acceptIncomingCall}>
                        <Phone size={14} /> Answer
                      </button>
                      <button
                        type="button"
                        className="btn btn-coral btn-sm"
                        onClick={() => {
                          if (callPeer?.userId) getSocket().emit("rtc:call-response", { peerId: callPeer.userId, accepted: false });
                          cleanupCall();
                        }}
                      >
                        <PhoneOff size={14} /> Decline
                      </button>
                    </div>
                  </div>
                ) : (
                  <div>
                    <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: "0.6rem", marginBottom: "0.55rem" }}>
                      <div style={{ display: "flex", alignItems: "center", gap: "0.55rem" }}>
                        <span className="live-dot" />
                        <strong>
                          {callState === "calling"
                            ? `Calling ${callPeer?.name}...`
                            : `WebRTC P2P Call Active · ${Math.floor(callSeconds / 60)}:${String(callSeconds % 60).padStart(2, "0")}`}
                        </strong>
                        {mediaNotice && <span className="badge">{mediaNotice}</span>}
                      </div>
                      <div style={{ display: "flex", gap: "0.4rem" }}>
                        <button
                          type="button"
                          className="btn btn-secondary btn-sm"
                          onClick={() => {
                            const next = !micMuted;
                            setMicMuted(next);
                            localStreamRef.current?.getAudioTracks().forEach((t) => { t.enabled = !next; });
                          }}
                        >
                          {micMuted ? <MicOff size={14} /> : <Mic size={14} />}
                        </button>
                        {callMode === "video" && (
                          <button
                            type="button"
                            className="btn btn-secondary btn-sm"
                            onClick={() => {
                              const next = !camOff;
                              setCamOff(next);
                              localStreamRef.current?.getVideoTracks().forEach((t) => { t.enabled = !next; });
                            }}
                          >
                            {camOff ? <VideoOff size={14} /> : <Video size={14} />}
                          </button>
                        )}
                        <button type="button" className="btn btn-coral btn-sm" onClick={endCall}>
                          <PhoneOff size={14} /> Hang Up
                        </button>
                      </div>
                    </div>
                    {callMode === "video" && (
                      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "0.55rem" }}>
                        <video ref={localVideoRef} autoPlay muted playsInline style={{ width: "100%", height: "130px", objectFit: "cover", borderRadius: "10px", background: "#0f172a" }} />
                        <video ref={remoteVideoRef} autoPlay playsInline style={{ width: "100%", height: "130px", objectFit: "cover", borderRadius: "10px", background: "#0f172a" }} />
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}

            {chatKind === "channel" && denied ? (
              <div className="chat-lock-box" style={{ flex: 1, margin: "1.2rem" }}>
                <Shield size={36} color="var(--plum)" />
                <h3 style={{ margin: 0 }}>
                  {activeChannelId === "room-women" ? "Women's private room" : "Men's private room"}
                </h3>
                <p className="muted" style={{ maxWidth: "430px", margin: 0 }}>{denied.reason}</p>
                <div style={{ display: "flex", gap: "0.55rem", flexWrap: "wrap", marginTop: "0.4rem" }}>
                  {!state.user && (
                    <button type="button" className="btn btn-primary" onClick={onOpenAuth}>
                      <Lock size={14} /> Sign In / Demo Account
                    </button>
                  )}
                  <button type="button" className="btn btn-secondary" onClick={() => setActiveChannelId("room-general")}>
                    <Users size={14} /> Switch to Community Lounge
                  </button>
                </div>
              </div>
            ) : chatKind === "group" && (!state.user || groupDenied) ? (
              <div className="chat-lock-box" style={{ flex: 1, margin: "1.2rem" }}>
                <Shield size={36} color="var(--plum)" />
                <h3 style={{ margin: 0 }}>
                  {!state.user ? "Sign In to Join Friend Group Chats" : "Group Access Restricted"}
                </h3>
                <p className="muted" style={{ maxWidth: "430px", margin: 0 }}>
                  {groupDenied?.reason || "Sign in with your Women or Men profile to create and chat in Friend Groups."}
                </p>
                {!state.user && (
                  <button type="button" className="btn btn-primary" onClick={onOpenAuth}>
                    <Lock size={14} /> Sign In / Demo Account
                  </button>
                )}
              </div>
            ) : chatKind === "dm" && (!state.user || !isDmUnlocked) ? (
              <div className="chat-lock-box" style={{ flex: 1, margin: "1.2rem" }}>
                {!state.user ? (
                  <>
                    <Lock size={36} color="var(--plum)" />
                    <h3 style={{ margin: 0 }}>Sign In for Friend-Based 1-on-1 Chat</h3>
                    <p className="muted" style={{ maxWidth: "440px", margin: 0 }}>
                      Sign in with your Women or Men profile to send Friend Requests and chat privately with friends.
                    </p>
                    <button type="button" className="btn btn-primary" onClick={onOpenAuth}>
                      <Lock size={14} /> Sign In / Demo Account
                    </button>
                  </>
                ) : activePeer?.friendStatus === "pending_incoming" ? (
                  <>
                    <UserCheck size={36} color="var(--sage)" />
                    <h3 style={{ margin: 0 }}>{activePeer.name} Sent You a Friend Request!</h3>
                    <p className="muted" style={{ maxWidth: "440px", margin: 0 }}>
                      Accept this request to unlock private 1-on-1 messaging between you and {activePeer.name}.
                    </p>
                    <div style={{ display: "flex", gap: "0.55rem", flexWrap: "wrap" }}>
                      <button type="button" className="btn btn-sage" onClick={() => respondFriend(activePeer.requestId, "accept")}>
                        <Check size={15} /> Accept &amp; Start Chat
                      </button>
                      <button type="button" className="btn btn-secondary" onClick={() => respondFriend(activePeer.requestId, "decline")}>
                        <X size={15} /> Decline
                      </button>
                    </div>
                  </>
                ) : activePeer?.friendStatus === "pending_outgoing" ? (
                  <>
                    <Clock size={36} color="var(--indigo)" />
                    <h3 style={{ margin: 0 }}>Friend Request Sent to {activePeer.name}</h3>
                    <p className="muted" style={{ maxWidth: "440px", margin: 0 }}>
                      Private chat unlocks automatically as soon as {activePeer.name} accepts your request.
                    </p>
                    <div style={{ display: "flex", gap: "0.55rem", flexWrap: "wrap" }}>
                      <button type="button" className="btn btn-secondary" onClick={() => respondFriend(activePeer.requestId, "cancel")}>
                        <X size={14} /> Cancel Request
                      </button>
                      {showDemo && <button type="button" className="btn btn-primary" onClick={() => setViewMode("split-lab")}>
                        <Columns2 size={14} /> Accept Live in 2-User Split Lab
                      </button>}
                    </div>
                  </>
                ) : (
                  <>
                    <UserPlus size={36} color="var(--plum)" />
                    <h3 style={{ margin: 0 }}>Send Friend Request to {activePeer?.name || "Member"}</h3>
                    <p className="muted" style={{ maxWidth: "440px", margin: 0 }}>
                      For safety and consent, 1-on-1 direct messaging is strictly Friends-Only. Send a request first to connect!
                    </p>
                    <div style={{ display: "flex", gap: "0.55rem", flexWrap: "wrap" }}>
                      <button type="button" className="btn btn-primary" onClick={() => activePeer && sendFriendRequest(activePeer.userId)}>
                        <UserPlus size={15} /> Send Friend Request
                      </button>
                      {showDemo && <button type="button" className="btn btn-secondary" onClick={() => setViewMode("split-lab")}>
                        <Columns2 size={14} /> Try 2-User Split Lab
                      </button>}
                    </div>
                  </>
                )}
              </div>
            ) : (
              <>
                <div className="messenger-feed">
                  {shownMessages.length === 0 ? (
                    <div className="muted" style={{ textAlign: "center", marginTop: "4rem" }}>
                      {chatKind === "dm"
                        ? `You and ${activePeer?.name} are friends! Say hello below.`
                        : "No messages yet — send a friendly greeting below!"}
                    </div>
                  ) : (
                    shownMessages.map((m) => {
                      const senderId = m.userId || m.fromUserId;
                      const senderName = m.author || m.fromName;
                      const senderGender = m.gender || m.fromGender;
                      const senderRole = m.role || m.fromRole || "member";
                      const isMine = state.user?.userId && senderId === state.user.userId;
                      return (
                        <div key={m.id} className={`chat-msg-row ${isMine ? "mine" : ""}`}>
                          <UserAvatar name={senderName} gender={senderGender} role={senderRole} size={34} online />
                          <div className={`chat-row-bubble ${isMine ? "mine" : ""}`}>
                            <div className="post-meta" style={{ marginBottom: "0.2rem" }}>
                              <strong>
                                {isMine ? "You" : senderName}{" "}
                                <span
                                  className={`badge ${senderGender === "men" ? "badge-indigo" : "badge-plum"}`}
                                  style={{ fontSize: "0.66rem", padding: "0.06rem 0.42rem" }}
                                >
                                  {senderGender === "men" ? "Man" : "Woman"}
                                </span>
                              </strong>
                              <span className="muted" style={{ fontSize: "0.73rem" }}>{m.time}</span>
                            </div>
                            <div>{m.text}</div>
                          </div>
                        </div>
                      );
                    })
                  )}
                  <div ref={feedEndRef} />
                </div>

                {typingAuthor && chatKind === "channel" && (
                  <div className="muted" style={{ padding: "0 1.15rem 0.35rem", fontSize: "0.78rem" }}>
                    {typingAuthor} is typing...
                  </div>
                )}

                <div className="messenger-composer">
                  <div className="chip-row" style={{ margin: "0 0 0.55rem" }}>
                    {QUICK_REPLIES.map((qr) => (
                      <button key={qr} type="button" className="chip" onClick={() => handleSend(qr)}>
                        {qr}
                      </button>
                    ))}
                  </div>
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      handleSend();
                    }}
                    style={{ display: "flex", gap: "0.5rem" }}
                  >
                    <input
                      type="text"
                      value={draft}
                      onChange={(e) => {
                        setDraft(e.target.value);
                        if (state.user && chatKind === "channel") {
                          getSocket().emit("chat:typing", { roomId: activeChannelId });
                        }
                      }}
                      placeholder={
                        state.user
                          ? `Message ${
                              chatKind === "channel"
                                ? activeChannel.label
                                : chatKind === "group"
                                ? activeGroup?.name || "group"
                                : activePeer?.name || "friend"
                            }...`
                          : "Sign in (Men or Women) to send live messages..."
                      }
                    />
                    <button type="submit" className="btn btn-primary">
                      <Send size={15} /> Send
                    </button>
                  </form>
                </div>
              </>
            )}
          </section>
        </div>
      )}

      {/* Create Friend Group Chat Modal */}
      {groupModalOpen && (
        <div className="modal" role="dialog" aria-modal="true" aria-label="Create Friend Group Chat">
          <div className="modal-backdrop" onClick={() => setGroupModalOpen(false)} />
          <div className="modal-card">
            <div className="modal-header">
              <h2 style={{ display: "flex", alignItems: "center", gap: "0.45rem" }}>
                <Users size={19} color="var(--plum)" /> Create Friend Group Chat
              </h2>
              <button type="button" className="icon-btn" onClick={() => setGroupModalOpen(false)} aria-label="Close">
                <X size={16} />
              </button>
            </div>
            <form onSubmit={handleCreateGroup}>
              <div className="form-group">
                <label htmlFor="new-group-name">Group Chat Name</label>
                <input
                  id="new-group-name"
                  type="text"
                  required
                  value={newGroupName}
                  onChange={(e) => setNewGroupName(e.target.value)}
                  placeholder="e.g., Morning Walk Crew or Sakhi Wellness Group"
                />
              </div>

              <div className="form-group">
                <label htmlFor="new-group-aud">Group Privacy / Track</label>
                <select
                  id="new-group-aud"
                  className="input"
                  value={newGroupAudience}
                  onChange={(e) => setNewGroupAudience(e.target.value)}
                >
                  <option value="all">Open Friends Group (Women &amp; Men Both)</option>
                  {state.user?.gender === "women" && <option value="women">Women-Only Friend Group 🔒</option>}
                  {state.user?.gender === "men" && <option value="men">Men-Only Friend Group 🔒</option>}
                </select>
              </div>

              <div className="form-group">
                <label>Invite Friends / Community Members</label>
                <div style={{ display: "grid", gap: "0.4rem", maxHeight: "180px", overflowY: "auto" }}>
                  {peers.map((p) => {
                    const checked = newGroupMemberIds.includes(p.userId);
                    return (
                      <label
                        key={p.userId}
                        className="card-soft"
                        style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "0.5rem 0.7rem", cursor: "pointer" }}
                      >
                        <div style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={(e) =>
                              setNewGroupMemberIds((prev) =>
                                e.target.checked ? [...prev, p.userId] : prev.filter((id) => id !== p.userId)
                              )
                            }
                          />
                          <UserAvatar name={p.name} gender={p.gender} role={p.role} size={28} />
                          <span>{p.name}</span>
                        </div>
                        <span className={`badge ${p.friendStatus === "accepted" ? "badge-sage" : ""}`}>
                          {p.friendStatus === "accepted" ? "Friend ✓" : p.gender === "men" ? "Man" : "Woman"}
                        </span>
                      </label>
                    );
                  })}
                </div>
              </div>

              <button type="submit" className="btn btn-primary" style={{ width: "100%" }}>
                <Plus size={15} /> Create Group &amp; Open Chat
              </button>
            </form>
          </div>
        </div>
      )}
    </>
  );
}
