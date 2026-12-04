import React, { useEffect, useState } from "react";
import { Activity, BookHeart, Check, ChevronRight, Dumbbell, Headphones, HeartHandshake, Leaf, Pause, Play, RotateCcw, Volume2, Wind } from "lucide-react";
import { apiRequest } from "../api";
import { speakText } from "../i18n";

const PHASES = [
  { name: "Inhale Slowly", duration: 4, scale: 1.25, hint: "Breathe gently through your nose..." },
  { name: "Hold Gently", duration: 7, scale: 1.25, hint: "Keep your shoulders relaxed..." },
  { name: "Exhale Softly", duration: 8, scale: 0.85, hint: "Release tension from your belly..." }
];

const MOOD_OPTIONS = ["Calm", "Energized", "Tired", "Cramps", "Stressed"];

const MOVEMENT_SESSIONS = [
  { id: "desk-reset", type: "Mobility", title: "Desk reset", detail: "A gentle reset for shoulders, spine, and hips.", color: "sage", steps: ["Shoulder rolls", "Seated side stretch", "Standing hip circles", "Easy forward fold"] },
  { id: "yoga-flow", type: "Yoga", title: "Grounding yoga flow", detail: "Four beginner-friendly poses. Move within a comfortable range.", color: "plum", steps: ["Mountain pose · stand tall", "Cat–cow · gentle spine movement", "Child’s pose · rest if comfortable", "Seated twist · switch sides halfway"] },
  { id: "energy-break", type: "Exercise", title: "Low-impact energy break", detail: "No equipment needed. Use a chair or wall for support.", color: "coral", steps: ["March in place", "Chair sit-to-stand", "Wall push-ups", "Calf raises with support"] }
];

function getMovementSessions(gender) {
  const yoga = MOVEMENT_SESSIONS.find((session) => session.id === "yoga-flow");
  const isMen = gender === "men";
  return MOVEMENT_SESSIONS.map((session) => session.id !== "yoga-flow" ? session : {
    ...session,
    title: isMen ? "Men's mobility yoga" : "Gentle restorative yoga",
    detail: isMen
      ? "A mobility-first yoga flow for posture, hips, and a steadier breath."
      : "A slow, restorative sequence with comfortable options to pause or rest.",
    steps: isMen
      ? ["Mountain pose · soften shoulders", "Low lunge · switch sides", "Seated twist · both sides", "Easy forward fold · soften knees"]
      : ["Mountain pose · find a steady breath", "Cat–cow · move gently", "Supported low lunge · optional", "Resting child's pose · skip if uncomfortable"]
  });
}

export function YogaMotionGuide({ stepIndex, isMen }) {
  const arms = [
    "M80 68 L61 43 L49 24 M80 68 L99 43 L111 24",
    "M80 68 L54 75 L45 53 M80 68 L106 75 L115 53",
    "M80 68 L52 49 L37 53 M80 68 L108 49 L123 53",
    "M80 68 L57 91 L43 102 M80 68 L103 91 L117 102"
  ];
  const legs = [
    "M80 111 L63 148 M80 111 L97 148",
    "M80 111 L63 148 M80 111 Q102 120 109 96",
    "M80 111 L52 148 M80 111 L109 148",
    "M86 98 L64 148 M86 98 L102 148"
  ];
  const poseName = ["mountain pose", isMen ? "low lunge" : "cat cow stretch", "seated twist", "forward fold"][stepIndex % 4];
  return <div className="yoga-motion-guide" role="img" aria-label={`Animated guide: ${poseName}`}>
    <span className="yoga-motion-label"><Leaf size={13} /> {poseName}</span>
    <svg className={`yoga-motion-figure pose-${stepIndex % 4}`} viewBox="0 0 160 170" aria-hidden="true">
      <ellipse cx="80" cy="151" rx="47" ry="7" className="yoga-mat" />
      <g className="yoga-person">
        <circle cx="80" cy="37" r="11" className="yoga-head" />
        <path d={stepIndex === 3 ? "M80 57 Q87 81 86 99" : "M80 57 L80 111"} className="yoga-limb yoga-torso" />
        <path d={arms[stepIndex % 4]} className="yoga-limb yoga-arms" />
        <path d={legs[stepIndex % 4]} className="yoga-limb yoga-legs" />
      </g>
      <circle cx="25" cy="116" r="3" className="yoga-spark yoga-spark-a" />
      <circle cx="136" cy="73" r="3" className="yoga-spark yoga-spark-b" />
    </svg>
  </div>;
}

function todayMovement() {
  const today = new Date().toISOString().slice(0, 10);
  try {
    const saved = JSON.parse(localStorage.getItem("sakhi_movement_log") || "{}");
    return saved.date === today ? saved : { date: today, sessions: 0, minutes: 0 };
  } catch {
    return { date: today, sessions: 0, minutes: 0 };
  }
}

export default function WellnessStudioView({ state, setState, showToast }) {
  const movementSessions = getMovementSessions(state.user?.gender);
  const [running, setRunning] = useState(false);
  const [phaseIdx, setPhaseIdx] = useState(0);
  const [secondsLeft, setSecondsLeft] = useState(PHASES[0].duration);
  const [cyclesDone, setCyclesDone] = useState(0);

  // Mood & Energy Journal
  const [mood, setMood] = useState("Calm");
  const [energy, setEnergy] = useState(4);
  const [note, setNote] = useState("");
  const [savingJournal, setSavingJournal] = useState(false);
  const [playingStoryId, setPlayingStoryId] = useState("");
  const [movementId, setMovementId] = useState("yoga-flow");
  const [movementStep, setMovementStep] = useState(0);
  const [movementSeconds, setMovementSeconds] = useState(30);
  const [movementRunning, setMovementRunning] = useState(false);
  const [movementDone, setMovementDone] = useState(false);
  const [movementLog, setMovementLog] = useState(todayMovement);
  const movement = movementSessions.find((session) => session.id === movementId) || movementSessions[0];

  const resetMovement = (nextId = movementId) => {
    setMovementRunning(false);
    setMovementId(nextId);
    setMovementStep(0);
    setMovementSeconds(30);
    setMovementDone(false);
  };

  const finishMovement = () => {
    setMovementRunning(false);
    setMovementDone(true);
    const current = todayMovement();
    const next = { ...current, sessions: current.sessions + 1, minutes: current.minutes + 2 };
    localStorage.setItem("sakhi_movement_log", JSON.stringify(next));
    setMovementLog(next);
    showToast("Movement session complete — nice work showing up for yourself.");
  };

  useEffect(() => {
    if (!movementRunning) return undefined;
    const timer = setInterval(() => {
      if (movementSeconds > 1) {
        setMovementSeconds((seconds) => seconds - 1);
      } else if (movementStep + 1 >= movement.steps.length) {
        finishMovement();
      } else {
        setMovementStep((step) => step + 1);
        setMovementSeconds(30);
      }
    }, 1000);
    return () => clearInterval(timer);
  }, [movementRunning, movementSeconds, movementStep, movement.steps.length]);

  useEffect(() => {
    if (!running) return undefined;
    const timer = setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev > 1) return prev - 1;
        setPhaseIdx((currIdx) => {
          const nextIdx = (currIdx + 1) % PHASES.length;
          if (nextIdx === 0) setCyclesDone((c) => c + 1);
          setSecondsLeft(PHASES[nextIdx].duration);
          return nextIdx;
        });
        return 1;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, [running]);

  const currentPhase = PHASES[phaseIdx];

  const handleApplaud = async (storyId) => {
    try {
      const data = await apiRequest(`/api/stories/${storyId}/applaud`, { method: "POST" });
      setState((prev) => ({
        ...prev,
        stories: (prev.stories || []).map((s) => (s.storyId === storyId ? data.story : s)),
        scoreState: data.scoreState
      }));
      showToast("Sent appreciation! +5 Sakhi Points");
    } catch (err) {
      showToast(err.message);
    }
  };

  const handleSaveJournal = async (e) => {
    e.preventDefault();
    setSavingJournal(true);
    try {
      const data = await apiRequest("/api/journal", {
        method: "POST",
        body: JSON.stringify({ mood, energy, note })
      });
      setState((prev) => ({
        ...prev,
        journalEntries: data.journalEntries,
        scoreState: data.scoreState
      }));
      setNote("");
      showToast("Wellness check-in logged! +10 pts & Daily Tracker badge!");
    } catch (err) {
      showToast(err.message);
    } finally {
      setSavingJournal(false);
    }
  };

  const entries = state.journalEntries || [];

  return (
    <div className="wellness-studio">
      <section className="wellness-intro">
        <div>
          <span className="wellness-kicker"><Activity size={14} /> YOUR DAILY RESET</span>
          <h1>Small moments. <span>More balance.</span></h1>
          <p>Choose a gentle movement break, slow your breathing, or check in with how you feel today.</p>
        </div>
        <div className="movement-today"><strong>{movementLog.minutes}</strong><span>movement minutes today</span><small>{movementLog.sessions} {movementLog.sessions === 1 ? "session" : "sessions"} completed</small></div>
      </section>

      <section className="movement-feature card">
        <div className="movement-heading">
          <div><span className="wellness-kicker"><Dumbbell size={14} /> MOVE AT YOUR PACE</span><h2>Yoga &amp; movement</h2><p className="muted">Short guided routines with simple cues and a built-in timer.</p></div>
          <span className="badge badge-sage">Beginner friendly</span>
        </div>
        <div className="movement-session-list" role="tablist" aria-label="Choose a movement session">
          {movementSessions.map((session) => <button key={session.id} type="button" role="tab" aria-selected={movementId === session.id} className={`movement-session ${movementId === session.id ? "active" : ""}`} onClick={() => resetMovement(session.id)}><span className={`movement-session-icon ${session.color}`}>{session.type === "Exercise" ? <Dumbbell size={18} /> : <Activity size={18} />}</span><span><strong>{session.title}</strong><small>{session.type} · 2 min</small></span><ChevronRight size={16} /></button>)}
        </div>
        <div className="movement-player">
          <div className="movement-step-count">STEP {movementStep + 1} <span>/ {movement.steps.length}</span></div>
          <div className="movement-progress" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={movementDone ? 100 : Math.round(((movementStep + (30 - movementSeconds) / 30) / movement.steps.length) * 100)} aria-label="Movement session progress"><span style={{ width: `${movementDone ? 100 : ((movementStep + (30 - movementSeconds) / 30) / movement.steps.length) * 100}%` }} /></div>
          <div className="movement-current">
            {movement.id === "yoga-flow" && <YogaMotionGuide stepIndex={movementStep} isMen={state.user?.gender === "men"} />}
            <div><span className="badge badge-plum">{movement.type}</span><h3>{movementDone ? "Session complete" : movement.steps[movementStep]}</h3><p className="muted">{movementDone ? "Take a moment to notice how you feel." : movement.detail}</p></div>
            <div className="movement-clock tabular" aria-live="polite">{movementDone ? <Check size={26} /> : `0:${String(movementSeconds).padStart(2, "0")}`}</div>
          </div>
          <div className="movement-controls">
            <button type="button" className="btn btn-primary" onClick={() => { if (movementDone) resetMovement(); else setMovementRunning((running) => !running); }}>{movementDone ? <RotateCcw size={15} /> : movementRunning ? <Pause size={15} /> : <Play size={15} />}<span>{movementDone ? "Do it again" : movementRunning ? "Pause" : "Start session"}</span></button>
            {!movementDone && <button type="button" className="btn btn-secondary" disabled={movementStep + 1 >= movement.steps.length} onClick={() => { setMovementStep((step) => step + 1); setMovementSeconds(30); setMovementRunning(false); }}><ChevronRight size={15} /> Skip step</button>}
            {!movementDone && movementRunning && <span className="movement-live">Timer running</span>}
          </div>
          <p className="movement-safety">Keep movements comfortable and stop if you feel pain, dizziness, or shortness of breath. This is a general wellness activity, not medical advice.</p>
        </div>
      </section>

      <div className="grid-2" style={{ alignItems: "start" }}>
      <div style={{ display: "grid", gap: "1.1rem" }}>
        <div className="card" style={{ textAlign: "center" }}>
          <div className="section-header" style={{ textAlign: "left" }}>
            <div>
              <h2 style={{ display: "flex", alignItems: "center", gap: "0.45rem" }}>
                <Wind size={20} color="var(--sage)" /> Calm Breathing Studio (4-7-8)
              </h2>
              <p className="muted">Helpful for period cramps, work stress, pregnancy anxiety, and restful sleep.</p>
            </div>
            <span className="badge badge-sage">{cyclesDone} cycles completed</span>
          </div>

          <div className="breath-stage" style={{ position: "relative" }}>
            <div
              className="breath-halo-ring"
              style={{
                borderColor: phaseIdx === 0 ? "var(--sage)" : phaseIdx === 1 ? "var(--indigo)" : "var(--coral)",
                transform: `scale(${running ? currentPhase.scale * 1.08 : 1})`
              }}
            />
            <div
              className={`breath-orb ${running ? "active" : ""}`}
              style={{
                transform: `scale(${running ? currentPhase.scale : 1})`,
                background:
                  phaseIdx === 0
                    ? "radial-gradient(circle at 30% 30%, #5eead4, #0f766e)"
                    : phaseIdx === 1
                    ? "radial-gradient(circle at 30% 30%, #a5b4fc, #4338ca)"
                    : "radial-gradient(circle at 30% 30%, #fda4af, #be185d)"
              }}
            >
              <div>
                <div style={{ fontSize: "1.9rem", fontWeight: 800 }}>{running ? secondsLeft : "Ready"}</div>
                <div style={{ fontSize: "0.88rem", opacity: 0.92 }}>{running ? currentPhase.name : "4-7-8 Rhythm"}</div>
              </div>
            </div>
          </div>

          <p className="muted" style={{ minHeight: "1.5rem" }}>
            {running ? currentPhase.hint : "Press Start and follow the gentle circle rhythm for 2–3 cycles."}
          </p>

          <div style={{ display: "flex", justifyContent: "center", gap: "0.6rem", flexWrap: "wrap" }}>
            <button type="button" className="btn btn-primary" onClick={() => setRunning((r) => !r)}>
              {running ? <Pause size={15} /> : <Play size={15} />}
              <span>{running ? "Pause" : "Start Breathing"}</span>
            </button>
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => {
                setRunning(false);
                setPhaseIdx(0);
                setSecondsLeft(PHASES[0].duration);
              }}
            >
              <RotateCcw size={15} /> Reset
            </button>
          </div>
        </div>

        <div className="card">
          <div className="section-header">
            <div>
              <h3 style={{ display: "flex", alignItems: "center", gap: "0.45rem" }}>
                <BookHeart size={18} color="var(--plum)" /> Mood &amp; Energy Sparkline Journal
              </h3>
              <p className="muted">Log your energy &amp; reflection to spot patterns (+10 pts).</p>
            </div>
            <span className="badge badge-plum">{entries.length} entries</span>
          </div>

          {entries.length > 0 && (
            <div className="card-soft" style={{ marginBottom: "0.9rem" }}>
              <strong style={{ fontSize: "0.84rem" }}>Recent Energy Trend (1–5)</strong>
              <div className="sparkline-bars">
                {[...entries]
                  .slice(0, 6)
                  .reverse()
                  .map((item) => (
                    <div key={item.entryId} className="spark-col" title={`${item.mood} (${item.energy}/5): ${item.note}`}>
                      <div className="spark-bar" style={{ height: `${(item.energy / 5) * 56}px` }} />
                      <span className="muted" style={{ fontSize: "0.7rem" }}>{item.energy}/5</span>
                    </div>
                  ))}
              </div>
            </div>
          )}

          <form onSubmit={handleSaveJournal}>
            <div className="chip-row" style={{ marginTop: 0 }}>
              {MOOD_OPTIONS.map((m) => (
                <button
                  key={m}
                  type="button"
                  className={`chip ${mood === m ? "active" : ""}`}
                  onClick={() => setMood(m)}
                >
                  {m}
                </button>
              ))}
            </div>
            <div className="form-group">
              <label htmlFor="energy-range">Energy Level: <strong>{energy} / 5</strong></label>
              <input
                id="energy-range"
                type="range"
                min="1"
                max="5"
                value={energy}
                onChange={(e) => setEnergy(Number(e.target.value))}
                style={{ width: "100%" }}
              />
            </div>
            <div className="form-group">
              <input
                type="text"
                placeholder="Quick note (e.g., took iron + lemon, rested well)..."
                value={note}
                onChange={(e) => setNote(e.target.value)}
              />
            </div>
            <button type="submit" className="btn btn-sage btn-sm" disabled={savingJournal}>
              {savingJournal ? "Saving..." : "Log Wellness Check-In (+10 pts)"}
            </button>
          </form>

          {entries.length > 0 && (
            <div style={{ display: "grid", gap: "0.45rem", marginTop: "0.85rem" }}>
              {entries.slice(0, 3).map((item) => (
                <div key={item.entryId} className="card-soft" style={{ padding: "0.65rem 0.85rem", fontSize: "0.86rem" }}>
                  <div className="post-meta" style={{ marginBottom: "0.15rem" }}>
                    <strong>{item.mood} · Energy {item.energy}/5</strong>
                    <span className="muted">{item.dateLabel}</span>
                  </div>
                  {item.note && <div className="muted">{item.note}</div>}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      <div>
        <div className="section-header">
          <div>
            <h2 style={{ display: "flex", alignItems: "center", gap: "0.45rem" }}>
              <Headphones size={20} color="var(--plum)" /> Community Audio Story Pods
            </h2>
            <p className="muted">Real community voices &amp; practical tips—listen aloud in one tap.</p>
          </div>
        </div>

        <div style={{ display: "grid", gap: "0.95rem" }}>
          {(state.stories || []).map((story) => {
            const isPlaying = playingStoryId === story.storyId;
            return (
              <article key={story.storyId} className="card card-interactive">
                <div className="post-meta">
                  <span className="badge badge-plum">{story.topic}</span>
                  <div style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
                    <span className={`audio-eq ${isPlaying ? "playing" : ""}`} aria-hidden="true">
                      <span />
                      <span />
                      <span />
                      <span />
                      <span />
                    </span>
                    <span className="badge">{story.durationLabel}</span>
                  </div>
                </div>
                <h3>{story.title}</h3>
                <div className="muted" style={{ fontSize: "0.85rem", marginBottom: "0.45rem" }}>
                  By {story.speaker}
                </div>
                <p style={{ fontSize: "0.94rem" }}>{story.script}</p>
                <div style={{ display: "flex", gap: "0.5rem", flexWrap: "wrap" }}>
                  <button
                    type="button"
                    className={`btn btn-sm ${isPlaying ? "btn-coral" : "btn-primary"}`}
                    onClick={() => {
                      if (isPlaying) {
                        window.speechSynthesis?.cancel();
                        setPlayingStoryId("");
                        showToast("Stopped story playback.");
                      } else {
                        const ok = speakText(`${story.title}. ${story.script}`, state.language);
                        setPlayingStoryId(story.storyId);
                        showToast(ok ? "Playing story aloud..." : "Speech synthesis unsupported here.");
                      }
                    }}
                  >
                    {isPlaying ? <Pause size={14} /> : <Volume2 size={14} />}
                    <span>{isPlaying ? "Stop Audio" : "Listen Story"}</span>
                  </button>
                  <button type="button" className="btn btn-secondary btn-sm tabular" onClick={() => handleApplaud(story.storyId)}>
                    <HeartHandshake size={14} /> Applaud ({story.applauseCount || 0})
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      </div>
      </div>
    </div>
  );
}
