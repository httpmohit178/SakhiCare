import React, { useMemo, useState } from "react";
import { ArrowRight, Bot, Check, Heart, HeartHandshake, MapPin, MoveUpRight, Sparkles, Users, Wind } from "lucide-react";
import { apiRequest } from "../api";

const MOODS = [
  { label: "Calm", emoji: "😌", energy: 3 },
  { label: "Hopeful", emoji: "🌤️", energy: 4 },
  { label: "Okay", emoji: "🙂", energy: 3 },
  { label: "Tired", emoji: "😴", energy: 2 }
];

export default function SimpleHomeView({ state, setState, showToast, onNavigate, onNavigateSupport, onOpenAuth, onOpenCommunity }) {
  const user = state.user;
  const checkinKey = `sakhi_checkin_date_${user?.userId || "guest"}`;
  const firstName = user?.name?.trim().split(/\s+/)[0] || "there";
  const trackLabel = user?.gender === "men" ? "Men's wellness" : "Women's wellness";
  const [mood, setMood] = useState("Calm");
  const [energy, setEnergy] = useState(3);
  const [reflection, setReflection] = useState("");
  const [checkinSaved, setCheckinSaved] = useState(() => {
    try { return localStorage.getItem(checkinKey) === new Date().toISOString().slice(0, 10); } catch { return false; }
  });
  const [savingCheckin, setSavingCheckin] = useState(false);
  const dateLabel = useMemo(() => new Intl.DateTimeFormat(undefined, { weekday: "long", month: "long", day: "numeric" }).format(new Date()), []);

  const setFeeling = (item) => { setMood(item.label); setEnergy(item.energy); };
  const saveCheckin = async () => {
    setSavingCheckin(true);
    try {
      const result = await apiRequest("/api/journal", { method: "POST", body: JSON.stringify({ mood, energy, note: reflection.trim() || "Daily check-in" }) });
      setState((current) => ({ ...current, journalEntries: result.journalEntries, scoreState: result.scoreState }));
      localStorage.setItem(checkinKey, new Date().toISOString().slice(0, 10));
      setCheckinSaved(true);
      setReflection("");
      showToast("Your check-in is saved in your journal.");
    } catch (error) {
      showToast(error.message || "Could not save your check-in.");
    } finally { setSavingCheckin(false); }
  };

  const nextStep = mood === "Tired" || energy <= 2
    ? { title: "Keep it gentle today.", text: "Try a seated stretch or take a pause. You can stop whenever you like.", action: "Open a gentle reset", icon: Wind, go: () => onNavigate("wellness") }
    : mood === "Hopeful" || energy >= 4
      ? { title: "Use your energy in a way that feels good.", text: "A short mobility flow is an easy way to get moving without a big commitment.", action: "Choose a movement flow", icon: Wind, go: () => onNavigate("wellness") }
      : { title: "You do not have to figure it out alone.", text: "Read what others have shared or send a private friend request on your track.", action: "Visit the community", icon: Users, go: () => onOpenCommunity("thoughts") };
  const StepIcon = nextStep.icon;

  return <div className="simple-home">
    <section className="home-welcome">
      <div className="home-welcome-copy">
        <span className="home-date"><Sparkles size={14} /> {dateLabel}</span>
        <p className="home-greeting">{user ? `Welcome back, ${firstName}.` : "A wellness space for everyone."}</p>
        <h1>Small steps.<br /><em>More support.</em></h1>
        <p className="home-intro">A clear place to check in, learn something useful, find care nearby, and connect with people.</p>
        <div className="home-hero-actions">
          {user ? <button type="button" className="btn btn-primary" onClick={() => onNavigate("wellness")}><Wind size={16} /> Start a 2-minute reset</button> : <button type="button" className="btn btn-primary" onClick={onOpenAuth}><HeartHandshake size={16} /> Create your account</button>}
          <button type="button" className="btn btn-secondary" onClick={() => onNavigateSupport("clinics")}><MapPin size={16} /> Find nearby care</button>
        </div>
        {user && <span className="home-track-label"><span /> {trackLabel} · Community chats match your track</span>}
      </div>
      <div className="home-welcome-art" aria-hidden="true">
        <div className="home-art-orbit orbit-one" /><div className="home-art-orbit orbit-two" />
        <div className="home-art-center"><Heart size={34} /><span>care<br />for you</span></div>
        <span className="home-art-chip chip-one"><Wind size={14} /> Breathe</span>
        <span className="home-art-chip chip-two"><Users size={14} /> Connect</span>
        <i className="home-art-dot dot-one" /><i className="home-art-dot dot-two" />
      </div>
    </section>

    {user && <section className="home-checkin" aria-labelledby="home-checkin-title">
      <div className="home-checkin-heading"><span className="home-checkin-mark"><HeartHandshake size={18} /></span><div><span className="home-section-kicker">A MOMENT FOR YOU</span><h2 id="home-checkin-title">How are you feeling today?</h2><p>This private check-in is saved in your journal.</p></div></div>
      <div className="home-checkin-content">
        <div className="home-mood-options" role="group" aria-label="Choose your mood">{MOODS.map((item) => <button key={item.label} type="button" className={mood === item.label ? "selected" : ""} aria-pressed={mood === item.label} disabled={checkinSaved} onClick={() => setFeeling(item)}><span>{item.emoji}</span>{item.label}</button>)}</div>
        <label className="home-energy-control"><span>Energy <strong>{energy} / 5</strong></span><input type="range" min="1" max="5" value={energy} disabled={checkinSaved} onChange={(event) => setEnergy(Number(event.target.value))} /><small>Low <span>Plenty</span></small></label>
        <label className="home-reflection-control"><span>One thing on your mind <small>Optional</small></span><textarea rows={2} maxLength={180} value={reflection} disabled={checkinSaved} onChange={(event) => setReflection(event.target.value)} placeholder="A small win, a worry, or a thought…" /></label>
      </div>
      <div className="home-checkin-footer"><small>{reflection.length}/180 · Only you can see your journal</small><button type="button" className="btn btn-primary" disabled={savingCheckin || checkinSaved} onClick={saveCheckin}>{checkinSaved ? <><Check size={15} /> Done for today</> : savingCheckin ? "Saving…" : "Save check-in"}</button></div>
    </section>}

    {user && <section className="home-next-step"><span className="home-next-icon"><StepIcon size={20} /></span><div><span className="home-section-kicker">A SUGGESTED NEXT STEP</span><h2>{nextStep.title}</h2><p>{nextStep.text}</p></div><button type="button" className="btn btn-secondary" onClick={nextStep.go}>{nextStep.action}<ArrowRight size={15} /></button></section>}

    <section className="home-tools" aria-labelledby="home-tools-title">
      <div className="home-tools-heading"><div><span className="home-section-kicker">YOUR WELLNESS TOOLKIT</span><h2 id="home-tools-title">Choose what you need</h2></div><span>Simple tools, one step at a time</span></div>
      <div className="home-tool-grid">
        <button type="button" className="home-tool-card move" onClick={() => onNavigate("wellness")}><span className="home-tool-icon"><Wind size={19} /></span><span className="home-tool-meta">2–5 MINUTES</span><strong>Move & reset</strong><small>Gentle yoga and short movement flows</small><span className="home-tool-link">Choose a flow <ArrowRight size={14} /></span></button>
        <button type="button" className="home-tool-card community" onClick={() => onOpenCommunity("thoughts")}><span className="home-tool-icon"><Users size={19} /></span><span className="home-tool-meta">COMMUNITY</span><strong>Share & connect</strong><small>Post to everyone or find a same-track friend</small><span className="home-tool-link">Open community <ArrowRight size={14} /></span></button>
        <button type="button" className="home-tool-card ai" onClick={() => onNavigate("ai")}><span className="home-tool-icon"><Bot size={19} /></span><span className="home-tool-meta">LEARN</span><strong>Ask Arogya</strong><small>Get clear, educational health explanations</small><span className="home-tool-link">Ask a question <ArrowRight size={14} /></span></button>
        <button type="button" className="home-tool-card nearby" onClick={() => onNavigateSupport("clinics")}><span className="home-tool-icon"><MapPin size={19} /></span><span className="home-tool-meta">LOCAL SUPPORT</span><strong>Find nearby care</strong><small>Use your location to search nearby clinics</small><span className="home-tool-link">Explore care <ArrowRight size={14} /></span></button>
      </div>
    </section>

    {user && state.journalEntries?.length > 0 && <section className="home-history"><div><span className="home-section-kicker">YOUR JOURNAL</span><h2>Recent check-ins</h2><p>Energy over your latest reflections</p></div><div className="home-history-bars">{state.journalEntries.slice(0, 7).reverse().map((entry, index) => <div className="home-history-day" key={entry.entryId || `${entry.mood}-${index}`} title={`${entry.mood}, energy ${entry.energy}/5`}><span className="home-history-bar"><i style={{ "--energy": `${Math.max(12, Number(entry.energy || 3) * 20)}%` }} /></span><strong>{entry.energy || 3}</strong><small>{entry.dateLabel || `Day ${index + 1}`}</small></div>)}</div></section>}

    <p className="home-note"><MoveUpRight size={14} /> Educational wellness support only. For urgent help, contact local emergency services.</p>
  </div>;
}
