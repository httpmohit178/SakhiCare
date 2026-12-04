import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  Award,
  BarChart3,
  BookOpen,
  Bot,
  Building2,
  CheckCircle2,
  EyeOff,
  FlaskConical,
  Gamepad2,
  Globe,
  HeartHandshake,
  HeartPulse,
  Home,
  Lock,
  LogIn,
  LogOut,
  MessageSquareHeart,
  Moon,
  Palette,
  PhoneCall,
  Search,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Sun,
  Type,
  Users,
  X
} from "lucide-react";
import { apiRequest, setAuthToken } from "./api";
import { t } from "./i18n";
import { getSocket, syncSocketAuth } from "./socket";
import HomeView from "./components/HomeView";
import AiExplainerView from "./components/AiExplainerView";
import HealthGuidesView from "./components/HealthGuidesView";
import CirclesView from "./components/CirclesView";
import MessengerView from "./components/MessengerView";
import WellnessStudioView from "./components/WellnessStudioView";
import BioMedLabView from "./components/BioMedLabView";
import GamesView from "./components/GamesView";
import SupportView from "./components/SupportView";
import InsightsAdminView from "./components/InsightsAdminView";
import AuthModal from "./components/AuthModal";
import UserAvatar from "./components/UserAvatar";

const ALL_BADGES = [
  { name: "Early Learner", desc: "Joined the SakhiCare community" },
  { name: "Circle Friend", desc: "Active member in Community Circles" },
  { name: "Myth Buster", desc: "Scored 6+ in Myth vs. Fact Quiz" },
  { name: "Iron Champion", desc: "Served a balanced Family Nutrition Thali" },
  { name: "Memory Star", desc: "Completed Wellness Memory Match" },
  { name: "Wellness Explorer", desc: "Completed a Daily Spin & Learn challenge" },
  { name: "Daily Tracker", desc: "Logged Mood & Energy in Wellness Studio" }
];

function getInitials(name = "") {
  return name.split(" ").filter(Boolean).slice(0, 2).map((p) => p[0].toUpperCase()).join("") || "SC";
}

export default function App() {
  const [activeTab, setActiveTab] = useState("home");
  const [supportSubtab, setSupportSubtab] = useState("clinics");
  const [cmdOpen, setCmdOpen] = useState(false);
  const [cmdQuery, setCmdQuery] = useState("");
  const [socketConnected, setSocketConnected] = useState(false);
  const [language, setLanguage] = useState(() => localStorage.getItem("sakhi_lang") || "en");
  const [theme, setTheme] = useState(() => {
    const saved = localStorage.getItem("sakhi_theme");
    if (saved === "dark" || saved === "light") return saved;
    return window.matchMedia?.("(prefers-color-scheme: dark)").matches ? "dark" : "light";
  });
  const [accent, setAccent] = useState(() => localStorage.getItem("sakhi_accent") || "emerald");
  const [fontStyle, setFontStyle] = useState(() => localStorage.getItem("sakhi_font") || "editorial");

  const [sosOpen, setSosOpen] = useState(false);
  const [authOpen, setAuthOpen] = useState(false);
  const [badgesOpen, setBadgesOpen] = useState(false);
  const [styleOpen, setStyleOpen] = useState(false);
  const [discreetOpen, setDiscreetOpen] = useState(false);
  const [confettiKey, setConfettiKey] = useState(0);
  const [pendingAiPrompt, setPendingAiPrompt] = useState("");
  const [toast, setToast] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [state, setState] = useState({
    user: null,
    circles: [],
    posts: [],
    events: [],
    clinics: [],
    stories: [],
    polls: [],
    journalEntries: [],
    appointments: [],
    cyclePhases: [],
    ancMilestones: [],
    screeningChecklists: { women: [], men: [] },
    communityLeaderboard: [],
    guides: {},
    games: {},
    scoreState: { sakhiPoints: 0, badges: [] },
    publicQuestions: [],
    aiStatus: null,
    chatRooms: null,
    dbMode: "local"
  });

  const prevPointsRef = useRef(null);

  const showToast = useCallback((msg) => {
    setToast(msg);
    setTimeout(() => setToast(null), 3200);
  }, []);

  const loadBootstrap = useCallback(async () => {
    try {
      const data = await apiRequest("/api/bootstrap");
      prevPointsRef.current = data.scoreState?.sakhiPoints ?? 0;
      setState(data);
      syncSocketAuth();
      setLoading(false);
    } catch (err) {
      setError(err.message);
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadBootstrap();
  }, [loadBootstrap]);

  useEffect(() => {
    const socket = getSocket();
    const onConnect = () => setSocketConnected(true);
    const onDisconnect = () => setSocketConnected(false);
    const onPost = (post) =>
      setState((prev) =>
        prev.posts.some((p) => p.postId === post.postId) ? prev : { ...prev, posts: [post, ...prev.posts] }
      );
    const onDelete = (postId) =>
      setState((prev) => ({ ...prev, posts: prev.posts.filter((p) => p.postId !== postId) }));
    const onReact = (post) =>
      setState((prev) => ({ ...prev, posts: prev.posts.map((p) => (p.postId === post.postId ? post : p)) }));
    const onPollUpdated = (poll) =>
      setState((prev) => ({
        ...prev,
        polls: (prev.polls || []).map((p) => (p.pollId === poll.pollId ? poll : p))
      }));
    const onPollCreated = (poll) =>
      setState((prev) =>
        (prev.polls || []).some((p) => p.pollId === poll.pollId) ? prev : { ...prev, polls: [poll, ...(prev.polls || [])] }
      );
    const onClinicAdded = (clinic) =>
      setState((prev) =>
        prev.clinics.some((c) => c.clinicId === clinic.clinicId) ? prev : { ...prev, clinics: [clinic, ...prev.clinics] }
      );

    socket.on("connect", onConnect);
    socket.on("disconnect", onDisconnect);
    socket.on("feed:post", onPost);
    socket.on("feed:delete", onDelete);
    socket.on("feed:react", onReact);
    socket.on("poll:updated", onPollUpdated);
    socket.on("poll:created", onPollCreated);
    socket.on("clinic:added", onClinicAdded);
    setSocketConnected(socket.connected);

    return () => {
      socket.off("connect", onConnect);
      socket.off("disconnect", onDisconnect);
      socket.off("feed:post", onPost);
      socket.off("feed:delete", onDelete);
      socket.off("feed:react", onReact);
      socket.off("poll:updated", onPollUpdated);
      socket.off("poll:created", onPollCreated);
      socket.off("clinic:added", onClinicAdded);
    };
  }, []);

  useEffect(() => {
    const pts = state.scoreState?.sakhiPoints ?? 0;
    if (prevPointsRef.current !== null && pts > prevPointsRef.current) {
      setConfettiKey((k) => k + 1);
    }
    prevPointsRef.current = pts;
  }, [state.scoreState?.sakhiPoints]);

  useEffect(() => {
    document.documentElement.setAttribute("data-theme", theme);
    localStorage.setItem("sakhi_theme", theme);
  }, [theme]);

  useEffect(() => {
    document.documentElement.setAttribute("data-accent", accent);
    localStorage.setItem("sakhi_accent", accent);
  }, [accent]);

  useEffect(() => {
    document.documentElement.setAttribute("data-font", fontStyle);
    localStorage.setItem("sakhi_font", fontStyle);
  }, [fontStyle]);

  useEffect(() => {
    const onKeyDown = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setCmdOpen((prev) => !prev);
      }
      if (e.key === "Escape") {
        setSosOpen(false);
        setAuthOpen(false);
        setBadgesOpen(false);
        setStyleOpen(false);
        setCmdOpen(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  const goTab = (tab) => {
    setActiveTab(tab);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const navigateSupport = (sub = "clinics") => {
    setSupportSubtab(sub);
    goTab("support");
  };

  const handleLanguageChange = (nextLang) => {
    setLanguage(nextLang);
    localStorage.setItem("sakhi_lang", nextLang);
    showToast(`Language updated (${nextLang.toUpperCase()})`);
  };

  const handleLogout = async () => {
    setAuthToken("");
    await loadBootstrap();
    showToast("Signed out safely.");
  };

  const earnedBadges = state.scoreState?.badges || [];

  const navTabs = [
    ["home", Home, "Overview"],
    ["ai", Bot, "Arogya AI"],
    ["messenger", MessageSquareHeart, "Live Chat"],
    ["circles", Users, "Circles"],
    ["learn", BookOpen, "Guides"],
    ["wellness", HeartPulse, "Wellness"],
    ["lab", FlaskConical, "Care Lab"],
    ["games", Gamepad2, "Games"],
    ["support", Building2, `Clinics (${state.clinics.length})`],
    ["insights", BarChart3, state.user?.role === "admin" ? "Admin Console" : "Insights"]
  ];

  const commandItems = useMemo(() => {
    const items = [
      { id: "go-home", title: "Go to Overview Showcase", sub: "Vitality index, BMI, leaderboard", action: () => goTab("home") },
      { id: "go-ai", title: "Open Arogya AI", sub: "Multilingual educational health assistant", action: () => goTab("ai") },
      { id: "go-messenger", title: "Open 2-User Live Chat & Split Lab", sub: "Women-Only, Men-Only, Community Both & 1-on-1 DM", action: () => goTab("messenger") },
      { id: "go-lab", title: "Open CareLab", sub: "Sample report explainer and medication timing workspace", action: () => goTab("lab") },
      { id: "go-style", title: "Customize Theme & Interactive Fonts", sub: "Light/Dark, palettes, and typography", action: () => setStyleOpen(true) },
      { id: "go-prep", title: "Pre-Clinic Visit Card Builder", sub: "Doctor questions & red-flag triage", action: () => navigateSupport("prep") },
      { id: "go-qa", title: "Private Facilitator Q&A", sub: "Confidential SKH-code consultation", action: () => navigateSupport("qa") },
      { id: "go-insights", title: "Insights & Admin Console", sub: "Analytics, verify clinics, live polls", action: () => goTab("insights") },
      ...state.clinics.map((c) => ({
        id: c.clinicId,
        title: `Clinic: ${c.name}`,
        sub: `${c.district} · ${c.distanceKm} km · ${c.hours}`,
        action: () => navigateSupport("clinics")
      })),
      ...state.circles.map((c) => ({
        id: c.circleId,
        title: `Circle: ${c.name}`,
        sub: `${c.category} · ${c.membersCount} members`,
        action: () => goTab("circles")
      }))
    ];
    const q = cmdQuery.trim().toLowerCase();
    return q ? items.filter((i) => i.title.toLowerCase().includes(q) || i.sub.toLowerCase().includes(q)) : items.slice(0, 8);
  }, [cmdQuery, state.clinics, state.circles]);

  return (
    <div className="shell-wrapper">
      <div className="ambient-canvas" aria-hidden="true">
        <div className="ambient-orb ambient-orb-1" />
        <div className="ambient-orb ambient-orb-2" />
        <div className="ambient-orb ambient-orb-3" />
      </div>

      {confettiKey > 0 && (
        <div key={confettiKey} className="confetti-burst" aria-hidden="true">
          <span className="confetti-piece">✨</span>
          <span className="confetti-piece">🌿</span>
          <span className="confetti-piece">🏅</span>
        </div>
      )}

      {/* Clean Sticky Frosted Top Navigation */}
      <header className="top-shell-header">
        <div className="top-shell-row">
          <button className="brand" type="button" onClick={() => goTab("home")}>
            <span className="brand-mark" aria-hidden="true">
              <HeartHandshake size={20} />
            </span>
            <span className="brand-text">
              <strong>SakhiCare</strong>
              <small>Women &amp; Men Preventive Network · {socketConnected ? "Live" : "Syncing"}</small>
            </span>
          </button>

          <div className="topbar-actions">
            <button type="button" className="cmd-trigger" onClick={() => setCmdOpen(true)}>
              <span style={{ display: "inline-flex", alignItems: "center", gap: "0.38rem" }}>
                <Search size={14} /> Search
              </span>
              <span className="kbd-chip">Ctrl+K</span>
            </button>

            <button
              type="button"
              className="icon-pill"
              onClick={() => setTheme((prev) => (prev === "dark" ? "light" : "dark"))}
              aria-label="Toggle Dark or Light Mode"
            >
              {theme === "dark" ? <Sun size={14} /> : <Moon size={14} />}
              <span>{theme === "dark" ? "Light" : "Dark"}</span>
            </button>

            <button
              type="button"
              className="icon-pill"
              onClick={() => setStyleOpen(true)}
              aria-label="Customize Colors and Fonts"
            >
              <Palette size={14} color="var(--plum)" />
              <Type size={13} color="var(--coral)" />
              <span>Style</span>
            </button>

            <label className="lang-picker" title="Choose local language">
              <Globe size={14} />
              <select value={language} onChange={(e) => handleLanguageChange(e.target.value)} aria-label="Select Language">
                <option value="en">EN</option>
                <option value="hi">HI</option>
                <option value="mr">MR</option>
                <option value="ta">TA</option>
                <option value="bn">BN</option>
              </select>
            </label>

            <button type="button" className="points-pill tabular" onClick={() => setBadgesOpen(true)}>
              <Sparkles size={14} />
              <strong>{state.scoreState?.sakhiPoints ?? 0}</strong>
            </button>

            {state.user ? (
              <div style={{ display: "inline-flex", alignItems: "center", gap: "0.4rem" }}>
                <span className="icon-pill" style={{ padding: "0.2rem 0.62rem 0.2rem 0.25rem", cursor: "default" }}>
                  <UserAvatar
                    name={state.user.name}
                    gender={state.user.gender}
                    role={state.user.role}
                    size={28}
                    online
                  />
                  <span>{state.user.name}</span>
                  <span className={`badge ${state.user.gender === "men" ? "badge-indigo" : "badge-coral"}`}>
                    {state.user.gender === "men" ? "Men" : "Women"}
                  </span>
                </span>
                <button type="button" className="btn btn-secondary btn-sm" onClick={handleLogout} title="Sign Out">
                  <LogOut size={13} />
                </button>
              </div>
            ) : (
              <button type="button" className="btn btn-primary btn-sm btn-pill" onClick={() => setAuthOpen(true)}>
                <LogIn size={14} />
                <span>Sign In</span>
              </button>
            )}

            <button type="button" className="btn btn-sos" onClick={() => setSosOpen(true)}>
              <ShieldAlert size={14} />
              <span>{t(language, "sosBtn")}</span>
            </button>

            <button type="button" className="btn btn-exit" onClick={() => setDiscreetOpen(true)}>
              <EyeOff size={14} />
            </button>
          </div>
        </div>

        <nav className="top-shell-nav" aria-label="Primary sections">
          {navTabs.map(([id, Icon, label]) => (
            <button
              key={id}
              type="button"
              className={`nav-pill-btn ${activeTab === id ? "active" : ""}`}
              onClick={() => goTab(id)}
            >
              <Icon size={15} />
              <span>{label}</span>
            </button>
          ))}
        </nav>
      </header>

      <div className="safety-ribbon">
        <ShieldCheck size={14} />
        <span>{t(language, "safetyBanner")}</span>
      </div>

      <main className="container" key={`${activeTab}-${theme}`}>
        {loading ? (
          <div className="card">Loading SakhiCare MERN Network...</div>
        ) : error ? (
          <div className="card">
            <h3>Could not connect to Express server</h3>
            <p className="muted">{error}</p>
          </div>
        ) : (
          <>
            {activeTab === "home" && (
              <HomeView
                state={{ ...state, language }}
                onNavigate={(tab) => goTab(tab)}
                onOpenAuth={() => setAuthOpen(true)}
                onOpenStyle={() => setStyleOpen(true)}
                onQuickAskAi={(q) => {
                  setPendingAiPrompt(q);
                  goTab("ai");
                }}
                showToast={showToast}
              />
            )}
            {activeTab === "ai" && (
              <AiExplainerView
                language={language}
                userGender={state.user?.gender}
                userName={state.user?.name || "You"}
                aiStatus={state.aiStatus}
                initialPrompt={pendingAiPrompt}
                onClearInitialPrompt={() => setPendingAiPrompt("")}
                onNavigateSupport={navigateSupport}
                showToast={showToast}
              />
            )}
            {activeTab === "messenger" && (
              <MessengerView
                state={state}
                onOpenAuth={() => setAuthOpen(true)}
                showToast={showToast}
              />
            )}
            {activeTab === "learn" && (
              <HealthGuidesView
                guides={state.guides}
                ancMilestones={state.ancMilestones}
                cyclePhases={state.cyclePhases}
                screeningChecklists={state.screeningChecklists}
                userGender={state.user?.gender}
                language={language}
                showToast={showToast}
              />
            )}
            {activeTab === "circles" && (
              <CirclesView
                state={state}
                setState={setState}
                onOpenAuth={() => setAuthOpen(true)}
                showToast={showToast}
              />
            )}
            {activeTab === "wellness" && (
              <WellnessStudioView state={{ ...state, language }} setState={setState} showToast={showToast} />
            )}
            {activeTab === "lab" && (
              <BioMedLabView state={{ ...state, language }} setState={setState} onNavigateSupport={navigateSupport} showToast={showToast} />
            )}
            {activeTab === "games" && (
              <GamesView state={state} setState={setState} showToast={showToast} />
            )}
            {activeTab === "support" && (
              <SupportView
                state={{ ...state, language }}
                setState={setState}
                initialSubtab={supportSubtab}
                onOpenAuth={() => setAuthOpen(true)}
                showToast={showToast}
              />
            )}
            {activeTab === "insights" && (
              <InsightsAdminView
                state={state}
                setState={setState}
                onOpenAuth={() => setAuthOpen(true)}
                showToast={showToast}
              />
            )}
          </>
        )}
      </main>

      <footer className="app-footer">
        <div className="footer-inner">
          <div>
            <strong>SakhiCare</strong> · Women &amp; Men Community Health, Arogya AI &amp; Track-Gated Live Network
          </div>
          <div style={{ display: "flex", gap: "1rem", flexWrap: "wrap" }}>
            <span>Educational guidance only</span>
            <span>Emergency: 108 · Women: 181 · Tele-MANAS: 14416</span>
          </div>
        </div>
      </footer>

      {cmdOpen && (
        <div className="modal" role="dialog" aria-modal="true" aria-label="Quick Search">
          <div className="modal-backdrop" onClick={() => setCmdOpen(false)} />
          <div className="modal-card" style={{ padding: "1rem" }}>
            <div style={{ display: "flex", alignItems: "center", gap: "0.5rem", marginBottom: "0.75rem" }}>
              <Search size={17} color="var(--plum)" />
              <input
                type="text"
                autoFocus
                value={cmdQuery}
                onChange={(e) => setCmdQuery(e.target.value)}
                placeholder="Jump to Arogya AI, Live Chat, clinics, guides..."
              />
              <button type="button" className="icon-btn" onClick={() => setCmdOpen(false)} aria-label="Close">
                <X size={15} />
              </button>
            </div>
            <div style={{ display: "grid", gap: "0.45rem" }}>
              {commandItems.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  className="helpline-item"
                  style={{ width: "100%", textAlign: "left", cursor: "pointer" }}
                  onClick={() => {
                    item.action();
                    setCmdOpen(false);
                    setCmdQuery("");
                  }}
                >
                  <div>
                    <strong>{item.title}</strong>
                    <div className="muted" style={{ fontSize: "0.8rem" }}>{item.sub}</div>
                  </div>
                  <span className="badge">Open</span>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      <AuthModal
        open={authOpen}
        onClose={() => setAuthOpen(false)}
        onAuthSuccess={async () => {
          await loadBootstrap();
        }}
        showToast={showToast}
      />

      {styleOpen && (
        <div className="modal" role="dialog" aria-modal="true" aria-label="Customize Colors and Fonts">
          <div className="modal-backdrop" onClick={() => setStyleOpen(false)} />
          <div className="modal-card">
            <div className="modal-header">
              <h2 style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
                <Palette size={20} color="var(--plum)" /> Appearance &amp; Typography Studio
              </h2>
              <button type="button" className="icon-btn" onClick={() => setStyleOpen(false)} aria-label="Close">
                <X size={16} />
              </button>
            </div>

            <div className="form-group">
              <label>1. Display Mode</label>
              <div className="swatch-row">
                <button
                  type="button"
                  className={`swatch-btn ${theme === "light" ? "active" : ""}`}
                  onClick={() => {
                    setTheme("light");
                    showToast("Porcelain Light Mode enabled");
                  }}
                >
                  <Sun size={15} /> Crisp Porcelain Light
                </button>
                <button
                  type="button"
                  className={`swatch-btn ${theme === "dark" ? "active" : ""}`}
                  onClick={() => {
                    setTheme("dark");
                    showToast("Obsidian Dark Mode enabled");
                  }}
                >
                  <Moon size={15} /> Obsidian Mint Dark
                </button>
              </div>
            </div>

            <div className="form-group">
              <label>2. Accent Palette</label>
              <div className="swatch-row">
                {[
                  ["emerald", "Botanical Emerald", "#0f766e"],
                  ["rose", "Warm Care Rose", "#be123c"],
                  ["ocean", "Sky Sapphire", "#0284c7"],
                  ["sunset", "Terracotta Gold", "#ea580c"],
                  ["indigo", "Vitality Indigo", "#4338ca"]
                ].map(([id, label, dot]) => (
                  <button
                    key={id}
                    type="button"
                    className={`swatch-btn ${accent === id ? "active" : ""}`}
                    onClick={() => {
                      setAccent(id);
                      showToast(`Accent: ${label}`);
                    }}
                  >
                    <span className="swatch-dot" style={{ background: dot }} />
                    <span>{label}</span>
                  </button>
                ))}
              </div>
            </div>

            <div className="form-group">
              <label>3. Font Style</label>
              <div className="swatch-row" style={{ marginBottom: "0.5rem" }}>
                {[
                  ["editorial", "Editorial Serif (Fraunces)", "Fraunces, serif"],
                  ["modern", "Modern Sans (Outfit)", "Outfit, sans-serif"],
                  ["accessible", "High-Clarity (Lexend)", "Lexend, sans-serif"],
                  ["kinetic", "Minimal Geometric", "Plus Jakarta Sans, sans-serif"]
                ].map(([id, label, previewFont]) => (
                  <button
                    key={id}
                    type="button"
                    className={`swatch-btn ${fontStyle === id ? "active" : ""}`}
                    style={{ fontFamily: previewFont }}
                    onClick={() => {
                      setFontStyle(id);
                      showToast(`Font changed: ${label}`);
                    }}
                  >
                    <Type size={14} />
                    <span>{label}</span>
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {badgesOpen && (
        <div className="modal" role="dialog" aria-modal="true">
          <div className="modal-backdrop" onClick={() => setBadgesOpen(false)} />
          <div className="modal-card">
            <div className="modal-header">
              <h2 style={{ display: "flex", alignItems: "center", gap: "0.45rem" }}>
                <Award size={20} color="var(--gold)" /> Wellness Badges &amp; Milestones
              </h2>
              <button type="button" className="icon-btn" onClick={() => setBadgesOpen(false)} aria-label="Close">
                <X size={16} />
              </button>
            </div>
            <p className="muted">
              Total Points: <strong className="tabular">{state.scoreState?.sakhiPoints ?? 0} pts</strong> · Unlocked{" "}
              <strong>{earnedBadges.length} / {ALL_BADGES.length}</strong> badges
            </p>
            <div style={{ display: "grid", gap: "0.6rem" }}>
              {ALL_BADGES.map((b) => {
                const unlocked = earnedBadges.includes(b.name);
                return (
                  <div
                    key={b.name}
                    className="helpline-item"
                    style={unlocked ? { borderColor: "var(--sage)", background: "var(--sage-soft)" } : { opacity: 0.7 }}
                  >
                    <div style={{ display: "flex", alignItems: "center", gap: "0.65rem" }}>
                      {unlocked ? <CheckCircle2 size={18} color="var(--sage)" /> : <Lock size={17} color="var(--muted)" />}
                      <div>
                        <strong>{b.name}</strong>
                        <div className="muted" style={{ fontSize: "0.82rem" }}>{b.desc}</div>
                      </div>
                    </div>
                    <span className={`badge ${unlocked ? "badge-sage" : ""}`}>
                      {unlocked ? "Unlocked" : "Locked"}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {sosOpen && (
        <div className="modal" role="dialog" aria-modal="true">
          <div className="modal-backdrop" onClick={() => setSosOpen(false)} />
          <div className="modal-card">
            <div className="modal-header">
              <h2 style={{ display: "flex", alignItems: "center", gap: "0.45rem", color: "var(--danger)" }}>
                <ShieldAlert size={20} /> Emergency &amp; Support Helplines (India)
              </h2>
              <button type="button" className="icon-btn" onClick={() => setSosOpen(false)} aria-label="Close">
                <X size={16} />
              </button>
            </div>
            <p className="muted">If you or anyone in your family is in urgent medical danger or distress, reach trained help right away:</p>
            <div className="helpline-list">
              {[
                ["108", "Free Emergency Ambulance", "24×7 maternal, cardiac & medical transport", "btn-primary"],
                ["181", "Women's Helpline (Abhayam / Sakhi)", "24×7 confidential support, shelter & safety guidance", "btn-primary"],
                ["14416", "Tele-MANAS Mental Health Support", "Free 24×7 multilingual counseling for women & men", "btn-primary"],
                ["104", "State Health Advice Helpline", "Verified health & ASHA/ANM referral desk", "btn-secondary"]
              ].map(([num, title, desc, btnClass]) => (
                <div key={num} className="helpline-item">
                  <div>
                    <strong>{num} — {title}</strong>
                    <p className="muted" style={{ margin: 0 }}>{desc}</p>
                  </div>
                  <a className={`btn ${btnClass} btn-sm`} href={`tel:${num}`}>
                    <PhoneCall size={14} /> Call {num}
                  </a>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {discreetOpen && (
        <div className="discreet-cover">
          <div className="discreet-card">
            <h2>Everyday Kitchen Notes &amp; Weather</h2>
            <p>
              <strong>Today's Tip:</strong> Soak moong dal for 30 minutes before cooking for softer texture and faster preparation.
            </p>
            <p>
              <strong>Local Weather:</strong> Pleasant 27°C · Light breeze.
            </p>
            <button type="button" className="btn btn-secondary" onClick={() => setDiscreetOpen(false)}>
              Return to SakhiCare
            </button>
          </div>
        </div>
      )}

      {toast && (
        <div className="toast-container" aria-live="polite">
          <div className="toast">
            <CheckCircle2 size={16} color="#34d399" />
            <span>{toast}</span>
          </div>
        </div>
      )}
    </div>
  );
}
