import React, { useEffect, useState } from "react";
import {
  Activity,
  ArrowRight,
  Bot,
  Calendar,
  Droplets,
  Gamepad2,
  Heart,
  LogIn,
  MessageSquareHeart,
  Scale,
  Send,
  ShieldCheck,
  Sparkles,
  Trophy,
  Users
} from "lucide-react";
import { t } from "../i18n";
import UserAvatar, { AvatarGroup } from "./UserAvatar";

const HERO_WORDS = ["Women's Care", "Men's Vitality", "2-User Live Chat", "Arogya AI"];

const MOODS = [
  { id: "calm", label: "Calm & Steady", tip: "Keep your momentum with Wellness Memory Match or Spin & Learn.", actionTab: "games", actionLabel: "Open Arcade" },
  { id: "tired", label: "Low Energy", tip: "Check iron + Vitamin C food pairs or protein snacks in the Nutrition Thali Lab.", actionTab: "games", actionLabel: "Build Energy Thali" },
  { id: "cramps", label: "Cramps / Body Ache", tip: "Try a warm compress and 2 cycles of 4-7-8 calm breathing in Wellness Studio.", actionTab: "wellness", actionLabel: "Breathing Studio" },
  { id: "stressed", label: "Work / Care Stress", tip: "Connect in Men's Brotherhood or Women's Sanctuary — or chat 1-on-1 privately.", actionTab: "messenger", actionLabel: "Open Live Chat" },
  { id: "curious", label: "Health Question", tip: "Ask Arogya AI in 5 Indian languages or message a trained facilitator.", actionTab: "ai", actionLabel: "Ask Arogya AI" }
];

function useCountUp(target, duration = 650) {
  const [val, setVal] = useState(target);
  useEffect(() => {
    const startTime = performance.now();
    let raf;
    const step = (now) => {
      const progress = Math.min(1, (now - startTime) / duration);
      const eased = 1 - (1 - progress) ** 3;
      setVal(Math.round(target * eased));
      if (progress < 1) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [target, duration]);
  return val;
}

function WellnessRing({ value, max, color, label }) {
  const radius = 29;
  const circumference = 2 * Math.PI * radius;
  const ratio = Math.max(0, Math.min(1, value / max));
  const offset = circumference * (1 - ratio);
  return (
    <div className="ring-box">
      <svg className="ring-svg" viewBox="0 0 74 74">
        <circle className="ring-track" cx="37" cy="37" r={radius} />
        <circle
          className="ring-progress"
          cx="37"
          cy="37"
          r={radius}
          stroke={color}
          strokeDasharray={circumference}
          strokeDashoffset={offset}
        />
      </svg>
      <div className="tabular" style={{ marginTop: "-0.3rem", fontWeight: 700, fontSize: "0.92rem" }}>
        {Math.round(ratio * 100)}%
      </div>
      <div className="muted" style={{ fontSize: "0.75rem" }}>{label}</div>
    </div>
  );
}

function initials(name = "") {
  return name.split(" ").filter(Boolean).slice(0, 2).map((w) => w[0].toUpperCase()).join("") || "M";
}

export default function HomeView({ state, onNavigate, onOpenAuth, onOpenStyle, onQuickAskAi, showToast }) {
  const { scoreState, circles, events, clinics, communityLeaderboard = [], language, dbMode, user } = state;
  const joinedCount = circles.filter((c) => c.joined).length;
  const animatedPoints = useCountUp(scoreState.sakhiPoints || 0);
  const animatedClinics = useCountUp(clinics.length || 0);
  const animatedBadges = useCountUp(scoreState.badges?.length || 0);

  const [audience, setAudience] = useState(user?.gender || "all");
  const [selectedMood, setSelectedMood] = useState("calm");
  const [heroWordIdx, setHeroWordIdx] = useState(0);
  const [quickPrompt, setQuickPrompt] = useState("");
  const [heightCm, setHeightCm] = useState(165);
  const [weightKg, setWeightKg] = useState(62);
  const [sleepHours, setSleepHours] = useState(7.5);
  const [walkMins, setWalkMins] = useState(30);

  useEffect(() => {
    const id = setInterval(() => setHeroWordIdx((i) => (i + 1) % HERO_WORDS.length), 3200);
    return () => clearInterval(id);
  }, []);

  useEffect(() => {
    if (user?.gender === "men" || user?.gender === "women") setAudience(user.gender);
    else setAudience("all");
  }, [user?.gender]);

  const [checkin, setCheckin] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem("sakhi_checkin") || '{"water":5,"iron":true,"walk":false}');
    } catch {
      return { water: 5, iron: true, walk: false };
    }
  });

  const updateCheckin = (patch) => {
    const next = { ...checkin, ...patch };
    setCheckin(next);
    localStorage.setItem("sakhi_checkin", JSON.stringify(next));
  };

  const activeMood = MOODS.find((m) => m.id === selectedMood) || MOODS[0];
  const bmi = heightCm > 0 ? +(weightKg / ((heightCm / 100) ** 2)).toFixed(1) : 0;
  const bmiTag = bmi < 18.5 ? "Underweight Range" : bmi < 25 ? "Healthy Range" : bmi < 30 ? "Overweight Range" : "Elevated Range";
  const waterGoalLiters = +(weightKg * 0.033).toFixed(1);

  const hydrationScore = Math.min(25, Math.round((checkin.water / 8) * 25));
  const sleepScore = sleepHours >= 7 && sleepHours <= 9 ? 25 : sleepHours >= 6 ? 18 : 11;
  const moveScore = Math.min(25, Math.round((walkMins / 30) * 25));
  const nutritionScore = checkin.iron ? 25 : 10;
  const vitalityIndex = Math.min(100, hydrationScore + sleepScore + moveScore + nutritionScore);
  const gaugeRadius = 82;
  const halfCircumference = Math.PI * gaugeRadius;
  const gaugeOffset = halfCircumference * (1 - vitalityIndex / 100);
  const gaugeColor = vitalityIndex >= 80 ? "#059669" : vitalityIndex >= 55 ? "#d97706" : "#e11d48";
  const vitalityLabel =
    vitalityIndex >= 80 ? "Optimal Daily Balance" : vitalityIndex >= 55 ? "Steady — Boost Hydration or Rest" : "Needs Recovery Care";

  return (
    <>
      {/* Editorial Glass Hero Showcase */}
      <section className="hero-editorial">
        <div>
          {user ? (
            <div style={{ display: "flex", alignItems: "center", gap: "0.85rem", marginBottom: "0.65rem" }}>
              <UserAvatar name={user.name} gender={user.gender} role={user.role} size={56} online />
              <div>
                <span className={`badge ${user.gender === "men" ? "badge-indigo" : "badge-coral"}`}>
                  {user.gender === "men" ? "Men's Vitality Profile" : "Women's Care Profile"} · {dbMode === "mongodb" ? "MongoDB Cloud" : "Live Sync"}
                </span>
                <div className="muted" style={{ fontSize: "0.82rem", marginTop: "0.2rem" }}>
                  Signed in as <strong>{user.name}</strong> ({user.role})
                </div>
              </div>
            </div>
          ) : (
            <span className="badge badge-plum">
              <Sparkles size={12} /> Inclusive Health Platform · {dbMode === "mongodb" ? "MongoDB Cloud" : "Live Local Sync"}
            </span>
          )}
          <h1 style={{ marginTop: "0.45rem", fontSize: "2.45rem", lineHeight: 1.12 }}>
            {user ? `Welcome back, ${user.name}` : "Modern Wellness for "}
            {!user && (
              <span key={heroWordIdx} className="word-swap">
                {HERO_WORDS[heroWordIdx]}
              </span>
            )}
          </h1>
          <p className="muted" style={{ fontSize: "1.02rem", maxWidth: "560px" }}>
            {t(language, "heroDesc")}
          </p>

          <form
            className="hero-ask-pill"
            onSubmit={(e) => {
              e.preventDefault();
              if (quickPrompt.trim() && onQuickAskAi) {
                onQuickAskAi(quickPrompt.trim());
                setQuickPrompt("");
              } else {
                onNavigate("ai");
              }
            }}
          >
            <Bot size={18} color="var(--plum)" />
            <input
              type="text"
              value={quickPrompt}
              onChange={(e) => setQuickPrompt(e.target.value)}
              placeholder="Ask Arogya AI (e.g., iron nutrition, BP care, ANC checkups)..."
            />
            <button type="submit" className="btn btn-primary btn-pill btn-sm">
              <Send size={13} /> Ask Arogya AI
            </button>
          </form>

          <div style={{ display: "flex", flexWrap: "wrap", gap: "0.6rem", marginTop: "1rem" }}>
            <button type="button" className="btn btn-coral btn-pill" onClick={() => onNavigate("messenger")}>
              <MessageSquareHeart size={16} /> 2-User Live Chat
            </button>
            <button type="button" className="btn btn-secondary btn-pill" onClick={() => onNavigate("learn")}>
              Health Guides
            </button>
            <button type="button" className="btn btn-secondary btn-pill" onClick={() => onNavigate("games")}>
              <Gamepad2 size={16} /> Play &amp; Learn
            </button>
            {onOpenStyle && (
              <button type="button" className="btn btn-secondary btn-pill" onClick={onOpenStyle}>
                <Sparkles size={15} /> Themes &amp; Fonts
              </button>
            )}
            {!user && (
              <button type="button" className="btn btn-sage btn-pill" onClick={onOpenAuth}>
                <LogIn size={16} /> Sign In (Men / Women)
              </button>
            )}
          </div>

          <div className="hero-stats-clean">
            <div className="stat-tile">
              <strong>{animatedPoints}</strong>
              <span>Wellness Pts</span>
            </div>
            <div className="stat-tile">
              <strong>{joinedCount}/{circles.length}</strong>
              <span>Circles</span>
            </div>
            <div className="stat-tile">
              <strong>{animatedClinics}</strong>
              <span>Verified Clinics</span>
            </div>
            <div className="stat-tile">
              <strong>{animatedBadges}</strong>
              <span>Badges</span>
            </div>
          </div>
        </div>

        {/* Layered Photography + Floating Telemetry Cards */}
        <div className="hero-photo-stage">
          <div className="hero-photo-frame">
            <img
              src="/images/hero-community.jpg"
              alt="Women and men connecting together in a calm community wellness garden"
            />
          </div>

          <div className="float-chip-card float-chip-top">
            <AvatarGroup
              size={30}
              users={[
                { name: "Priya Sharma", gender: "women", role: "member", online: true },
                { name: "Arjun Verma", gender: "men", role: "member", online: true },
                { name: "Kavita Didi", gender: "women", role: "facilitator", online: true }
              ]}
            />
            <div>
              <strong style={{ fontSize: "0.82rem", display: "block" }}>Track-Gated Rooms</strong>
              <span className="muted" style={{ fontSize: "0.73rem" }}>Women-Only · Men-Only · Open</span>
            </div>
          </div>

          <div className="float-chip-card float-chip-bottom">
            <span className="live-dot" />
            <div>
              <strong style={{ fontSize: "0.85rem", display: "block" }}>Vitality Index {vitalityIndex}/100</strong>
              <svg width="64" height="16" viewBox="0 0 60 24" aria-hidden="true">
                <polyline className="ekg-line" points="2,13 14,13 19,5 25,21 31,3 36,17 41,13 58,13" />
              </svg>
            </div>
          </div>
        </div>
      </section>

      {/* Audience Filter Bar */}
      <div className="audience-bar">
        <div>
          <strong>Personalize Care Track</strong>{" "}
          <span className="muted" style={{ fontSize: "0.85rem" }}>
            Focused preventive resources for women, men &amp; families
          </span>
        </div>
        <div className="chip-row" style={{ margin: 0 }}>
          {[
            ["all", "Everyone"],
            ["women", "Women's Care"],
            ["men", "Men's Vitality"],
            ["family", "Partners & Family"]
          ].map(([id, label]) => (
            <button
              key={id}
              type="button"
              className={`chip ${audience === id ? "active" : ""}`}
              onClick={() => setAudience(id)}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {/* Image-Top Editorial Showcase Cards */}
      <div className="grid-3" style={{ marginBottom: "1.35rem" }}>
        {(audience === "all" || audience === "women") && (
          <div className="card card-interactive photo-feature-card">
            <div className="photo-card-media">
              <img src="/images/healthy-thali.jpg" alt="Iron and protein rich Indian family nutrition thali" />
            </div>
            <div className="photo-card-body">
              <div>
                <span className="badge badge-coral">Women's Care &amp; Nutrition</span>
                <h3 style={{ marginTop: "0.5rem" }}>Cycle, Maternal &amp; Iron Lab</h3>
                <p className="muted" style={{ fontSize: "0.88rem" }}>
                  28-day Cycle Explorer, ANC checkup timeline, iron+Vitamin C Thali game, and safe period guides.
                </p>
              </div>
              <button type="button" className="btn btn-coral btn-sm" onClick={() => onNavigate("learn")}>
                Open Women's Guides <ArrowRight size={14} />
              </button>
            </div>
          </div>
        )}

        {(audience === "all" || audience === "men") && (
          <div className="card card-interactive photo-feature-card">
            <div className="photo-card-media">
              <img src="/images/preventive-fitness.jpg" alt="Preventive heart health and daily fitness movement" />
            </div>
            <div className="photo-card-body">
              <div>
                <span className="badge badge-indigo">Men's Vitality</span>
                <h3 style={{ marginTop: "0.5rem" }}>Heart, BP, Sleep &amp; Strength</h3>
                <p className="muted" style={{ fontSize: "0.88rem" }}>
                  Preventive BP &amp; sugar checklists, prostate awareness, stress recovery, and daily vitality habits.
                </p>
              </div>
              <button type="button" className="btn btn-primary btn-sm" onClick={() => onNavigate("learn")}>
                Open Men's Guides <ArrowRight size={14} />
              </button>
            </div>
          </div>
        )}

        {(audience === "all" || audience === "family") && (
          <div className="card card-interactive photo-feature-card">
            <div className="photo-card-media">
              <img src="/images/community-circle.jpg" alt="Supportive peer community connecting safely" />
            </div>
            <div className="photo-card-body">
              <div>
                <span className="badge badge-sage">2-User Live Rooms</span>
                <h3 style={{ marginTop: "0.5rem" }}>Track-Gated Chat &amp; Peer DMs</h3>
                <p className="muted" style={{ fontSize: "0.88rem" }}>
                  Women-Only Sanctuary, Men-Only Brotherhood, open Community Lounge, plus instant 1-on-1 messaging.
                </p>
              </div>
              <button type="button" className="btn btn-sage btn-sm" onClick={() => onNavigate("messenger")}>
                Open Live Chat <ArrowRight size={14} />
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Quick Mood Support Strip */}
      <div className="card" style={{ marginBottom: "1.35rem" }}>
        <div className="section-header" style={{ marginBottom: "0.45rem" }}>
          <h3 style={{ display: "flex", alignItems: "center", gap: "0.45rem" }}>
            <Heart size={18} color="var(--coral)" /> How Are You Feeling Today?
          </h3>
          <span className="badge badge-plum">Quick Support Match</span>
        </div>
        <div className="mood-pill-row" style={{ display: "flex", flexWrap: "wrap", gap: "0.45rem", marginBottom: "0.75rem" }}>
          {MOODS.map((m) => (
            <button
              key={m.id}
              type="button"
              className={`chip ${selectedMood === m.id ? "active" : ""}`}
              onClick={() => setSelectedMood(m.id)}
            >
              {m.label}
            </button>
          ))}
        </div>
        <div className="card-soft" style={{ display: "flex", flexWrap: "wrap", justifyContent: "space-between", alignItems: "center", gap: "0.75rem" }}>
          <span>{activeMood.tip}</span>
          <button type="button" className="btn btn-primary btn-sm" onClick={() => onNavigate(activeMood.actionTab)}>
            {activeMood.actionLabel} <ArrowRight size={14} />
          </button>
        </div>
      </div>

      {/* Vitality Gauge + BMI Calculator */}
      <div className="grid-2" style={{ marginBottom: "1.35rem" }}>
        <div className="card card-accent-sage">
          <div className="section-header">
            <h2 style={{ display: "flex", alignItems: "center", gap: "0.45rem" }}>
              <Activity size={20} color="var(--sage)" /> Live Preventive Vitality Index
              <svg width="56" height="22" viewBox="0 0 60 24" aria-hidden="true">
                <polyline className="ekg-line" points="2,13 14,13 19,5 25,21 31,3 36,17 41,13 58,13" />
              </svg>
            </h2>
            <span className="badge badge-sage">Interactive Gauge</span>
          </div>

          <div className="gauge-wrap">
            <svg className="gauge-svg" viewBox="0 0 210 120">
              <path className="gauge-track" d="M 23 102 A 82 82 0 0 1 187 102" />
              <path
                className="gauge-arc"
                d="M 23 102 A 82 82 0 0 1 187 102"
                stroke={gaugeColor}
                strokeDasharray={halfCircumference}
                strokeDashoffset={gaugeOffset}
              />
            </svg>
            <div className="gauge-center">
              <div className="gauge-score tabular" style={{ color: gaugeColor }}>
                {vitalityIndex}
              </div>
              <div className="muted" style={{ fontSize: "0.74rem", fontWeight: 700 }}>{vitalityLabel}</div>
            </div>
          </div>

          <div className="rings-row">
            <WellnessRing value={checkin.water} max={8} color="var(--sage)" label="Hydration" />
            <WellnessRing value={sleepScore} max={25} color="var(--indigo)" label="Sleep Rest" />
            <WellnessRing value={moveScore} max={25} color="var(--coral)" label="Activity" />
          </div>

          <div className="grid-2" style={{ gap: "0.75rem", marginBottom: "0.7rem" }}>
            <div className="form-group" style={{ marginBottom: 0 }}>
              <label htmlFor="sleep-slider">Sleep: <strong className="tabular">{sleepHours} hrs</strong></label>
              <input
                id="sleep-slider"
                type="range"
                min="4"
                max="10"
                step="0.5"
                value={sleepHours}
                onChange={(e) => setSleepHours(Number(e.target.value))}
                style={{ width: "100%" }}
              />
            </div>
            <div className="form-group" style={{ marginBottom: 0 }}>
              <label htmlFor="walk-slider">Brisk Walk: <strong className="tabular">{walkMins} min</strong></label>
              <input
                id="walk-slider"
                type="range"
                min="0"
                max="60"
                step="5"
                value={walkMins}
                onChange={(e) => setWalkMins(Number(e.target.value))}
                style={{ width: "100%" }}
              />
            </div>
          </div>

          <div className="form-group" style={{ marginBottom: "0.65rem" }}>
            <label style={{ display: "flex", alignItems: "center", gap: "0.35rem" }}>
              <Droplets size={15} color="var(--sage)" /> Clean water today: <strong className="tabular">{checkin.water}</strong> / 8 glasses
            </label>
            <div style={{ display: "flex", gap: "0.5rem" }}>
              <button type="button" className="btn btn-secondary btn-sm" onClick={() => updateCheckin({ water: Math.max(0, checkin.water - 1) })}>
                -1 Glass
              </button>
              <button type="button" className="btn btn-sage btn-sm" onClick={() => updateCheckin({ water: Math.min(12, checkin.water + 1) })}>
                +1 Glass
              </button>
            </div>
          </div>

          <label style={{ display: "flex", alignItems: "center", gap: "0.5rem", cursor: "pointer", fontSize: "0.89rem" }}>
            <input
              type="checkbox"
              checked={checkin.iron}
              onChange={(e) => {
                updateCheckin({ iron: e.target.checked });
                if (e.target.checked) showToast("Nutrition score boosted!");
              }}
            />
            <span>Ate a balanced iron/protein meal with fresh Vitamin C</span>
          </label>
        </div>

        <div className="card card-accent-top">
          <div className="section-header">
            <h2 style={{ display: "flex", alignItems: "center", gap: "0.45rem" }}>
              <Scale size={20} color="var(--plum)" /> BMI &amp; Hydration Estimator
            </h2>
            <span className="badge badge-plum">Educational Tool</span>
          </div>
          <p className="muted">Adjust height and weight to calculate everyday BMI range and daily fluid needs.</p>

          <div className="form-group">
            <label htmlFor="bmi-height">Height: <strong className="tabular">{heightCm} cm</strong></label>
            <input
              id="bmi-height"
              type="range"
              min="135"
              max="205"
              value={heightCm}
              onChange={(e) => setHeightCm(Number(e.target.value))}
              style={{ width: "100%" }}
            />
          </div>

          <div className="form-group">
            <label htmlFor="bmi-weight">Weight: <strong className="tabular">{weightKg} kg</strong></label>
            <input
              id="bmi-weight"
              type="range"
              min="38"
              max="130"
              value={weightKg}
              onChange={(e) => setWeightKg(Number(e.target.value))}
              style={{ width: "100%" }}
            />
          </div>

          <div className="grid-2" style={{ marginTop: "1rem" }}>
            <div className="card-soft" style={{ textAlign: "center" }}>
              <div className="muted" style={{ fontSize: "0.82rem" }}>Estimated BMI</div>
              <strong className="tabular" style={{ fontSize: "1.6rem", color: "var(--plum)" }}>{bmi}</strong>
              <div><span className="badge badge-plum">{bmiTag}</span></div>
            </div>
            <div className="card-soft" style={{ textAlign: "center" }}>
              <div className="muted" style={{ fontSize: "0.82rem" }}>Daily Water Target</div>
              <strong className="tabular" style={{ fontSize: "1.6rem", color: "var(--sage)" }}>{waterGoalLiters} L</strong>
              <div><span className="badge badge-sage">~{Math.round(waterGoalLiters * 4)} glasses/day</span></div>
            </div>
          </div>
        </div>
      </div>

      {/* Community Leaderboard & Upcoming Sessions */}
      <div className="grid-2">
        <div className="card">
          <div className="section-header">
            <h2 style={{ display: "flex", alignItems: "center", gap: "0.45rem" }}>
              <Trophy size={19} color="var(--gold)" /> Community Leaderboard
            </h2>
            <button type="button" className="btn btn-secondary btn-sm" onClick={() => onNavigate("games")}>
              Earn Points
            </button>
          </div>
          <div style={{ display: "grid", gap: "0.6rem" }}>
            {communityLeaderboard.map((row) => (
              <div key={row.rank} className="helpline-item" style={{ padding: "0.72rem 0.92rem" }}>
                <div style={{ display: "flex", alignItems: "center", gap: "0.75rem" }}>
                  <UserAvatar
                    name={row.name}
                    gender={row.focus?.toLowerCase().includes("men's") ? "men" : undefined}
                    size={42}
                    online={row.rank <= 2}
                    badgeText={`#${row.rank}`}
                  />
                  <div>
                    <strong>{row.name}</strong>
                    <div className="muted" style={{ fontSize: "0.8rem" }}>{row.focus}</div>
                  </div>
                </div>
                <div style={{ textAlign: "right" }}>
                  <strong className="tabular" style={{ color: "var(--plum)" }}>{row.points} pts</strong>
                  <div className="muted" style={{ fontSize: "0.75rem" }}>{row.badge}</div>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="card">
          <div className="section-header">
            <h2 style={{ display: "flex", alignItems: "center", gap: "0.45rem" }}>
              <Calendar size={19} color="var(--plum)" /> Upcoming Community Sessions
            </h2>
            <button type="button" className="btn btn-secondary btn-sm" onClick={() => onNavigate("circles")}>
              RSVP Now
            </button>
          </div>
          <div style={{ display: "grid", gap: "0.65rem" }}>
            {events.map((ev) => (
              <div
                key={ev.eventId}
                className="card-soft"
                style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "0.75rem" }}
              >
                <div>
                  <strong>{ev.title}</strong>
                  <div className="muted">{ev.date} · {ev.mode}</div>
                  <div className="muted">Host: {ev.host}</div>
                </div>
                <span className={`badge ${ev.rsvped ? "badge-sage" : "badge-plum"}`}>
                  {ev.rsvped ? "Going" : `${ev.rsvpCount} going`}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </>
  );
}
