import React, { useEffect, useMemo, useState } from "react";
import { Activity, Check, Dumbbell, Pause, Play, RotateCcw, Wind } from "lucide-react";
import { YogaMotionGuide } from "./WellnessStudioView";

const TRACK_FLOWS = {
  women: ["Mountain pose · soften your shoulders", "Cat–cow · move gently with your breath", "Supported low lunge · switch sides halfway", "Resting pose · pause whenever you need"],
  men: ["Mountain pose · stand tall and easy", "Low lunge · switch sides halfway", "Seated twist · turn gently on both sides", "Forward fold · bend your knees as needed"]
};

const MOVE_OPTIONS = [
  { id: "yoga", label: "Guided yoga", icon: Wind, detail: "A slow, illustrated flow" },
  { id: "desk", label: "Desk reset", icon: Activity, detail: "Release shoulder and back tension", steps: ["Shoulder rolls · loosen both sides", "Seated side stretch · switch sides", "Standing hip circles · move gently", "Easy forward fold · soften your knees"] },
  { id: "energy", label: "Low-impact", icon: Dumbbell, detail: "A gentle full-body wake-up", steps: ["March in place · find an easy pace", "Chair sit-to-stand · use support", "Wall push-ups · keep them comfortable", "Supported calf raises · hold a chair"] }
];

function getSavedMinutes() {
  try {
    const saved = JSON.parse(localStorage.getItem("sakhi_movement_log") || "{}");
    return saved.date === new Date().toISOString().slice(0, 10) ? saved.minutes || 0 : 0;
  } catch {
    return 0;
  }
}

export default function SimpleMoveView({ state, showToast }) {
  const isMen = state.user?.gender === "men";
  const [routineId, setRoutineId] = useState("yoga");
  const routine = MOVE_OPTIONS.find((option) => option.id === routineId) || MOVE_OPTIONS[0];
  const steps = useMemo(() => routineId === "yoga" ? TRACK_FLOWS[isMen ? "men" : "women"] : routine.steps, [isMen, routineId, routine.steps]);
  const [stepIndex, setStepIndex] = useState(0);
  const [seconds, setSeconds] = useState(30);
  const [playing, setPlaying] = useState(false);
  const [complete, setComplete] = useState(false);
  const [minutesToday, setMinutesToday] = useState(getSavedMinutes);

  useEffect(() => {
    if (!playing) return undefined;
    const timer = window.setInterval(() => setSeconds((remaining) => remaining - 1), 1000);
    return () => window.clearInterval(timer);
  }, [playing]);

  useEffect(() => {
    if (!playing || seconds > 0) return;
    if (stepIndex < steps.length - 1) {
      setStepIndex((index) => index + 1);
      setSeconds(30);
      return;
    }
    setPlaying(false);
    setComplete(true);
    const today = new Date().toISOString().slice(0, 10);
    let log = {};
    try { log = JSON.parse(localStorage.getItem("sakhi_movement_log") || "{}"); } catch { log = {}; }
    const next = { date: today, sessions: (log.date === today ? log.sessions || 0 : 0) + 1, minutes: (log.date === today ? log.minutes || 0 : 0) + 2 };
    localStorage.setItem("sakhi_movement_log", JSON.stringify(next));
    setMinutesToday(next.minutes);
    showToast("Two minutes for yourself. Nicely done.");
  }, [playing, seconds, stepIndex, steps.length, showToast]);

  const reset = (nextRoutine = routineId) => { setPlaying(false); setComplete(false); setRoutineId(nextRoutine); setStepIndex(0); setSeconds(30); };

  return (
    <main className="simple-move-page">
      <header className="simple-move-heading">
        <span className="simple-home-overline"><Wind size={14} /> TWO MINUTES FOR YOU</span>
        <h1>Find your steady.</h1>
        <p>Choose a two-minute reset. Move gently, breathe normally, and pause whenever you need.</p>
      </header>

      <div className="simple-move-options" role="tablist" aria-label="Choose a movement session">
        {MOVE_OPTIONS.map(({ id, label, icon: Icon, detail }) => <button key={id} type="button" role="tab" aria-selected={routineId === id} className={routineId === id ? "active" : ""} onClick={() => reset(id)}><Icon size={17} /><span><strong>{label}</strong><small>{detail}</small></span></button>)}
      </div>

      <section className="simple-move-session">
        <div className="simple-move-illustration">{routineId === "yoga" ? <YogaMotionGuide stepIndex={stepIndex} isMen={isMen} /> : <div className={`simple-routine-art ${routineId}`} aria-hidden="true"><span className="simple-routine-ring ring-one" /><span className="simple-routine-ring ring-two" /><span className="simple-routine-icon">{routineId === "desk" ? <Activity size={42} /> : <Dumbbell size={42} />}</span><span className="simple-routine-caption">{routineId === "desk" ? "Unwind your shoulders" : "Wake up at your pace"}</span></div>}</div>
        <div className="simple-move-instructions">
          <div className="simple-move-kicker">{routineId === "yoga" ? (isMen ? "MEN'S MOBILITY FLOW" : "GENTLE RESTORATIVE FLOW") : routine.label.toUpperCase()}</div>
          <h2>{complete ? "You made a little space." : steps[stepIndex].split(" · ")[0]}</h2>
          <p>{complete ? "Notice how you feel. Your movement is saved on this device." : steps[stepIndex].split(" · ")[1]}</p>
          {!complete && <div className="simple-move-progress" aria-label={`Pose ${stepIndex + 1} of ${steps.length}`}><span style={{ width: `${((stepIndex + 1) / steps.length) * 100}%` }} /></div>}
          <div className="simple-move-controls">
            {!complete ? <button type="button" className="btn btn-primary" onClick={() => setPlaying((value) => !value)}>{playing ? <Pause size={16} /> : <Play size={16} />}{playing ? "Pause" : stepIndex ? "Continue" : "Begin flow"}</button> : <button type="button" className="btn btn-primary" onClick={reset}><Check size={16} /> Done</button>}
            <button type="button" className="btn btn-secondary" onClick={reset}><RotateCcw size={15} /> Reset</button>
            {!complete && <span className="simple-move-clock" aria-live="polite">0:{String(seconds).padStart(2, "0")}</span>}
          </div>
        </div>
      </section>

      <section className="simple-move-footer">
        <div><strong>{minutesToday} min</strong><span>movement today</span></div>
        <div className="simple-move-note"><span className="simple-breath-dot" /> Inhale gently · exhale slowly · go at your own pace</div>
        <div className="simple-move-steps">{steps.map((step, index) => <span key={step} className={index === stepIndex && !complete ? "current" : index < stepIndex || complete ? "done" : ""}><i>{index < stepIndex || complete ? "✓" : index + 1}</i>{step.split(" · ")[0]}</span>)}</div>
      </section>
    </main>
  );
}
