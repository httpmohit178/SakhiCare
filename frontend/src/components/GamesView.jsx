import React, { useEffect, useMemo, useState } from "react";
import { Award, Disc3, Gamepad2, Grid2X2, Utensils, Zap } from "lucide-react";
import { apiRequest } from "../api";

const THALI_TARGETS = {
  everyday: { label: "Everyday Energy", iron: 10, calcium: 8, protein: 8, vitC: 6 },
  teen: { label: "Growing Teen", iron: 12, calcium: 11, protein: 9, vitC: 7 },
  pregnant: { label: "Pregnant Mother", iron: 14, calcium: 12, protein: 11, vitC: 8 },
  mens: { label: "Men's Heart & Vitality", iron: 9, calcium: 9, protein: 13, vitC: 6 }
};

function buildShuffledDeck(pairs) {
  const deck = [];
  pairs.forEach((p) => {
    deck.push({ uid: `${p.id}-L`, pairId: p.id, label: p.left });
    deck.push({ uid: `${p.id}-R`, pairId: p.id, label: p.right });
  });
  for (let i = deck.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }
  return deck;
}

export default function GamesView({ state, setState, showToast }) {
  const { games, scoreState } = state;
  const [activeGame, setActiveGame] = useState("myth");

  // Myth Quiz state
  const mythDeck = games.mythQuiz || [];
  const [mythIndex, setMythIndex] = useState(0);
  const [mythScore, setMythScore] = useState(0);
  const [mythFeedback, setMythFeedback] = useState(null);
  const [mythFinished, setMythFinished] = useState(false);

  // Thali Builder state
  const [thaliProfile, setThaliProfile] = useState(state.user?.gender === "men" ? "mens" : "pregnant");
  const [selectedFoodIds, setSelectedFoodIds] = useState([]);

  useEffect(() => {
    if (state.user?.gender === "men") setThaliProfile("mens");
    else if (state.user?.gender === "women") setThaliProfile("pregnant");
  }, [state.user?.gender]);

  // Memory Match state
  const [memoryDeck, setMemoryDeck] = useState(() => buildShuffledDeck(games.memoryPairs || []));
  const [flipped, setFlipped] = useState([]);
  const [matchedIds, setMatchedIds] = useState([]);
  const [moves, setMoves] = useState(0);
  const [locked, setLocked] = useState(false);

  // Spin & Learn Wheel state
  const spinSegments = games.spinChallenges || [];
  const [wheelAngle, setWheelAngle] = useState(0);
  const [spinning, setSpinning] = useState(false);
  const [spunChallenge, setSpunChallenge] = useState(null);
  const [spinAnswerIdx, setSpinAnswerIdx] = useState(null);

  const handleSpinWheel = () => {
    if (spinning || spinSegments.length === 0) return;
    const chosenIdx = Math.floor(Math.random() * spinSegments.length);
    const sliceDeg = 360 / spinSegments.length;
    const targetRot = wheelAngle + 1080 + (360 - (chosenIdx * sliceDeg + sliceDeg / 2));
    setSpinning(true);
    setSpunChallenge(null);
    setSpinAnswerIdx(null);
    setWheelAngle(targetRot);
    setTimeout(() => {
      setSpinning(false);
      setSpunChallenge(spinSegments[chosenIdx]);
    }, 2250);
  };

  const saveScore = async (payload, toastMsg) => {
    try {
      const data = await apiRequest("/api/games/score", {
        method: "POST",
        body: JSON.stringify(payload)
      });
      setState((prev) => ({ ...prev, scoreState: data.scoreState }));
      if (toastMsg) showToast(toastMsg);
    } catch (err) {
      showToast(err.message);
    }
  };

  // Thali math
  const target = THALI_TARGETS[thaliProfile];
  const foods = games.thaliFoods || [];
  const totals = useMemo(() => {
    const picked = foods.filter((f) => selectedFoodIds.includes(f.id));
    return picked.reduce(
      (acc, f) => ({
        iron: acc.iron + f.iron,
        calcium: acc.calcium + f.calcium,
        protein: acc.protein + f.protein,
        vitC: acc.vitC + f.vitC
      }),
      { iron: 0, calcium: 0, protein: 0, vitC: 0 }
    );
  }, [foods, selectedFoodIds]);

  const hasTeaPenalty = selectedFoodIds.includes("f-tea");
  const thaliBalanced =
    !hasTeaPenalty &&
    totals.iron >= target.iron &&
    totals.calcium >= target.calcium &&
    totals.protein >= target.protein &&
    totals.vitC >= target.vitC;

  const pct = (val, goal) => Math.max(0, Math.min(100, Math.round((val / goal) * 100)));

  const currentCard = mythDeck[mythIndex];

  const handleFlip = (idx) => {
    if (locked) return;
    const card = memoryDeck[idx];
    if (matchedIds.includes(card.pairId) || flipped.includes(idx)) return;

    const nextFlipped = [...flipped, idx];
    setFlipped(nextFlipped);

    if (nextFlipped.length === 2) {
      const nextMoves = moves + 1;
      setMoves(nextMoves);
      const first = memoryDeck[nextFlipped[0]];
      const second = memoryDeck[nextFlipped[1]];
      if (first.pairId === second.pairId) {
        const nextMatched = [...matchedIds, first.pairId];
        setMatchedIds(nextMatched);
        setFlipped([]);
        if (nextMatched.length === (games.memoryPairs || []).length) {
          saveScore(
            { game: "memory", moves: nextMoves, pointsEarned: 30 },
            `All pairs matched in ${nextMoves} moves! +30 pts`
          );
        }
      } else {
        setLocked(true);
        setTimeout(() => {
          setFlipped([]);
          setLocked(false);
        }, 700);
      }
    }
  };

  return (
    <div className="game-arcade">
      <div className="section-header">
        <div>
          <h2 style={{ display: "flex", alignItems: "center", gap: "0.45rem" }}>
            <Gamepad2 size={21} color="var(--plum)" /> Play &amp; Learn — Interactive Health Arcade
          </h2>
          <p className="muted">Bust myths, build balanced family thalis, and unlock Wellness Badges.</p>
        </div>
        <div style={{ display: "flex", flexWrap: "wrap", gap: "0.4rem" }}>
          {scoreState.badges.map((b) => (
            <span key={b} className="badge badge-gold">
              <Award size={12} /> {b}
            </span>
          ))}
        </div>
      </div>

      <div className="subtab-bar">
        <button type="button" className={`subtab ${activeGame === "myth" ? "active" : ""}`} onClick={() => setActiveGame("myth")}>
          <Zap size={14} /> Myth vs. Fact Quiz
        </button>
        <button type="button" className={`subtab ${activeGame === "thali" ? "active" : ""}`} onClick={() => setActiveGame("thali")}>
          <Utensils size={14} /> Nutrition Thali Builder
        </button>
        <button type="button" className={`subtab ${activeGame === "memory" ? "active" : ""}`} onClick={() => setActiveGame("memory")}>
          <Grid2X2 size={14} /> Wellness Memory Match
        </button>
        <button type="button" className={`subtab ${activeGame === "spin" ? "active" : ""}`} onClick={() => setActiveGame("spin")}>
          <Disc3 size={14} /> Daily Spin &amp; Learn
        </button>
      </div>

      {activeGame === "myth" &&
        (mythFinished ? (
          <div className="card game-complete" style={{ textAlign: "center", padding: "2rem" }}>
            <div className="game-trophy" aria-hidden="true">🏆</div>
            <h3>Challenge Complete!</h3>
            <p style={{ fontSize: "1.1rem" }}>
              You scored <strong>{mythScore} / {mythDeck.length}</strong>
            </p>
            <p className="muted">
              Best score: {scoreState.mythBestScore || mythScore} / {mythDeck.length}
            </p>
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => {
                setMythIndex(0);
                setMythScore(0);
                setMythFeedback(null);
                setMythFinished(false);
              }}
            >
              Play Again
            </button>
          </div>
        ) : (
          currentCard && (
            <div className="card">
              <div className="post-meta">
                <span className="badge badge-plum">{currentCard.category}</span>
                <span className="badge badge-gold">
                  Card {mythIndex + 1} of {mythDeck.length} · Score: {mythScore}
                </span>
              </div>
              <h3 style={{ fontSize: "1.2rem", margin: "0.75rem 0 1rem" }}>"{currentCard.statement}"</h3>

              {!mythFeedback ? (
                <div style={{ display: "flex", gap: "0.75rem", flexWrap: "wrap" }}>
                  <button
                    type="button"
                    className="btn btn-sage"
                    onClick={() => {
                      const correct = currentCard.isFact === true;
                      if (correct) setMythScore((s) => s + 1);
                      setMythFeedback({ correct });
                    }}
                  >
                    ✅ FACT (True)
                  </button>
                  <button
                    type="button"
                    className="btn btn-coral"
                    onClick={() => {
                      const correct = currentCard.isFact === false;
                      if (correct) setMythScore((s) => s + 1);
                      setMythFeedback({ correct });
                    }}
                  >
                    🚫 MYTH (False)
                  </button>
                </div>
              ) : (
                <div
                  className={`card-soft game-feedback ${mythFeedback.correct ? "correct" : "try-again"}`}
                  style={{
                    borderColor: mythFeedback.correct ? "var(--sage)" : "var(--coral)",
                    background: mythFeedback.correct ? "var(--sage-soft)" : "var(--coral-soft)"
                  }}
                >
                  <strong>{mythFeedback.correct ? "🎉 Correct!" : "💡 Good Try!"}</strong>
                  <p style={{ margin: "0.4rem 0 0.75rem" }}>{currentCard.explanation}</p>
                  <button
                    type="button"
                    className="btn btn-primary btn-sm"
                    onClick={() => {
                      setMythFeedback(null);
                      if (mythIndex + 1 < mythDeck.length) {
                        setMythIndex((i) => i + 1);
                      } else {
                        setMythFinished(true);
                        const earned = mythScore * 10;
                        saveScore(
                          { game: "myth", score: mythScore, pointsEarned: earned },
                          `Earned +${earned} Sakhi Points!`
                        );
                      }
                    }}
                  >
                    {mythIndex + 1 < mythDeck.length ? "Next Card →" : "Finish & Save Points"}
                  </button>
                </div>
              )}
            </div>
          )
        ))}

      {activeGame === "thali" && (
        <div className="grid-2" style={{ alignItems: "start" }}>
          <div className="card">
            <div className="banner-img-wrap" style={{ marginBottom: "0.9rem", aspectRatio: "16 / 8" }}>
              <img src="/images/healthy-thali.jpg" alt="Balanced healthy Indian Thali plate" />
            </div>
            <div className="section-header">
              <h3>🍽️ Build a Balanced Family Thali</h3>
              <select
                className="input"
                style={{ width: "auto" }}
                value={thaliProfile}
                onChange={(e) => setThaliProfile(e.target.value)}
              >
                <option value="pregnant">Pregnant Mother</option>
                <option value="mens">Men's Heart &amp; Vitality</option>
                <option value="teen">Growing Teen</option>
                <option value="everyday">Everyday Energy</option>
              </select>
            </div>
            <p className="muted">
              Tap everyday foods to add up to 5 items to your plate and meet all nutrient goals for <strong>{target.label}</strong>.
            </p>
            <div className="food-grid">
              {foods.map((f) => {
                const isSel = selectedFoodIds.includes(f.id);
                const isWarn = f.iron < 0;
                return (
                  <button
                    key={f.id}
                    type="button"
                    className={`food-tile ${isSel ? "selected" : ""} ${isWarn ? "warning" : ""}`}
                    onClick={() => {
                      if (isSel) {
                        setSelectedFoodIds((ids) => ids.filter((x) => x !== f.id));
                      } else if (selectedFoodIds.length >= 5) {
                        showToast("Maximum 5 items on a plate—tap an item to swap it out!");
                      } else {
                        setSelectedFoodIds((ids) => [...ids, f.id]);
                      }
                    }}
                  >
                    <div style={{ fontSize: "1.35rem" }}>{f.icon}</div>
                    <strong>{f.name}</strong>
                    <div className="muted" style={{ fontSize: "0.8rem" }}>
                      {f.note}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="card">
            <h3>📊 Plate Nutrition Meter ({selectedFoodIds.length}/5 items)</h3>

            {hasTeaPenalty && (
              <div className="card-soft" style={{ background: "var(--danger-soft)", borderColor: "#fecdca", marginBottom: "0.8rem" }}>
                <strong style={{ color: "var(--danger)" }}>⚠️ Iron Blocker Alert!</strong>
                <div style={{ fontSize: "0.86rem" }}>
                  Drinking strong tea right with meals reduces iron absorption. Swap tea for lemon/amla or have tea 1 hour later!
                </div>
              </div>
            )}

            <div>
              <div style={{ display: "flex", justifyContent: "space-between", fontSize: "0.88rem" }}>
                <span>🥬 Iron</span>
                <strong>
                  {totals.iron} / {target.iron}
                </strong>
              </div>
              <div className="progress-bar-wrap">
                <div className="progress-bar-fill iron" style={{ width: `${pct(totals.iron, target.iron)}%` }} />
              </div>

              <div style={{ display: "flex", justifyContent: "space-between", fontSize: "0.88rem" }}>
                <span>🦴 Calcium</span>
                <strong>
                  {totals.calcium} / {target.calcium}
                </strong>
              </div>
              <div className="progress-bar-wrap">
                <div className="progress-bar-fill" style={{ width: `${pct(totals.calcium, target.calcium)}%` }} />
              </div>

              <div style={{ display: "flex", justifyContent: "space-between", fontSize: "0.88rem" }}>
                <span>🫘 Protein</span>
                <strong>
                  {totals.protein} / {target.protein}
                </strong>
              </div>
              <div className="progress-bar-wrap">
                <div className="progress-bar-fill" style={{ width: `${pct(totals.protein, target.protein)}%` }} />
              </div>

              <div style={{ display: "flex", justifyContent: "space-between", fontSize: "0.88rem" }}>
                <span>🍋 Vitamin C (Iron Booster)</span>
                <strong>
                  {totals.vitC} / {target.vitC}
                </strong>
              </div>
              <div className="progress-bar-wrap">
                <div className="progress-bar-fill" style={{ width: `${pct(totals.vitC, target.vitC)}%` }} />
              </div>
            </div>

            <div style={{ display: "flex", gap: "0.55rem", flexWrap: "wrap", marginTop: "0.85rem" }}>
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => {
                  if (hasTeaPenalty) {
                    showToast("Remove milk tea with meals so iron absorbs properly!");
                    return;
                  }
                  if (!thaliBalanced) {
                    showToast("Almost there! Reach 100% on Iron, Calcium, Protein & Vitamin C.");
                    return;
                  }
                  saveScore({ game: "thali", pointsEarned: 35 }, "Balanced Sakhi Thali served! +35 pts & Iron Champion badge!");
                }}
              >
                {thaliBalanced ? "🎉 Serve Balanced Thali (+35 pts)" : "Check My Thali"}
              </button>
              <button type="button" className="btn btn-secondary" onClick={() => setSelectedFoodIds([])}>
                Clear Plate
              </button>
            </div>
          </div>
        </div>
      )}

      {activeGame === "memory" && (
        <div className="card">
          <div className="section-header">
            <div>
              <h3>🃏 Wellness Habit Memory Match</h3>
              <p className="muted">
                Flip two cards to match each healthy habit with why it helps! Moves: <strong>{moves}</strong>
              </p>
            </div>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() => {
                setMemoryDeck(buildShuffledDeck(games.memoryPairs || []));
                setFlipped([]);
                setMatchedIds([]);
                setMoves(0);
                setLocked(false);
              }}
            >
              Shuffle New Game
            </button>
          </div>

          {matchedIds.length === (games.memoryPairs || []).length && (
              <div className="card-soft game-complete" style={{ background: "var(--sage-soft)", borderColor: "var(--sage)", marginBottom: "1rem", textAlign: "center" }}>
              <strong>🌟 Wonderful! Matched all pairs in {moves} moves!</strong>
            </div>
          )}

          <div className="memory-grid">
            {memoryDeck.map((card, idx) => {
              const isMatched = matchedIds.includes(card.pairId);
              const isFlipped = isMatched || flipped.includes(idx);
              return (
                <button
                  key={card.uid}
                  type="button"
                  className={`memory-card ${isMatched ? "matched" : isFlipped ? "flipped" : ""}`}
                  onClick={() => handleFlip(idx)}
                >
                  <span>{isFlipped ? card.label : "🌸 Sakhi"}</span>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {activeGame === "spin" && (
        <div className="grid-2" style={{ alignItems: "center" }}>
          <div className="card" style={{ textAlign: "center" }}>
            <h3>🎡 Sakhi Daily Spin &amp; Learn</h3>
            <p className="muted">Spin the wheel for a quick real-life wellness challenge and unlock the Wellness Explorer badge!</p>

            <div className="wheel-wrap">
              <div className="wheel-pointer">🔻</div>
              <svg
                viewBox="0 0 200 200"
                className={`wheel-svg ${spinning ? "spinning" : ""}`}
                style={{ transform: `rotate(${wheelAngle}deg)` }}
              >
                {spinSegments.map((seg, idx) => {
                  const n = spinSegments.length || 6;
                  const a1 = ((idx * 360) / n - 90) * (Math.PI / 180);
                  const a2 = (((idx + 1) * 360) / n - 90) * (Math.PI / 180);
                  const x1 = 100 + 92 * Math.cos(a1);
                  const y1 = 100 + 92 * Math.sin(a1);
                  const x2 = 100 + 92 * Math.cos(a2);
                  const y2 = 100 + 92 * Math.sin(a2);
                  const mid = (a1 + a2) / 2;
                  const tx = 100 + 58 * Math.cos(mid);
                  const ty = 100 + 58 * Math.sin(mid);
                  return (
                    <g key={seg.id}>
                      <path
                        d={`M 100 100 L ${x1} ${y1} A 92 92 0 0 1 ${x2} ${y2} Z`}
                        fill={seg.color}
                        stroke="#ffffff"
                        strokeWidth="2"
                      />
                      <text
                        x={tx}
                        y={ty}
                        fill="#ffffff"
                        fontSize="8.5"
                        fontWeight="700"
                        textAnchor="middle"
                        dominantBaseline="middle"
                      >
                        {seg.label}
                      </text>
                    </g>
                  );
                })}
                <circle cx="100" cy="100" r="18" fill="#ffffff" stroke="#6b214f" strokeWidth="3" />
              </svg>
            </div>

            <button type="button" className="btn btn-primary" disabled={spinning} onClick={handleSpinWheel}>
              {spinning ? "Spinning..." : "🎯 Spin the Wheel!"}
            </button>
          </div>

          <div className="card">
            {!spunChallenge ? (
              <div className="muted" style={{ padding: "1.5rem 0", textAlign: "center" }}>
                Spin the wheel on the left to draw your health challenge!
              </div>
            ) : (
              <div>
                <span className="badge badge-plum">{spunChallenge.label}</span>
                <h3 style={{ marginTop: "0.55rem" }}>{spunChallenge.question}</h3>
                <div style={{ display: "grid", gap: "0.6rem", marginTop: "0.85rem" }}>
                  {spunChallenge.options.map((opt, idx) => (
                    <button
                      key={opt}
                      type="button"
                      disabled={spinAnswerIdx !== null}
                      className={`btn ${
                        spinAnswerIdx === null
                          ? "btn-secondary"
                          : idx === spunChallenge.correctIndex
                          ? "btn-sage"
                          : spinAnswerIdx === idx
                          ? "btn-coral"
                          : "btn-secondary"
                      }`}
                      style={{ justifyContent: "flex-start", textAlign: "left" }}
                      onClick={() => {
                        setSpinAnswerIdx(idx);
                        if (idx === spunChallenge.correctIndex) {
                          saveScore(
                            { game: "spin", pointsEarned: 25 },
                            "Right answer! +25 pts & Wellness Explorer badge!"
                          );
                        } else {
                          showToast("Check the tip below to learn the right answer!");
                        }
                      }}
                    >
                      {opt}
                    </button>
                  ))}
                </div>
                {spinAnswerIdx !== null && (
                  <div className={`card-soft game-feedback ${spinAnswerIdx === spunChallenge.correctIndex ? "correct" : "try-again"}`} style={{ marginTop: "0.9rem" }}>
                    <strong>💡 Why this matters:</strong> {spunChallenge.tip}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
