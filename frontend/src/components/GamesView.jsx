import React, { useMemo, useState } from "react";
import { ArrowLeft, ArrowRight, Award, Check, CheckCircle2, Heart, Lightbulb, RotateCcw, Sparkles, Users, Wind } from "lucide-react";
import { apiRequest } from "../api";

const ACTIVITIES = [
  { id: "quiz", icon: Lightbulb, title: "Quick knowledge", detail: "A short, clear health fact check.", time: "2 min", tone: "lavender" },
  { id: "match", icon: Sparkles, title: "Find the pairs", detail: "A calm memory game with wellness ideas.", time: "3 min", tone: "mint" },
  { id: "kindness", icon: Heart, title: "Choose kind words", detail: "Practice a supportive response.", time: "2 min", tone: "peach" }
];

const PAIRS = [
  ["A slow exhale", "A gentle breathing cue"],
  ["A glass of water", "A small everyday reset"],
  ["Ask before advising", "A respectful way to listen"],
  ["Take a comfortable stretch", "Move within your limits"],
  ["Write one small win", "A moment to reflect"],
  ["Reach out to a friend", "Connection when you want it"]
];

const KINDNESS_ROUNDS = [
  { situation: "A friend says, “Today has felt like a lot.”", options: ["That sounds heavy. Want me to listen?", "You should stop thinking about it."], best: 0, why: "Listening first gives your friend room to decide what would help." },
  { situation: "Someone shares a small win they are proud of.", options: ["That took effort. I’m glad you shared it.", "That is not a big deal."], best: 0, why: "Noticing the effort is a simple way to show care." },
  { situation: "A friend is quiet in the group today.", options: ["No pressure to talk. I’m here if you want.", "Tell us what is wrong right now."], best: 0, why: "A gentle invitation respects their choice and their privacy." }
];

function shuffledPairs() {
  const deck = PAIRS.flatMap(([left, right], index) => [
    { id: `${index}-a`, pair: index, text: left },
    { id: `${index}-b`, pair: index, text: right }
  ]);
  for (let index = deck.length - 1; index > 0; index -= 1) {
    const other = Math.floor(Math.random() * (index + 1));
    [deck[index], deck[other]] = [deck[other], deck[index]];
  }
  return deck;
}

function ActivityCard({ activity, onClick }) {
  const Icon = activity.icon;
  return <button type="button" className={`games-activity-card ${activity.tone}`} onClick={onClick}>
    <span className="games-activity-icon"><Icon size={20} /></span>
    <span className="games-activity-time">{activity.time}</span>
    <strong>{activity.title}</strong><small>{activity.detail}</small>
    <span className="games-card-link">Play activity <ArrowRight size={14} /></span>
  </button>;
}

export default function GamesView({ state, setState, showToast }) {
  const [active, setActive] = useState(null);
  const [quizIndex, setQuizIndex] = useState(0);
  const [quizScore, setQuizScore] = useState(0);
  const [quizAnswer, setQuizAnswer] = useState(null);
  const [quizDone, setQuizDone] = useState(false);
  const [cards, setCards] = useState(shuffledPairs);
  const [flipped, setFlipped] = useState([]);
  const [matched, setMatched] = useState([]);
  const [moves, setMoves] = useState(0);
  const [matchDone, setMatchDone] = useState(false);
  const [round, setRound] = useState(0);
  const [kindAnswer, setKindAnswer] = useState(null);
  const [kindDone, setKindDone] = useState(false);
  const [kindScore, setKindScore] = useState(0);

  const quiz = useMemo(() => {
    const questions = state.games?.mythQuiz || [];
    return questions.length ? questions.slice(0, 6) : [];
  }, [state.games?.mythQuiz]);
  const currentQuestion = quiz[quizIndex];
  const award = async (game, points, extra = {}) => {
    try {
      const data = await apiRequest("/api/games/score", { method: "POST", body: JSON.stringify({ game, pointsEarned: points, ...extra }) });
      setState((previous) => ({ ...previous, scoreState: data.scoreState }));
      showToast(`Nice work! +${points} wellness points`);
    } catch (error) { showToast(error.message || "Could not save your points."); }
  };

  const answerQuiz = (answer) => {
    if (quizAnswer !== null || !currentQuestion) return;
    setQuizAnswer(answer);
    if (answer === currentQuestion.isFact) setQuizScore((score) => score + 1);
  };
  const nextQuiz = () => {
    if (quizIndex + 1 >= quiz.length) {
      const finalScore = quizScore + (quizAnswer === currentQuestion.isFact ? 1 : 0);
      setQuizDone(true);
      award("myth", finalScore * 10, { score: finalScore });
      return;
    }
    setQuizIndex((index) => index + 1); setQuizAnswer(null);
  };
  const restartQuiz = () => { setQuizIndex(0); setQuizScore(0); setQuizAnswer(null); setQuizDone(false); };

  const flipCard = (card) => {
    if (flipped.length === 2 || flipped.includes(card.id) || matched.includes(card.pair)) return;
    const next = [...flipped, card.id]; setFlipped(next);
    if (next.length !== 2) return;
    setMoves((value) => value + 1);
    const first = cards.find((item) => item.id === next[0]);
    if (first.pair === card.pair) {
      const nextMatched = [...matched, card.pair]; setMatched(nextMatched); setFlipped([]);
      if (nextMatched.length === PAIRS.length) { setMatchDone(true); award("memory", 30, { moves: moves + 1 }); }
    } else {
      window.setTimeout(() => setFlipped([]), 850);
    }
  };
  const restartMatch = () => { setCards(shuffledPairs()); setFlipped([]); setMatched([]); setMoves(0); setMatchDone(false); };

  const chooseKind = (choice) => {
    if (kindAnswer !== null) return;
    setKindAnswer(choice);
    if (choice === KINDNESS_ROUNDS[round].best) setKindScore((value) => value + 1);
  };
  const nextKind = () => {
    const last = round === KINDNESS_ROUNDS.length - 1;
    if (last) {
      const finalScore = kindScore + (kindAnswer === KINDNESS_ROUNDS[round].best ? 1 : 0);
      setKindDone(true); award("kindness", 10 + finalScore * 5); return;
    }
    setRound((value) => value + 1); setKindAnswer(null);
  };
  const restartKindness = () => { setRound(0); setKindAnswer(null); setKindDone(false); setKindScore(0); };
  const closeActivity = () => setActive(null);

  return <main className="games-page">
    {active ? <>
      <button type="button" className="games-back" onClick={closeActivity}><ArrowLeft size={16} /> All activities</button>
      {active === "quiz" && <section className="games-play-panel" aria-live="polite">
        <div className="games-play-top"><span className="games-kicker"><Lightbulb size={15} /> QUICK KNOWLEDGE</span><span className="games-count">{quizDone ? "Complete" : `${quizIndex + 1} of ${quiz.length}`}</span></div>
        {quizDone ? <div className="games-result"><span className="games-result-icon"><Award size={28} /></span><h1>Good learning moment.</h1><p>You got <strong>{quizScore} of {quiz.length}</strong> right. The explanation is the useful part—take what helps and ask a health professional about personal care decisions.</p><button className="btn btn-primary" onClick={restartQuiz}><RotateCcw size={15} /> Play again</button></div>
          : currentQuestion ? <><div className="games-progress"><span style={{ width: `${((quizIndex + 1) / quiz.length) * 100}%` }} /></div><span className="games-category">{currentQuestion.category}</span><h1 className="games-question">{currentQuestion.statement}</h1><div className="games-answer-grid">{[true, false].map((value) => <button key={String(value)} type="button" disabled={quizAnswer !== null} className={`games-answer ${quizAnswer === value ? "chosen" : ""}`} onClick={() => answerQuiz(value)}>{value ? "Fact" : "Myth"}<span>{value ? "This is accurate" : "This is a common misconception"}</span></button>)}</div>{quizAnswer !== null && <div className={`games-explanation ${quizAnswer === currentQuestion.isFact ? "correct" : "try-again"}`}><strong>{quizAnswer === currentQuestion.isFact ? "You got it." : "Here is the helpful context."}</strong><p>{currentQuestion.explanation}</p><button type="button" className="btn btn-primary" onClick={nextQuiz}>{quizIndex === quiz.length - 1 ? "See my result" : "Next question"}<ArrowRight size={15} /></button></div>}</>
          : <div className="games-result"><h1>Quiz is unavailable</h1><p>Question data has not loaded yet. Try again when the server is connected.</p></div>}
      </section>}

      {active === "match" && <section className="games-play-panel games-match-panel">
        <div className="games-play-top"><span className="games-kicker"><Sparkles size={15} /> FIND THE PAIRS</span><span className="games-count">{matched.length} / {PAIRS.length} pairs · {moves} moves</span></div>
        <h1 className="games-question">Turn over two cards. Match the idea with its gentle reminder.</h1>
        <div className="games-memory-grid">{cards.map((card) => { const shown = flipped.includes(card.id) || matched.includes(card.pair); return <button type="button" key={card.id} className={`games-memory-card ${shown ? "revealed" : ""} ${matched.includes(card.pair) ? "matched" : ""}`} aria-label={shown ? card.text : "Hidden wellness card"} onClick={() => flipCard(card)} disabled={shown || matchDone}>{shown ? <><CheckCircle2 size={17} /><span>{card.text}</span></> : <Sparkles size={22} />}</button>; })}</div>
        {matchDone ? <div className="games-inline-result"><CheckCircle2 size={18} /><span>All pairs found in {moves} moves. Your points are saved.</span><button type="button" className="btn btn-secondary btn-sm" onClick={restartMatch}>Play again</button></div> : <p className="games-helper"><Wind size={14} /> Take your time. This one has no countdown.</p>}
      </section>}

      {active === "kindness" && <section className="games-play-panel" aria-live="polite">
        <div className="games-play-top"><span className="games-kicker"><Heart size={15} /> CHOOSE KIND WORDS</span><span className="games-count">{kindDone ? "Complete" : `${round + 1} of ${KINDNESS_ROUNDS.length}`}</span></div>
        {kindDone ? <div className="games-result"><span className="games-result-icon"><Heart size={27} /></span><h1>Small words can make space.</h1><p>You chose {kindScore} supportive responses. The activity is about listening and respect, not finding a perfect answer.</p><button type="button" className="btn btn-primary" onClick={restartKindness}><RotateCcw size={15} /> Try again</button></div>
          : <><div className="games-progress"><span style={{ width: `${((round + 1) / KINDNESS_ROUNDS.length) * 100}%` }} /></div><div className="games-scenario-icon"><Users size={23} /></div><h1 className="games-question">{KINDNESS_ROUNDS[round].situation}</h1><div className="games-kind-options">{KINDNESS_ROUNDS[round].options.map((option, index) => <button type="button" key={option} disabled={kindAnswer !== null} className={kindAnswer === index ? (index === KINDNESS_ROUNDS[round].best ? "good" : "gentle") : ""} onClick={() => chooseKind(index)}>{option}<ArrowRight size={15} /></button>)}</div>{kindAnswer !== null && <div className="games-explanation correct"><strong>A gentle thought</strong><p>{KINDNESS_ROUNDS[round].why}</p><button type="button" className="btn btn-primary" onClick={nextKind}>{round === KINDNESS_ROUNDS.length - 1 ? "Finish" : "Next situation"}<ArrowRight size={15} /></button></div>}</>}
      </section>}
    </> : <>
      <header className="games-welcome"><div><span className="games-kicker"><Sparkles size={15} /> SAKHICARE · SMALL, USEFUL ACTIVITIES</span><h1>A little play.<br /><span>A little more confidence.</span></h1><p>Short activities to learn, remember, and practice showing up for one another. No leaderboard, no pressure.</p></div><div className="games-welcome-art" aria-hidden="true"><div className="games-art-ring" /><div className="games-art-core"><Heart size={36} /></div><span className="games-art-star star-one">✦</span><span className="games-art-star star-two">✳</span></div></header>
      <section className="games-score-strip"><span className="games-score-icon"><Award size={18} /></span><span><strong>{state.scoreState?.sakhiPoints || 0} points</strong><small>Earned by finishing activities</small></span><span className="games-score-divider" /><span><strong>{state.scoreState?.badges?.length || 0} badges</strong><small>Your learning milestones</small></span></section>
      <section className="games-activity-section"><div className="games-section-heading"><div><span className="games-kicker">PICK ONE</span><h2>What sounds good?</h2></div><span>Each takes a few minutes</span></div><div className="games-activity-grid">{ACTIVITIES.map((activity) => <ActivityCard key={activity.id} activity={activity} onClick={() => setActive(activity.id)} />)}</div></section>
      <p className="games-footnote"><Wind size={14} /> Wellness learning only. These activities do not replace professional health advice.</p>
    </>}
  </main>;
}
