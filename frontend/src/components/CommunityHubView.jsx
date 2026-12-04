import React, { useEffect, useState } from "react";
import { HeartHandshake, MessageCircle, Users } from "lucide-react";
import CirclesView from "./CirclesView";
import MessengerView from "./MessengerView";

export default function CommunityHubView({ state, setState, onOpenAuth, showToast, initialView = "thoughts" }) {
  const [view, setView] = useState(initialView);

  useEffect(() => setView(initialView), [initialView]);

  return (
    <section className="community-hub">
      <header className="community-hub-header">
        <div>
          <span className="simple-home-overline"><HeartHandshake size={14} /> YOUR WELLNESS COMMUNITY</span>
          <h1>Good things grow together.</h1>
          <p>Share a thought with everyone, or connect privately with a friend on your track.</p>
        </div>
        <div className="community-hub-tabs" role="tablist" aria-label="Community spaces">
          <button type="button" role="tab" aria-selected={view === "thoughts"} className={view === "thoughts" ? "active" : ""} onClick={() => setView("thoughts")}><Users size={15} /> Shared thoughts</button>
          <button type="button" role="tab" aria-selected={view === "chats"} className={view === "chats" ? "active" : ""} onClick={() => setView("chats")}><MessageCircle size={15} /> Friends &amp; live chat</button>
        </div>
      </header>
      <div className="community-hub-content" role="tabpanel">
        {view === "thoughts"
          ? <CirclesView state={state} setState={setState} onOpenAuth={onOpenAuth} showToast={showToast} />
          : <MessengerView state={state} onOpenAuth={onOpenAuth} showToast={showToast} showDemo={false} />}
      </div>
    </section>
  );
}
