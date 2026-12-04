import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  Bot,
  Building2,
  CheckCircle2,
  Cpu,
  KeyRound,
  MailCheck,
  Mic,
  Send,
  ShieldAlert,
  Sparkles,
  Type,
  Volume2
} from "lucide-react";
import { apiRequest } from "../api";
import { speakText } from "../i18n";
import UserAvatar from "./UserAvatar";

const SAMPLE_PROMPTS = {
  en: [
    "Why does lemon help spinach absorb iron?",
    "How can men protect heart health & blood pressure after 25?",
    "What happens during ANC pregnancy checkups?",
    "How can men support partners during periods & pregnancy?",
    "Test Guardrail: Which medicine should I take for my fever?"
  ],
  hi: [
    "भोजन में आयरन बढ़ाने के लिए नींबू कैसे मदद करता है?",
    "पुरुष 25 की उम्र के बाद हृदय और ब्लड प्रेशर का ध्यान कैसे रखें?",
    "गर्भावस्था में ANC जांच क्यों जरूरी है?",
    "सीमा जांच: मुझे कौन सी दवाई खानी चाहिए?"
  ],
  mr: [
    "लोहयुक्त आहारासोबत लिंबू का घ्यावे?",
    "गरोदरपणात ANC तपासणी का महत्त्वाची आहे?",
    "मासिक पाळीत स्वच्छतेचे नियम काय आहेत?"
  ],
  ta: [
    "இரும்புச்சத்து அதிகரிக்க எலுமிச்சை எப்படி உதவுகிறது?",
    "கர்ப்ப காலத்தில் ANC பரிசோதனை ஏன் அவசியம்?",
    "மாதவிடாய் சுகாதார அடிப்படைகள் என்ன?"
  ],
  bn: [
    "আয়রন শোষণে লেবু কীভাবে সাহায্য করে?",
    "গর্ভাবস্থায় ANC পরীক্ষা কেন জরুরি?",
    "পিরিয়ডের সময় পরিচ্ছন্নতার সহজ নিয়ম কী?"
  ]
};

export default function AiExplainerView({
  language,
  userGender,
  userName = "You",
  aiStatus,
  initialPrompt = "",
  onClearInitialPrompt,
  onNavigateSupport,
  showToast
}) {
  const [input, setInput] = useState("");
  const [cloudKey, setCloudKey] = useState(() => sessionStorage.getItem("sakhi_cloud_ai_key") || "");
  const [selectedModel, setSelectedModel] = useState(aiStatus?.defaultModel || "gemini-2.5-flash");
  const [largeText, setLargeText] = useState(false);
  const [loading, setLoading] = useState(false);
  const chatEndRef = useRef(null);

  const isCloudReady = Boolean(aiStatus?.envConfigured || cloudKey.trim());

  const [messages, setMessages] = useState([
    {
      id: "welcome",
      role: "assistant",
      aiName: "Arogya AI",
      provider: isCloudReady ? "Arogya Cloud Intelligence" : "Arogya 5-Language Safe Engine",
      mode: "educational",
      title: "Hello, I am Arogya AI",
      answer:
        "I am your multilingual wellness companion across women's care, men's heart & vitality, nutrition, stress recovery, and family health. I explain concepts clearly in 5 Indian languages with strict clinical non-diagnostic safety guardrails.",
      nextSteps: ["Tap a suggested prompt below or ask your own question by voice or text."],
      disclaimer: "Educational guidance only — consult a verified clinician for personal medical care.",
      engine: isCloudReady ? "cloud-live" : "local-educational"
    }
  ]);

  const prompts = SAMPLE_PROMPTS[language] || SAMPLE_PROMPTS.en;

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, loading]);

  const sendMessage = useCallback(
    async (textToAsk) => {
      const clean = (textToAsk ?? input).trim();
      if (!clean || loading) return;

      setInput("");
      setMessages((prev) => [...prev, { id: `u-${Date.now()}`, role: "user", text: clean }]);
      setLoading(true);
      try {
        const resp = await apiRequest("/api/ai-explain", {
          method: "POST",
          body: JSON.stringify({
            question: clean,
            language,
            model: selectedModel,
            userGender: userGender || "",
            apiKey: sessionStorage.getItem("sakhi_cloud_ai_key") || ""
          })
        });
        setMessages((prev) => [...prev, { id: `a-${Date.now()}`, role: "assistant", ...resp }]);
      } catch (err) {
        showToast(err.message);
      } finally {
        setLoading(false);
      }
    },
    [input, loading, language, selectedModel, userGender, showToast]
  );

  useEffect(() => {
    if (initialPrompt && initialPrompt.trim()) {
      const q = initialPrompt.trim();
      if (onClearInitialPrompt) onClearInitialPrompt();
      sendMessage(q);
    }
  }, [initialPrompt, onClearInitialPrompt, sendMessage]);

  const handleVoiceInput = () => {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) {
      showToast("Voice input works in Chrome/Edge browsers. Please type your question.");
      return;
    }
    const rec = new SpeechRecognition();
    rec.lang = `${language}-IN`;
    rec.onresult = (evt) => {
      setInput(evt.results[0][0].transcript);
      showToast("Voice captured! Press Ask Arogya AI.");
    };
    rec.onerror = () => showToast("Could not capture audio. Please try typing.");
    rec.start();
    showToast("Listening... speak your question.");
  };

  return (
    <div className="grid-2 ai-view-layout" style={{ alignItems: "start", gridTemplateColumns: "1.45fr 0.85fr" }}>
      <div className="card">
        <div className="section-header">
          <div style={{ display: "flex", alignItems: "center", gap: "0.7rem" }}>
            <UserAvatar name="Arogya AI" isAi size={42} online />
            <div>
              <h2 className="interactive-title" style={{ margin: 0 }}>
                Arogya AI · Wellness Companion
              </h2>
              <div className="muted" style={{ fontSize: "0.82rem" }}>
                Multilingual Care Educator · Language: <strong>{language.toUpperCase()}</strong>
              </div>
            </div>
          </div>

          <div style={{ display: "flex", gap: "0.45rem", flexWrap: "wrap", alignItems: "center" }}>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() => setLargeText((v) => !v)}
              title="Toggle larger reading font"
            >
              <Type size={13} /> {largeText ? "Standard Font" : "Large Text"}
            </button>
            <span className={`badge ${isCloudReady ? "badge-sage" : "badge-indigo"}`}>
              {isCloudReady ? <CheckCircle2 size={13} /> : <Cpu size={13} />}
              {isCloudReady ? "Cloud Intelligence Active" : "5-Lang Safe Engine"}
            </span>
          </div>
        </div>

        <div className="chat-window ai-chat-window" style={largeText ? { fontSize: "1.06rem", lineHeight: 1.7 } : undefined}>
          {messages.map((msg) =>
            msg.role === "user" ? (
              <div key={msg.id} className="chat-msg-row mine">
                <UserAvatar name={userName} gender={userGender} size={32} online />
                <div className="chat-bubble user" style={largeText ? { fontSize: "1.04rem" } : undefined}>
                  {msg.text}
                </div>
              </div>
            ) : (
              <div key={msg.id} className="chat-msg-row">
                <UserAvatar name="Arogya AI" isAi size={32} online />
                <div
                  className={`chat-bubble assistant ai-answer-bubble ${
                    msg.mode === "emergency_referral"
                      ? "emergency"
                      : msg.mode === "boundary_redirect"
                      ? "boundary"
                      : ""
                  }`}
                  style={largeText ? { fontSize: "1.04rem" } : undefined}
                >
                <div className="post-meta" style={{ marginBottom: "0.35rem" }}>
                  <span
                    className={`badge ${
                      msg.mode === "emergency_referral"
                        ? "badge-danger"
                        : msg.mode === "boundary_redirect"
                        ? "badge-gold"
                        : msg.engine === "cloud-live"
                        ? "badge-plum"
                        : "badge-sage"
                    }`}
                  >
                    <Bot size={12} />
                    {msg.mode === "emergency_referral"
                      ? "Urgent Referral"
                      : msg.mode === "boundary_redirect"
                      ? "Safety Boundary"
                      : msg.engine === "cloud-live"
                      ? "Arogya Cloud AI"
                      : "Arogya Educational"}
                  </span>
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    style={{ padding: "0.22rem 0.6rem", fontSize: "0.76rem" }}
                    onClick={() => {
                      const ok = speakText(`${msg.title}. ${msg.answer}`, language);
                      showToast(ok ? "Reading response aloud..." : "Speech synthesis unsupported.");
                    }}
                  >
                    <Volume2 size={13} /> Listen
                  </button>
                </div>

                <h4 style={{ marginBottom: "0.3rem" }}>{msg.title}</h4>
                <p style={{ marginBottom: "0.5rem" }}>{msg.answer}</p>

                {msg.geminiNotice && (
                  <div className="badge badge-gold" style={{ marginBottom: "0.45rem", display: "inline-flex" }}>
                    {msg.geminiNotice}
                  </div>
                )}

                {msg.nextSteps?.length > 0 && (
                  <ul style={{ margin: "0.3rem 0 0.5rem 1.15rem", padding: 0, fontSize: "0.89rem" }}>
                    {msg.nextSteps.map((s) => (
                      <li key={s} style={{ marginBottom: "0.2rem" }}>
                        {s}
                      </li>
                    ))}
                  </ul>
                )}

                {(msg.recommendClinic || msg.recommendFacilitator) && (
                  <div style={{ display: "flex", flexWrap: "wrap", gap: "0.45rem", marginTop: "0.55rem" }}>
                    {msg.recommendFacilitator && (
                      <button type="button" className="btn btn-primary btn-sm" onClick={() => onNavigateSupport("qa")}>
                        <MailCheck size={14} /> Ask Facilitator Privately
                      </button>
                    )}
                    {msg.recommendClinic && (
                      <button type="button" className="btn btn-coral btn-sm" onClick={() => onNavigateSupport("clinics")}>
                        <Building2 size={14} /> Verified Clinics
                      </button>
                    )}
                  </div>
                )}

                <div className="ai-disclaimer">
                  <span>{msg.disclaimer}</span>
                  <span className="badge mono">{msg.provider || msg.engine}</span>
                </div>
                </div>
              </div>
            )
          )}

          {loading && (
            <div className="chat-bubble assistant ai-loading-bubble">
              <div className="typing-dots">
                <span />
                <span />
                <span />
              </div>
            </div>
          )}
          <div ref={chatEndRef} />
        </div>

        <div className="chip-row" style={{ marginTop: 0 }}>
          {prompts.map((p) => (
            <button key={p} type="button" className="chip" onClick={() => sendMessage(p)}>
              {p}
            </button>
          ))}
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            sendMessage();
          }}
          className="ai-message-form"
          style={{ display: "flex", gap: "0.5rem", alignItems: "center" }}
        >
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Ask Arogya AI in English, Hindi, Marathi, Tamil, or Bengali..."
          />
          <button type="button" className="btn btn-secondary" onClick={handleVoiceInput} title="Speak your question">
            <Mic size={16} />
          </button>
          <button type="submit" className="btn btn-primary" disabled={loading}>
            <Send size={15} />
            <span>Ask Arogya AI</span>
          </button>
        </form>
      </div>

      <div style={{ display: "grid", gap: "1rem" }}>
        <div className="card card-accent-top">
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: "0.5rem", marginBottom: "0.45rem" }}>
            <div style={{ display: "flex", alignItems: "center", gap: "0.45rem" }}>
              <KeyRound size={17} color="var(--plum)" />
              <h3 style={{ margin: 0 }}>Arogya Cloud AI Settings</h3>
            </div>
            <span className={`badge ${isCloudReady ? "badge-sage" : "badge-gold"}`}>
              {aiStatus?.envConfigured ? ".env Connected" : cloudKey.trim() ? "Tab Key Active" : "Offline Engine"}
            </span>
          </div>
          <p className="muted" style={{ fontSize: "0.85rem" }}>
            Works 100% offline with our curated 5-language clinical knowledge engine, or connects to Cloud LLM inference via backend <code>.env</code> or a session key:
          </p>

          <div className="form-group">
            <label htmlFor="ai-model-select">Inference Profile</label>
            <select
              id="ai-model-select"
              className="input"
              value={selectedModel}
              onChange={(e) => {
                setSelectedModel(e.target.value);
                showToast(`Updated Arogya AI profile`);
              }}
            >
              {(aiStatus?.supportedModels || ["gemini-2.5-flash", "gemini-2.0-flash"]).map((m, idx) => (
                <option key={m} value={m}>
                  {idx === 0 ? "Arogya Fast Clinical Model (Primary)" : "Arogya Standard Balanced Model"}
                </option>
              ))}
            </select>
          </div>

          <div className="form-group">
            <label htmlFor="cloud-api-input">Browser Session API Key (Optional)</label>
            <input
              id="cloud-api-input"
              type="password"
              value={cloudKey}
              onChange={(e) => setCloudKey(e.target.value)}
              placeholder="Paste Cloud AI API key (tab session only)"
            />
          </div>
          <button
            type="button"
            className="btn btn-primary btn-sm"
            onClick={() => {
              if (cloudKey.trim()) {
                sessionStorage.setItem("sakhi_cloud_ai_key", cloudKey.trim());
                showToast("Arogya Cloud API key saved for this session!");
              } else {
                sessionStorage.removeItem("sakhi_cloud_ai_key");
                showToast("Session key cleared; using built-in Arogya AI.");
              }
            }}
          >
            <Sparkles size={14} /> Save Session Key
          </button>
        </div>

        <div className="card card-accent-sage">
          <div style={{ display: "flex", alignItems: "center", gap: "0.45rem", marginBottom: "0.45rem" }}>
            <ShieldAlert size={18} color="var(--sage)" />
            <h3 style={{ margin: 0 }}>Clinical Safety Boundary</h3>
          </div>
          <ul style={{ margin: "0.4rem 0 0 1.1rem", padding: 0 }} className="muted">
            <li style={{ marginBottom: "0.45rem" }}>
              <strong>Non-Diagnostic Always:</strong> Deterministic guardrails block diagnoses and tablet prescriptions before any inference runs.
            </li>
            <li style={{ marginBottom: "0.45rem" }}>
              <strong>Urgent escalation:</strong> Red-flag symptoms (heavy bleeding, chest pain, blurred vision) trigger immediate <code>108</code> &amp; 24×7 clinic links.
            </li>
            <li>
              <strong>Human bridge:</strong> Routes personal questions to trained facilitators or verified clinics.
            </li>
          </ul>
        </div>
      </div>
    </div>
  );
}
