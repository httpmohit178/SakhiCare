import React from "react";
import { ArrowRight, HeartHandshake, Leaf, MessageCircle, MoveUpRight, Sparkles, Users, Wind } from "lucide-react";

const HOME_ACTIONS = [
  {
    id: "messenger",
    icon: MessageCircle,
    eyebrow: "YOUR PEOPLE",
    title: "Friends on your track",
    detail: "Find women-to-women or men-to-men friends, send a request, then chat privately.",
    action: "Find friends",
    style: "people"
  },
  {
    id: "circles",
    icon: Users,
    eyebrow: "EVERYONE TOGETHER",
    title: "Community Lounge",
    detail: "Women and men share ideas, encouragement, and everyday wellness wins.",
    action: "Join the conversation",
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

export default function SimpleHomeView({ state, onNavigate, onOpenAuth }) {
  const user = state.user;
  const firstName = user?.name?.trim().split(/\s+/)[0] || "there";
  const trackLabel = user?.gender === "men" ? "Men's wellness" : "Women's wellness";
  const score = state.scoreState || {};

  return (
    <div className="simple-home">
      <section className="simple-home-hero">
        <div className="simple-home-copy">
          <span className="simple-home-overline"><Leaf size={15} /> MITRAWELL · WELLNESS COMMUNITY</span>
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
                <button type="button" className="btn btn-primary" onClick={() => onNavigate("messenger")}><MessageCircle size={16} /> Meet your people</button>
                <button type="button" className="btn btn-secondary" onClick={() => onNavigate("wellness")}><Wind size={16} /> Try a short yoga flow</button>
              </>
            ) : (
              <button type="button" className="btn btn-primary" onClick={onOpenAuth}><HeartHandshake size={17} /> Join the community</button>
            )}
          </div>
        </div>
        <div className="simple-home-orbit" aria-hidden="true">
          <div className="simple-orbit-ring simple-orbit-ring-one" />
          <div className="simple-orbit-ring simple-orbit-ring-two" />
          <div className="simple-orbit-center"><HeartHandshake size={42} strokeWidth={1.5} /></div>
          <span className="simple-orbit-chip simple-orbit-chip-one"><Users size={15} /> Together</span>
          <span className="simple-orbit-chip simple-orbit-chip-two"><Leaf size={15} /> At your pace</span>
        </div>
      </section>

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
          {HOME_ACTIONS.map(({ id, icon: Icon, eyebrow, title, detail, action, style }) => (
            <button key={id} type="button" className={`simple-action-card ${style}`} onClick={() => onNavigate(id)}>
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
