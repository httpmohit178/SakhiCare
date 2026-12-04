import React from "react";

const SKIN_TONES = ["#f5c9a6", "#e0ac80", "#c68652", "#8d5524", "#f8d8be"];

const BG_GRADIENTS = {
  women: [
    ["#fdf2f8", "#fbcfe8"],
    ["#fff1f2", "#fecdd3"],
    ["#fef3c7", "#fde68a"]
  ],
  men: [
    ["#eff6ff", "#bfdbfe"],
    ["#ecfeff", "#a5f3fc"],
    ["#f0fdf4", "#bbf7d0"]
  ],
  facilitator: [["#ecfdf5", "#a7f3d0"]],
  admin: [["#f5f3ff", "#ddd6fe"]],
  anonymous: [["#f1f5f9", "#cbd5e1"]],
  ai: [["#ccfbf1", "#99f6e4"]]
};

const SHIRT_COLORS = {
  women: ["#be123c", "#db2777", "#e11d48", "#9333ea"],
  men: ["#1d4ed8", "#0369a1", "#0f766e", "#4338ca"],
  facilitator: ["#059669"],
  admin: ["#4f46e5"],
  anonymous: ["#475569"]
};

function hashName(name = "") {
  let h = 0;
  for (let i = 0; i < name.length; i += 1) {
    h = (h * 31 + name.charCodeAt(i)) >>> 0;
  }
  return h;
}

function inferGender(name = "", gender = "") {
  if (gender === "men" || gender === "women") return gender;
  const lower = name.toLowerCase();
  if (/arjun|rohan|vikram|aarav|rahul|amit|karthik|\bm\b/.test(lower)) return "men";
  return "women";
}

export default function UserAvatar({
  name = "Member",
  gender = "",
  role = "member",
  size = 38,
  online = false,
  isAnonymous = false,
  isAi = false,
  ringClass = "",
  badgeText = ""
}) {
  const effectiveGender = inferGender(name, gender);
  const seed = hashName(name);
  const paletteKey = isAi
    ? "ai"
    : isAnonymous
    ? "anonymous"
    : role === "facilitator"
    ? "facilitator"
    : role === "admin"
    ? "admin"
    : effectiveGender;

  const bgList = BG_GRADIENTS[paletteKey] || BG_GRADIENTS.women;
  const [bg1, bg2] = bgList[seed % bgList.length];
  const shirtList = SHIRT_COLORS[paletteKey] || SHIRT_COLORS.women;
  const shirt = shirtList[seed % shirtList.length];
  const skin = SKIN_TONES[seed % SKIN_TONES.length];
  const hairColors = ["#1e1b2e", "#2d1f18", "#3b2316", "#18181b"];
  const hair = hairColors[seed % hairColors.length];
  const uid = `av-${seed}-${size}-${isAi ? "ai" : effectiveGender}`;

  const ringBorder = isAi
    ? "#0d9488"
    : isAnonymous
    ? "#64748b"
    : role === "facilitator"
    ? "#059669"
    : role === "admin"
    ? "#6366f1"
    : effectiveGender === "men"
    ? "#2563eb"
    : "#e11d48";

  return (
    <span
      className={`user-avatar-wrap ${ringClass}`}
      style={{
        width: `${size}px`,
        height: `${size}px`,
        borderColor: ringBorder
      }}
      title={`${name}${effectiveGender === "men" ? " (Man)" : " (Woman)"}`}
    >
      <svg viewBox="0 0 64 64" width={size} height={size} style={{ display: "block", borderRadius: "50%" }}>
        <defs>
          <linearGradient id={uid} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor={bg1} />
            <stop offset="100%" stopColor={bg2} />
          </linearGradient>
        </defs>
        <rect width="64" height="64" rx="32" fill={`url(#${uid})`} />

        {isAi ? (
          <>
            <circle cx="32" cy="32" r="17" fill="#0f766e" />
            <circle cx="26" cy="30" r="2.6" fill="#fff" />
            <circle cx="38" cy="30" r="2.6" fill="#fff" />
            <path d="M25 38 Q32 43 39 38" fill="none" stroke="#fff" strokeWidth="2.4" strokeLinecap="round" />
            <path d="M32 7 L34.5 13 L40 15.5 L34.5 18 L32 23.5 L29.5 18 L24 15.5 L29.5 13 Z" fill="#f59e0b" />
          </>
        ) : isAnonymous ? (
          <>
            <path d="M16 58 C16 44 48 44 48 58" fill="#475569" />
            <circle cx="32" cy="27" r="11" fill="#64748b" />
            <rect x="21" y="22" width="22" height="7" rx="3.5" fill="#0f172a" />
            <circle cx="27" cy="25.5" r="1.4" fill="#38bdf8" />
            <circle cx="37" cy="25.5" r="1.4" fill="#38bdf8" />
          </>
        ) : (
          <>
            {/* Back hair for women */}
            {effectiveGender === "women" && (
              <path d="M16 32 C15 16 23 11 32 11 C41 11 49 16 48 32 L49 48 C42 46 22 46 15 48 Z" fill={hair} />
            )}

            {/* Shoulders / Shirt */}
            <path d="M12 64 C13 47 22 44 32 44 C42 44 51 47 52 64 Z" fill={shirt} />
            <path d="M27 42 L37 42 L35 48 L29 48 Z" fill={skin} opacity="0.92" />

            {/* Stethoscope / Collar badge for Facilitator or Admin */}
            {(role === "facilitator" || role === "admin") && (
              <path d="M22 46 Q32 56 42 46" fill="none" stroke="#ffffff" strokeWidth="2.4" strokeLinecap="round" />
            )}

            {/* Face */}
            <circle cx="32" cy="28" r="12.5" fill={skin} />

            {/* Front Hair */}
            {effectiveGender === "women" ? (
              <>
                <path d="M19 27 C19 16 26 12 32 12 C39 12 45 16 45 27 C42 21 37 19 32 19 C26 19 22 21 19 27 Z" fill={hair} />
                {seed % 2 === 0 && <circle cx="32" cy="23.2" r="1.2" fill="#be123c" />}
              </>
            ) : (
              <path d="M19.5 25 C19 15 26 11 33 11 C40 11 45 16 44.5 24 C40 19 34 18 28 19 C24 20 21 22 19.5 25 Z" fill={hair} />
            )}

            {/* Eyes & Smile */}
            <circle cx="27.2" cy="28.2" r="1.5" fill="#1e293b" />
            <circle cx="36.8" cy="28.2" r="1.5" fill="#1e293b" />
            <path d="M27.5 33.5 Q32 36.8 36.5 33.5" fill="none" stroke="#7c2d12" strokeWidth="1.9" strokeLinecap="round" />

            {/* Light beard trim on some men portraits */}
            {effectiveGender === "men" && seed % 2 === 1 && (
              <path d="M23.5 33.5 Q32 41.5 40.5 33.5" fill="none" stroke={hair} strokeWidth="2" strokeLinecap="round" opacity="0.55" />
            )}
          </>
        )}
      </svg>

      {online && <span className="online-dot" />}
      {badgeText && <span className="avatar-rank-pill">{badgeText}</span>}
    </span>
  );
}

export function AvatarGroup({ users = [], size = 32 }) {
  return (
    <div className="avatar-stack">
      {users.map((u, idx) => (
        <div key={u.name || idx} className="avatar-stack-item">
          <UserAvatar name={u.name} gender={u.gender} role={u.role} size={size} online={u.online} />
        </div>
      ))}
    </div>
  );
}
