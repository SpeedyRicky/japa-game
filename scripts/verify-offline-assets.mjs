import { readFileSync, statSync } from "node:fs";

const models = ["agent", "kovacs", "morenike", "officer", "pastor", "player", "roommate", "stranger", "tolu"];
const standalonePath = "out/japa-standalone.html";
const androidPath = "android-web/index.html";
const standalone = readFileSync(standalonePath, "utf8");
const android = readFileSync(androidPath, "utf8");
const worker = readFileSync("public/sw.js", "utf8");

for (const name of models) {
  const key = `"${name}.glb":"data:model/gltf-binary;base64,`;
  if (!standalone.includes(key)) throw new Error(`Standalone package is missing embedded model: ${name}.glb`);
  if (!android.includes(key)) throw new Error(`Android package is missing embedded model: ${name}.glb`);
  if (!worker.includes(`"/3d/${name}.glb"`)) throw new Error(`PWA offline precache is missing model: ${name}.glb`);
}
if (!standalone.includes("Rapier collision test")) throw new Error("Standalone package is missing the hidden Rapier device diagnostic; Rapier would not be bundled offline.");
if (!android.includes("Rapier collision test")) throw new Error("Android package is missing the hidden Rapier device diagnostic; Rapier would not be bundled offline.");
if (!standalone.includes("globalThis.__JAPA_3D_ASSETS__")) throw new Error("Standalone model manifest was not injected.");
if (!android.includes("globalThis.__JAPA_3D_ASSETS__")) throw new Error("Android model manifest was not injected.");
if (!worker.includes('url.pathname.startsWith("/3d/")')) throw new Error("Service worker does not cache 3D assets.");
if (standalone !== android) throw new Error("Android index.html differs from the standalone offline build.");

const kb = Math.round(statSync(standalonePath).size / 1024);
console.log(`Offline asset verification passed: ${models.length} GLB models embedded, PWA precache entries present, Android package matches standalone (${kb} KB).`);
