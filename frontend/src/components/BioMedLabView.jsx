import React, { useCallback, useEffect, useState } from "react";
import {
  Activity,
  AlertTriangle,
  Bell,
  Building2,
  Check,
  CheckCircle2,
  ClipboardList,
  Clock,
  FlaskConical,
  Pill,
  Plus,
  ShieldAlert,
  Sparkles,
  Trash2,
  Volume2
} from "lucide-react";
import { apiRequest } from "../api";
import { speakText } from "../i18n";

const SAMPLE_SLIPS = {
  anc_women: {
    label: "Women's ANC / Anemia Slip",
    gender: "women",
    text: "Hb: 9.4 g/dL, BP: 122/78 mmHg, FBS: 91 mg/dL, TSH: 3.1 mIU/L, Vit D: 15 ng/mL"
  },
  cardiac_men: {
    label: "Men's Heart & Sugar Panel",
    gender: "men",
    text: "Hb: 14.6 g/dL, BP: 148/94 mmHg, FBS: 134 mg/dL, TSH: 2.2 mIU/L, Vit D: 18 ng/mL"
  },
  thyroid_check: {
    label: "Fatigue & Thyroid Screen",
    gender: "women",
    text: "Hb: 11.2 g/dL, BP: 112/74 mmHg, FBS: 88 mg/dL, TSH: 6.8 mIU/L, Vit D: 26 ng/mL"
  }
};

export default function BioMedLabView({ state, setState, onNavigateSupport, showToast }) {
  const [subtab, setSubtab] = useState("labs"); // "labs" | "meds"
  const [labGender, setLabGender] = useState(state.user?.gender === "men" ? "men" : "women");
  const [reportText, setReportText] = useState(SAMPLE_SLIPS.anc_women.text);
  const [analysis, setAnalysis] = useState(null);
  const [analyzing, setAnalyzing] = useState(false);

  // MedSchedule state
  const [meds, setMeds] = useState([]);
  const [conflicts, setConflicts] = useState([]);
  const [medName, setMedName] = useState("");
  const [medCategory, setMedCategory] = useState("calcium");
  const [medTime, setMedTime] = useState("09:00");
  const [medNotes, setMedNotes] = useState("");

  useEffect(() => {
    if (state.user?.gender === "men" || state.user?.gender === "women") {
      setLabGender(state.user.gender);
    }
  }, [state.user?.gender]);

  const runAnalysis = useCallback(
    async (textOverride, genderOverride) => {
      setAnalyzing(true);
      try {
        const res = await apiRequest("/api/analyze-report", {
          method: "POST",
          body: JSON.stringify({
            gender: genderOverride || labGender,
            reportText: textOverride !== undefined ? textOverride : reportText
          })
        });
        setAnalysis(res);
      } catch (err) {
        showToast(err.message);
      } finally {
        setAnalyzing(false);
      }
    },
    [labGender, reportText, showToast]
  );

  const loadMeds = useCallback(async () => {
    try {
      const data = await apiRequest("/api/meds");
      setMeds(data.meds || []);
      setConflicts(data.conflicts || []);
    } catch {
      // ignore offline
    }
  }, []);

  useEffect(() => {
    runAnalysis();
    loadMeds();
  }, [loadMeds]);

  const handleAddMed = async (e) => {
    e.preventDefault();
    if (!medName.trim()) {
      showToast("Enter a medicine or supplement name.");
      return;
    }
    try {
      const data = await apiRequest("/api/meds", {
        method: "POST",
        body: JSON.stringify({
          name: medName.trim(),
          category: medCategory,
          time24: medTime,
          notes: medNotes
        })
      });
      setMeds(data.meds || []);
      setConflicts(data.conflicts || []);
      setMedName("");
      setMedNotes("");
      if (data.conflicts?.length > 0) {
        showToast("Schedule added — Warning: Absorption Conflict Detected!");
      } else {
        showToast("Medication schedule added with zero timing conflicts!");
      }
    } catch (err) {
      showToast(err.message);
    }
  };

  const toggleDose = async (medId) => {
    try {
      const data = await apiRequest(`/api/meds/${medId}/toggle`, { method: "POST" });
      setMeds(data.meds || []);
      setConflicts(data.conflicts || []);
      if (data.scoreState) {
        setState((prev) => ({ ...prev, scoreState: data.scoreState }));
      }
      showToast(data.med?.takenToday ? `Marked ${data.med.name} taken (+5 pts)` : "Dose unchecked.");
    } catch (err) {
      showToast(err.message);
    }
  };

  const deleteMed = async (medId) => {
    try {
      const data = await apiRequest(`/api/meds/${medId}`, { method: "DELETE" });
      setMeds(data.meds || []);
      setConflicts(data.conflicts || []);
      showToast("Schedule item removed.");
    } catch (err) {
      showToast(err.message);
    }
  };

  const triggerTestReminder = async () => {
    if (!("Notification" in window)) {
      showToast("Reminder Preview: Time for your daily Iron + Vitamin C water check!");
      return;
    }
    if (Notification.permission === "granted") {
      new Notification("MitraWell wellness reminder", {
        body: `You have ${meds.filter((m) => !m.takenToday).length} scheduled dose(s) remaining today.`
      });
      showToast("Browser notification pushed!");
    } else {
      const perm = await Notification.requestPermission();
      if (perm === "granted") {
        new Notification("MitraWell reminders active", { body: "Medication conflict & reminder alerts enabled!" });
      }
      showToast(perm === "granted" ? "Browser reminders enabled!" : "Permission skipped — using in-app banners.");
    }
  };

  const adherencePct = meds.length ? Math.round((meds.filter((m) => m.takenToday).length / meds.length) * 100) : 0;

  return (
    <>
      <div className="card" style={{ marginBottom: "1.1rem" }}>
        <div className="section-header" style={{ marginBottom: "0.65rem" }}>
          <div>
            <span className="badge badge-indigo">
              <Sparkles size={12} /> Clinical Decision Literacy · Gender-Normalized Biomarkers &amp; Nutrient Safety
            </span>
            <h2 className="gradient-display" style={{ marginTop: "0.4rem", marginBottom: "0.15rem" }}>
              CareLab Pro — Report Translator &amp; Interaction Engine
            </h2>
            <p className="muted" style={{ margin: 0, fontSize: "0.9rem" }}>
              Decode complex blood reports using Women/Men biological reference ranges or check supplement absorption timing conflicts.
            </p>
          </div>
          <div className="subtab-bar" style={{ margin: 0 }}>
            <button type="button" className={`subtab ${subtab === "labs" ? "active" : ""}`} onClick={() => setSubtab("labs")}>
              <FlaskConical size={14} /> Lab Report Translator
            </button>
            <button type="button" className={`subtab ${subtab === "meds" ? "active" : ""}`} onClick={() => setSubtab("meds")}>
              <Pill size={14} /> Pill Conflict Scheduler ({meds.length})
            </button>
          </div>
        </div>
      </div>

      {subtab === "labs" ? (
        <div className="grid-2 carelab-layout" style={{ alignItems: "start", gridTemplateColumns: "0.95fr 1.35fr" }}>
          <div className="card card-accent-indigo">
            <h3 style={{ display: "flex", alignItems: "center", gap: "0.45rem" }}>
              <ClipboardList size={18} color="var(--indigo)" /> Paste Lab Values or Load Sample
            </h3>
            <p className="muted" style={{ fontSize: "0.85rem" }}>
              Supports Hb, BP, Fasting Sugar (FBS), TSH Thyroid, and Vitamin D with automatic Women/Men thresholds.
            </p>

            <div className="chip-row" style={{ marginTop: "0.3rem" }}>
              <button
                type="button"
                className={`chip ${labGender === "women" ? "active" : ""}`}
                onClick={() => {
                  setLabGender("women");
                  runAnalysis(reportText, "women");
                }}
              >
                Women Reference Ranges
              </button>
              <button
                type="button"
                className={`chip ${labGender === "men" ? "active" : ""}`}
                onClick={() => {
                  setLabGender("men");
                  runAnalysis(reportText, "men");
                }}
              >
                Men Reference Ranges
              </button>
            </div>

            <div className="form-group">
              <label htmlFor="lab-slip-input">Lab Report / Clinical Slip Values</label>
              <textarea
                id="lab-slip-input"
                rows={4}
                value={reportText}
                onChange={(e) => setReportText(e.target.value)}
                placeholder="Example: Hb: 10.2 g/dL, BP: 138/88 mmHg, FBS: 118 mg/dL, TSH: 5.4, Vit D: 16"
              />
            </div>

            <div style={{ display: "flex", gap: "0.5rem", flexWrap: "wrap", marginBottom: "0.9rem" }}>
              <button type="button" className="btn btn-primary" onClick={() => runAnalysis()} disabled={analyzing}>
                <Activity size={15} /> {analyzing ? "Analyzing..." : "Translate Report"}
              </button>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => {
                  if (!analysis) return;
                  const summary = analysis.findings.map((f) => `${f.name} is ${f.value} ${f.unit}, status ${f.statusLabel}`).join(". ");
                  speakText(summary, state.language);
                  showToast("Reading report summary aloud...");
                }}
              >
                <Volume2 size={14} /> Read Aloud
              </button>
            </div>

            <div className="card-soft">
              <strong style={{ fontSize: "0.83rem", display: "block", marginBottom: "0.4rem" }}>One-Click Realistic Lab Slips:</strong>
              <div style={{ display: "flex", flexWrap: "wrap", gap: "0.4rem" }}>
                {Object.entries(SAMPLE_SLIPS).map(([id, slip]) => (
                  <button
                    key={id}
                    type="button"
                    className="chip"
                    onClick={() => {
                      setLabGender(slip.gender);
                      setReportText(slip.text);
                      runAnalysis(slip.text, slip.gender);
                    }}
                  >
                    {slip.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="card card-accent-top">
            <div className="section-header">
              <h3 style={{ margin: 0 }}>Biomarker Breakdown ({labGender === "men" ? "Men's Reference" : "Women's Reference"})</h3>
              {analysis && (
                <span
                  className={`badge ${
                    analysis.overallTriage === "urgent_review"
                      ? "badge-danger"
                      : analysis.overallTriage === "clinic_followup"
                      ? "badge-gold"
                      : "badge-sage"
                  }`}
                >
                  {analysis.overallTriage === "urgent_review"
                    ? "Urgent Review Advised"
                    : analysis.overallTriage === "clinic_followup"
                    ? "Discuss at Clinic"
                    : "Balanced Markers"}
                </span>
              )}
            </div>

            {!analysis || analysis.findings.length === 0 ? (
              <div className="card-soft">
                Enter values like <code>Hb: 11.2, BP: 132/84, FBS: 108, TSH: 3.1, Vit D: 18</code> and press Translate Report.
              </div>
            ) : (
              <>
                <div style={{ display: "grid", gap: "0.75rem", marginBottom: "1rem" }}>
                  {analysis.findings.map((f) => {
                    const colorClass = f.status === "urgent" ? "badge-danger" : f.status === "attention" ? "badge-gold" : "badge-sage";
                    const barColor = f.status === "urgent" ? "var(--danger)" : f.status === "attention" ? "var(--gold)" : "var(--sage)";
                    return (
                      <div key={f.id} className="card-soft">
                        <div className="post-meta" style={{ marginBottom: "0.3rem" }}>
                          <div>
                            <strong>{f.name}</strong>{" "}
                            <span className="muted mono" style={{ fontSize: "0.82rem" }}>
                              {f.value} {f.unit}
                            </span>
                          </div>
                          <div style={{ display: "flex", gap: "0.4rem", alignItems: "center" }}>
                            <span className="muted" style={{ fontSize: "0.78rem" }}>Ref: {f.referenceRange}</span>
                            <span className={`badge ${colorClass}`}>{f.statusLabel}</span>
                          </div>
                        </div>

                        <div className="progress-bar-wrap" style={{ position: "relative", height: "12px" }}>
                          <div
                            style={{
                              width: `${f.positionPct}%`,
                              height: "100%",
                              background: barColor,
                              borderRadius: "999px",
                              transition: "width 0.55s cubic-bezier(0.16, 1, 0.3, 1)"
                            }}
                          />
                        </div>
                        <p className="muted" style={{ margin: 0, fontSize: "0.84rem" }}>{f.explanation}</p>
                      </div>
                    );
                  })}
                </div>

                <div className="card-soft" style={{ borderColor: "var(--plum)" }}>
                  <strong style={{ display: "block", marginBottom: "0.35rem" }}>Auto-Generated Questions for Your Doctor:</strong>
                  <ul style={{ margin: "0 0 0.65rem 1.15rem", padding: 0, fontSize: "0.86rem" }}>
                    {analysis.doctorQuestions.map((q) => (
                      <li key={q} style={{ marginBottom: "0.2rem" }}>{q}</li>
                    ))}
                  </ul>
                  <div style={{ display: "flex", gap: "0.5rem", flexWrap: "wrap", alignItems: "center", justifyContent: "space-between" }}>
                    <span className="muted" style={{ fontSize: "0.76rem" }}>{analysis.disclaimer}</span>
                    <button type="button" className="btn btn-primary btn-sm" onClick={() => onNavigateSupport("clinics")}>
                      <Building2 size={14} /> Book Clinic Follow-up
                    </button>
                  </div>
                </div>
              </>
            )}
          </div>
        </div>
      ) : (
        <div className="grid-2 carelab-layout" style={{ alignItems: "start", gridTemplateColumns: "0.92fr 1.35fr" }}>
          <div className="card card-accent-sage">
            <h3 style={{ display: "flex", alignItems: "center", gap: "0.45rem" }}>
              <Plus size={18} color="var(--sage)" /> Add Pill or Supplement
            </h3>
            <p className="muted" style={{ fontSize: "0.85rem" }}>
              Automatically detects absorption blockers (e.g., Iron within 2h of Calcium or 4h of Thyroid tablets).
            </p>
            <form onSubmit={handleAddMed}>
              <div className="form-group">
                <label htmlFor="med-name">Medicine / Supplement Name</label>
                <input
                  id="med-name"
                  type="text"
                  required
                  value={medName}
                  onChange={(e) => setMedName(e.target.value)}
                  placeholder="e.g., Calcium Citrate 500mg or Thyroxine"
                />
              </div>

              <div className="grid-2" style={{ gap: "0.75rem" }}>
                <div className="form-group">
                  <label htmlFor="med-cat">Interaction Category</label>
                  <select id="med-cat" className="input" value={medCategory} onChange={(e) => setMedCategory(e.target.value)}>
                    <option value="iron">Iron / IFA Tablet</option>
                    <option value="calcium">Calcium / Milk Supplement</option>
                    <option value="thyroid">Thyroid (Levothyroxine)</option>
                    <option value="vitamin_d">Vitamin D3</option>
                    <option value="bp">Blood Pressure Med</option>
                    <option value="other">Other Routine</option>
                  </select>
                </div>
                <div className="form-group">
                  <label htmlFor="med-time">Scheduled Time (24h)</label>
                  <input id="med-time" type="time" className="input" value={medTime} onChange={(e) => setMedTime(e.target.value)} />
                </div>
              </div>

              <div className="form-group">
                <label htmlFor="med-notes">Meal / Timing Note (Optional)</label>
                <input
                  id="med-notes"
                  type="text"
                  value={medNotes}
                  onChange={(e) => setMedNotes(e.target.value)}
                  placeholder="e.g., Empty stomach before breakfast"
                />
              </div>

              <div style={{ display: "flex", gap: "0.5rem", flexWrap: "wrap" }}>
                <button type="submit" className="btn btn-sage">
                  <Plus size={15} /> Add &amp; Check Conflicts
                </button>
                <button type="button" className="btn btn-secondary btn-sm" onClick={triggerTestReminder}>
                  <Bell size={14} /> Enable Push Reminder
                </button>
              </div>
            </form>
          </div>

          <div className="card card-accent-top">
            <div className="section-header">
              <div>
                <h3 style={{ margin: 0 }}>Daily Adherence &amp; Conflict Detector</h3>
                <span className="muted" style={{ fontSize: "0.82rem" }}>
                  Mark taken doses for +5 Wellness Points each
                </span>
              </div>
              <span className="badge badge-sage tabular">{adherencePct}% Today</span>
            </div>

            <div className="progress-bar-wrap">
              <div className="progress-bar-fill" style={{ width: `${adherencePct}%` }} />
            </div>

            {conflicts.length > 0 ? (
              <div
                className="card-soft"
                style={{ borderColor: "var(--danger)", background: "var(--danger-soft)", marginBottom: "0.9rem" }}
              >
                <strong style={{ color: "var(--danger)", display: "flex", alignItems: "center", gap: "0.4rem", marginBottom: "0.3rem" }}>
                  <ShieldAlert size={16} /> Nutrient &amp; Pill Timing Conflict Detected ({conflicts.length})
                </strong>
                {conflicts.map((c) => (
                  <div key={c.id} style={{ fontSize: "0.85rem", marginBottom: "0.25rem" }}>
                    <AlertTriangle size={13} style={{ verticalAlign: "middle", marginRight: "0.3rem" }} color="var(--danger)" />
                    {c.message}
                  </div>
                ))}
              </div>
            ) : (
              <div
                className="card-soft"
                style={{ borderColor: "var(--sage)", background: "var(--sage-soft)", marginBottom: "0.9rem", fontSize: "0.85rem" }}
              >
                <CheckCircle2 size={15} style={{ verticalAlign: "middle", marginRight: "0.35rem" }} color="var(--sage)" />
                <strong>Zero Absorption Conflicts:</strong> Your scheduled timings allow optimal iron, calcium &amp; nutrient uptake!
              </div>
            )}

            <div style={{ display: "grid", gap: "0.55rem" }}>
              {meds.map((m) => (
                <div key={m.medId} className="helpline-item" style={{ padding: "0.72rem 0.9rem" }}>
                  <div>
                    <div style={{ display: "flex", alignItems: "center", gap: "0.45rem", flexWrap: "wrap" }}>
                      <strong>{m.name}</strong>
                      <span className="badge badge-plum mono" style={{ fontSize: "0.72rem" }}>
                        <Clock size={11} /> {m.time24}
                      </span>
                      <span className="badge">{m.category}</span>
                    </div>
                    {m.notes && <div className="muted" style={{ fontSize: "0.8rem", marginTop: "0.15rem" }}>{m.notes}</div>}
                  </div>
                  <div style={{ display: "flex", alignItems: "center", gap: "0.4rem" }}>
                    <button
                      type="button"
                      className={`btn btn-sm ${m.takenToday ? "btn-sage" : "btn-secondary"}`}
                      onClick={() => toggleDose(m.medId)}
                    >
                      <Check size={14} /> {m.takenToday ? "Taken ✓" : "Mark Taken"}
                    </button>
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm"
                      onClick={() => deleteMed(m.medId)}
                      title="Delete schedule"
                    >
                      <Trash2 size={13} />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
