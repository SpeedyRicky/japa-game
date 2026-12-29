// Spoken lines for the films: recordings made ahead of time with neural voices (game/voicelines.ts,
// scripts/voices), a deep male or warm female voice by who is talking, while the subtitles stay on screen.
// They play through the game's own audio (so the volume and mute apply, and phones allow them after the first tap).
// A line with a name filled in at play time has no recording and stays on screen only.
import { lineKey, ROLE_VOICE, spokenForm, type VoiceRole } from "@/game/voicelines";

export type { VoiceRole };

const KEY = "japa.voices.v1";
let enabled: boolean | null = null;
let muted = false;

export function voicesOn(): boolean {
  if (enabled === null) {
    try { enabled = window.localStorage.getItem(KEY) !== "off"; } catch { enabled = true; }
  }
  return enabled;
}

export function setVoicesOn(on: boolean) {
  enabled = on;
  try { window.localStorage.setItem(KEY, on ? "on" : "off"); } catch { /* storage blocked */ }
  if (!on) stopSpeech();
}

/** Sound switched off in the game silences the voices too. */
export function setVoicesMuted(m: boolean) {
  muted = m;
  if (m) stopSpeech();
}

// The player's personal details and what the voice says instead (game/voicelines.ts speechAliases).
let aliases: [string, string][] = [];
export function setSpeechAliases(a: [string, string][]) {
  aliases = a;
}

// Where the voices play: the game's audio, once sound has started (Sound.tsx).
let out: { ctx: AudioContext; node: AudioNode } | null = null;
export function setVoiceOutput(o: { ctx: AudioContext; node: AudioNode }) {
  out = o;
}

// Which lines were recorded, per voice (public/voice/index.json, from scripts/voices/index.mjs).
let index: Promise<Record<string, Set<string>>> | null = null;
function recorded() {
  index ??= fetch("/voice/index.json")
    .then((r) => (r.ok ? r.json() : {}))
    .then((j: Record<string, string[]>) => Object.fromEntries(Object.entries(j).map(([v, keys]) => [v, new Set(keys)])))
    .catch(() => { index = null; return {}; });
  return index;
}

// Recent lines, decoded, so a replay starts at once.
const buffers = new Map<string, Promise<AudioBuffer | null>>();
function load(url: string, ctx: AudioContext) {
  let p = buffers.get(url);
  if (!p) {
    p = fetch(url)
      .then((r) => (r.ok ? r.arrayBuffer() : Promise.reject(new Error(String(r.status)))))
      .then((b) => ctx.decodeAudioData(b))
      .catch(() => { buffers.delete(url); return null; });
    buffers.set(url, p);
    if (buffers.size > 40) buffers.delete(buffers.keys().next().value as string);
  }
  return p;
}

let token = 0;
let playing: { stop: () => void } | null = null;
let pending = false;

/** Says one line, replacing whatever was being said. Quiet for thoughts. */
export function speak(text: string, role: VoiceRole, quiet = false) {
  stopSpeech();
  if (typeof window === "undefined" || !voicesOn() || muted || !text.trim()) return;
  const mine = ++token;
  const voice = ROLE_VOICE[role];
  const key = lineKey(spokenForm(text, aliases));
  const done = () => { if (mine === token) { pending = false; playing = null; } };
  pending = true;
  void recorded().then(async (have) => {
    if (mine !== token) return;
    if (!have[voice]?.has(key)) return done();
    const url = `/voice/${voice}/${key}.mp3`;
    if (out) {
      const { ctx, node } = out;
      const buf = await load(url, ctx);
      if (mine !== token) return;
      if (!buf) return done();
      const src = ctx.createBufferSource();
      src.buffer = buf;
      const g = ctx.createGain();
      g.gain.value = quiet ? 0.6 : 1;
      src.connect(g).connect(node);
      src.onended = done;
      src.start();
      playing = { stop: () => { try { src.stop(); } catch { /* ended */ } src.disconnect(); } };
    } else {
      // Sound not started yet: a plain audio element.
      const el = new Audio(url);
      el.volume = quiet ? 0.6 : 1;
      el.onended = el.onerror = done;
      playing = { stop: () => el.pause() };
      el.play().catch(done);
    }
  });
}

export function stopSpeech() {
  token++;
  pending = false;
  playing?.stop();
  playing = null;
}

/** Still talking (so the film can wait for the end of the line before it cuts). */
export const isSpeaking = () => pending;
