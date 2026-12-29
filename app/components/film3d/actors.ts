// The 3D cast for the 3D film: loads the models in public/3d (built in Blender, art/3d), copies them per film and
// dresses the mix-and-match player model in an avatar from sign-up.
import * as THREE from "three";
import { GLTFLoader, type GLTF } from "three/examples/jsm/loaders/GLTFLoader.js";
import { clone as cloneSkinned } from "three/examples/jsm/utils/SkeletonUtils.js";
import type { Avatar } from "@/game/profile";

/** The fixed cast, by who they are to you. The family member is the player model, dressed as your relative. */
export type CastModel = "player" | "roommate" | "officer" | "kovacs" | "agent" | "pastor" | "stranger";
export type Clip = "idle" | "walk" | "wave" | "cheer" | "talk" | "slump";

const cache = new Map<CastModel, Promise<GLTF>>();
/** Loads a model once per page; every film copies it. */
export function loadModel(name: CastModel): Promise<GLTF> {
  let p = cache.get(name);
  if (!p) {
    const embedded = (globalThis as typeof globalThis & { __JAPA_3D_ASSETS__?: Record<string, string> }).__JAPA_3D_ASSETS__;
    p = new GLTFLoader().loadAsync(embedded?.[`${name}.glb`] ?? `/3d/${name}.glb`);
    p.catch(() => cache.delete(name)); // a failed download can be tried again next film
    cache.set(name, p);
  }
  return p;
}

export interface Actor3D {
  root: THREE.Object3D;
  mixer: THREE.AnimationMixer;
  play: (clip: Clip, fade?: number) => void;
  dispose: () => void;
}

/** A copy of a loaded model that can play its clips (crossfaded) on its own. */
export function makeActor(gltf: GLTF, avatar?: Avatar): Actor3D {
  const root = cloneSkinned(gltf.scene);
  const materials: THREE.Material[] = [];
  root.traverse((o) => {
    const mesh = o as THREE.Mesh;
    if (!mesh.isMesh) return;
    mesh.castShadow = true;
    mesh.frustumCulled = false; // skinned meshes move away from their bounds when animated
    // Each copy gets its own materials, so two people dressed from one model keep their own colours.
    const own = (m: THREE.Material) => { const c = m.clone(); materials.push(c); return c; };
    mesh.material = Array.isArray(mesh.material) ? mesh.material.map(own) : own(mesh.material);
  });
  if (avatar) dress(root, avatar);
  const mixer = new THREE.AnimationMixer(root);
  const actions = new Map(gltf.animations.map((a) => [a.name, mixer.clipAction(a)]));
  let current: THREE.AnimationAction | undefined;
  const play = (clip: Clip, fade = 0.3) => {
    const next = actions.get(clip);
    if (!next || next === current) return;
    next.reset().setEffectiveWeight(1).play();
    if (current) current.crossFadeTo(next, fade, false);
    current = next;
  };
  play("idle", 0);
  return {
    root, mixer, play,
    dispose: () => {
      mixer.stopAllAction();
      materials.forEach((m) => m.dispose());
    },
  };
}

// --- dressing the player model ---------------------------------------------------------------------------------
const COVERS_HAIR = new Set(["gele", "headwrap", "beanie"]);

function mix(a: string, b: string, t: number) {
  return "#" + new THREE.Color(a).lerp(new THREE.Color(b), t).getHexString();
}

/** The colour of each material role for this avatar (the roles are named in japa_player.py). */
export function palette(a: Avatar): Record<string, string> {
  const dark = mix(a.outfitColor, "#000000", 0.35);
  return {
    skin: a.skin,
    hair: a.hairColor,
    outfit: a.outfitColor,
    pants: a.outfit === "tee-jeans" ? "#1e3a8a" : a.outfit === "hoodie" ? "#1f2937" : a.outfitColor,
    headwear: a.headwearColor,
    accent: a.outfit === "buba-iro" ? dark : a.outfit === "suit" ? "#a16207" : "#f59e0b",
    stubble: mix(a.hairColor, a.skin, 0.45),
  };
}

/** Which parts of the player model this avatar shows. */
export function partsFor(a: Avatar): Set<string> {
  const show = new Set<string>(["base", `outfit-${a.outfit}`]);
  const covered = COVERS_HAIR.has(a.headwear) && a.hair !== "braids";
  const underFila = a.headwear === "fila" && (a.hair === "afro" || a.hair === "bun");
  if (a.hair !== "bald" && !covered && !underFila) show.add(`hair-${a.hair}`);
  if (underFila) show.add("hair-low-cut");
  if (a.headwear !== "none") show.add(`headwear-${a.headwear}`);
  if (a.glasses) show.add("glasses");
  const male = a.gender === "male";
  if (male && a.beard && a.beard !== "none") show.add(`beard-${a.beard}`);
  if (!male) show.add("cheeks");
  return show;
}

const WIDTH = { slim: 0.92, average: 1, plus: 1.12 } as const;

/** Shows the parts this avatar chose, hides the rest, and colours each material by its role. */
export function dress(root: THREE.Object3D, a: Avatar) {
  const show = partsFor(a);
  const colours = palette(a);
  root.traverse((o) => {
    const mesh = o as THREE.Mesh;
    if (!mesh.isMesh) return;
    // The exporter may name a mesh's node after the part, or its parent when the part has several materials.
    const part = [mesh.name, mesh.parent?.name ?? ""].map((n) => n.replace(/_\d+$/, "")).find((n) => /^(base|cheeks|glasses|hair-|beard-|headwear-|outfit-)/.test(n));
    if (part) mesh.visible = show.has(part);
    for (const m of Array.isArray(mesh.material) ? mesh.material : [mesh.material]) {
      const role = m.name.split(".")[0];
      const c = colours[role];
      if (c && "color" in m) (m as THREE.MeshStandardMaterial).color.set(c);
    }
  });
  const w = WIDTH[a.body] ?? 1;
  root.scale.set(w, 1, w);
}
