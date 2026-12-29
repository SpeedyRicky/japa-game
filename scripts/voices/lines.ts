// Lists every fixed line a film can speak, with the voices that may say it, for render.py.
// Run: npx tsx scripts/voices/lines.ts > /tmp/lines.json
import { allFilmLines } from "../../game/film";
import db from "../../game/scenarios.json";
import pcm from "../../game/i18n/pcm.json";
import { genericVars, isDynamic, lineKey, shortLine, speakable, type VoiceId } from "../../game/voicelines";
import { STATES, placeVars } from "../../game/nigeria";
import { careerVars, type Track } from "../../game/careers";
import { homeVars, relativeVars, type Heritage, type Relation } from "../../game/family";
import { fillText } from "../../game/profile";

const tr = pcm as Record<string, string>;
const both = (s: string) => [s, tr[s]].filter((x): x is string => !!x);

// What you say: the choices and dashboard actions, in your voice (male or female), full and shortened.
const yours: string[] = [];
const walk = (o: unknown) => {
  if (Array.isArray(o)) o.forEach(walk);
  else if (o && typeof o === "object") {
    const r = o as Record<string, unknown>;
    if (Array.isArray(r.choices)) for (const c of r.choices as { text?: string }[]) if (c.text) yours.push(...both(c.text));
    if (Array.isArray(r.actions)) for (const a of r.actions as { label?: string }[]) if (a.label) yours.push(...both(a.label));
    Object.values(r).forEach(walk);
  }
};
walk(db);
// Everything else in a film can be said by anyone in it.
const film = allFilmLines().flatMap(both);

// Lines with {placeholders}: every value the game can fill in, with the player's personal details said generically
// (speechAliases in game/voicelines.ts swaps them the same way at play time).
const places = STATES.map(placeVars);
const tracks: [Track, string | undefined][] = [
  ...(["default", "tech", "health", "teach", "eng", "business"] as Track[]).map((t): [Track, undefined] => [t, undefined]),
  ...["electrician", "plumber", "welder", "carpenter", "mechanic", "other"].map((o): [Track, string] => ["trades", o]),
];
const placeCareer = places.flatMap((where) => tracks.map(([t, o]) => ({
  ...where, ...Object.fromEntries(Object.entries(careerVars(t, o)).map(([k, v]) => [k, fillText(v, where)])),
})));
const relatives = (["sister", "brother", "aunty", "friend"] as Relation[]).flatMap((relation) => (relation === "friend" ? [true, false] : [undefined]).map((male) => {
  const v = relativeVars({ heritage: "igbo", relation, name: "Ada", provinceCode: "ON", city: "Hamilton", male });
  return { ...v, ...genericVars(v) };
}));
const homes = (["igbo", "yoruba", "hausa", "other"] as Heritage[]).flatMap((h) => (["church", "masjid"] as const).map((f) => homeVars(h, f)));
const groups = [placeCareer, relatives, homes];
const fixedPersonal = genericVars({});
function fills(template: string): string[] {
  const names = [...template.matchAll(/\{(\w+)\}/g)].map((m) => m[1]);
  if (names.some((n) => n === "name" || n === "age" || n === "crs")) return [];
  const used = groups.filter((g) => names.some((n) => n in g[0]));
  let combos: Record<string, string>[] = [{ ...fixedPersonal }];
  for (const g of used) combos = combos.flatMap((c) => g.map((v) => ({ ...c, ...v })));
  const out = new Set(combos.map((c) => fillText(template, c)));
  return [...out].filter((s) => !isDynamic(s));
}

const jobs = new Map<string, { voice: VoiceId; key: string; text: string }>();
const add = (text: string, voices: VoiceId[]) => {
  if (isDynamic(text)) { for (const f of fills(text)) add(f, voices); return; }
  const words = speakable(text);
  if (!/[\p{L}\p{N}]/u.test(words)) return;
  for (const voice of voices) {
    const key = lineKey(text);
    jobs.set(`${voice}/${key}`, { voice, key, text: words });
  }
};
for (const s of yours) { add(s, ["m1", "f1"]); add(shortLine(s), ["m1", "f1"]); }
// Filled-in film lines ("Meanwhile, in {area}…") are the narrator's.
for (const s of film) add(s, isDynamic(s) ? ["f1"] : ["m1", "m2", "f1", "f2"]);
process.stdout.write(JSON.stringify([...jobs.values()]));
