import React, { useState } from "react";
import { Lock, ShieldCheck, User, UserCheck, Users, X } from "lucide-react";
import { apiRequest, setAuthToken } from "../api";
import UserAvatar from "./UserAvatar";

export default function AuthModal({ open, onClose, onAuthSuccess, showToast }) {
  const [mode, setMode] = useState("login");
  const [gender, setGender] = useState("women");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState("member");
  const [submitting, setSubmitting] = useState(false);

  if (!open) return null;

  const strength =
    password.length === 0 ? "" : password.length < 6 ? "Too short" : password.length < 10 ? "Good" : "Strong";

  const submitAuth = async (e) => {
    e.preventDefault();
    if (!gender) {
      showToast("Please select Women or Men to personalize your care.");
      return;
    }
    setSubmitting(true);
    try {
      const endpoint = mode === "login" ? "/api/auth/login" : "/api/auth/register";
      const payload =
        mode === "login" ? { email, password, gender } : { name, email, password, role, gender };
      const data = await apiRequest(endpoint, {
        method: "POST",
        body: JSON.stringify(payload)
      });
      setAuthToken(data.token);
      await onAuthSuccess(data.user);
      showToast(`Welcome, ${data.user.name} (${data.user.gender === "men" ? "Men's" : "Women's"} profile)`);
      onClose();
    } catch (err) {
      showToast(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const quickDemoLogin = async (demoEmail, demoGender) => {
    setSubmitting(true);
    try {
      const data = await apiRequest("/api/auth/login", {
        method: "POST",
        body: JSON.stringify({ email: demoEmail, password: "SakhiDemo@123", gender: demoGender })
      });
      setAuthToken(data.token);
      await onAuthSuccess(data.user);
      showToast(`Signed in as ${data.user.name} (${data.user.gender === "men" ? "Men" : "Women"})`);
      onClose();
    } catch (err) {
      showToast(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="modal" role="dialog" aria-modal="true" aria-labelledby="auth-modal-title">
      <div className="modal-backdrop" onClick={onClose} />
      <div className="modal-card">
        <div className="modal-header">
          <h2 id="auth-modal-title" style={{ display: "flex", alignItems: "center", gap: "0.45rem" }}>
            <Lock size={19} color="var(--plum)" />
            <span>{mode === "login" ? "Sign In to SakhiCare" : "Create Your Account"}</span>
          </h2>
          <button type="button" className="icon-btn" onClick={onClose} aria-label="Close">
            <X size={16} />
          </button>
        </div>

        <div className="subtab-bar">
          <button type="button" className={`subtab ${mode === "login" ? "active" : ""}`} onClick={() => setMode("login")}>
            Sign In
          </button>
          <button type="button" className={`subtab ${mode === "register" ? "active" : ""}`} onClick={() => setMode("register")}>
            Create Account
          </button>
        </div>

        <div className="form-group" style={{ marginBottom: "0.4rem" }}>
          <label>Select Profile (Required for Personalized Health Guides)</label>
        </div>
        <div className="gender-grid" role="radiogroup" aria-label="Select Men or Women">
          <button
            type="button"
            className={`gender-card ${gender === "women" ? "active" : ""}`}
            onClick={() => setGender("women")}
            aria-pressed={gender === "women"}
          >
            <UserAvatar name="Priya Sharma" gender="women" size={38} />
            <div>
              <strong>Women</strong>
              <div className="muted" style={{ fontSize: "0.76rem" }}>Cycle, Maternal, Nutrition</div>
            </div>
          </button>

          <button
            type="button"
            className={`gender-card ${gender === "men" ? "active men" : ""}`}
            onClick={() => setGender("men")}
            aria-pressed={gender === "men"}
          >
            <UserAvatar name="Arjun Verma" gender="men" size={38} />
            <div>
              <strong>Men</strong>
              <div className="muted" style={{ fontSize: "0.76rem" }}>Heart, BP, Stress, Partner</div>
            </div>
          </button>
        </div>

        <form onSubmit={submitAuth}>
          {mode === "register" && (
            <div className="form-group">
              <label htmlFor="auth-name">Full Name or Nickname</label>
              <input
                id="auth-name"
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g., Ananya or Rohan"
              />
            </div>
          )}

          <div className="form-group">
            <label htmlFor="auth-email">Email Address</label>
            <input
              id="auth-email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
            />
          </div>

          <div className="form-group">
            <label htmlFor="auth-password">
              Password {strength && <span className="badge badge-plum" style={{ marginLeft: "0.4rem" }}>{strength}</span>}
            </label>
            <input
              id="auth-password"
              type="password"
              required
              minLength={6}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Minimum 6 characters"
            />
          </div>

          {mode === "register" && (
            <div className="form-group">
              <label htmlFor="auth-role">Account Role</label>
              <select id="auth-role" className="input" value={role} onChange={(e) => setRole(e.target.value)}>
                <option value="member">Community Member (Circles, Trackers, Bookings, Badges)</option>
                <option value="facilitator">Trained Health Facilitator (Answer Private Q&amp;A Queue)</option>
                <option value="admin">Coordinator / Admin (Verify Clinics, Launch Polls, Analytics)</option>
              </select>
            </div>
          )}

          <button type="submit" className="btn btn-primary" style={{ width: "100%" }} disabled={submitting}>
            {submitting
              ? "Signing in..."
              : `${mode === "login" ? "Sign In" : "Create Account"} as ${gender === "men" ? "Men" : "Women"}`}
          </button>
        </form>

        <div className="card-soft" style={{ marginTop: "1rem" }}>
          <div style={{ display: "flex", alignItems: "center", gap: "0.4rem", marginBottom: "0.35rem" }}>
            <UserCheck size={15} color="var(--plum)" />
            <strong style={{ fontSize: "0.88rem" }}>Quick 1-Click Demo Accounts</strong>
          </div>
          <p className="muted" style={{ fontSize: "0.82rem", marginBottom: "0.55rem" }}>
            Preview Women, Men, and Facilitator experiences instantly:
          </p>
          <div style={{ display: "flex", gap: "0.45rem", flexWrap: "wrap" }}>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              disabled={submitting}
              onClick={() => quickDemoLogin("priya@sakhicare.org", "women")}
            >
              <User size={13} /> Priya (Women)
            </button>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              disabled={submitting}
              onClick={() => quickDemoLogin("arjun@sakhicare.org", "men")}
            >
              <Users size={13} /> Arjun (Men)
            </button>
            <button
              type="button"
              className="btn btn-sage btn-sm"
              disabled={submitting}
              onClick={() => quickDemoLogin("kavita@sakhicare.org", "women")}
            >
              <ShieldCheck size={14} /> Kavita Didi (Facilitator)
            </button>
            <button
              type="button"
              className="btn btn-primary btn-sm"
              disabled={submitting}
              onClick={() => quickDemoLogin("admin@sakhicare.org", "women")}
            >
              <ShieldCheck size={14} /> Dr. Ananya (Admin)
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
