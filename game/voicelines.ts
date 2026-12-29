// The recorded voices: every fixed line the films speak was recorded ahead of time with Piper's neural voices
// (scripts/voices), one file per line and voice in public/voice/<voice>/<key>.mp3. The game finds a line's file by
// the key of its words, so the same text always plays the same recording.

export type VoiceRole = "you-m" | "you-f" | "them-m" | "them-f" | "official" | "narrator";

/** The four recorded voices: deep male, deep British male (officials and men you meet), deep warm female, female. */
export type VoiceId = "m1" | "m2" | "f1" | "f2";

export const ROLE_VOICE: Record<VoiceRole, VoiceId> = {
  "you-m": "m1",
  "you-f": "f1",
  "them-m": "m2",
  official: "m2",
  "them-f": "f2",
  narrator: "f1",
};

/** The Piper model behind each voice (built in scripts/voices/render.py). */
export const VOICE_MODEL: Record<VoiceId, string> = {
  m1: "en_US-norman-medium",
  m2: "en_GB-alan-medium",
  f1: "en_US-kristin-medium",
  f2: "en_US-hfc_female-medium",
};

/** Words only: no quote marks, emoji or the ellipsis character. */
export function speakable(text: string): string {
  return text.replace(/[“”"‘’]/g, "").replace(/…/g, "...").replace(/[\p{Extended_Pictographic}\u{1F1E6}-\u{1F1FF}\u{1F3FB}-\u{1F3FF}\u{FE0F}\u{200D}]/gu, "").replace(/\s+/g, " ").trim();
}

/** The key of a line's words: case, punctuation and spacing don't matter. FNV-1a, 32 bits, as 8 hex digits. */
export function lineKey(text: string): string {
  const words = speakable(text).toLowerCase().normalize("NFKD").replace(/[^\p{L}\p{N}]+/gu, " ").trim();
  let h = 0x811c9dc5;
  for (let i = 0; i < words.length; i++) {
    h ^= words.charCodeAt(i);
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return h.toString(16).padStart(8, "0");
}

/** The 3D film shortens long choice lines like this; both forms are recorded. */
export function shortLine(line: string): string {
  return line.length > 140 ? `${line.slice(0, 137)}…` : line;
}

/** Lines with a name or place filled in at play time can't be recorded ahead. */
export const isDynamic = (text: string) => /\{\w+\}/.test(text);

/** Details the player typed or the game made up for them (names, the relative's city): the voice says them generically. */
const PERSONAL = ["relName", "RelName", "relTitle", "RelTitle", "relWho", "RelWho", "relCity", "relPlace", "relProvince",
  "sopBackground", "experiencePhrase", "educationPhrase", "occupation"] as const;

/** What the voice says in place of each personal detail, by who the relative is. */
export function genericVars(vars: Record<string, string>): Record<string, string> {
  const kin = vars.relKin === "aunty" ? "aunty" : vars.relKin === "friend" ? "friend" : vars.relKin === "brother" ? "brother" : "sister";
  const cap = (s: string) => s[0].toUpperCase() + s.slice(1);
  return {
    relName: `my ${kin}`, RelName: `My ${kin}`, relTitle: `my ${kin}`, RelTitle: `My ${kin}`,
    relWho: `your ${kin}`, RelWho: cap(`your ${kin}`),
    relCity: "Canada", relPlace: "Canada", relProvince: "Canada",
    sopBackground: "my background", experiencePhrase: "my experience", educationPhrase: "my degree", occupation: "my job",
  };
}

/** Pairs of [what the subtitle says, what the voice says], longest first, for this player. */
export function speechAliases(vars: Record<string, string>): [string, string][] {
  const g = genericVars(vars);
  const pairs = PERSONAL.filter((k) => vars[k] && vars[k] !== g[k]).map((k) => [vars[k], g[k]] as [string, string]);
  return pairs.sort((a, b) => b[0].length - a[0].length);
}

/** The words the voice says for a line: personal details swapped for their generic form (whole words only). */
export function spokenForm(text: string, aliases: [string, string][]): string {
  let out = text;
  for (const [from, to] of aliases) {
    const esc = from.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    out = out.replace(new RegExp(`(?<![\\p{L}\\p{N}])${esc}(?![\\p{L}\\p{N}])`, "gu"), to);
  }
  return out;
}
