// Writes public/voice/index.json: which lines each voice has a recording of. Run after render.py.
import { readdirSync, writeFileSync } from "node:fs";
const root = new URL("../../public/voice/", import.meta.url);
const index = {};
for (const v of ["m1", "m2", "f1", "f2"]) {
  index[v] = readdirSync(new URL(`${v}/`, root)).filter((f) => f.endsWith(".mp3")).map((f) => f.slice(0, -4)).sort();
}
writeFileSync(new URL("index.json", root), JSON.stringify(index));
console.log(Object.fromEntries(Object.entries(index).map(([v, k]) => [v, k.length])));
