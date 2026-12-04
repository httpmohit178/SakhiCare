import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  BarChart3,
  Calendar,
  Check,
  Heart,
  Info,
  Lightbulb,
  Lock,
  MessageSquare,
  Plus,
  Radio,
  Search,
  Send,
  Shield,
  ShieldCheck,
  ThumbsUp,
  Trash2,
  UserCheck,
  Users
} from "lucide-react";
import { apiRequest } from "../api";
import { getSocket } from "../socket";
import UserAvatar from "./UserAvatar";

const ROOM_META = [
  { id: "room-general", label: "Community Lounge", badge: "Women & Men", access: "all" },
  { id: "room-parents", label: "Family & Partners", badge: "Women & Men", access: "all" },
  { id: "room-women", label: "Women-Only Sanctuary", badge: "Women Only 🔒", access: "women" },
  { id: "room-men", label: "Men-Only Brotherhood", badge: "Men Only 🔒", access: "men" }
];

function initials(name = "") {
  return name.split(" ").filter(Boolean).slice(0, 2).map((w) => w[0].toUpperCase()).join("") || "S";
}

export default function CirclesView({ state, setState, onOpenAuth, showToast }) {
  const [selectedCircleId, setSelectedCircleId] = useState("all");
  const [circleAudience, setCircleAudience] = useState("all");
  const [postSearch, setPostSearch] = useState("");
  const [postCircleId, setPostCircleId] = useState(state.circles[0]?.circleId || "circle-moms");
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [isAnonymous, setIsAnonymous] = useState(false);
  const [replyDrafts, setReplyDrafts] = useState({});
  const [votedPolls, setVotedPolls] = useState({});

  // Live Socket.IO Room + 1-on-1 Two-User Communication State
  const [chatMode, setChatMode] = useState("rooms"); // "rooms" | "dm"
  const [liveRoom, setLiveRoom] = useState("room-general");
  const [liveMessages, setLiveMessages] = useState([]);
  const [roomDenied, setRoomDenied] = useState(null);
  const [liveOnline, setLiveOnline] = useState(1);
  const [liveInput, setLiveInput] = useState("");
  const [typingAuthor, setTypingAuthor] = useState("");
  const [peers, setPeers] = useState([]);
  const [onlineUserIds, setOnlineUserIds] = useState([]);
  const [selectedPeerId, setSelectedPeerId] = useState("");
  const [dmMessages, setDmMessages] = useState([]);
  const [dmInput, setDmInput] = useState("");
  const [showHowItWorks, setShowHowItWorks] = useState(false);
  const liveEndRef = useRef(null);

  const loadPeers = useCallback(async () => {
    try {
      const data = await apiRequest("/api/chat/peers");
      const list = (data.peers || []).filter((p) => p.userId !== state.user?.userId);
      setPeers(list);
      setSelectedPeerId((prev) => (prev && list.some((p) => p.userId === prev) ? prev : list[0]?.userId || ""));
    } catch {
      // ignore if offline
    }
  }, [state.user?.userId]);

  useEffect(() => {
    loadPeers();
  }, [loadPeers]);

  // Room Socket.IO subscription & strict access verification
  useEffect(() => {
    const socket = getSocket();
    setRoomDenied(null);
    socket.emit("room:join", liveRoom);

    const onJoined = () => setRoomDenied(null);
    const onDenied = (err) => {
      if (err?.roomId === liveRoom) {
        setLiveMessages([]);
        setRoomDenied(err);
      }
    };
    const onHistory = (payload) => {
      if (Array.isArray(payload)) {
        setLiveMessages(payload);
      } else if (payload?.roomId === liveRoom) {
        setRoomDenied(null);
        setLiveMessages(Array.isArray(payload.messages) ? payload.messages : []);
      }
    };
    const onMsg = (msg) => {
      if (msg.roomId === liveRoom) {
        setLiveMessages((prev) => (prev.some((m) => m.id === msg.id) ? prev : [...prev, msg]));
      }
    };
    const onPresence = (data) => {
      if (data.roomId === liveRoom) setLiveOnline(data.onlineCount || 1);
    };
    const onTyping = ({ roomId, author }) => {
      if (roomId && roomId !== liveRoom) return;
      setTypingAuthor(author);
      setTimeout(() => setTypingAuthor(""), 1600);
    };
    const onChatErr = (err) => {
      if (err?.error) showToast(err.error);
    };

    socket.on("room:joined", onJoined);
    socket.on("room:denied", onDenied);
    socket.on("room:history", onHistory);
    socket.on("chat:message", onMsg);
    socket.on("room:presence", onPresence);
    socket.on("chat:typing", onTyping);
    socket.on("chat:error", onChatErr);

    return () => {
      socket.off("room:joined", onJoined);
      socket.off("room:denied", onDenied);
      socket.off("room:history", onHistory);
      socket.off("chat:message", onMsg);
      socket.off("room:presence", onPresence);
      socket.off("chat:typing", onTyping);
      socket.off("chat:error", onChatErr);
    };
  }, [liveRoom, state.user?.userId, state.user?.gender, showToast]);

  // Presence + 1-on-1 Direct Peer Messaging
  useEffect(() => {
    const socket = getSocket();
    const onUsers = (list) => {
      setOnlineUserIds(Array.isArray(list) ? list.map((u) => u.userId) : []);
    };
    const onDmHistory = (payload) => {
      if (payload?.peerId === selectedPeerId) {
        setDmMessages(Array.isArray(payload.messages) ? payload.messages : []);
      }
    };
    const onDmMsg = (msg) => {
      const involvesPeer =
        (msg.fromUserId === selectedPeerId && msg.toUserId === state.user?.userId) ||
        (msg.fromUserId === state.user?.userId && msg.toUserId === selectedPeerId);
      if (involvesPeer) {
        setDmMessages((prev) => (prev.some((m) => m.id === msg.id) ? prev : [...prev, msg]));
      } else if (msg.toUserId === state.user?.userId) {
        showToast(`New 1-on-1 message from ${msg.fromName}`);
      }
    };

    socket.on("presence:users", onUsers);
    socket.on("dm:history", onDmHistory);
    socket.on("dm:message", onDmMsg);
    socket.on("friend:updated", loadPeers);

    if (state.user && selectedPeerId && chatMode === "dm") {
      socket.emit("dm:join", { peerId: selectedPeerId });
    }

    return () => {
      socket.off("presence:users", onUsers);
      socket.off("dm:history", onDmHistory);
      socket.off("dm:message", onDmMsg);
      socket.off("friend:updated", loadPeers);
    };
  }, [selectedPeerId, chatMode, state.user, showToast, loadPeers]);

  useEffect(() => {
    liveEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [liveMessages, dmMessages, chatMode]);

  const sendLiveMessage = (e) => {
    e.preventDefault();
    if (!state.user) {
      showToast("Please sign in (Men or Women) to send live messages.");
      onOpenAuth();
      return;
    }
    const text = liveInput.trim();
    if (!text) return;
    getSocket().emit("chat:send", { roomId: liveRoom, text });
    setLiveInput("");
  };

  const sendDmMessage = (e) => {
    e.preventDefault();
    if (!state.user) {
      showToast("Please sign in first to send 1-on-1 direct messages.");
      onOpenAuth();
      return;
    }
    const text = dmInput.trim();
    if (!text || !selectedPeerId) return;
    getSocket().emit("dm:send", { peerId: selectedPeerId, text });
    setDmInput("");
  };

  const handleCircleFriendReq = async (peerId) => {
    try {
      await apiRequest("/api/friends/request", {
        method: "POST",
        body: JSON.stringify({ toUserId: peerId })
      });
      await loadPeers();
      showToast("Friend Request sent!");
    } catch (err) {
      showToast(err.message);
    }
  };

  const handleCircleFriendResp = async (requestId, action) => {
    try {
      await apiRequest(`/api/friends/${requestId}/respond`, {
        method: "POST",
        body: JSON.stringify({ action })
      });
      await loadPeers();
      if (action === "accept" && selectedPeerId) {
        getSocket().emit("dm:join", { peerId: selectedPeerId });
      }
      showToast(action === "accept" ? "Friend Request accepted! DM Unlocked." : "Updated request.");
    } catch (err) {
      showToast(err.message);
    }
  };

  const circleMap = Object.fromEntries(state.circles.map((c) => [c.circleId, c]));

  const visibleCircles = state.circles.filter((c) => {
    if (circleAudience === "all") return true;
    if (circleAudience === "men") return c.audience === "men" || c.audience === "all";
    if (circleAudience === "women") return !c.audience || c.audience === "all";
    return true;
  });

  const filteredPosts = state.posts.filter((p) => {
    if (selectedCircleId !== "all" && p.circleId !== selectedCircleId) return false;
    if (!postSearch.trim()) return true;
    const q = postSearch.toLowerCase();
    return p.title.toLowerCase().includes(q) || p.body.toLowerCase().includes(q) || p.author.toLowerCase().includes(q);
  });

  const requireSignedIn = () => {
    if (state.user) return true;
    showToast("Please sign in first to join circles or post.");
    onOpenAuth();
    return false;
  };

  const toggleCircle = async (circleId) => {
    if (!requireSignedIn()) return;
    try {
      const data = await apiRequest(`/api/circles/${circleId}/toggle`, { method: "POST" });
      setState((prev) => ({
        ...prev,
        circles: prev.circles.map((c) => (c.circleId === circleId ? data.circle : c))
      }));
      showToast(data.circle.joined ? `Joined ${data.circle.name}!` : `Left ${data.circle.name}`);
    } catch (err) {
      showToast(err.message);
    }
  };

  const handleCreatePost = async (e) => {
    e.preventDefault();
    if (!requireSignedIn()) return;
    if (!title.trim() || !body.trim()) {
      showToast("Please add both a topic and a message.");
      return;
    }
    try {
      const data = await apiRequest("/api/posts", {
        method: "POST",
        body: JSON.stringify({ circleId: postCircleId, title, body, isAnonymous })
      });
      setState((prev) => ({
        ...prev,
        posts: [data.post, ...prev.posts],
        scoreState: data.scoreState
      }));
      setTitle("");
      setBody("");
      showToast("Shared with your Circle! +15 pts");
    } catch (err) {
      showToast(err.message);
    }
  };

  const handleDeletePost = async (postId) => {
    try {
      await apiRequest(`/api/posts/${postId}`, { method: "DELETE" });
      setState((prev) => ({
        ...prev,
        posts: prev.posts.filter((p) => p.postId !== postId)
      }));
      showToast("Post removed.");
    } catch (err) {
      showToast(err.message);
    }
  };

  const handleReact = async (postId, type) => {
    try {
      const data = await apiRequest(`/api/posts/${postId}/react`, {
        method: "POST",
        body: JSON.stringify({ type })
      });
      setState((prev) => ({
        ...prev,
        posts: prev.posts.map((p) => (p.postId === postId ? data.post : p))
      }));
    } catch (err) {
      showToast(err.message);
    }
  };

  const handleReply = async (e, postId) => {
    e.preventDefault();
    if (!requireSignedIn()) return;
    const text = (replyDrafts[postId] || "").trim();
    if (!text) return;
    try {
      const data = await apiRequest(`/api/posts/${postId}/reply`, {
        method: "POST",
        body: JSON.stringify({ text })
      });
      setState((prev) => ({
        ...prev,
        posts: prev.posts.map((p) => (p.postId === postId ? data.post : p)),
        scoreState: data.scoreState
      }));
      setReplyDrafts((prev) => ({ ...prev, [postId]: "" }));
      showToast("Reply posted! +5 pts");
    } catch (err) {
      showToast(err.message);
    }
  };

  const handleRsvp = async (eventId) => {
    if (!requireSignedIn()) return;
    try {
      const data = await apiRequest(`/api/events/${eventId}/rsvp`, { method: "POST" });
      setState((prev) => ({
        ...prev,
        events: prev.events.map((ev) => (ev.eventId === eventId ? data.event : ev))
      }));
      showToast(data.event.rsvped ? "RSVP confirmed!" : "RSVP removed.");
    } catch (err) {
      showToast(err.message);
    }
  };

  const handleVotePoll = async (pollId, optionId) => {
    try {
      const data = await apiRequest(`/api/polls/${pollId}/vote`, {
        method: "POST",
        body: JSON.stringify({ optionId })
      });
      setState((prev) => ({
        ...prev,
        polls: (prev.polls || []).map((p) => (p.pollId === pollId ? data.poll : p)),
        scoreState: data.scoreState
      }));
      setVotedPolls((prev) => ({ ...prev, [pollId]: optionId }));
      showToast("Vote recorded! +5 Points");
    } catch (err) {
      showToast(err.message);
    }
  };

  return (
    <>
      <div className="card banner-card">
        <div>
          <span className="badge badge-plum">
            <Users size={12} /> Safe Community Groups · Women, Men &amp; Families
          </span>
          <h2 style={{ marginTop: "0.45rem" }}>Community Circles — Connect Together Safely</h2>
          <p className="muted">
            Join dedicated women's circles, men's heart &amp; mental strength circles, or partner/family groups. Post with an anonymous alias, vote in live polls, and RSVP to group sessions.
          </p>
          <div className="chip-row" style={{ marginBottom: 0 }}>
            {[
              ["all", "All Circles"],
              ["women", "Women's Wellness"],
              ["men", "Men's Wellness"]
            ].map(([id, label]) => (
              <button
                key={id}
                type="button"
                className={`chip ${circleAudience === id ? "active" : ""}`}
                onClick={() => setCircleAudience(id)}
              >
                {label}
              </button>
            ))}
          </div>
        </div>
        <div className="banner-img-wrap">
          <img
            src="/images/community-circle.jpg"
            alt="Diverse men and women connecting in a supportive community circle"
          />
        </div>
      </div>

      <div className="grid-3" style={{ marginBottom: "1.35rem" }}>
        {visibleCircles.map((c) => (
          <div
            key={c.circleId}
            className="card card-interactive"
            style={selectedCircleId === c.circleId ? { borderColor: "var(--plum)", boxShadow: "0 0 0 2px var(--plum-soft)" } : {}}
          >
            <div className="post-meta">
              <span className={`badge ${c.audience === "men" ? "badge-indigo" : c.audience === "all" ? "badge-sage" : "badge-plum"}`}>
                {c.category}
              </span>
              <span className="badge tabular">{c.membersCount} members</span>
            </div>
            <h3>{c.name}</h3>
            <div className="muted" style={{ fontSize: "0.82rem", marginBottom: "0.35rem" }}>
              {c.localName}
            </div>
            <p className="muted" style={{ fontSize: "0.89rem" }}>
              {c.description}
            </p>
            <div className="muted" style={{ fontSize: "0.81rem", marginBottom: "0.7rem" }}>
              <strong>Facilitator:</strong> {c.facilitator}
              <br />
              <strong>Next session:</strong> {c.nextMeetup}
            </div>
            <div style={{ display: "flex", gap: "0.45rem", flexWrap: "wrap" }}>
              <button
                type="button"
                className={`btn btn-sm ${c.joined ? "btn-sage" : "btn-primary"}`}
                onClick={() => toggleCircle(c.circleId)}
              >
                {c.joined ? <Check size={14} /> : <Plus size={14} />}
                <span>{c.joined ? "Joined" : "Join Circle"}</span>
              </button>
              <button
                type="button"
                className="btn btn-sm btn-secondary"
                onClick={() => {
                  const next = selectedCircleId === c.circleId ? "all" : c.circleId;
                  setSelectedCircleId(next);
                  setPostCircleId(c.circleId);
                }}
              >
                {selectedCircleId === c.circleId ? "Showing Feed" : "View Feed"}
              </button>
            </div>
          </div>
        ))}
      </div>

      <div className="grid-2 circles-feed-layout" style={{ alignItems: "start", gridTemplateColumns: "1.35fr 0.9fr" }}>
        <div>
          <div className="card" style={{ marginBottom: "1rem" }}>
            <div className="section-header" style={{ marginBottom: "0.6rem" }}>
              <h3>Share with Your Circle</h3>
              {state.user ? (
                <span className="badge badge-sage">Posting as {isAnonymous ? "Anonymous Alias" : state.user.name}</span>
              ) : (
                <button type="button" className="btn btn-secondary btn-sm" onClick={onOpenAuth}>
                  <Lock size={13} /> Sign In to Post
                </button>
              )}
            </div>
            <form onSubmit={handleCreatePost}>
              <div className="form-group">
                <label htmlFor="post-circle">Choose Circle</label>
                <select
                  id="post-circle"
                  className="input"
                  value={postCircleId}
                  onChange={(e) => setPostCircleId(e.target.value)}
                >
                  {state.circles.map((c) => (
                    <option key={c.circleId} value={c.circleId}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label htmlFor="post-title">Topic / Headline</label>
                <input
                  id="post-title"
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Share a tip, milestone, or question..."
                />
              </div>
              <div className="form-group">
                <label htmlFor="post-body">Message</label>
                <textarea
                  id="post-body"
                  value={body}
                  onChange={(e) => setBody(e.target.value)}
                  placeholder="Write warmly and respectfully. Kindness keeps our circles safe."
                />
              </div>
              <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "space-between", alignItems: "center", gap: "0.6rem" }}>
                <label style={{ display: "flex", alignItems: "center", gap: "0.45rem", cursor: "pointer", fontSize: "0.88rem" }}>
                  <input type="checkbox" checked={isAnonymous} onChange={(e) => setIsAnonymous(e.target.checked)} />
                  <span>Post with Anonymous Alias</span>
                </label>
                <button type="submit" className="btn btn-primary">
                  <Send size={14} /> Post (+15 pts)
                </button>
              </div>
            </form>
          </div>

          <div className="section-header">
            <h3 style={{ display: "flex", alignItems: "center", gap: "0.4rem" }}>
              <MessageSquare size={18} color="var(--plum)" />
              <span>
                Circle Discussions {selectedCircleId !== "all" ? `· ${circleMap[selectedCircleId]?.name || ""}` : ""}
              </span>
            </h3>
            <div style={{ display: "flex", gap: "0.45rem", flexWrap: "wrap", alignItems: "center" }}>
              <div style={{ position: "relative" }}>
                <Search size={14} style={{ position: "absolute", left: "10px", top: "50%", transform: "translateY(-50%)", color: "var(--muted)" }} />
                <input
                  type="text"
                  placeholder="Search posts..."
                  value={postSearch}
                  onChange={(e) => setPostSearch(e.target.value)}
                  style={{ width: "185px", padding: "0.4rem 0.7rem 0.4rem 1.9rem" }}
                />
              </div>
              {selectedCircleId !== "all" && (
                <button type="button" className="btn btn-secondary btn-sm" onClick={() => setSelectedCircleId("all")}>
                  Show All
                </button>
              )}
            </div>
          </div>

          {filteredPosts.map((post) => {
            const c = circleMap[post.circleId];
            const canDelete =
              state.user && ((post.userId && post.userId === state.user.userId) || state.user.role === "admin");
            return (
              <article key={post.postId} className="card post-card">
                <div className="post-meta">
                  <div style={{ display: "flex", alignItems: "center", gap: "0.6rem" }}>
                    <UserAvatar
                      name={post.author}
                      isAnonymous={post.isAnonymous}
                      size={36}
                    />
                    <div>
                      <strong>{post.author}</strong>{" "}
                      <span className={`badge ${post.isAnonymous ? "badge-plum" : "badge-sage"}`}>{post.badge}</span>
                    </div>
                  </div>
                  <div style={{ display: "flex", alignItems: "center", gap: "0.45rem" }}>
                    <span className="muted" style={{ fontSize: "0.8rem" }}>
                      {c ? c.name : ""} · {post.timeAgo}
                    </span>
                    {canDelete && (
                      <button
                        type="button"
                        className="btn btn-secondary btn-sm"
                        onClick={() => handleDeletePost(post.postId)}
                        title="Delete post"
                      >
                        <Trash2 size={13} />
                      </button>
                    )}
                  </div>
                </div>
                <h4 style={{ marginBottom: "0.3rem" }}>{post.title}</h4>
                <p style={{ marginBottom: "0.4rem" }}>{post.body}</p>

                <div className="reaction-row">
                  <button type="button" className="react-btn tabular" onClick={() => handleReact(post.postId, "helpful")}>
                    <Lightbulb size={13} /> Helpful ({post.reactions?.helpful || 0})
                  </button>
                  <button type="button" className="react-btn tabular" onClick={() => handleReact(post.postId, "strength")}>
                    <Heart size={13} /> Support ({post.reactions?.strength || 0})
                  </button>
                  <button type="button" className="react-btn tabular" onClick={() => handleReact(post.postId, "meToo")}>
                    <ThumbsUp size={13} /> Relate ({post.reactions?.meToo || 0})
                  </button>
                </div>

                {post.replies?.length > 0 && (
                  <div className="reply-list">
                    {post.replies.map((r) => (
                      <div key={r.replyId} className="reply-item">
                        <strong>{r.author}</strong> <span className="muted">· {r.timeAgo}</span>
                        <br />
                        <span>{r.text}</span>
                      </div>
                    ))}
                  </div>
                )}

                <form onSubmit={(e) => handleReply(e, post.postId)} style={{ display: "flex", gap: "0.45rem", marginTop: "0.75rem" }}>
                  <input
                    type="text"
                    placeholder={state.user ? "Write an encouraging reply (+5 pts)..." : "Sign in to write a reply..."}
                    value={replyDrafts[post.postId] || ""}
                    onChange={(e) => setReplyDrafts((prev) => ({ ...prev, [post.postId]: e.target.value }))}
                  />
                  <button type="submit" className="btn btn-secondary btn-sm">
                    Reply
                  </button>
                </form>
              </article>
            );
          })}
        </div>

        <div style={{ display: "grid", gap: "1rem" }}>
          <div className="card card-accent-top">
            <div className="section-header" style={{ marginBottom: "0.55rem" }}>
              <h3 style={{ display: "flex", alignItems: "center", gap: "0.45rem" }}>
                <Radio size={17} color="#22c55e" /> Two-User Live Chat
              </h3>
              <div style={{ display: "flex", gap: "0.35rem", alignItems: "center" }}>
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={() => setShowHowItWorks((v) => !v)}
                  title="How 2 users communicate"
                >
                  <Info size={13} /> How It Works
                </button>
                <span className="badge badge-sage tabular">
                  <span className="live-dot" /> {liveOnline} online
                </span>
              </div>
            </div>

            {showHowItWorks && (
              <div className="card-soft" style={{ marginBottom: "0.75rem", fontSize: "0.81rem" }}>
                <strong style={{ display: "block", marginBottom: "0.25rem" }}>
                  How Two Users Communicate Live (Women-Only / Men-Only / Community)
                </strong>
                <ul style={{ margin: "0 0 0 1.05rem", padding: 0 }} className="muted">
                  <li><strong>Women-Only Sanctuary:</strong> Server checks JWT <code>gender === "women"</code> — Men accounts are blocked (403).</li>
                  <li><strong>Men-Only Brotherhood:</strong> Server checks JWT <code>gender === "men"</code> — Women accounts are blocked (403).</li>
                  <li><strong>Community Lounge &amp; 1-on-1 DM:</strong> Both Women &amp; Men chat live via WebSockets (Socket.IO).</li>
                  <li><strong>Test in 2 Tabs:</strong> Sign in as <strong>Priya (Women)</strong> here, open Incognito and sign in as <strong>Arjun (Men)</strong>!</li>
                </ul>
              </div>
            )}

            <div className="subtab-bar" style={{ marginBottom: "0.75rem" }}>
              <button
                type="button"
                className={`subtab ${chatMode === "rooms" ? "active" : ""}`}
                onClick={() => setChatMode("rooms")}
              >
                <Users size={14} /> Track Rooms
              </button>
              <button
                type="button"
                className={`subtab ${chatMode === "dm" ? "active" : ""}`}
                onClick={() => setChatMode("dm")}
              >
                <UserCheck size={14} /> 1-on-1 Peer DM ({onlineUserIds.length} online)
              </button>
            </div>

            {chatMode === "rooms" ? (
              <>
                <div className="room-tab-grid">
                  {ROOM_META.map((r) => {
                    const userGender = state.user?.gender;
                    const isLocked =
                      (r.access === "women" && userGender !== "women") ||
                      (r.access === "men" && userGender !== "men");
                    return (
                      <button
                        key={r.id}
                        type="button"
                        className={`room-tab-btn ${liveRoom === r.id ? "active" : ""} ${isLocked ? "locked" : ""}`}
                        onClick={() => setLiveRoom(r.id)}
                      >
                        <strong style={{ fontSize: "0.82rem" }}>{r.label}</strong>
                        <span
                          className={`badge ${
                            r.access === "women" ? "badge-plum" : r.access === "men" ? "badge-indigo" : "badge-sage"
                          }`}
                          style={{ fontSize: "0.69rem", padding: "0.12rem 0.45rem" }}
                        >
                          {r.badge}
                        </span>
                      </button>
                    );
                  })}
                </div>

                {roomDenied ? (
                  <div className="chat-lock-box">
                    <Shield size={28} color="var(--plum)" />
                    <strong style={{ fontSize: "0.95rem" }}>
                      {liveRoom === "room-women" ? "Women-Only Sanctuary Locked" : "Men-Only Brotherhood Locked"}
                    </strong>
                    <p className="muted" style={{ fontSize: "0.83rem", margin: 0 }}>
                      {roomDenied.reason}
                    </p>
                    <div style={{ display: "flex", gap: "0.45rem", flexWrap: "wrap", marginTop: "0.35rem" }}>
                      {!state.user && (
                        <button type="button" className="btn btn-primary btn-sm" onClick={onOpenAuth}>
                          <Lock size={13} /> Sign In (Men / Women)
                        </button>
                      )}
                      <button type="button" className="btn btn-secondary btn-sm" onClick={() => setLiveRoom("room-general")}>
                        Open Community Lounge (Both)
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="live-chat-box">
                    {liveMessages.length === 0 ? (
                      <div className="muted" style={{ textAlign: "center", marginTop: "2.5rem", fontSize: "0.85rem" }}>
                        No messages yet—say hello in real time!
                      </div>
                    ) : (
                      liveMessages.map((m) => {
                        const isMine = state.user?.userId && m.userId === state.user.userId;
                        return (
                          <div key={m.id} className={`chat-msg-row ${isMine ? "mine" : ""}`}>
                            <UserAvatar name={m.author} gender={m.gender} role={m.role} size={30} online />
                            <div className={`live-msg ${isMine ? "mine" : ""}`}>
                              <div className="post-meta" style={{ marginBottom: "0.18rem" }}>
                                <strong>
                                  {m.author}{" "}
                                  <span
                                    className={`badge ${m.gender === "men" ? "badge-indigo" : "badge-plum"}`}
                                    style={{ fontSize: "0.67rem", padding: "0.08rem 0.4rem" }}
                                  >
                                    {m.gender === "men" ? "Man" : "Woman"}
                                  </span>{" "}
                                  {m.role === "facilitator" && <span className="badge badge-sage">Facilitator</span>}
                                  {m.role === "admin" && <span className="badge badge-gold">Coordinator</span>}
                                </strong>
                                <span className="muted" style={{ fontSize: "0.73rem" }}>{m.time}</span>
                              </div>
                              <div>{m.text}</div>
                            </div>
                          </div>
                        );
                      })
                    )}
                    <div ref={liveEndRef} />
                  </div>
                )}

                {typingAuthor && !roomDenied && (
                  <div className="muted" style={{ fontSize: "0.78rem", marginBottom: "0.35rem" }}>
                    {typingAuthor} is typing...
                  </div>
                )}

                {!roomDenied && (
                  <form onSubmit={sendLiveMessage} style={{ display: "flex", gap: "0.45rem" }}>
                    <input
                      type="text"
                      value={liveInput}
                      onChange={(e) => {
                        setLiveInput(e.target.value);
                        if (state.user) {
                          getSocket().emit("chat:typing", { roomId: liveRoom });
                        }
                      }}
                      placeholder={
                        state.user
                          ? `Message ${ROOM_META.find((r) => r.id === liveRoom)?.label || "room"}...`
                          : "Sign in to chat in real time..."
                      }
                    />
                    <button type="submit" className="btn btn-primary btn-sm">
                      <Send size={14} />
                    </button>
                  </form>
                )}
              </>
            ) : (
              <>
                <div style={{ fontSize: "0.82rem", fontWeight: 600, marginBottom: "0.4rem" }}>
                  Select a Person to Message 1-on-1:
                </div>
                <div className="peer-pill-row">
                  {peers.map((p) => {
                    const isOnline = onlineUserIds.includes(p.userId);
                    return (
                      <button
                        key={p.userId}
                        type="button"
                        className={`peer-btn ${selectedPeerId === p.userId ? "active" : ""}`}
                        onClick={() => setSelectedPeerId(p.userId)}
                      >
                        <span
                          className="live-dot"
                          style={{
                            width: "7px",
                            height: "7px",
                            background: isOnline ? "#22c55e" : "#94a3b8",
                            boxShadow: isOnline ? "0 0 0 2px rgba(34,197,94,0.22)" : "none"
                          }}
                        />
                        <span>{p.name}</span>
                        <span style={{ opacity: 0.75 }}>({p.gender === "men" ? "Man" : "Woman"})</span>
                      </button>
                    );
                  })}
                </div>

                {!state.user ? (
                  <div className="chat-lock-box">
                    <ShieldCheck size={28} color="var(--sage)" />
                    <strong>Sign In for Friend-Based 1-on-1 Chat</strong>
                    <p className="muted" style={{ fontSize: "0.83rem", margin: 0 }}>
                      Sign in with your Women or Men profile to add friends and message privately in real time.
                    </p>
                    <button type="button" className="btn btn-primary btn-sm" onClick={onOpenAuth}>
                      <Lock size={13} /> Sign In / Demo Account
                    </button>
                  </div>
                ) : (() => {
                  const selPeer = peers.find((p) => p.userId === selectedPeerId);
                  if (!selPeer || selPeer.friendStatus !== "accepted") {
                    return (
                      <div className="chat-lock-box">
                        <Shield size={26} color="var(--plum)" />
                        <strong>Friends-Only Private Chat</strong>
                        <p className="muted" style={{ fontSize: "0.82rem", margin: 0 }}>
                          {selPeer?.friendStatus === "pending_incoming"
                            ? `${selPeer.name} sent you a Friend Request!`
                            : selPeer?.friendStatus === "pending_outgoing"
                            ? `Friend Request sent to ${selPeer.name}. Waiting for acceptance.`
                            : `Send a Friend Request to ${selPeer?.name || "this member"} to start 1-on-1 chat.`}
                        </p>
                        <div style={{ display: "flex", gap: "0.45rem", flexWrap: "wrap" }}>
                          {selPeer?.friendStatus === "pending_incoming" && (
                            <>
                              <button type="button" className="btn btn-sage btn-sm" onClick={() => handleCircleFriendResp(selPeer.requestId, "accept")}>
                                <Check size={13} /> Accept &amp; Chat
                              </button>
                              <button type="button" className="btn btn-secondary btn-sm" onClick={() => handleCircleFriendResp(selPeer.requestId, "decline")}>
                                Decline
                              </button>
                            </>
                          )}
                          {selPeer?.friendStatus === "pending_outgoing" && (
                            <button type="button" className="btn btn-secondary btn-sm" onClick={() => handleCircleFriendResp(selPeer.requestId, "cancel")}>
                              Cancel Request
                            </button>
                          )}
                          {(!selPeer?.friendStatus || selPeer?.friendStatus === "none") && selPeer && (
                            <button type="button" className="btn btn-primary btn-sm" onClick={() => handleCircleFriendReq(selPeer.userId)}>
                              + Send Friend Request
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  }
                  return (
                    <>
                      <div className="live-chat-box">
                        {dmMessages.length === 0 ? (
                          <div className="muted" style={{ textAlign: "center", marginTop: "2.5rem", fontSize: "0.85rem" }}>
                            You and <strong>{selPeer.name}</strong> are friends! Say hello below.
                          </div>
                        ) : (
                          dmMessages.map((m) => {
                            const isMine = m.fromUserId === state.user.userId;
                            return (
                              <div key={m.id} className={`chat-msg-row ${isMine ? "mine" : ""}`}>
                                <UserAvatar name={m.fromName} gender={m.fromGender} role={m.fromRole} size={30} online />
                                <div className={`live-msg ${isMine ? "mine" : ""}`}>
                                  <div className="post-meta" style={{ marginBottom: "0.18rem" }}>
                                    <strong>
                                      {isMine ? "You" : m.fromName}{" "}
                                      <span
                                        className={`badge ${m.fromGender === "men" ? "badge-indigo" : "badge-plum"}`}
                                        style={{ fontSize: "0.66rem", padding: "0.08rem 0.4rem" }}
                                      >
                                        {m.fromGender === "men" ? "Man" : "Woman"}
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
                        <div ref={liveEndRef} />
                      </div>
                      <form onSubmit={sendDmMessage} style={{ display: "flex", gap: "0.45rem" }}>
                        <input
                          type="text"
                          value={dmInput}
                          onChange={(e) => setDmInput(e.target.value)}
                          placeholder={`Private message to ${selPeer.name}...`}
                        />
                        <button type="submit" className="btn btn-sage btn-sm">
                          <Send size={14} /> Send DM
                        </button>
                      </form>
                    </>
                  );
                })()}
              </>
            )}
          </div>

          <div className="card">
            <h3 style={{ display: "flex", alignItems: "center", gap: "0.45rem" }}>
              <Calendar size={18} color="var(--plum)" /> Upcoming Audio &amp; Local Meetups
            </h3>
            <p className="muted">Connect live with facilitators, clinicians, and community peers.</p>
            <div style={{ display: "grid", gap: "0.75rem" }}>
              {state.events.map((ev) => (
                <div key={ev.eventId} className="card-soft">
                  <div className="post-meta">
                    <span className="badge badge-coral">{ev.mode}</span>
                    <span className="muted tabular" style={{ fontSize: "0.8rem" }}>
                      {ev.rsvpCount} attending
                    </span>
                  </div>
                  <strong>{ev.title}</strong>
                  <div className="muted" style={{ fontSize: "0.84rem", margin: "0.2rem 0 0.55rem" }}>
                    {ev.date} · Hosted by {ev.host}
                  </div>
                  <button
                    type="button"
                    className={`btn btn-sm ${ev.rsvped ? "btn-sage" : "btn-primary"}`}
                    onClick={() => handleRsvp(ev.eventId)}
                  >
                    {ev.rsvped ? "Attending (Cancel)" : "RSVP to Join"}
                  </button>
                </div>
              ))}
            </div>
          </div>

          <div className="card">
            <h3 style={{ display: "flex", alignItems: "center", gap: "0.45rem" }}>
              <BarChart3 size={18} color="var(--sage)" /> Live Community Polls
            </h3>
            <p className="muted">Vote on upcoming workshop topics (+5 pts).</p>
            <div style={{ display: "grid", gap: "0.9rem" }}>
              {(state.polls || []).map((poll) => {
                const totalVotes = poll.options.reduce((sum, o) => sum + (o.votes || 0), 0) || 1;
                return (
                  <div key={poll.pollId} className="card-soft">
                    <strong style={{ display: "block", marginBottom: "0.55rem", fontSize: "0.92rem" }}>{poll.question}</strong>
                    <div style={{ display: "grid", gap: "0.45rem" }}>
                      {poll.options.map((opt) => {
                        const pct = Math.round(((opt.votes || 0) / totalVotes) * 100);
                        const chosen = votedPolls[poll.pollId] === opt.optionId;
                        return (
                          <button
                            key={opt.optionId}
                            type="button"
                            className="poll-option-btn"
                            onClick={() => handleVotePoll(poll.pollId, opt.optionId)}
                          >
                            <div className="poll-fill" style={{ width: `${pct}%` }} />
                            <div className="poll-content">
                              <span>
                                {chosen ? "✓ " : ""}
                                {opt.label}
                              </span>
                              <span className="badge badge-plum tabular">{pct}% ({opt.votes})</span>
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="card-soft">
            <h3 style={{ display: "flex", alignItems: "center", gap: "0.4rem" }}>
              <Shield size={16} color="var(--sage)" /> Community Guidelines
            </h3>
            <ul className="muted" style={{ margin: "0.45rem 0 0 1.1rem", padding: 0, fontSize: "0.86rem" }}>
              <li>Respect privacy—never screenshot or share someone's story outside the circle.</li>
              <li>Share experiences supportively; do not prescribe medicines or judge anyone.</li>
              <li>Use Anonymous Alias mode whenever discussing sensitive topics.</li>
            </ul>
          </div>
        </div>
      </div>
    </>
  );
}
