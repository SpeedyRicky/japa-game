// Spoken lines for the films: the device's own text-to-speech (works offline with the phone's voices), one voice
// per character, while the subtitles stay on screen. The most natural voices the device has are chosen
// (game/voices.ts): never the robotic novelty voices, Nigerian English when there is a natural one.
import { voiceFor } from "@/game/voices";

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

/**
 * Who sounds like whom. `nth` picks the next-best voice so two people in a scene sound different; pitch and speed
 * stay close to natural, because bending them is what makes phone voices sound robotic.
 */
const TUNING: Record<VoiceRole, { female: boolean; nth: number; pitch: number; rate: number }> = {
  "you-m": { female: false, nth: 0, pitch: 1, rate: 1 },
  "you-f": { female: true, nth: 0, pitch: 1, rate: 1 },
  "them-m": { female: false, nth: 1, pitch: 1, rate: 1 },
  "them-f": { female: true, nth: 1, pitch: 1, rate: 1 },
  official: { female: false, nth: 2, pitch: 0.96, rate: 0.96 },
  narrator: { female: true, nth: 2, pitch: 1, rate: 0.97 },
};

// The device's voices load after the page on some browsers (Chrome): keep the list fresh.
let voices: SpeechSynthesisVoice[] = [];
function loadVoices() {
  voices = synth()?.getVoices() ?? [];
  return voices;
}
if (typeof window !== "undefined" && "speechSynthesis" in window) {
  loadVoices();
  window.speechSynthesis.addEventListener?.("voiceschanged", loadVoices);
}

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
  const voice = voiceFor(voices.length ? voices : loadVoices(), tune.female, tune.nth);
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
