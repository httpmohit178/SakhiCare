import React, { useEffect, useState } from "react";
import { Activity, BarChart3, Building2, CheckCircle2, FileCode2, PlusCircle, ShieldCheck, Users } from "lucide-react";
import { apiRequest } from "../api";

export default function InsightsAdminView({ state, setState, onOpenAuth, showToast }) {
  const [analytics, setAnalytics] = useState(null);
  const [apiDocs, setApiDocs] = useState(null);
  const [loading, setLoading] = useState(true);

  // Admin: Add Verified Clinic state
  const [clinicName, setClinicName] = useState("");
  const [clinicDistrict, setClinicDistrict] = useState("");
  const [clinicPhone, setClinicPhone] = useState("");
  const [clinicServices, setClinicServices] = useState("BP & Sugar Screening, Maternal Care");
  const [clinicFree, setClinicFree] = useState(true);
  const [clinic24, setClinic24] = useState(false);

  // Admin/Facilitator: Launch Live Poll state
  const [pollQuestion, setPollQuestion] = useState("");
  const [pollOpt1, setPollOpt1] = useState("");
  const [pollOpt2, setPollOpt2] = useState("");
  const [pollOpt3, setPollOpt3] = useState("");

  const loadAnalytics = async () => {
    try {
      const [an, docs] = await Promise.all([apiRequest("/api/analytics"), apiRequest("/api/docs")]);
      setAnalytics(an);
      setApiDocs(docs);
      setLoading(false);
    } catch (err) {
      showToast(err.message);
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAnalytics();
  }, []);

  const handleAddClinic = async (e) => {
    e.preventDefault();
    try {
      const data = await apiRequest("/api/clinics", {
        method: "POST",
        body: JSON.stringify({
          name: clinicName,
          district: clinicDistrict,
          phone: clinicPhone,
          services: clinicServices,
          freeCare: clinicFree,
          open24x7: clinic24
        })
      });
      setState((prev) => ({ ...prev, clinics: [data.clinic, ...prev.clinics] }));
      setClinicName("");
      setClinicDistrict("");
      setClinicPhone("");
      showToast(`Verified clinic "${data.clinic.name}" published live!`);
      loadAnalytics();
    } catch (err) {
      showToast(err.message);
    }
  };

  const handleCreatePoll = async (e) => {
    e.preventDefault();
    const options = [pollOpt1, pollOpt2, pollOpt3].map((s) => s.trim()).filter(Boolean);
    if (!pollQuestion.trim() || options.length < 2) {
      showToast("Provide a poll question and at least 2 options.");
      return;
    }
    try {
      const data = await apiRequest("/api/polls", {
        method: "POST",
        body: JSON.stringify({ question: pollQuestion, options })
      });
      setState((prev) => ({ ...prev, polls: [data.poll, ...(prev.polls || [])] }));
      setPollQuestion("");
      setPollOpt1("");
      setPollOpt2("");
      setPollOpt3("");
      showToast("New live community poll broadcast to Circles!");
      loadAnalytics();
    } catch (err) {
      showToast(err.message);
    }
  };

  if (loading || !analytics) {
    return <div className="card">Loading real-time platform analytics...</div>;
  }

  const { totals, qaByCategory = [], weeklyActivity = [] } = analytics;
  const totalGenderUsers = Math.max(1, totals.womenUsers + totals.menUsers);
  const womenPct = Math.round((totals.womenUsers / totalGenderUsers) * 100);
  const menPct = 100 - womenPct;
  const maxWeekly = Math.max(...weeklyActivity.map((w) => w.interactions), 1);

  const isAdmin = state.user?.role === "admin";
  const isStaff = state.user?.role === "admin" || state.user?.role === "facilitator";

  return (
    <>
      <div className="section-header">
        <div>
          <h2 style={{ display: "flex", alignItems: "center", gap: "0.45rem" }}>
            <BarChart3 size={22} color="var(--plum)" /> Platform Insights &amp; Coordinator Console
          </h2>
          <p className="muted">
            Live MERN telemetry, gender inclusivity metrics, Q&amp;A resolution SLA, and role-gated Coordinator tools.
          </p>
        </div>
        <button type="button" className="btn btn-secondary btn-sm" onClick={loadAnalytics}>
          Refresh Metrics
        </button>
      </div>

      <div className="grid-4" style={{ marginBottom: "1.25rem" }}>
        <div className="kpi-card">
          <span className="badge badge-plum">Registered Accounts</span>
          <div className="kpi-val">{totals.users}</div>
          <div className="muted" style={{ fontSize: "0.8rem" }}>
            {totals.womenUsers} Women · {totals.menUsers} Men
          </div>
        </div>
        <div className="kpi-card">
          <span className="badge badge-sage">Community Engagement</span>
          <div className="kpi-val">{totals.reactions + totals.pollVotes}</div>
          <div className="muted" style={{ fontSize: "0.8rem" }}>
            {totals.posts} posts · {totals.pollVotes} poll votes
          </div>
        </div>
        <div className="kpi-card">
          <span className="badge badge-coral">Verified Clinics &amp; Bookings</span>
          <div className="kpi-val">{totals.clinics}</div>
          <div className="muted" style={{ fontSize: "0.8rem" }}>
            {totals.bookings} confirmed appointments
          </div>
        </div>
        <div className="kpi-card">
          <span className="badge badge-indigo">Facilitator Q&amp;A SLA</span>
          <div className="kpi-val">
            {totals.answeredQuestions}/{totals.answeredQuestions + totals.pendingQuestions}
          </div>
          <div className="muted" style={{ fontSize: "0.8rem" }}>
            {totals.pendingQuestions} pending review
          </div>
        </div>
      </div>

      <div className="grid-2" style={{ marginBottom: "1.25rem" }}>
        <div className="card">
          <div className="section-header">
            <h3 style={{ display: "flex", alignItems: "center", gap: "0.45rem" }}>
              <Activity size={18} color="var(--sage)" /> 7-Day Community Interaction Trend
            </h3>
            <span className="badge badge-sage">Live Telemetry</span>
          </div>
          <svg viewBox="0 0 420 150" style={{ width: "100%", height: "165px" }}>
            {weeklyActivity.map((item, idx) => {
              const barH = Math.max(12, Math.round((item.interactions / maxWeekly) * 100));
              const x = 18 + idx * 56;
              const y = 120 - barH;
              return (
                <g key={item.day}>
                  <rect x={x} y={y} width="34" height={barH} rx="6" fill={idx === 6 ? "#d45238" : "#631d49"} opacity="0.9" />
                  <text x={x + 17} y={y - 5} textAnchor="middle" fontSize="10" fill="currentColor" fontWeight="700">
                    {item.interactions}
                  </text>
                  <text x={x + 17} y="140" textAnchor="middle" fontSize="10" fill="currentColor" opacity="0.7">
                    {item.day}
                  </text>
                </g>
              );
            })}
          </svg>
        </div>

        <div className="card">
          <div className="section-header">
            <h3 style={{ display: "flex", alignItems: "center", gap: "0.45rem" }}>
              <Users size={18} color="var(--plum)" /> Inclusive Member Split &amp; Q&amp;A Topics
            </h3>
          </div>

          <div style={{ display: "flex", alignItems: "center", gap: "1.2rem", marginBottom: "1rem" }}>
            <svg viewBox="0 0 100 100" style={{ width: "92px", height: "92px", flexShrink: 0, transform: "rotate(-90deg)" }}>
              <circle cx="50" cy="50" r="38" fill="none" stroke="#3949ab" strokeWidth="14" />
              <circle
                cx="50"
                cy="50"
                r="38"
                fill="none"
                stroke="#631d49"
                strokeWidth="14"
                strokeDasharray={2 * Math.PI * 38}
                strokeDashoffset={2 * Math.PI * 38 * (1 - womenPct / 100)}
              />
            </svg>
            <div style={{ display: "grid", gap: "0.35rem" }}>
              <div>
                <span className="badge badge-plum">Women: {womenPct}% ({totals.womenUsers})</span>
              </div>
              <div>
                <span className="badge badge-indigo">Men: {menPct}% ({totals.menUsers})</span>
              </div>
              <div className="muted" style={{ fontSize: "0.8rem" }}>
                Personalized via login selection &amp; audience filter
              </div>
            </div>
          </div>

          <div style={{ display: "grid", gap: "0.45rem" }}>
            {qaByCategory.map((item) => (
              <div key={item.category}>
                <div style={{ display: "flex", justifyContent: "space-between", fontSize: "0.84rem" }}>
                  <span>{item.category}</span>
                  <strong className="tabular">{item.count}</strong>
                </div>
                <div className="progress-bar-wrap" style={{ height: "8px" }}>
                  <div className="progress-bar-fill" style={{ width: `${Math.min(100, item.count * 35)}%` }} />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="grid-2" style={{ alignItems: "start" }}>
        <div className="card">
          <div className="section-header">
            <h3 style={{ display: "flex", alignItems: "center", gap: "0.45rem" }}>
              <Building2 size={18} color="var(--coral)" /> Admin: Verify &amp; Publish Clinic
            </h3>
            <span className={`badge ${isAdmin ? "badge-sage" : "badge-gold"}`}>
              {isAdmin ? "Admin Unlocked" : "Requires Admin Role"}
            </span>
          </div>
          {!isAdmin ? (
            <div className="card-soft">
              <p className="muted" style={{ marginBottom: "0.65rem" }}>
                Sign in with the <strong>Coordinator / Admin</strong> account (<code>admin@sakhicare.org</code>) to publish verified clinics directly into the live directory.
              </p>
              <button type="button" className="btn btn-primary btn-sm" onClick={onOpenAuth}>
                <ShieldCheck size={14} /> Open Sign In
              </button>
            </div>
          ) : (
            <form onSubmit={handleAddClinic}>
              <div className="grid-2">
                <div className="form-group">
                  <label htmlFor="adm-c-name">Facility Name</label>
                  <input id="adm-c-name" type="text" required value={clinicName} onChange={(e) => setClinicName(e.target.value)} placeholder="e.g., Asha Block Wellness Clinic" />
                </div>
                <div className="form-group">
                  <label htmlFor="adm-c-dist">District / Area</label>
                  <input id="adm-c-dist" type="text" value={clinicDistrict} onChange={(e) => setClinicDistrict(e.target.value)} placeholder="West Block" />
                </div>
              </div>
              <div className="grid-2">
                <div className="form-group">
                  <label htmlFor="adm-c-phone">Helpline / Phone</label>
                  <input id="adm-c-phone" type="text" value={clinicPhone} onChange={(e) => setClinicPhone(e.target.value)} placeholder="011-2345-8800" />
                </div>
                <div className="form-group">
                  <label htmlFor="adm-c-srv">Services (comma separated)</label>
                  <input id="adm-c-srv" type="text" value={clinicServices} onChange={(e) => setClinicServices(e.target.value)} />
                </div>
              </div>
              <div style={{ display: "flex", gap: "1rem", marginBottom: "0.85rem", fontSize: "0.88rem" }}>
                <label style={{ display: "flex", alignItems: "center", gap: "0.4rem" }}>
                  <input type="checkbox" checked={clinicFree} onChange={(e) => setClinicFree(e.target.checked)} />
                  Free Govt Care
                </label>
                <label style={{ display: "flex", alignItems: "center", gap: "0.4rem" }}>
                  <input type="checkbox" checked={clinic24} onChange={(e) => setClinic24(e.target.checked)} />
                  Open 24×7
                </label>
              </div>
              <button type="submit" className="btn btn-primary btn-sm">
                <PlusCircle size={14} /> Publish Verified Clinic
              </button>
            </form>
          )}
        </div>

        <div style={{ display: "grid", gap: "1rem" }}>
          <div className="card">
            <div className="section-header">
              <h3 style={{ display: "flex", alignItems: "center", gap: "0.45rem" }}>
                <CheckCircle2 size={18} color="var(--sage)" /> Staff: Launch Live Poll
              </h3>
              <span className={`badge ${isStaff ? "badge-sage" : "badge-gold"}`}>
                {isStaff ? "Staff Unlocked" : "Admin / Facilitator"}
              </span>
            </div>
            {!isStaff ? (
              <div className="card-soft">
                <p className="muted" style={{ marginBottom: "0.65rem" }}>
                  Facilitators and Admins can broadcast new real-time community polls to Circles.
                </p>
                <button type="button" className="btn btn-secondary btn-sm" onClick={onOpenAuth}>
                  Sign In as Staff
                </button>
              </div>
            ) : (
              <form onSubmit={handleCreatePoll}>
                <div className="form-group">
                  <input type="text" required value={pollQuestion} onChange={(e) => setPollQuestion(e.target.value)} placeholder="Poll question..." />
                </div>
                <div className="grid-3">
                  <input type="text" required value={pollOpt1} onChange={(e) => setPollOpt1(e.target.value)} placeholder="Option 1" />
                  <input type="text" required value={pollOpt2} onChange={(e) => setPollOpt2(e.target.value)} placeholder="Option 2" />
                  <input type="text" value={pollOpt3} onChange={(e) => setPollOpt3(e.target.value)} placeholder="Option 3 (opt)" />
                </div>
                <button type="submit" className="btn btn-sage btn-sm" style={{ marginTop: "0.75rem" }}>
                  Broadcast Poll Live
                </button>
              </form>
            )}
          </div>

          {apiDocs && (
            <div className="card">
              <div className="section-header" style={{ marginBottom: "0.4rem" }}>
                <h3 style={{ display: "flex", alignItems: "center", gap: "0.45rem" }}>
                  <FileCode2 size={17} color="var(--plum)" /> Live System Spec (<code>/api/docs</code>)
                </h3>
                <span className="badge">v{apiDocs.version}</span>
              </div>
              <div className="muted" style={{ fontSize: "0.82rem", marginBottom: "0.45rem" }}>
                <strong>Auth:</strong> {apiDocs.auth} · <strong>Roles:</strong> {apiDocs.roles.join(", ")}
              </div>
              <div style={{ display: "flex", flexWrap: "wrap", gap: "0.3rem" }}>
                {apiDocs.realtimeEvents.map((ev) => (
                  <span key={ev} className="badge badge-sage">{ev}</span>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </>
  );
}
