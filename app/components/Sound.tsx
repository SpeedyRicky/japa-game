"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { FileMusic, Music, Pause, Play, Trash2, Volume2, VolumeX } from "lucide-react";
import { STYLES, STYLE_IDS, type Mood, type Sfx, type Style } from "@/game/music";
import type { Place } from "@/game/place";
import type { AudioEngine } from "../audio/engine";

export type SoundMode = "all" | "sfx" | "off";
const STORAGE_KEY = "japa.sound.v1";
const VOLUME_KEY = "japa.volume.v1";
const STYLE_KEY = "japa.style.v1";
export interface Volumes { music: number; sfx: number; ambience: number }
type MusicSource = "japa" | "personal";
type StoredPersonalTrack = { name: string; blob: Blob };
const PERSONAL_MUSIC_DB = "japa-personal-music";
const PERSONAL_MUSIC_STORE = "tracks";
const PERSONAL_MUSIC_SOURCE_KEY = "japa.music-source.v1";

function openPersonalMusicDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === "undefined") { reject(new Error("Local music storage is unavailable on this device.")); return; }
    const request = indexedDB.open(PERSONAL_MUSIC_DB, 1);
    request.onupgradeneeded = () => {
      if (!request.result.objectStoreNames.contains(PERSONAL_MUSIC_STORE)) request.result.createObjectStore(PERSONAL_MUSIC_STORE);
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error ?? new Error("Could not open local music storage."));
  });
}

async function readPersonalTrack(): Promise<StoredPersonalTrack | null> {
  const db = await openPersonalMusicDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(PERSONAL_MUSIC_STORE, "readonly");
    const request = tx.objectStore(PERSONAL_MUSIC_STORE).get("selected");
    request.onsuccess = () => resolve((request.result as StoredPersonalTrack | undefined) ?? null);
    request.onerror = () => reject(request.error ?? new Error("Could not read the saved music track."));
    tx.oncomplete = () => db.close();
    tx.onerror = () => { db.close(); reject(tx.error ?? new Error("Could not read the saved music track.")); };
  });
}

async function savePersonalTrack(file: File): Promise<void> {
  const db = await openPersonalMusicDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(PERSONAL_MUSIC_STORE, "readwrite");
    tx.objectStore(PERSONAL_MUSIC_STORE).put({ name: file.name, blob: file }, "selected");
    tx.oncomplete = () => { db.close(); resolve(); };
    tx.onerror = () => { db.close(); reject(tx.error ?? new Error("Could not save this music file.")); };
    tx.onabort = () => { db.close(); reject(tx.error ?? new Error("Saving this music file was cancelled.")); };
  });
}

async function removeSavedPersonalTrack(): Promise<void> {
  const db = await openPersonalMusicDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(PERSONAL_MUSIC_STORE, "readwrite");
    tx.objectStore(PERSONAL_MUSIC_STORE).delete("selected");
    tx.oncomplete = () => { db.close(); resolve(); };
    tx.onerror = () => { db.close(); reject(tx.error ?? new Error("Could not remove the saved music file.")); };
  });
}

function isSupportedPersonalAudio(file: File): boolean {
  const allowed = /\.(mp3|m4a|aac|wav|ogg|oga|opus|flac)$/i;
  return file.type.startsWith("audio/") || allowed.test(file.name);
}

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
  musicSource: MusicSource;
  setMusicSource: (source: MusicSource) => void;
  personalTrackName: string | null;
  personalPlaying: boolean;
  personalMusicError: string | null;
  choosePersonalTrack: (file: File) => Promise<void>;
  togglePersonalPlayback: () => void;
  clearPersonalTrack: () => Promise<void>;
}

const SoundContext = createContext<SoundCtx>({
  mode: "off", setMode: () => {}, play: () => {}, setMood: () => {}, setWhere: () => {}, volumes: DEFAULT_VOLUMES, setVolumes: () => {},
  style: "afrobeat", setStyle: () => {},
  musicSource: "japa", setMusicSource: () => {}, personalTrackName: null, personalPlaying: false,
  personalMusicError: null, choosePersonalTrack: async () => {}, togglePersonalPlayback: () => {}, clearPersonalTrack: async () => {},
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
  const [musicSource, setMusicSourceState] = useState<MusicSource>("japa");
  const musicSourceRef = useRef<MusicSource>("japa");
  const personalAudio = useRef<HTMLAudioElement | null>(null);
  const personalUrl = useRef<string | null>(null);
  const [personalTrackName, setPersonalTrackName] = useState<string | null>(null);
  const [personalPlaying, setPersonalPlaying] = useState(false);
  const [personalMusicError, setPersonalMusicError] = useState<string | null>(null);

  useEffect(() => {
    const t = window.setTimeout(() => {
      try {
        const saved = window.localStorage.getItem(STORAGE_KEY);
        if (saved === "all" || saved === "sfx" || saved === "off") { modeRef.current = saved; setModeState(saved); }
        const st = window.localStorage.getItem(STYLE_KEY) as Style | null;
        if (st && STYLE_IDS.includes(st)) { styleRef.current = st; setStyleState(st); }
        const source = window.localStorage.getItem(PERSONAL_MUSIC_SOURCE_KEY);
        if (source === "japa" || source === "personal") { musicSourceRef.current = source; setMusicSourceState(source); }
        const v = JSON.parse(window.localStorage.getItem(VOLUME_KEY) ?? "null") as Partial<Volumes> | null;
        if (v && typeof v.music === "number" && typeof v.sfx === "number") {
          volRef.current = { music: v.music, sfx: v.sfx, ambience: typeof v.ambience === "number" ? v.ambience : DEFAULT_VOLUMES.ambience };
          setVolumesState(volRef.current);
        }
      } catch { /* storage blocked: keep the default */ }
    }, 0);
    void readPersonalTrack().then((saved) => {
      if (!saved?.blob) return;
      const url = URL.createObjectURL(saved.blob);
      personalUrl.current = url;
      const audio = new Audio(url);
      audio.loop = true;
      audio.preload = "auto";
      audio.volume = volRef.current.music;
      audio.addEventListener("play", () => setPersonalPlaying(true));
      audio.addEventListener("pause", () => setPersonalPlaying(false));
      personalAudio.current = audio;
      setPersonalTrackName(saved.name);
    }).catch(() => setPersonalMusicError("Saved music could not be restored. Please choose the file again."));
    return () => window.clearTimeout(t);
  }, []);

  const apply = useCallback((e: AudioEngine, m: SoundMode) => {
    e.setVolumes(volRef.current.music, volRef.current.sfx, volRef.current.ambience);
    e.setStyle(styleRef.current);
    e.setMusicOn(m === "all" && musicSourceRef.current === "japa");
    e.setSfxOn(m !== "off");
  }, []);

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

  useEffect(() => () => {
    engine.current?.stop();
    engine.current = null;
    personalAudio.current?.pause();
    if (personalUrl.current) URL.revokeObjectURL(personalUrl.current);
  }, []);

  const setMode = useCallback((m: SoundMode) => {
    modeRef.current = m;
    setModeState(m);
    try { window.localStorage.setItem(STORAGE_KEY, m); } catch { /* ignore */ }
    if (engine.current) {
      apply(engine.current, m);
      void import("../audio/engine").then((mod) => mod.setAudioSession(m === "all"));
    }
    if (m === "all" && musicSourceRef.current === "personal") {
      void personalAudio.current?.play().catch(() => setPersonalMusicError("Tap Play to start your selected track."));
    } else {
      personalAudio.current?.pause();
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
    if (personalAudio.current) personalAudio.current.volume = v.music;
  }, []);

  const setStyle = useCallback((st: Style) => {
    styleRef.current = st;
    setStyleState(st);
    try { window.localStorage.setItem(STYLE_KEY, st); } catch { /* ignore */ }
    engine.current?.setStyle(st);
  }, []);

  const setMusicSource = useCallback((source: MusicSource) => {
    musicSourceRef.current = source;
    setMusicSourceState(source);
    try { window.localStorage.setItem(PERSONAL_MUSIC_SOURCE_KEY, source); } catch { /* ignore */ }
    if (engine.current) apply(engine.current, modeRef.current);
    if (source === "personal" && modeRef.current === "all" && personalAudio.current) {
      void personalAudio.current.play().catch(() => setPersonalMusicError("Tap Play to start your selected track."));
    } else {
      personalAudio.current?.pause();
    }
  }, [apply]);

  const choosePersonalTrack = useCallback(async (file: File) => {
    if (!isSupportedPersonalAudio(file)) {
      setPersonalMusicError("Choose an audio file such as MP3, M4A, AAC, WAV, OGG or FLAC.");
      return;
    }
    try {
      await savePersonalTrack(file);
      personalAudio.current?.pause();
      if (personalUrl.current) URL.revokeObjectURL(personalUrl.current);
      const url = URL.createObjectURL(file);
      personalUrl.current = url;
      const audio = new Audio(url);
      audio.loop = true;
      audio.preload = "auto";
      audio.volume = volRef.current.music;
      audio.addEventListener("play", () => setPersonalPlaying(true));
      audio.addEventListener("pause", () => setPersonalPlaying(false));
      personalAudio.current = audio;
      setPersonalTrackName(file.name);
      setPersonalMusicError(null);
      setMusicSource("personal");
      setMode("all");
      await audio.play();
    } catch {
      setPersonalMusicError("The file was saved, but playback did not start. Press Play to try again.");
    }
  }, [setMode, setMusicSource]);

  const togglePersonalPlayback = useCallback(() => {
    const audio = personalAudio.current;
    if (!audio) { setPersonalMusicError("Choose a music file first."); return; }
    if (audio.paused) {
      void audio.play().then(() => setPersonalMusicError(null)).catch(() => setPersonalMusicError("Your device blocked playback. Tap Play again."));
    } else {
      audio.pause();
    }
  }, []);

  const clearPersonalTrack = useCallback(async () => {
    personalAudio.current?.pause();
    personalAudio.current = null;
    if (personalUrl.current) URL.revokeObjectURL(personalUrl.current);
    personalUrl.current = null;
    setPersonalTrackName(null);
    setPersonalPlaying(false);
    setPersonalMusicError(null);
    setMusicSource("japa");
    try { await removeSavedPersonalTrack(); } catch { setPersonalMusicError("The track was removed for this session but could not be cleared from device storage."); }
  }, [setMusicSource]);

  const value = useMemo(() => ({
    mode, setMode, play, setMood, setWhere, volumes, setVolumes, style, setStyle,
    musicSource, setMusicSource, personalTrackName, personalPlaying, personalMusicError,
    choosePersonalTrack, togglePersonalPlayback, clearPersonalTrack,
  }), [mode, setMode, play, setMood, setWhere, volumes, setVolumes, style, setStyle, musicSource, setMusicSource,
    personalTrackName, personalPlaying, personalMusicError, choosePersonalTrack, togglePersonalPlayback, clearPersonalTrack]);
  return <SoundContext.Provider value={value}>{children}</SoundContext.Provider>;
}

const LABEL: Record<SoundMode, string> = { all: "Music on", sfx: "Effects only", off: "Muted" };
const MODES: SoundMode[] = ["all", "sfx", "off"];

/** Header chip: opens a small mixer with the sound mode and music/effects volume. */
export function SoundToggle() {
  const {
    mode, setMode, volumes, setVolumes, play, style, setStyle, musicSource, setMusicSource,
    personalTrackName, personalPlaying, personalMusicError, choosePersonalTrack, togglePersonalPlayback, clearPersonalTrack,
  } = useSound();
  const fileInput = useRef<HTMLInputElement>(null);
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
          className="animate-scene-in absolute right-0 top-full z-30 mt-2 max-h-[75vh] w-72 max-w-[calc(100vw-2rem)] overflow-y-auto rounded-2xl border border-white/15 bg-zinc-950/95 p-4 shadow-2xl backdrop-blur-xl">
          <div className="grid grid-cols-3 gap-1 rounded-xl border border-white/10 bg-white/[0.03] p-1" role="radiogroup" aria-label="Sound mode">
            {MODES.map((m) => (
              <button key={m} type="button" role="radio" aria-checked={mode === m} onClick={() => setMode(m)}
                className={`rounded-lg px-1.5 py-1.5 text-[11px] font-semibold ${mode === m ? "bg-white/10 text-white" : "text-zinc-400 hover:text-zinc-200"}`}>
                {LABEL[m]}
              </button>
            ))}
          </div>
          <p className="mt-4 text-[11px] font-bold uppercase tracking-[0.18em] text-amber-200/80">Music source</p>
          <div className="mt-2 grid grid-cols-2 gap-2" role="radiogroup" aria-label="Music source">
            <button type="button" role="radio" aria-checked={musicSource === "japa"} onClick={() => setMusicSource("japa")}
              className={`rounded-xl border px-2 py-2 text-xs font-semibold ${musicSource === "japa" ? "border-amber-300/60 bg-amber-300/10 text-white" : "border-white/10 bg-white/[0.03] text-zinc-400"}`}>
              Japa soundtrack
            </button>
            <button type="button" role="radio" aria-checked={musicSource === "personal"} onClick={() => setMusicSource("personal")}
              className={`rounded-xl border px-2 py-2 text-xs font-semibold ${musicSource === "personal" ? "border-amber-300/60 bg-amber-300/10 text-white" : "border-white/10 bg-white/[0.03] text-zinc-400"}`}>
              My music
            </button>
          </div>
          {musicSource === "personal" ? (
            <div className="mt-3 rounded-xl border border-white/10 bg-white/[0.03] p-3">
              <input ref={fileInput} type="file" accept="audio/*,.mp3,.m4a,.aac,.wav,.ogg,.oga,.opus,.flac" className="sr-only"
                aria-label="Choose music from this device" onChange={(event) => {
                  const file = event.currentTarget.files?.[0];
                  if (file) void choosePersonalTrack(file);
                  event.currentTarget.value = "";
                }} />
              <button type="button" onClick={() => fileInput.current?.click()}
                className="flex w-full items-center justify-center gap-2 rounded-lg border border-dashed border-white/20 px-3 py-2 text-xs font-semibold text-zinc-200 hover:border-amber-300/50 hover:text-white">
                <FileMusic className="h-4 w-4" /> Choose music from this device
              </button>
              {personalTrackName ? (
                <div className="mt-3 flex items-center gap-2">
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-xs font-semibold text-white">{personalTrackName}</p>
                    <p className="text-[10px] text-zinc-500">Stored privately on this device</p>
                  </div>
                  <button type="button" onClick={togglePersonalPlayback} aria-label={personalPlaying ? "Pause personal music" : "Play personal music"}
                    className="rounded-full border border-white/15 p-2 text-white hover:bg-white/10">
                    {personalPlaying ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
                  </button>
                  <button type="button" onClick={() => void clearPersonalTrack()} aria-label="Remove selected music"
                    className="rounded-full border border-white/15 p-2 text-zinc-400 hover:text-red-300">
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              ) : <p className="mt-2 text-[11px] text-zinc-500">Select an audio file from Files, Downloads or your music folder.</p>}
              {personalMusicError ? <p role="alert" className="mt-2 text-[11px] text-amber-200">{personalMusicError}</p> : null}
            </div>
          ) : (
            <>
              <p className="mt-4 text-[11px] font-bold uppercase tracking-[0.18em] text-amber-200/80">Soundtrack style</p>
              <div className="mt-2 space-y-1.5" role="radiogroup" aria-label="Soundtrack style">
            {STYLE_IDS.map((id) => (
              <button key={id} type="button" role="radio" aria-checked={style === id}
                onClick={() => { setStyle(id); if (mode !== "all") setMode("all"); }}
                className={`block w-full rounded-xl border px-3 py-2 text-left transition ${style === id
                  ? "border-amber-300/60 bg-amber-300/10" : "border-white/10 bg-white/[0.03] hover:border-white/25"}`}>
                <span className="block text-xs font-bold text-white">{STYLES[id].label}</span>
                <span className="mt-0.5 block text-[11px] leading-4 text-zinc-400">{STYLES[id].blurb}</span>
              </button>
            ))}
              </div>
            </>
          )}
          <Slider label="Music" value={volumes.music} disabled={mode !== "all"} onChange={(music) => setVolumes({ ...volumes, music })} />
          <Slider label="Ambience (Lagos / Canada)" value={volumes.ambience} disabled={mode !== "all"} onChange={(ambience) => setVolumes({ ...volumes, ambience })} />
          <Slider label="Effects" value={volumes.sfx} disabled={mode === "off"} onChange={(sfx) => setVolumes({ ...volumes, sfx })}
            onRelease={() => play("good")} />
        </div>
      ) : null}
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
