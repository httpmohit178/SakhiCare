import React, { useState } from "react";
import { ArrowRight, Check, HeartHandshake, Leaf, MessageCircle, MoveUpRight, Sparkles, Users, Wind } from "lucide-react";
import { apiRequest } from "../api";

const HOME_ACTIONS = [
  {
    id: "friends",
    mode: "chats",
    icon: MessageCircle,
    eyebrow: "YOUR PEOPLE",
    title: "Friends on your track",
    detail: "Find women-to-women or men-to-men friends, send a request, then chat privately.",
    action: "Find friends",
    style: "people"
  },
  {
    id: "lounge",
    mode: "thoughts",
    icon: Users,
    eyebrow: "EVERYONE TOGETHER",
    title: "Shared community thoughts",
    detail: "Women and men share ideas, encouragement, and everyday wellness wins.",
    action: "Read & share",
    style: "community"
  },
  {
    id: "wellness",
    icon: Wind,
    eyebrow: "A MOMENT FOR YOU",
    title: "Yoga & gentle movement",
    detail: "Follow short illustrated routines with simple cues and a built-in timer.",
    action: "Start a reset",
    style: "movement"
  }
];

export default function SimpleHomeView({ state, setState, showToast, onNavigate, onOpenAuth, onOpenCommunity }) {
  const user = state.user;
  const checkinKey = `sakhi_checkin_date_${user?.userId || "guest"}`;
  const firstName = user?.name?.trim().split(/\s+/)[0] || "there";
  const trackLabel = user?.gender === "men" ? "Men's wellness" : "Women's wellness";
  const score = state.scoreState || {};
  const [mood, setMood] = useState("Calm");
  const [energy, setEnergy] = useState(3);
  const [reflection, setReflection] = useState("");
  const [checkinSaved, setCheckinSaved] = useState(() => {
    try { return localStorage.getItem(checkinKey) === new Date().toISOString().slice(0, 10); } catch { return false; }
  });
  const [savingCheckin, setSavingCheckin] = useState(false);
  const careNudge = mood === "Tired" || energy <= 2
    ? { title: "Make room for a softer pace.", detail: "Try a short desk reset or take a quiet pause. You can stop at any time.", action: "Try a gentle reset" }
    : mood === "Energized" || energy >= 4
      ? { title: "Put a little energy toward yourself.", detail: "A brief mobility flow can be a simple way to move without turning it into a workout.", action: "Explore movement" }
      : { title: "Keep the day steady and kind.", detail: "A slow breath and a small stretch are enough. Choose what feels comfortable.", action: "Take a short pause" };

  const saveCheckin = async () => {
    setSavingCheckin(true);
    try {
      const result = await apiRequest("/api/journal", { method: "POST", body: JSON.stringify({ mood, energy, note: reflection.trim() || "Daily check-in" }) });
      setState((current) => ({ ...current, journalEntries: result.journalEntries, scoreState: result.scoreState }));
      localStorage.setItem(checkinKey, new Date().toISOString().slice(0, 10));
      setCheckinSaved(true);
      setReflection("");
      showToast("Your private check-in is saved.");
    } catch (error) {
      showToast(error.message || "Could not save your check-in.");
    } finally {
      setSavingCheckin(false);
    }
  };

  return (
    <div className="simple-home">
      <section className="simple-home-hero">
        <div className="simple-home-copy">
          <span className="simple-home-overline"><Leaf size={15} /> SAKHICARE · WELLNESS COMMUNITY</span>
          <p className="simple-home-greeting">{user ? `A little space for you, ${firstName}.` : "A community for women and men."}</p>
          <h1>Wellness feels lighter, <span>together.</span></h1>
          <p className="simple-home-subtitle">
            {user
              ? `Your ${trackLabel.toLowerCase()} path is ready. Connect with people who share your track, or join the Lounge with everyone.`
              : "Make friends on your track, share openly in the Community Lounge, and find a gentle routine that fits your day."}
          </p>
          <div className="simple-home-actions">
            {user ? (
              <>
                <button type="button" className="btn btn-primary" onClick={() => onOpenCommunity("chats")}><MessageCircle size={16} /> Meet your people</button>
                <button type="button" className="btn btn-secondary" onClick={() => onNavigate("wellness")}><Wind size={16} /> Try a short yoga flow</button>
              </>
            ) : (
              <button type="button" className="btn btn-primary" onClick={onOpenAuth}><HeartHandshake size={17} /> Join the community</button>
            )}
          </div>
        </div>
        <div className="simple-home-visual" aria-hidden="true">
          <div className="home-visual-halo home-visual-halo-one" />
          <div className="home-visual-halo home-visual-halo-two" />
          <div className="home-visual-spark home-visual-spark-one">✳</div>
          <div className="home-visual-spark home-visual-spark-two">✦</div>
          <div className="home-visual-person">
            <svg viewBox="0 0 270 270" role="presentation">
              <ellipse cx="135" cy="226" rx="91" ry="18" className="home-person-shadow" />
              <path d="M55 225 Q135 195 215 225" className="home-yoga-mat" />
              <g className="home-person-body">
                <circle cx="135" cy="70" r="21" className="home-person-head" />
                <path d="M135 94 Q126 124 135 151" className="home-person-torso" />
                <path d="M128 107 Q97 86 82 56 M142 107 Q173 86 188 56" className="home-person-limbs home-person-arms" />
                <path d="M135 151 Q111 177 82 202 Q68 213 52 210 M135 151 Q159 177 188 202 Q202 213 218 210" className="home-person-limbs home-person-legs" />
                <path d="M69 212 Q52 218 43 211 M201 212 Q218 218 227 211" className="home-person-limbs" />
              </g>
            </svg>
          </div>
          <div className="home-visual-card home-visual-card-top"><span className="home-visual-card-icon"><Wind size={15} /></span><span><strong>Breathe in</strong><small>Find your moment</small></span><span className="home-card-pulse" /></div>
          <div className="home-visual-card home-visual-card-bottom"><span className="home-visual-card-icon teal"><HeartHandshake size={15} /></span><span><strong>Here together</strong><small>One kind step at a time</small></span></div>
        </div>
      </section>

      {user && <section className="home-checkin" aria-labelledby="home-checkin-title">
        <div className="home-checkin-heading"><span className="home-checkin-mark"><HeartHandshake size={18} /></span><div><h2 id="home-checkin-title">Your daily check-in</h2><p>Private to your account. No perfect answer needed.</p></div></div>
        <div className="home-checkin-form">
        <div className="home-checkin-field"><span className="home-checkin-label">How are you feeling?</span><div className="home-checkin-options" role="group" aria-label="Choose how you feel">
          {[ ["Calm", "😌"], ["Energized", "🌤️"], ["Okay", "🙂"], ["Tired", "😴"] ].map(([label, emoji]) => <button key={label} type="button" className={mood === label ? "selected" : ""} aria-pressed={mood === label} disabled={checkinSaved} onClick={() => setMood(label)}><span>{emoji}</span>{label}</button>)}
        </div></div>
        <label className="home-checkin-energy"><span>Energy <strong>{energy}/5</strong></span><input aria-label="Energy level from one to five" type="range" min="1" max="5" value={energy} disabled={checkinSaved} onChange={(event) => setEnergy(Number(event.target.value))} /><span className="home-checkin-range-labels"><span>Low</span><span>Plenty</span></span></label>
        <label className="home-checkin-reflection"><span className="home-checkin-label">Anything you want to remember? <span>Optional</span></span><textarea maxLength={180} rows={2} value={reflection} disabled={checkinSaved} onChange={(event) => setReflection(event.target.value)} placeholder="A small win, a worry, or a thought for today…" /></label>
        </div>
        <div className="home-checkin-submit"><small>{reflection.length}/180 · Saved in your journal</small><button type="button" className="btn btn-primary home-checkin-save" disabled={savingCheckin || checkinSaved} onClick={saveCheckin}>{checkinSaved ? <><Check size={15} /> Checked in today</> : savingCheckin ? "Saving…" : "Save check-in"}</button></div>
      </section>}

      {user && state.journalEntries?.length > 0 && <section className="home-reflection-history" aria-label="Recent check-ins">
        <div className="home-reflection-history-title"><div><span className="simple-home-overline">YOUR RECENT CHECK-INS</span><h2>A little pattern, over time.</h2></div><span>Latest {Math.min(state.journalEntries.length, 7)}</span></div>
        <div className="home-reflection-bars">{state.journalEntries.slice(0, 7).reverse().map((entry, index) => <div className="home-reflection-day" key={entry.entryId || entry.createdAt || `${entry.mood}-${index}`} title={`${entry.mood}, energy ${entry.energy}/5`}><span className="home-reflection-bar" style={{ "--energy-level": `${Math.max(12, Number(entry.energy || 3) * 20)}%` }}><i /></span><strong>{entry.energy || 3}</strong><small>{entry.dateLabel || (entry.createdAt ? new Date(entry.createdAt).toLocaleDateString(undefined, { weekday: "short" }) : `Day ${index + 1}`)}</small></div>)}</div>
        <p>These are reflections, not a diagnosis. Notice what feels useful to you.</p>
      </section>}

      {user && <section className="home-care-nudge" aria-live="polite">
        <span className="home-care-nudge-icon"><Sparkles size={17} /></span>
        <div><span className="simple-home-overline">A SMALL NEXT STEP</span><h2>{careNudge.title}</h2><p>{careNudge.detail}</p></div>
        <button type="button" className="btn btn-secondary" onClick={() => onNavigate("wellness")}>{careNudge.action}<ArrowRight size={15} /></button>
      </section>}

      {user && <div className="simple-home-status" aria-label="Your wellness progress">
        <span><Sparkles size={15} /> <strong>{score.sakhiPoints || 0}</strong> wellness points</span>
        <span className="simple-status-divider" />
        <span><strong>{score.streakDays || 0}</strong> day check-in streak</span>
        <span className="simple-track-badge">{trackLabel}</span>
      </div>}

      <section className="simple-home-paths" aria-labelledby="home-paths-title">
        <div className="simple-section-heading">
          <div><span className="simple-home-overline">START WITH ONE SMALL STEP</span><h2 id="home-paths-title">What would feel good today?</h2></div>
          {user && <span className="simple-data-mode">{state.dbMode === "mongodb" ? "Saved to your account" : "Demo mode"}</span>}
        </div>
        <div className="simple-action-grid">
          {HOME_ACTIONS.map(({ id, mode, icon: Icon, eyebrow, title, detail, action, style }) => (
            <button key={id} type="button" className={`simple-action-card ${style}`} onClick={() => (mode ? onOpenCommunity(mode) : onNavigate(id))}>
              <span className="simple-action-icon"><Icon size={21} /></span>
              <span className="simple-action-eyebrow">{eyebrow}</span>
              <strong>{title}</strong>
              <span className="simple-action-detail">{detail}</span>
              <span className="simple-action-link">{action}<ArrowRight size={15} /></span>
            </button>
          ))}
        </div>
      </section>

      <p className="simple-home-note"><MoveUpRight size={14} /> Private friend chats stay on the same wellness track. The Community Lounge is open to everyone.</p>
    </div>
  );
}
