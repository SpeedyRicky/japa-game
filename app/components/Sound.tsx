"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { Music, Plus, SkipForward, Trash2, Volume2, VolumeX } from "lucide-react";
import { STYLES, STYLE_IDS, type Mood, type Sfx, type Style } from "@/game/music";
import type { Place } from "@/game/place";
import type { AudioEngine } from "../audio/engine";
import { addTracks, listTracks, player as myPlayer, removeTrack, type MyTrack } from "../audio/mymusic";

export type SoundMode = "all" | "sfx" | "off";
const STORAGE_KEY = "japa.sound.v1";
const VOLUME_KEY = "japa.volume.v1";
const STYLE_KEY = "japa.style.v1";
const MINE_KEY = "japa.mymusic.v1";
export interface Volumes { music: number; sfx: number; ambience: number }
const DEFAULT_VOLUMES: Volumes = { music: 0.8, sfx: 0.9, ambience: 0.6 };

interface SoundCtx {
  mode: SoundMode;
  setMode: (m: SoundMode) => void;
  play: (s: Sfx) => void;
  setMood: (m: Mood) => void;
  /** Where the player is: decides the ambience (Lagos generator and horns, or Canada's wind and traffic). */
  setWhere: (p: Place) => void;
  volumes: Volumes;
  setVolumes: (v: Volumes) => void;
  style: Style;
  setStyle: (s: Style) => void;
  /** The player's own songs instead of the soundtrack. */
  mine: boolean;
  setMine: (on: boolean) => void;
}

const SoundContext = createContext<SoundCtx>({
  mode: "off", setMode: () => {}, play: () => {}, setMood: () => {}, setWhere: () => {}, volumes: DEFAULT_VOLUMES, setVolumes: () => {},
  style: "afrobeat", setStyle: () => {}, mine: false, setMine: () => {},
});
export const useSound = () => useContext(SoundContext);

/**
 * Owns the audio engine. Browsers only allow sound after the player interacts, so the engine starts on the
 * first tap or key press, then follows the current mood.
 */
export function SoundProvider({ children }: { children: React.ReactNode }) {
  const [mode, setModeState] = useState<SoundMode>("all");
  const engine = useRef<AudioEngine | null>(null);
  const mood = useRef<Mood>("lagos");
  const where = useRef<Place>("lagos");
  const modeRef = useRef<SoundMode>("all");
  const [volumes, setVolumesState] = useState<Volumes>(DEFAULT_VOLUMES);
  const volRef = useRef<Volumes>(DEFAULT_VOLUMES);
  const [style, setStyleState] = useState<Style>("afrobeat");
  const styleRef = useRef<Style>("afrobeat");
  const [mine, setMineState] = useState(false);
  const mineRef = useRef(false);

  useEffect(() => {
    const t = window.setTimeout(() => {
      try {
        const saved = window.localStorage.getItem(STORAGE_KEY);
        if (saved === "all" || saved === "sfx" || saved === "off") { modeRef.current = saved; setModeState(saved); }
        if (window.localStorage.getItem(MINE_KEY) === "on") { mineRef.current = true; setMineState(true); }
        const st = window.localStorage.getItem(STYLE_KEY) as Style | null;
        if (st && STYLE_IDS.includes(st)) { styleRef.current = st; setStyleState(st); }
        const v = JSON.parse(window.localStorage.getItem(VOLUME_KEY) ?? "null") as Partial<Volumes> | null;
        if (v && typeof v.music === "number" && typeof v.sfx === "number") {
          volRef.current = { music: v.music, sfx: v.sfx, ambience: typeof v.ambience === "number" ? v.ambience : DEFAULT_VOLUMES.ambience };
          setVolumesState(volRef.current);
        }
      } catch { /* storage blocked: keep the default */ }
    }, 0);
    return () => window.clearTimeout(t);
  }, []);

  const apply = useCallback((e: AudioEngine, m: SoundMode) => {
    e.setVolumes(volRef.current.music, volRef.current.sfx, volRef.current.ambience);
    e.setStyle(styleRef.current);
    e.setMusicOn(m === "all");
    e.setSfxOn(m !== "off");
    e.attachOwn(myPlayer.el);
    const own = mineRef.current && myPlayer.count > 0;
    e.setOwnActive(own);
    if (own && m === "all") myPlayer.play(); else myPlayer.pause();
  }, []);

  // Songs added or removed: switch between them and the soundtrack.
  useEffect(() => myPlayer.onChange(() => { if (engine.current) apply(engine.current, modeRef.current); }), [apply]);

  // Start the engine on the first gesture; give every button a soft click. Phones (iOS above all) only let sound
  // start inside the tap itself, so the engine code loads ahead of time and the audio context is created and
  // unlocked synchronously in the tap; the engine then plays through that context.
  useEffect(() => {
    let cancelled = false;
    let mod: typeof import("../audio/engine") | null = null;
    let ctx: AudioContext | null = null;
    void import("../audio/engine").then((m) => { mod = m; }).catch(() => {});
    const unlock = () => {
      if (!mod || modeRef.current === "off") return;
      try {
        ctx ??= mod.newAudioContext();
        mod.setAudioSession(modeRef.current === "all");
        mod.unlockAudio(ctx);
      } catch { /* no Web Audio */ }
    };
    const start = async () => {
      if (modeRef.current === "off" || engine.current || cancelled) return;
      mod ??= await import("../audio/engine");
      if (cancelled || engine.current) return;
      try {
        const e = new mod.AudioEngine(ctx ?? undefined);
        engine.current = e;
        apply(e, modeRef.current);
        e.setWhere(where.current);
        e.setMood(mood.current);
        (window as unknown as { __japaAudio?: AudioEngine["stats"] }).__japaAudio = e.stats;
      } catch { /* no Web Audio: play silently */ }
    };
    const onGesture = (ev: Event) => {
      unlock();
      // Phones only start a song inside a tap: start the player's own songs right here.
      if (mineRef.current && modeRef.current === "all" && myPlayer.count > 0) myPlayer.play();
      engine.current?.resume();
      void start();
      const el = ev.target as HTMLElement | null;
      if (ev.type === "pointerdown" && el?.closest?.("button, [role=tab], a")) engine.current?.play("click");
    };
    // Back from another app or a locked screen: phones suspend the audio, so pick it up again.
    const onVisible = () => { if (document.visibilityState === "visible") engine.current?.resume(); };
    window.addEventListener("pointerdown", onGesture);
    // Touch screens count only the finger lifting (pointerup/touchend/click) as the tap that may start sound.
    window.addEventListener("pointerup", onGesture);
    window.addEventListener("touchend", onGesture);
    window.addEventListener("click", onGesture);
    window.addEventListener("keydown", onGesture);
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      cancelled = true;
      window.removeEventListener("pointerdown", onGesture);
      window.removeEventListener("pointerup", onGesture);
      window.removeEventListener("touchend", onGesture);
      window.removeEventListener("click", onGesture);
      window.removeEventListener("keydown", onGesture);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [apply]);

  useEffect(() => () => { engine.current?.stop(); engine.current = null; }, []);

  const setMode = useCallback((m: SoundMode) => {
    modeRef.current = m;
    setModeState(m);
    try { window.localStorage.setItem(STORAGE_KEY, m); } catch { /* ignore */ }
    if (engine.current) {
      apply(engine.current, m);
      void import("../audio/engine").then((mod) => mod.setAudioSession(m === "all"));
    }
  }, [apply]);

  const play = useCallback((s: Sfx) => {
    if (modeRef.current !== "off") engine.current?.play(s);
  }, []);

  const setWhere = useCallback((p: Place) => {
    where.current = p;
    engine.current?.setWhere(p);
  }, []);

  const setMood = useCallback((m: Mood) => {
    mood.current = m;
    engine.current?.setMood(m);
  }, []);

  const setVolumes = useCallback((v: Volumes) => {
    volRef.current = v;
    setVolumesState(v);
    try { window.localStorage.setItem(VOLUME_KEY, JSON.stringify(v)); } catch { /* ignore */ }
    engine.current?.setVolumes(v.music, v.sfx, v.ambience);
  }, []);

  const setMine = useCallback((on: boolean) => {
    mineRef.current = on;
    setMineState(on);
    try { window.localStorage.setItem(MINE_KEY, on ? "on" : "off"); } catch { /* ignore */ }
    if (engine.current) apply(engine.current, modeRef.current);
    else if (!on) myPlayer.pause();
  }, [apply]);

  const setStyle = useCallback((st: Style) => {
    styleRef.current = st;
    setStyleState(st);
    try { window.localStorage.setItem(STYLE_KEY, st); } catch { /* ignore */ }
    engine.current?.setStyle(st);
  }, []);

  const value = useMemo(() => ({ mode, setMode, play, setMood, setWhere, volumes, setVolumes, style, setStyle, mine, setMine }),
    [mode, setMode, play, setMood, setWhere, volumes, setVolumes, style, setStyle, mine, setMine]);
  return <SoundContext.Provider value={value}>{children}</SoundContext.Provider>;
}

const LABEL: Record<SoundMode, string> = { all: "Music on", sfx: "Effects only", off: "Muted" };
const MODES: SoundMode[] = ["all", "sfx", "off"];

/** Header chip: opens a small mixer with the sound mode and music/effects volume. */
export function SoundToggle() {
  const { mode, setMode, volumes, setVolumes, play, style, setStyle, mine, setMine } = useSound();
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const close = (e: Event) => {
      if (e instanceof KeyboardEvent ? e.key === "Escape" : !box.current?.contains(e.target as Node)) setOpen(false);
    };
    window.addEventListener("pointerdown", close);
    window.addEventListener("keydown", close);
    return () => { window.removeEventListener("pointerdown", close); window.removeEventListener("keydown", close); };
  }, [open]);
  const Icon = mode === "all" ? Music : mode === "sfx" ? Volume2 : VolumeX;
  return (
    <div ref={box} className="relative">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        aria-label={`Sound: ${LABEL[mode]}. Open the mixer`}
        className={`inline-flex shrink-0 items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-semibold transition hover:border-amber-300/60 hover:text-white ${
          mode === "all" ? "border-emerald-300/40 bg-emerald-300/10 text-emerald-100" : "border-white/15 bg-white/5 text-zinc-300"}`}
      >
        <Icon className="h-3.5 w-3.5" /> {LABEL[mode]}
      </button>
      {open ? (
        <div role="dialog" aria-label="Sound mixer"
          className="fixed inset-x-0 bottom-0 z-40 max-h-[80dvh] overflow-y-auto rounded-t-3xl border-t border-white/15 bg-zinc-950 p-4 pb-[max(1rem,env(safe-area-inset-bottom))] shadow-2xl sm:animate-scene-in sm:absolute sm:inset-x-auto sm:bottom-auto sm:right-0 sm:top-full sm:mt-2 sm:max-h-[75vh] sm:w-72 sm:rounded-2xl sm:border sm:bg-zinc-950/95 sm:pb-4 sm:backdrop-blur-xl">
          <div className="mb-3 flex items-center justify-between sm:hidden">
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-amber-200/80">Sound</p>
            <button type="button" onClick={() => setOpen(false)}
              className="rounded-full border border-white/15 px-3 py-1 text-xs font-semibold text-zinc-200 hover:text-white">Done</button>
          </div>
          <div className="grid grid-cols-3 gap-1 rounded-xl border border-white/10 bg-white/[0.03] p-1" role="radiogroup" aria-label="Sound mode">
            {MODES.map((m) => (
              <button key={m} type="button" role="radio" aria-checked={mode === m} onClick={() => setMode(m)}
                className={`rounded-lg px-1.5 py-1.5 text-[11px] font-semibold ${mode === m ? "bg-white/10 text-white" : "text-zinc-400 hover:text-zinc-200"}`}>
                {LABEL[m]}
              </button>
            ))}
          </div>
          <p className="mt-4 text-[11px] font-bold uppercase tracking-[0.18em] text-amber-200/80">Soundtrack</p>
          <div className="mt-2 space-y-1.5" role="radiogroup" aria-label="Soundtrack style">
            {STYLE_IDS.map((id) => (
              <button key={id} type="button" role="radio" aria-checked={!mine && style === id}
                onClick={() => { setStyle(id); setMine(false); if (mode !== "all") setMode("all"); }}
                className={`block w-full rounded-xl border px-3 py-2 text-left transition ${!mine && style === id
                  ? "border-amber-300/60 bg-amber-300/10" : "border-white/10 bg-white/[0.03] hover:border-white/25"}`}>
                <span className="block text-xs font-bold text-white">{STYLES[id].label}</span>
                <span className="mt-0.5 block text-[11px] leading-4 text-zinc-400">{STYLES[id].blurb}</span>
              </button>
            ))}
          </div>
          <MyMusic on={mine} onPick={() => { setMine(true); if (mode !== "all") setMode("all"); }} />
          <Slider label="Music" value={volumes.music} disabled={mode !== "all"} onChange={(music) => setVolumes({ ...volumes, music })} />
          <Slider label="Ambience (Lagos / Canada)" value={volumes.ambience} disabled={mode !== "all"} onChange={(ambience) => setVolumes({ ...volumes, ambience })} />
          <Slider label="Effects" value={volumes.sfx} disabled={mode === "off"} onChange={(sfx) => setVolumes({ ...volumes, sfx })}
            onRelease={() => play("good")} />
          <p className="mt-4 text-[10px] leading-4 text-zinc-500">
            Character voices sound most natural with a downloaded voice. On iPhone: Settings › Accessibility › Spoken Content ›
            Voices › English, then download one marked Enhanced or Premium. The game picks it up by itself.
          </p>
        </div>
      ) : null}
    </div>
  );
}

/** "My music": the player's own songs, added from their device and kept there. */
function MyMusic({ on, onPick }: { on: boolean; onPick: () => void }) {
  const [tracks, setTracks] = useState<MyTrack[]>([]);
  const [now, setNow] = useState<string | null>(null);
  const [note, setNote] = useState<string | null>(null);
  useEffect(() => {
    const refresh = () => { void listTracks().then(setTracks); setNow(myPlayer.current); };
    refresh();
    return myPlayer.onChange(refresh);
  }, []);
  const add = async (files: FileList | null) => {
    if (!files?.length) return;
    try {
      const n = await addTracks(files);
      setNote(n ? `Added ${n} song${n === 1 ? "" : "s"}.` : "Those files aren't songs the game can play.");
      if (n) onPick();
    } catch {
      setNote("This browser couldn't save the songs (private browsing, or the phone is full).");
    }
  };
  return (
    <div className={`mt-1.5 rounded-xl border px-3 py-2 ${on ? "border-amber-300/60 bg-amber-300/10" : "border-white/10 bg-white/[0.03]"}`}>
      <button type="button" role="radio" aria-checked={on} onClick={() => (tracks.length ? onPick() : undefined)} className="block w-full text-left">
        <span className="block text-xs font-bold text-white">My music</span>
        <span className="mt-0.5 block text-[11px] leading-4 text-zinc-400">
          {tracks.length ? `${tracks.length} song${tracks.length === 1 ? "" : "s"} from this device, in a loop.` : "Play your own songs. Add them from this device."}
        </span>
      </button>
      {tracks.length ? (
        <ul className="mt-2 space-y-1">
          {tracks.map((t) => (
            <li key={t.id} className="flex items-center gap-2 text-[11px] text-zinc-300">
              <span className={`min-w-0 flex-1 truncate ${on && now === t.name ? "font-bold text-amber-200" : ""}`}>{on && now === t.name ? "▶ " : ""}{t.name}</span>
              <button type="button" onClick={() => void removeTrack(t.id)} aria-label={`Remove ${t.name}`}
                className="rounded-full p-1 text-zinc-500 hover:bg-white/10 hover:text-white"><Trash2 className="h-3 w-3" /></button>
            </li>
          ))}
        </ul>
      ) : null}
      <div className="mt-2 flex flex-wrap gap-1.5">
        <label className="inline-flex cursor-pointer items-center gap-1 rounded-full border border-white/15 px-2.5 py-1 text-[11px] font-semibold text-zinc-200 hover:border-amber-300/60 hover:text-white">
          <Plus className="h-3 w-3" /> Add songs
          <input type="file" accept="audio/*" multiple className="sr-only" onChange={(e) => { void add(e.target.files); e.target.value = ""; }} />
        </label>
        {on && tracks.length > 1 ? (
          <button type="button" onClick={() => myPlayer.next()}
            className="inline-flex items-center gap-1 rounded-full border border-white/15 px-2.5 py-1 text-[11px] font-semibold text-zinc-200 hover:border-amber-300/60 hover:text-white">
            <SkipForward className="h-3 w-3" /> Next song
          </button>
        ) : null}
      </div>
      <p className="mt-1.5 text-[10px] leading-4 text-zinc-500">{note ?? "Your songs stay on this device. Nothing is uploaded."}</p>
    </div>
  );
}

function Slider({ label, value, disabled, onChange, onRelease }: {
  label: string; value: number; disabled: boolean; onChange: (v: number) => void; onRelease?: () => void;
}) {
  return (
    <label className={`mt-3 block text-xs ${disabled ? "opacity-40" : ""}`}>
      <span className="flex justify-between font-medium text-zinc-300"><span>{label}</span><span className="font-mono text-zinc-500">{Math.round(value * 100)}%</span></span>
      <input type="range" min={0} max={100} step={5} value={Math.round(value * 100)} disabled={disabled}
        onChange={(e) => onChange(Number(e.target.value) / 100)} onPointerUp={onRelease} onKeyUp={onRelease}
        className="mt-1.5 w-full accent-amber-300" aria-label={`${label} volume`} />
    </label>
  );
}

/** Plays a sound once when the component mounts (e.g. a pop-up or banner appearing). */
export function useSfxOnMount(s: Sfx | null) {
  const { play } = useSound();
  useEffect(() => { if (s) play(s); }, [s, play]);
}
