// Spoken lines for the films: the device's own text-to-speech (works offline with the phone's voices), one voice
// per character, while the subtitles stay on screen. Nigerian English voices are preferred when the device has one.

export type VoiceRole = "you-m" | "you-f" | "them-m" | "them-f" | "official" | "narrator";

const KEY = "japa.voices.v1";
let enabled: boolean | null = null;
let muted = false;

const synth = (): SpeechSynthesis | null => (typeof window !== "undefined" && "speechSynthesis" in window ? window.speechSynthesis : null);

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

const FEMALE = /female|woman|zira|samantha|susan|hazel|libby|sonia|serena|karen|moira|tessa|fiona|victoria|ezinne|ngozi|google uk english female/i;
const MALE = /\bmale|\bman\b|david|daniel|george|ryan|alex|fred|oliver|thomas|abeo|google uk english male/i;
const ACCENTS = ["en-NG", "en-GB", "en-ZA", "en-KE", "en-IE", "en-AU", "en-US", "en-CA"];

function pickVoice(female: boolean): SpeechSynthesisVoice | null {
  const all = synth()?.getVoices().filter((v) => v.lang.toLowerCase().startsWith("en")) ?? [];
  if (!all.length) return null;
  const rank = (v: SpeechSynthesisVoice) => {
    const accent = ACCENTS.findIndex((a) => v.lang.replace("_", "-").toLowerCase() === a.toLowerCase());
    const fit = (female ? FEMALE : MALE).test(v.name) ? 0 : (female ? MALE : FEMALE).test(v.name) ? 2 : 1;
    return fit * 100 + (accent < 0 ? 50 : accent);
  };
  return [...all].sort((a, b) => rank(a) - rank(b))[0];
}

const TUNING: Record<VoiceRole, { female: boolean; pitch: number; rate: number }> = {
  "you-m": { female: false, pitch: 0.95, rate: 0.98 },
  "you-f": { female: true, pitch: 1.1, rate: 0.98 },
  "them-m": { female: false, pitch: 0.8, rate: 0.95 },
  "them-f": { female: true, pitch: 1.2, rate: 0.97 },
  official: { female: false, pitch: 0.7, rate: 0.9 },
  narrator: { female: false, pitch: 1, rate: 0.95 },
};

/** Words only: no quote marks, emoji or the ellipsis character. */
const clean = (text: string) => text.replace(/[“”"‘’]/g, "").replace(/…/g, "...").replace(/\p{Extended_Pictographic}/gu, "").trim();

let pending = false;

/** Speaks one line, replacing whatever was being said. Quiet for thoughts. */
export function speak(text: string, role: VoiceRole, quiet = false) {
  const s = synth();
  if (!s || !voicesOn() || muted || !text.trim()) return;
  s.cancel();
  const u = new SpeechSynthesisUtterance(clean(text));
  const tune = TUNING[role];
  const voice = pickVoice(tune.female);
  if (voice) { u.voice = voice; u.lang = voice.lang; }
  u.pitch = tune.pitch;
  u.rate = tune.rate;
  u.volume = quiet ? 0.55 : 1;
  pending = true;
  u.onend = u.onerror = () => { pending = false; };
  s.speak(u);
}

export function stopSpeech() {
  pending = false;
  synth()?.cancel();
}

/** Still talking (so the film can wait for the end of the line before it cuts). */
export const isSpeaking = () => pending || !!synth()?.speaking;
