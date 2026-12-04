import React, { useEffect, useState } from "react";
import { Bookmark, BookOpen, Calendar, Clock, HeartPulse, ShieldAlert, Stethoscope, Users, Utensils, Volume2 } from "lucide-react";
import { speakText } from "../i18n";

export default function HealthGuidesView({
  guides,
  ancMilestones = [],
  cyclePhases = [],
  screeningChecklists = { women: [], men: [] },
  userGender,
  language,
  showToast
}) {
  const [category, setCategory] = useState(userGender === "men" ? "mens" : "menstrual");
  const [activePhaseId, setActivePhaseId] = useState("phase-menstrual");
  const [screeningGender, setScreeningGender] = useState(userGender === "men" ? "men" : "women");
  const [routineFlags, setRoutineFlags] = useState({
    iron: true,
    calcium: true,
    tea: true,
    bpOrMorning: userGender === "men"
  });

  useEffect(() => {
    if (userGender === "men") {
      setCategory("mens");
      setScreeningGender("men");
      setRoutineFlags((f) => ({ ...f, bpOrMorning: true }));
    } else if (userGender === "women") {
      setCategory("menstrual");
      setScreeningGender("women");
    }
  }, [userGender]);
  const [cycle, setCycle] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem("sakhi_cycle") || '{"lastDate":"","cycleLength":28}');
    } catch {
      return { lastDate: "", cycleLength: 28 };
    }
  });
  const [savedIds, setSavedIds] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem("sakhi_saved_guides") || "[]");
    } catch {
      return [];
    }
  });
  const [ancChecked, setAncChecked] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem("sakhi_anc_done") || "[]");
    } catch {
      return [];
    }
  });
  const [screenChecked, setScreenChecked] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem("sakhi_screen_done") || "[]");
    } catch {
      return [];
    }
  });
  const [savedNotice, setSavedNotice] = useState(false);

  const allCards = [
    ...(guides.menstrual || []),
    ...(guides.maternal || []),
    ...(guides.mens || []),
    ...(guides.shared || []),
    ...(guides.nutrition || [])
  ];
  const cards = category === "saved" ? allCards.filter((c) => savedIds.includes(c.id)) : guides[category] || [];

  const toggleBookmark = (id) => {
    const next = savedIds.includes(id) ? savedIds.filter((x) => x !== id) : [...savedIds, id];
    setSavedIds(next);
    localStorage.setItem("sakhi_saved_guides", JSON.stringify(next));
    showToast(next.includes(id) ? "Guide saved to your bookmarks!" : "Removed from saved guides.");
  };

  const toggleAnc = (id) => {
    const next = ancChecked.includes(id) ? ancChecked.filter((x) => x !== id) : [...ancChecked, id];
    setAncChecked(next);
    localStorage.setItem("sakhi_anc_done", JSON.stringify(next));
  };

  const toggleScreen = (id) => {
    const next = screenChecked.includes(id) ? screenChecked.filter((x) => x !== id) : [...screenChecked, id];
    setScreenChecked(next);
    localStorage.setItem("sakhi_screen_done", JSON.stringify(next));
  };

  let nextCycleNote = "Enter your last period start date to estimate your next cycle window (stored privately on your device only).";
  if (cycle.lastDate) {
    const start = new Date(cycle.lastDate);
    if (!Number.isNaN(start.getTime())) {
      const len = Number(cycle.cycleLength || 28);
      const next = new Date(start.getTime() + len * 86400000);
      nextCycleNote = `Estimated next period start: ${next.toLocaleDateString(undefined, {
        weekday: "short",
        month: "short",
        day: "numeric"
      })} (cycle length ${len} days). Natural variation of ±3 days is normal.`;
    }
  }

  const ancPct = ancMilestones.length ? Math.round((ancChecked.length / ancMilestones.length) * 100) : 0;
  const activeScreenList = screeningChecklists[screeningGender] || [];
  const screenDoneCount = activeScreenList.filter((s) => screenChecked.includes(s.id)).length;
  const screenPct = activeScreenList.length ? Math.round((screenDoneCount / activeScreenList.length) * 100) : 0;

  return (
    <>
      <div className="card banner-card">
        <div>
          <span className="badge badge-sage">Inclusive Preventive Literacy · Women &amp; Men</span>
          <h2 style={{ marginTop: "0.45rem", display: "flex", alignItems: "center", gap: "0.45rem" }}>
            <BookOpen size={22} color="var(--plum)" /> Health &amp; Wellness Guides for Everyone
          </h2>
          <p className="muted">
            Evidence-based guides covering menstrual &amp; maternal care, men's heart/BP &amp; mental health, partner support, and everyday family nutrition. Tap Listen on any card to hear it aloud.
          </p>
        </div>
        <div className="banner-img-wrap">
          <img
            src="/images/preventive-fitness.jpg"
            alt="Woman and man practicing active preventive health and fitness"
          />
        </div>
      </div>

      <div className="subtab-bar">
        <button type="button" className={`subtab ${category === "menstrual" ? "active" : ""}`} onClick={() => setCategory("menstrual")}>
          <HeartPulse size={14} /> Menstrual Health
        </button>
        <button type="button" className={`subtab ${category === "maternal" ? "active" : ""}`} onClick={() => setCategory("maternal")}>
          <Calendar size={14} /> Maternal Care
        </button>
        <button type="button" className={`subtab ${category === "mens" ? "active" : ""}`} onClick={() => setCategory("mens")}>
          <Stethoscope size={14} /> Men's Health &amp; Heart
        </button>
        <button type="button" className={`subtab ${category === "shared" ? "active" : ""}`} onClick={() => setCategory("shared")}>
          <Users size={14} /> Partners &amp; Family
        </button>
        <button type="button" className={`subtab ${category === "nutrition" ? "active" : ""}`} onClick={() => setCategory("nutrition")}>
          <Utensils size={14} /> Nutrition
        </button>
        <button type="button" className={`subtab ${category === "saved" ? "active" : ""}`} onClick={() => setCategory("saved")}>
          <Bookmark size={14} /> Saved ({savedIds.length})
        </button>
      </div>

      {cards.length === 0 ? (
        <div className="card" style={{ marginBottom: "1.25rem" }}>
          <p className="muted">No saved guides yet. Tap "☆ Save" on any guide card to bookmark it for quick offline reading.</p>
        </div>
      ) : (
        <div className="grid-2" style={{ marginBottom: "1.25rem" }}>
          {cards.map((card) => {
            const isSaved = savedIds.includes(card.id);
            return (
              <article key={card.id} className="card card-interactive">
                <div className="section-header" style={{ marginBottom: "0.4rem" }}>
                  <h3>{card.title}</h3>
                  <div style={{ display: "flex", gap: "0.4rem" }}>
                    <button type="button" className="btn btn-secondary btn-sm" onClick={() => toggleBookmark(card.id)}>
                      <Bookmark size={13} fill={isSaved ? "currentColor" : "none"} /> {isSaved ? "Saved" : "Save"}
                    </button>
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm"
                      onClick={() => {
                        const ok = speakText(`${card.title}. ${card.summary}. ${card.keyPoints.join(". ")}`, language);
                        showToast(ok ? "Reading guide aloud..." : "Speech synthesis unavailable.");
                      }}
                    >
                      <Volume2 size={13} /> Listen
                    </button>
                  </div>
                </div>
                <p>{card.summary}</p>
                <ul style={{ margin: "0.4rem 0 0.75rem 1.15rem", padding: 0 }}>
                  {card.keyPoints.map((pt) => (
                    <li key={pt} style={{ marginBottom: "0.35rem" }}>
                      {pt}
                    </li>
                  ))}
                </ul>
                <div className="card-soft" style={{ borderColor: "#f3c6c2", background: "var(--danger-soft)" }}>
                  <strong style={{ color: "var(--danger)", fontSize: "0.86rem" }}>⚠️ When to visit a verified clinic:</strong>
                  <div style={{ fontSize: "0.88rem", marginTop: "0.2rem" }}>{card.redFlags}</div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      <div className="card" style={{ marginBottom: "1.25rem" }}>
        <div className="section-header">
          <div>
            <h3>🩺 Preventive Screening Checklist (Women &amp; Men)</h3>
            <p className="muted">Track routine checkups and habits privately on your device.</p>
          </div>
          <div style={{ display: "flex", gap: "0.45rem", alignItems: "center" }}>
            <button
              type="button"
              className={`chip ${screeningGender === "women" ? "active" : ""}`}
              onClick={() => setScreeningGender("women")}
            >
              🌸 Women
            </button>
            <button
              type="button"
              className={`chip ${screeningGender === "men" ? "active" : ""}`}
              onClick={() => setScreeningGender("men")}
            >
              🏃‍♂️ Men
            </button>
            <span className="badge badge-sage">{screenPct}%</span>
          </div>
        </div>
        <div className="progress-bar-wrap">
          <div className="progress-bar-fill" style={{ width: `${screenPct}%` }} />
        </div>
        <div className="grid-2" style={{ marginTop: "0.75rem" }}>
          {activeScreenList.map((item) => (
            <label key={item.id} className="card-soft" style={{ display: "flex", alignItems: "flex-start", gap: "0.55rem", cursor: "pointer" }}>
              <input type="checkbox" checked={screenChecked.includes(item.id)} onChange={() => toggleScreen(item.id)} />
              <span>
                <strong>{item.phase}:</strong> {item.task}
              </span>
            </label>
          ))}
        </div>
      </div>

      {cyclePhases.length > 0 && (
        <div className="card" style={{ marginBottom: "1.25rem" }}>
          <div className="section-header">
            <div>
              <h3>🔄 Interactive 28-Day Cycle Phase Explorer</h3>
              <p className="muted">Helpful for women tracking energy and partners understanding monthly rhythms.</p>
            </div>
          </div>
          <div className="phase-grid">
            {cyclePhases.map((p) => (
              <button
                key={p.id}
                type="button"
                className={`phase-btn ${activePhaseId === p.id ? "active" : ""}`}
                onClick={() => setActivePhaseId(p.id)}
              >
                <div style={{ fontSize: "1.45rem" }}>{p.emoji}</div>
                <strong>{p.name}</strong>
                <div className="muted" style={{ fontSize: "0.78rem" }}>{p.days}</div>
              </button>
            ))}
          </div>
          {(() => {
            const ph = cyclePhases.find((p) => p.id === activePhaseId) || cyclePhases[0];
            return (
              <div className="card-soft">
                <div className="post-meta">
                  <strong>{ph.emoji} {ph.name} ({ph.days})</strong>
                  <span className="badge badge-sage">Energy: {ph.energy}</span>
                </div>
                <p style={{ marginBottom: "0.4rem" }}><strong>What happens:</strong> {ph.whatHappens}</p>
                <p style={{ marginBottom: "0.4rem" }}><strong>Supportive local foods:</strong> {ph.foods}</p>
                <p style={{ margin: 0 }}><strong>Self-care tip:</strong> {ph.comfort}</p>
              </div>
            );
          })()}
        </div>
      )}

      <div className="card" style={{ marginTop: "1.25rem" }}>
        <div className="section-header">
          <div>
            <h3 style={{ display: "flex", alignItems: "center", gap: "0.45rem" }}>
              <Clock size={18} color="var(--plum)" /> Daily Pill &amp; Meal Timing Coach
            </h3>
            <p className="muted">Prevent common nutrition &amp; routine clashes (like tea or calcium blocking iron absorption).</p>
          </div>
          <span className="badge badge-sage">Real-World Habit Builder</span>
        </div>

        <div className="chip-row" style={{ marginTop: 0 }}>
          {[
            ["iron", "Iron / Folic Acid"],
            ["calcium", "Calcium Supplement"],
            ["tea", "Morning / Evening Tea or Coffee"],
            ["bpOrMorning", "Routine Morning BP / Thyroid"]
          ].map(([key, label]) => (
            <button
              key={key}
              type="button"
              className={`chip ${routineFlags[key] ? "active" : ""}`}
              onClick={() => setRoutineFlags((prev) => ({ ...prev, [key]: !prev[key] }))}
            >
              {routineFlags[key] ? "✓ " : "+ "}
              {label}
            </button>
          ))}
        </div>

        <div style={{ display: "grid", gap: "0.55rem" }}>
          <div className="timeline-row">
            <span className="badge badge-plum">7:00 AM</span>
            <div>
              <strong>Wake-Up Window</strong>
              <div className="muted" style={{ fontSize: "0.86rem" }}>
                {routineFlags.bpOrMorning
                  ? "Take prescribed morning BP/thyroid tablet with plain water as directed by your clinician (before tea or breakfast)."
                  : "Start with 1–2 glasses of clean water and 15 minutes of morning sunlight for Vitamin D."}
              </div>
            </div>
          </div>
          {routineFlags.tea && (
            <div className="timeline-row">
              <span className="badge badge-gold">8:30 AM</span>
              <div>
                <strong>Morning Tea / Breakfast</strong>
                <div className="muted" style={{ fontSize: "0.86rem" }}>
                  Enjoy tea/coffee at breakfast—keep at least a 1-hour gap before/after iron-rich meals or Iron tablets so tannins don't block absorption.
                </div>
              </div>
            </div>
          )}
          {routineFlags.iron && (
            <div className="timeline-row">
              <span className="badge badge-coral">1:30 PM</span>
              <div>
                <strong>Lunch + Iron Pairing</strong>
                <div className="muted" style={{ fontSize: "0.86rem" }}>
                  Take Iron-Folic Acid with Vitamin C (lemon/amla/guava) after lunch—do NOT combine with milk, curd, or Calcium at this meal.
                </div>
              </div>
            </div>
          )}
          {routineFlags.calcium && (
            <div className="timeline-row">
              <span className="badge badge-sage">8:30 PM</span>
              <div>
                <strong>Dinner + Calcium</strong>
                <div className="muted" style={{ fontSize: "0.86rem" }}>
                  Take Calcium 2+ hours separated from Iron (after dinner) with a light evening meal for optimal bone &amp; muscle absorption.
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      <div className="grid-2" style={{ marginTop: "1.25rem" }}>
        <div className="card">
          <div className="section-header">
            <h3>🗓️ Private Cycle Readiness Estimator</h3>
            <span className="badge badge-sage">100% On-Device</span>
          </div>
          <div className="form-group">
            <label htmlFor="cycle-last-date">Last Period Start Date</label>
            <input
              id="cycle-last-date"
              type="date"
              value={cycle.lastDate}
              onChange={(e) => setCycle({ ...cycle, lastDate: e.target.value })}
            />
          </div>
          <div className="form-group">
            <label htmlFor="cycle-len">Typical Cycle Length (days, usually 21–35)</label>
            <input
              id="cycle-len"
              type="number"
              min="18"
              max="45"
              value={cycle.cycleLength}
              onChange={(e) => setCycle({ ...cycle, cycleLength: Number(e.target.value || 28) })}
            />
          </div>
          <p className="muted" style={{ fontSize: "0.88rem" }}>
            {nextCycleNote} {savedNotice ? "✓ Saved privately." : ""}
          </p>
          <button
            type="button"
            className="btn btn-primary btn-sm"
            onClick={() => {
              localStorage.setItem("sakhi_cycle", JSON.stringify(cycle));
              setSavedNotice(true);
              showToast("Cycle estimate updated privately on your device.");
            }}
          >
            Save Privately
          </button>
        </div>

        <div className="card">
          <div className="section-header">
            <h3>🤰 Pregnancy &amp; ANC Visit Checklist</h3>
            <span className="badge badge-plum">{ancPct}% Complete</span>
          </div>
          <div className="progress-bar-wrap">
            <div className="progress-bar-fill" style={{ width: `${ancPct}%` }} />
          </div>
          <div style={{ display: "grid", gap: "0.5rem", marginTop: "0.65rem" }}>
            {ancMilestones.map((m) => (
              <label key={m.id} style={{ display: "flex", alignItems: "flex-start", gap: "0.5rem", cursor: "pointer", fontSize: "0.9rem" }}>
                <input type="checkbox" checked={ancChecked.includes(m.id)} onChange={() => toggleAnc(m.id)} />
                <span>
                  <strong>{m.phase}:</strong> {m.task}
                </span>
              </label>
            ))}
          </div>
        </div>
      </div>
    </>
  );
}
