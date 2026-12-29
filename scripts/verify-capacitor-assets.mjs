import { readFileSync } from "node:fs";
const platform = process.argv[2];
const paths = {
  android: "android/app/src/main/assets/public/index.html",
  ios: "ios/App/App/public/index.html",
};
if (!Object.hasOwn(paths, platform)) throw new Error("Usage: node scripts/verify-capacitor-assets.mjs android|ios");
const expected = readFileSync("android-web/index.html", "utf8");
const actual = readFileSync(paths[platform], "utf8");
if (actual !== expected) throw new Error(`${platform} Capacitor payload differs from the standalone offline package.`);
for (const model of ["agent", "kovacs", "morenike", "officer", "pastor", "player", "roommate", "stranger", "tolu"]) {
  if (!actual.includes(`"${model}.glb":"data:model/gltf-binary;base64,`)) throw new Error(`${platform} package is missing embedded model ${model}.glb`);
}
console.log(`${platform} Capacitor payload verified: standalone HTML and all nine local GLB models are present.`);
