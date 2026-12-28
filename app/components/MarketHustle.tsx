"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { AlertTriangle, Check, Clock3, Coins, Eye, Hand, Heart, Sparkles, Trophy, X } from "lucide-react";
import { grant, dayKey, type Award } from "@/game/meta";
import { useMeta } from "./Meta";
import { MARKET_DAILY_REWARD_KEY, MARKET_ROUNDS, MARKET_STARTING_LIVES, marketBestScore, marketDailyReward, marketRoundPoints } from "@/game/market-hustle";

type Mode = "quick" | "watch" | "mayhem";
type Phase = "intro" | "playing" | "result";
type Challenge = {
  id: number;
  prompt: string;
  kicker: string;
  options: string[];
  correct: number;
  timeMs: number;
  explanation: string;
};
const MODE_INFO: Record<Mode, { name: string; subtitle: string; icon: typeof Hand; detail: string }> = {
  quick: { name: "Quick Fingers", subtitle: "Fast reactions", icon: Hand, detail: "Spot the sneaky hand before it reaches the wallet." },
  watch: { name: "Don't Get Caught", subtitle: "Eyes on the crowd", icon: Eye, detail: "Ignore the noise and identify the suspicious distraction." },
  mayhem: { name: "Market Mayhem", subtitle: "Anything can happen", icon: AlertTriangle, detail: "Handle six ridiculous market surprises without losing your wallet." },
};
const shuffle = <T,>(items: T[]) => [...items].sort(() => Math.random() - 0.5);

function makeChallenge(mode: Mode, id: number): Challenge {
  if (mode === "quick") {
    const options = shuffle(["Banana seller 🍌", "Auntie with the basket 🧺", "Sneaky hand ✋"]);
    const correct = options.indexOf("Sneaky hand ✋");
    return {
      id, kicker: "QUICK REACTION", prompt: "A hand is reaching for your wallet. Spot it!",
      options, correct, timeMs: 1650,
      explanation: "Eyes up! Keep your belongings secure in a crowded place.",
    };
  }
  if (mode === "watch") {
    const options = shuffle(["The loud bargain hunter 🗣️", "The person tracking your bag 👀", "The dancing tomato seller 🍅"]);
    const correct = options.indexOf("The person tracking your bag 👀");
    return {
      id, kicker: "WATCH THE CROWD", prompt: "Who is paying suspicious attention to your bag?",
      options, correct, timeMs: 2600,
      explanation: "You noticed the suspicious behaviour without getting distracted.",
    };
  }
  const events = [
    { prompt: "A sudden crowd surge! What do you do?", options: ["Hold your bag close", "Start recording", "Walk away distracted"], correct: 0, explanation: "Secure your belongings first." },
    { prompt: "A stranger bumps into you and your wallet slips.", options: ["Chase the noise", "Check your belongings", "Keep scrolling"], correct: 1, explanation: "Pause and check that you still have your belongings." },
    { prompt: "A market seller shouts that someone dropped a purse.", options: ["Ignore everyone", "Secure your bag and alert the seller", "Leave your bag behind"], correct: 1, explanation: "Stay aware and alert someone nearby." },
    { prompt: "Your friend calls while the market gets busy.", options: ["Put your phone away and stay aware", "Close your eyes to answer", "Leave your bag open"], correct: 0, explanation: "Avoid distractions when the crowd gets busy." },
    { prompt: "A playful goat grabs the edge of your shopping bag!", options: ["Protect your bag", "Offer it your phone", "Run without checking"], correct: 0, explanation: "Even the goat is part of market mayhem. Keep hold of your things." },
    { prompt: "You notice someone else's wallet on the ground.", options: ["Keep it", "Hand it to the nearest vendor", "Hide it"], correct: 1, explanation: "Do the right thing: hand lost property to a trusted nearby person." },
  ];
  const event = events[id % events.length];
  const indexed = event.options.map((label, index) => ({ label, index }));
  const mixed = shuffle(indexed);
  return {
    id, kicker: "MARKET MAYHEM", prompt: event.prompt,
    options: mixed.map((item) => item.label),
    correct: mixed.findIndex((item) => item.index === event.correct),
    timeMs: 3300, explanation: event.explanation,
  };
}

const STORE_KEY = "japa.market-hustle.v1";

export function MarketHustleButton() {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button type="button" onClick={() => setOpen(true)}
        className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-orange-300/40 bg-orange-300/10 px-3 py-1.5 text-xs font-semibold text-orange-100 transition hover:-translate-y-0.5 hover:border-orange-300 active:scale-95">
        <Sparkles className="h-3.5 w-3.5" /> Market Hustle
      </button>
      {open ? createPortal(<MarketHustle onClose={() => setOpen(false)} />, document.body) : null}
    </>
  );
}

function MarketHustle({ onClose }: { onClose: () => void }) {
  const { meta, update } = useMeta();
  const [mode, setMode] = useState<Mode>("quick");
  const [phase, setPhase] = useState<Phase>("intro");
  const [round, setRound] = useState(0);
  const [score, setScore] = useState(0);
  const [lives, setLives] = useState(3);
  const [combo, setCombo] = useState(0);
  const [best, setBest] = useState(0);
  const [remainingMs, setRemainingMs] = useState(0);
  const [locked, setLocked] = useState(false);
  const [feedback, setFeedback] = useState<{ good: boolean; text: string } | null>(null);
  const [reward, setReward] = useState(0);
  const resolved = useRef(false);
  const nextTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const resolveRef = useRef<(choice: number) => void>(() => undefined);
  const [current, setCurrent] = useState<Challenge>(() => makeChallenge("quick", 0));

  useEffect(() => {
    const restore = window.setTimeout(() => {
      try {
        const saved = JSON.parse(window.localStorage.getItem(STORE_KEY) ?? "null");
        if (saved && Number.isFinite(saved.best) && saved.best >= 0) setBest(saved.best);
      } catch { /* local score is optional */ }
    }, 0);
    const onKey = (event: KeyboardEvent) => { if (event.key === "Escape") onClose(); };
    window.addEventListener("keydown", onKey);
    return () => {
      window.clearTimeout(restore);
      window.removeEventListener("keydown", onKey);
      if (nextTimer.current) window.clearTimeout(nextTimer.current);
    };
  }, [onClose]);

  const finishRound = useCallback((choice: number) => {
    if (resolved.current || phase !== "playing") return;
    resolved.current = true;
    setLocked(true);
    const good = choice === current.correct;
    const gained = marketRoundPoints(good, remainingMs, current.timeMs, combo);
    const nextScore = score + gained;
    const nextLives = good ? lives : lives - 1;
    setScore(nextScore);
    setLives(nextLives);
    setCombo(good ? combo + 1 : 0);
    setFeedback({
      good,
      text: good ? (mode === "mayhem" ? current.explanation : "Nice catch! You kept your belongings safe.") : "Too slow! The market is full of distractions.",
    });
    nextTimer.current = window.setTimeout(() => {
      if (round + 1 >= MARKET_ROUNDS || nextLives <= 0) {
        setPhase("result");
        setBest((previous) => {
          const updated = marketBestScore(previous, nextScore);
          try { window.localStorage.setItem(STORE_KEY, JSON.stringify({ best: updated })); } catch { /* optional */ }
          return updated;
        });
        const day = dayKey(new Date());
        const key = MARKET_DAILY_REWARD_KEY(day);
        if (!meta.awarded.includes(key)) {
          const points = marketDailyReward(nextScore, nextLives);
          const award: Award = {
            key, total: points,
            lines: [{ label: nextScore >= 400 && nextLives > 0 ? "Market Guardian: strong run" : "Market Hustle: first try today", jp: points }],
          };
          update((value) => grant(value, award));
          setReward(points);
        } else {
          setReward(0);
        }
      } else {
        const next = makeChallenge(mode, round + 1);
        setRemainingMs(next.timeMs);
        setCurrent(next);
        setRound(round + 1);
        setLocked(false);
        setFeedback(null);
        resolved.current = false;
      }
    }, 620);
  }, [phase, current, remainingMs, combo, score, lives, mode, round, meta.awarded, update]);

  useEffect(() => {
    resolveRef.current = finishRound;
  }, [finishRound]);

  useEffect(() => {
    if (phase !== "playing" || locked) return;
    resolved.current = false;
    const deadline = Date.now() + current.timeMs;
    const ticker = window.setInterval(() => {
      const left = Math.max(0, deadline - Date.now());
      setRemainingMs(left);
      if (left <= 0) resolveRef.current(-1);
    }, 50);
    return () => window.clearInterval(ticker);
  }, [phase, locked, current]);

  const start = (selected: Mode) => {
    if (nextTimer.current) window.clearTimeout(nextTimer.current);
    setMode(selected);
    const first = makeChallenge(selected, 0);
    setCurrent(first);
    setRemainingMs(first.timeMs);
    setRound(0); setScore(0); setLives(MARKET_STARTING_LIVES); setCombo(0); setFeedback(null); setReward(0);
    setLocked(false); resolved.current = false; setPhase("playing");
  };

  const title = score >= 500 && lives > 0 ? "Market Guardian!" : score >= 250 ? "You saved the day!" : "The market got chaotic!";
  const subtitle = score >= 250 ? "Your quick thinking kept the wallet safe." : "The pickpocket slipped away in the crowd. Try another round.";

  return (
    <div className="fixed inset-0 z-[100] flex items-start justify-center overflow-y-auto bg-black/80 p-3 backdrop-blur-md sm:items-center sm:p-5"
      role="dialog" aria-modal="true" aria-labelledby="market-hustle-title">
      <div className="my-3 w-full max-w-2xl overflow-hidden rounded-[2rem] border border-orange-200/25 bg-zinc-950 shadow-2xl sm:my-6">
        <div className="relative overflow-hidden border-b border-white/10 bg-gradient-to-br from-orange-950 via-amber-950 to-zinc-950 p-5 sm:p-7">
          <div className="pointer-events-none absolute -right-5 -top-10 text-[130px] opacity-10" aria-hidden>🛍️</div>
          <div className="relative flex items-start justify-between gap-3">
            <div>
              <p className="text-[10px] font-black uppercase tracking-[0.25em] text-orange-200">Japa side game · Oja edition</p>
              <h2 id="market-hustle-title" className="mt-1 text-3xl font-black tracking-tight text-white sm:text-4xl">Market Hustle</h2>
              <p className="mt-2 max-w-lg text-sm leading-6 text-orange-50/80">A noisy Naija market, a cheeky pickpocket and one mission: keep your wallet safe.</p>
            </div>
            <button type="button" onClick={onClose} aria-label="Close Market Hustle" className="rounded-full border border-white/15 bg-black/20 p-2 text-zinc-300 hover:bg-white/10 hover:text-white"><X className="h-4 w-4" /></button>
          </div>
          <div className="relative mt-5 flex flex-wrap items-center gap-2 text-xs font-semibold">
            <span className="rounded-full border border-white/15 bg-black/20 px-3 py-1.5 text-orange-100">🏪 Oja market</span>
            <span className="rounded-full border border-white/15 bg-black/20 px-3 py-1.5 text-orange-100"><Trophy className="mr-1 inline h-3.5 w-3.5" /> Best: {best}</span>
            <span className="rounded-full border border-white/15 bg-black/20 px-3 py-1.5 text-orange-100"><Coins className="mr-1 inline h-3.5 w-3.5" /> Daily reward: 10–20 JP</span>
          </div>
        </div>

        <div className="p-4 sm:p-6">
          {phase === "intro" ? (
            <>
              <div className="grid gap-3 sm:grid-cols-3">
                {(Object.keys(MODE_INFO) as Mode[]).map((key) => {
                  const item = MODE_INFO[key];
                  const Icon = item.icon;
                  return (
                    <button key={key} type="button" onClick={() => setMode(key)}
                      className={`rounded-2xl border p-4 text-left transition ${mode === key ? "border-orange-300/70 bg-orange-300/10" : "border-white/10 bg-white/[0.03] hover:border-white/25"}`}>
                      <Icon className="h-5 w-5 text-orange-200" />
                      <p className="mt-3 font-black text-white">{item.name}</p>
                      <p className="mt-1 text-[11px] font-bold uppercase tracking-wider text-orange-200/70">{item.subtitle}</p>
                      <p className="mt-2 text-xs leading-5 text-zinc-400">{item.detail}</p>
                    </button>
                  );
                })}
              </div>
              <div className="mt-4 rounded-2xl border border-white/10 bg-white/[0.03] p-4">
                <p className="text-sm font-bold text-white">How to play</p>
                <p className="mt-1 text-sm leading-6 text-zinc-400">Complete six quick moments. Tap the right response before the timer runs out. You have three chances. Faster correct answers earn more points; missed moments break your combo.</p>
                <p className="mt-2 text-xs leading-5 text-zinc-500">This is a fictional reflex-and-awareness game. It does not teach or reward real-world theft techniques.</p>
              </div>
              <button type="button" onClick={() => start(mode)} className="mt-5 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-orange-300 px-4 py-3 font-black text-zinc-950 transition hover:bg-orange-200 active:scale-[.99]">
                <Sparkles className="h-4 w-4" /> Enter the market
              </button>
            </>
          ) : null}

          {phase === "playing" ? (
            <div>
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div><p className="text-[10px] font-black uppercase tracking-[0.2em] text-orange-200">{MODE_INFO[mode].name} · {current.kicker}</p><p className="mt-1 text-sm font-semibold text-zinc-300">Moment {round + 1} of {MARKET_ROUNDS}</p></div>
                <div className="flex items-center gap-3 text-sm font-bold text-white">
                  <span className="font-mono text-orange-100">{score} pts</span>
                  <span className="flex gap-1" aria-label={`${lives} chances remaining`}>{[0,1,2].map((n) => <Heart key={n} className={`h-4 w-4 ${n < lives ? "fill-rose-400 text-rose-400" : "text-zinc-700"}`} />)}</span>
                </div>
              </div>
              <div className="mt-4 h-2 overflow-hidden rounded-full bg-white/10"><div className="h-full rounded-full bg-orange-300 transition-[width] duration-75" style={{ width: `${Math.max(0, (remainingMs / current.timeMs) * 100)}%` }} /></div>
              <div className="mt-5 rounded-2xl border border-orange-200/20 bg-gradient-to-br from-orange-950/60 to-white/[0.03] p-5 text-center sm:p-7">
                <div className="text-5xl" aria-hidden>{mode === "mayhem" ? "🌪️" : mode === "watch" ? "👀" : "✋"}</div>
                <p className="mt-3 text-lg font-black leading-snug text-white sm:text-xl">{current.prompt}</p>
                <p className="mt-2 text-xs text-zinc-400">Choose quickly. The market waits for nobody.</p>
              </div>
              <div className="mt-4 grid gap-2 sm:grid-cols-3">
                {current.options.map((option, index) => (
                  <button key={option} type="button" disabled={locked} onClick={() => resolveRef.current(index)}
                    className="min-h-14 rounded-xl border border-white/15 bg-white/[0.04] px-3 py-3 text-sm font-bold text-zinc-100 transition hover:border-orange-300/60 hover:bg-orange-300/10 disabled:opacity-70 active:scale-[.98]">
                    {option}
                  </button>
                ))}
              </div>
              {feedback ? <p className={`mt-3 flex items-center justify-center gap-2 text-sm font-bold ${feedback.good ? "text-emerald-300" : "text-rose-300"}`}>{feedback.good ? <Check className="h-4 w-4" /> : <AlertTriangle className="h-4 w-4" />}{feedback.text}</p> : null}
              <div className="mt-4 flex items-center justify-between text-xs text-zinc-500"><span>Combo: ×{combo}</span><span className="inline-flex items-center gap-1"><Clock3 className="h-3.5 w-3.5" /> {Math.ceil(remainingMs / 1000)}s</span></div>
            </div>
          ) : null}

          {phase === "result" ? (
            <div className="py-3 text-center">
              <div className="text-6xl" aria-hidden>{score >= 250 ? "🛡️" : "😵‍💫"}</div>
              <p className="mt-3 text-[10px] font-black uppercase tracking-[0.25em] text-orange-200">Market report</p>
              <h3 className="mt-1 text-3xl font-black text-white">{title}</h3>
              <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-zinc-400">{subtitle}</p>
              <div className="mx-auto mt-5 grid max-w-md grid-cols-3 gap-2">
                <div className="rounded-xl border border-white/10 bg-white/[0.03] p-3"><p className="text-[10px] uppercase text-zinc-500">Score</p><p className="mt-1 text-xl font-black text-white">{score}</p></div>
                <div className="rounded-xl border border-white/10 bg-white/[0.03] p-3"><p className="text-[10px] uppercase text-zinc-500">Best</p><p className="mt-1 text-xl font-black text-white">{best}</p></div>
                <div className="rounded-xl border border-white/10 bg-white/[0.03] p-3"><p className="text-[10px] uppercase text-zinc-500">Chances</p><p className="mt-1 text-xl font-black text-white">{lives}/3</p></div>
              </div>
              <div className="mx-auto mt-4 max-w-md rounded-xl border border-amber-300/20 bg-amber-300/5 p-3">
                <p className="inline-flex items-center gap-2 text-sm font-black text-amber-100"><Coins className="h-4 w-4" /> {reward ? `+${reward} JP earned` : "Daily JP reward already claimed"}</p>
                <p className="mt-1 text-xs text-zinc-500">One reward per day. Replay as often as you like to beat your best score.</p>
              </div>
              <div className="mt-5 flex flex-col gap-2 sm:flex-row">
                <button type="button" onClick={() => setPhase("intro")} className="flex-1 rounded-xl border border-white/15 px-4 py-3 text-sm font-bold text-zinc-200 hover:bg-white/5">Change mode</button>
                <button type="button" onClick={() => start(mode)} className="flex-1 rounded-xl bg-orange-300 px-4 py-3 text-sm font-black text-zinc-950 hover:bg-orange-200">Play again</button>
              </div>
            </div>
          ) : null}
        </div>
        <div className="border-t border-white/10 px-4 py-3 text-center text-[10px] text-zinc-600">A Japa arcade side game · Your main story progress is not changed by this activity.</div>
      </div>
    </div>
  );
}
