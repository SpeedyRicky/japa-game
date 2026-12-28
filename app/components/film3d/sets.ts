// The 3D sets for the 3D film, one for each 2D film set (app/components/film/Sets.tsx): simple shapes in the 2D
// game's colours. The stage is open toward the camera (+z); people stand on the floor around x = 0.
import * as THREE from "three";
import type { SetKind } from "../film/Sets";

/** Where someone stands: x, z and which way they face (0 = toward the camera, PI/2 = to the right). */
export type Mark = [x: number, z: number, turn: number];

export interface Set3D {
  scene: THREE.Scene;
  /** Where you stand to talk, and where they stand (or sit behind the counter). */
  you: Mark;
  them: Mark;
  /** Where you walk in from. */
  enter: Mark;
  /** Outdoors: the camera can pull back further. */
  outdoors: boolean;
  /** Moves what moves in the set (snow, the ceiling fan). */
  update: (t: number, dt: number) => void;
}

// --- helpers ---------------------------------------------------------------------------------------------------
function box(w: number, h: number, d: number, color: string, x: number, y: number, z: number, shadow = true) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshStandardMaterial({ color, roughness: 0.9 }));
  m.position.set(x, y, z);
  m.receiveShadow = true;
  m.castShadow = shadow;
  return m;
}

function sign(text: string, bg: string, w: number, h: number, fg = "#ffffff") {
  const c = document.createElement("canvas");
  c.width = 512;
  c.height = Math.max(64, Math.round((512 * h) / w));
  const g = c.getContext("2d")!;
  g.fillStyle = bg;
  g.fillRect(0, 0, c.width, c.height);
  g.fillStyle = fg;
  let size = Math.min(c.height * 0.5, 64);
  g.font = `bold ${size}px Arial, sans-serif`;
  while (g.measureText(text).width > c.width * 0.9 && size > 12) g.font = `bold ${(size -= 2)}px Arial, sans-serif`;
  g.textAlign = "center";
  g.textBaseline = "middle";
  g.fillText(text, c.width / 2, c.height / 2 + 2);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: t }));
}

function at<T extends THREE.Object3D>(o: T, x: number, y: number, z: number, ry = 0): T {
  o.position.set(x, y, z);
  o.rotation.y = ry;
  return o;
}

function lights(scene: THREE.Scene, warm: boolean, indoor: boolean) {
  scene.add(new THREE.HemisphereLight(warm ? "#fff3e0" : "#e0f2fe", warm ? "#5b4636" : "#94a3b8", indoor ? 1.9 : 1.6));
  const key = new THREE.DirectionalLight(warm ? "#ffe2b8" : "#ffffff", warm ? 2.2 : 1.6);
  key.position.set(-3, 6, 5);
  key.castShadow = true;
  key.shadow.mapSize.set(1024, 1024);
  Object.assign(key.shadow.camera, { left: -6, right: 6, top: 6, bottom: -2 });
  key.shadow.bias = -0.0005;
  scene.add(key);
}

function ground(scene: THREE.Scene, color: string, w = 40, d = 20) {
  const g = new THREE.Mesh(new THREE.PlaneGeometry(w, d), new THREE.MeshStandardMaterial({ color, roughness: 1 }));
  g.rotation.x = -Math.PI / 2;
  g.receiveShadow = true;
  scene.add(g);
}

/** A room open toward the camera: floor, back wall and two side walls. */
function room(scene: THREE.Scene, wall: string, floor: string, w = 7, d = 5, h = 3.2) {
  scene.background = new THREE.Color(wall).multiplyScalar(0.45);
  ground(scene, floor, w, d + 4);
  scene.add(box(w, h, 0.1, wall, 0, h / 2, -d / 2, false));
  for (const s of [-1, 1]) scene.add(box(0.1, h, d, wall, (s * w) / 2, h / 2, 0, false));
  scene.add(box(w, 0.12, 0.06, "#f8fafc", 0, 0.06, -d / 2 + 0.08, false)); // skirting
}

function snowfall(scene: THREE.Scene) {
  const flakes = new THREE.BufferGeometry();
  const n = 500;
  const pos = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) {
    pos[i * 3] = (Math.random() - 0.5) * 12;
    pos[i * 3 + 1] = Math.random() * 6;
    pos[i * 3 + 2] = (Math.random() - 0.5) * 6;
  }
  flakes.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  const snow = new THREE.Points(flakes, new THREE.PointsMaterial({ color: "#ffffff", size: 0.06 }));
  scene.add(snow);
  return (dt: number) => {
    const p = flakes.getAttribute("position") as THREE.BufferAttribute;
    for (let i = 0; i < n; i++) {
      let y = p.getY(i) - dt * 0.7;
      if (y < 0) y += 6;
      p.setY(i, y);
      p.setX(i, p.getX(i) + Math.sin(y * 2 + i) * dt * 0.05);
    }
    p.needsUpdate = true;
  };
}

function plant(scene: THREE.Scene, x: number, z: number) {
  scene.add(box(0.36, 0.4, 0.36, "#92400e", x, 0.2, z));
  const leaves = new THREE.Mesh(new THREE.SphereGeometry(0.34, 12, 8), new THREE.MeshStandardMaterial({ color: "#15803d" }));
  leaves.position.set(x, 0.72, z);
  leaves.castShadow = true;
  scene.add(leaves);
}

const TALK: Pick<Set3D, "you" | "them" | "enter"> = { you: [-0.7, 0.6, 0.75], them: [0.7, 0.6, -0.75], enter: [-4.6, 0.6, Math.PI / 2] };
const COUNTER: Pick<Set3D, "you" | "them" | "enter"> = { you: [-0.55, 0.75, 0.85], them: [0.9, -0.45, -0.45], enter: [-4, 0.75, Math.PI / 2] };
const still = () => {};

// --- the sets ----------------------------------------------------------------------------------------------------
function lagosStreet(): Set3D {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color("#f6b97a");
  scene.fog = new THREE.Fog("#f6b97a", 10, 24);
  ground(scene, "#3f3a36");
  scene.add(box(40, 0.08, 2.4, "#b9a58b", 0, 0.04, -0.6));
  for (let x = -12; x < 12; x += 1.6) scene.add(box(0.8, 0.02, 0.1, "#facc15", x, 0.011, 2.6, false));
  const shops: [string, string, string, number][] = [
    ["ADEKUNLE PHONES", "#ea580c", "#e8d3b4", -4.2], ["MAMA T FOOD", "#15803d", "#e2c9a6", 0], ["PRINTING & CAC", "#1d4ed8", "#ead7bb", 4.2],
  ];
  for (const [label, colour, wall, x] of shops) {
    scene.add(box(3.9, 3.2, 1, wall, x, 1.6, -2.4));
    scene.add(box(1.1, 1.9, 0.05, "#5b4636", x - 0.9, 0.95, -1.88));
    scene.add(box(1.2, 0.9, 0.05, "#a5d8ff", x + 0.9, 1.35, -1.88));
    scene.add(at(sign(label, colour, 3.4, 0.62), x, 2.55, -1.86));
  }
  scene.add(box(0.12, 4.2, 0.12, "#57534e", -2.1, 2.1, -1.4));
  const sun = new THREE.Mesh(new THREE.CircleGeometry(0.7, 32), new THREE.MeshBasicMaterial({ color: "#fde68a", fog: false }));
  scene.add(at(sun, 5.5, 5.5, -8));
  lights(scene, true, false);
  return { scene, ...TALK, outdoors: true, update: still };
}

function torontoStreet(): Set3D {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color("#a9b8c9");
  scene.fog = new THREE.Fog("#a9b8c9", 8, 20);
  ground(scene, "#f1f5f9");
  scene.add(box(40, 0.06, 2.4, "#cbd5e1", 0, 0.03, -0.6));
  const houses: [string, number][] = [["#7c2d12", -4.4], ["#9a3412", 0.2], ["#57534e", 4.8]];
  for (const [brick, x] of houses) {
    scene.add(box(4.2, 3.4, 1, brick, x, 1.7, -2.6));
    scene.add(box(4.6, 0.25, 1.3, "#f8fafc", x, 3.45, -2.6)); // snow on the roof
    scene.add(box(1, 2, 0.06, "#1e3a8a", x - 0.8, 1, -2.08));
    scene.add(box(1, 0.9, 0.06, "#fef3c7", x + 1, 1.8, -2.07));
  }
  scene.add(box(0.1, 2.6, 0.1, "#334155", 2.6, 1.3, -1.1));
  scene.add(at(sign("BUS STOP", "#dc2626", 0.9, 0.4), 2.6, 2.4, -1.04));
  for (const x of [-2.2, 6.8]) {
    scene.add(box(0.18, 1.4, 0.18, "#57534e", x, 0.7, -1.6));
    const tree = new THREE.Mesh(new THREE.ConeGeometry(0.75, 1.9, 10), new THREE.MeshStandardMaterial({ color: "#14532d" }));
    tree.castShadow = true;
    scene.add(at(tree, x, 2.1, -1.6));
  }
  const fall = snowfall(scene);
  lights(scene, false, false);
  return { scene, ...TALK, outdoors: true, update: (_t, dt) => fall(dt) };
}

function bedroom(canada: boolean): Set3D {
  const scene = new THREE.Scene();
  room(scene, canada ? "#cbd5e1" : "#d6c4a8", canada ? "#78716c" : "#8b5e3c");
  // the bed (a mattress on the floor in Lagos, a frame in Canada)
  scene.add(box(2, canada ? 0.5 : 0.25, 1.3, canada ? "#e2e8f0" : "#f5f5f4", 2.1, canada ? 0.25 : 0.125, -1.6));
  scene.add(box(1.9, 0.08, 1.2, canada ? "#1e40af" : "#b91c1c", 2.1, canada ? 0.54 : 0.29, -1.55));
  // window: night outside, or snow light
  scene.add(box(1.3, 1, 0.05, "#57534e", -1.6, 1.85, -2.42, false));
  scene.add(box(1.15, 0.85, 0.05, canada ? "#bfdbfe" : "#1e293b", -1.6, 1.85, -2.4, false));
  let spin: (t: number) => void = () => {};
  if (canada) {
    scene.add(box(1, 0.6, 0.15, "#f8fafc", -1.6, 0.4, -2.35)); // radiator
    scene.add(box(0.9, 0.75, 0.55, "#a16207", -2.6, 0.375, -1.9)); // desk
    const lamp = new THREE.PointLight("#fde68a", 3, 4);
    scene.add(at(lamp, -2.6, 1.3, -1.8));
  } else {
    scene.add(box(0.8, 1.4, 0.5, "#78350f", -2.8, 0.7, -2)); // wardrobe
    const fan = new THREE.Group();
    for (let i = 0; i < 3; i++) {
      const blade = box(0.9, 0.02, 0.16, "#f5f5f4", 0.45, 0, 0, false);
      const arm = new THREE.Group();
      arm.add(blade);
      arm.rotation.y = (i * Math.PI * 2) / 3;
      fan.add(arm);
    }
    scene.add(at(fan, 0, 2.95, -0.4));
    spin = (t) => { fan.rotation.y = t * 9; };
    const bulb = new THREE.PointLight("#fde68a", 4, 6);
    scene.add(at(bulb, 0, 2.7, 0));
  }
  lights(scene, !canada, true);
  return { scene, ...TALK, enter: [-3.2, 0.6, Math.PI / 2], outdoors: false, update: (t) => spin(t) };
}

function livingRoom(): Set3D {
  const scene = new THREE.Scene();
  room(scene, "#e9d5b5", "#7c4a2d");
  scene.add(box(2.4, 0.5, 0.9, "#7f1d1d", 0, 0.25, -1.8)); // sofa
  scene.add(box(2.4, 0.7, 0.25, "#7f1d1d", 0, 0.75, -2.2));
  for (const s of [-1, 1]) scene.add(box(0.25, 0.7, 0.9, "#7f1d1d", s * 1.3, 0.45, -1.8));
  scene.add(box(1.4, 0.8, 0.06, "#111827", -2.4, 1.5, -2.4)); // TV
  scene.add(box(1.6, 0.5, 0.5, "#78350f", -2.4, 0.25, -2.1));
  scene.add(box(3.2, 0.02, 2, "#b45309", 0, 0.01, 0, false)); // rug
  const clock = new THREE.Mesh(new THREE.CircleGeometry(0.25, 24), new THREE.MeshBasicMaterial({ color: "#f8fafc" }));
  scene.add(at(clock, 2.2, 2.3, -2.43));
  plant(scene, 2.8, -1.9);
  lights(scene, true, true);
  return { scene, ...TALK, enter: [-3.2, 0.6, Math.PI / 2], outdoors: false, update: still };
}

function counterRoom(kind: "office" | "agent-office" | "airport" | "cafe"): Set3D {
  const scene = new THREE.Scene();
  const look = {
    office: { wall: "#e2e8f0", floor: "#94a3b8", counter: "#475569", sign: ["NOW SERVING  A-27", "#1e3a8a"] },
    "agent-office": { wall: "#fde68a", floor: "#a16207", counter: "#7c2d12", sign: ["JAPA TRAVELS & VISA", "#b91c1c"] },
    airport: { wall: "#f1f5f9", floor: "#cbd5e1", counter: "#334155", sign: ["ARRIVALS", "#0f172a"] },
    cafe: { wall: "#fef3c7", floor: "#78350f", counter: "#451a03", sign: ["COFFEE  ·  DONUTS", "#7f1d1d"] },
  }[kind];
  room(scene, look.wall, look.floor);
  scene.add(box(2.4, 1.05, 0.6, look.counter, 1.1, 0.525, 0.05)); // the counter
  scene.add(box(2.5, 0.06, 0.7, "#e5e7eb", 1.1, 1.08, 0.05));
  if (kind === "office" || kind === "airport") {
    const glass = new THREE.Mesh(new THREE.PlaneGeometry(2.3, 0.8),
      new THREE.MeshStandardMaterial({ color: "#bae6fd", transparent: true, opacity: 0.25, roughness: 0.1 }));
    scene.add(at(glass, 1.1, 1.5, 0.05));
  }
  scene.add(at(sign(look.sign[0], look.sign[1], 2.6, 0.5), 0.6, 2.5, -2.43));
  if (kind === "airport") {
    for (const x of [-2.5, -1, 0.5, 2]) scene.add(box(1.3, 1.6, 0.04, "#7dd3fc", x, 1.4, -2.43, false));
  } else if (kind === "agent-office") {
    scene.add(at(sign("CANADA? WE DEY!", "#16a34a", 1.4, 0.9), -2.2, 1.7, -2.43));
  } else if (kind === "cafe") {
    for (const x of [-2.4, -1.6]) scene.add(box(0.35, 0.75, 0.35, "#a16207", x, 0.375, -0.4));
  } else {
    for (let i = 0; i < 3; i++) scene.add(box(0.45, 0.45, 0.45, "#64748b", -2.6 + i * 0.55, 0.225, -1.9));
    plant(scene, 2.9, -1.9);
  }
  lights(scene, kind === "agent-office" || kind === "cafe", true);
  return { scene, ...COUNTER, outdoors: false, update: still };
}

function boardroom(): Set3D {
  const scene = new THREE.Scene();
  room(scene, "#e5e7eb", "#475569");
  scene.add(box(3.2, 0.08, 1.2, "#78350f", 0.4, 0.75, -1.3)); // table
  for (const x of [-0.9, 1.7]) scene.add(box(0.08, 0.75, 1, "#57534e", x, 0.375, -1.3));
  for (const x of [-0.6, 0.4, 1.4]) scene.add(box(0.5, 1, 0.5, "#111827", x, 0.5, -2.1));
  scene.add(box(1.8, 1, 0.05, "#0f172a", 0.4, 2, -2.43, false));
  scene.add(at(sign("Q3 PLAN  ↗", "#0f172a", 1.7, 0.9, "#38bdf8"), 0.4, 2, -2.4));
  lights(scene, false, true);
  return { scene, ...TALK, enter: [-3.2, 0.6, Math.PI / 2], outdoors: false, update: still };
}

function warehouse(): Set3D {
  const scene = new THREE.Scene();
  room(scene, "#a8a29e", "#78716c", 8, 5, 4);
  for (const x of [-2.8, 2.8]) {
    for (const y of [0.05, 1.05, 2.05]) scene.add(box(2, 0.08, 0.9, "#ea580c", x, y, -2));
    for (const y of [0.4, 1.4, 2.4]) for (const dx of [-0.6, 0, 0.6]) scene.add(box(0.5, 0.6, 0.6, "#d6a76a", x + dx, y, -2));
  }
  scene.add(box(1.2, 0.15, 1, "#a16207", 0.3, 0.075, -1.3)); // pallet
  scene.add(box(0.9, 0.7, 0.8, "#d6a76a", 0.3, 0.5, -1.3));
  lights(scene, false, true);
  return { scene, ...TALK, enter: [-3.6, 0.6, Math.PI / 2], outdoors: false, update: still };
}

function church(): Set3D {
  const scene = new THREE.Scene();
  room(scene, "#f5f5f4", "#92400e", 8, 6, 4);
  for (const z of [-0.6, -1.5]) for (const x of [-2.2, 2.2]) scene.add(box(2.2, 0.5, 0.4, "#78350f", x, 0.25, z));
  scene.add(box(0.12, 1.2, 0.06, "#a16207", 0, 2.6, -2.95, false));
  scene.add(box(0.7, 0.12, 0.06, "#a16207", 0, 2.85, -2.95, false));
  for (const x of [-2.6, 2.6]) scene.add(box(0.7, 1.6, 0.04, "#fbbf24", x, 2.2, -2.95, false));
  lights(scene, true, true);
  return { scene, ...TALK, enter: [-3.6, 0.6, Math.PI / 2], outdoors: false, update: still };
}

/** The 3D set for a 2D film set. */
export function buildSet(kind: SetKind): Set3D {
  switch (kind) {
    case "lagos-street": return lagosStreet();
    case "toronto-street": return torontoStreet();
    case "bedroom": return bedroom(false);
    case "canada-room": return bedroom(true);
    case "living-room": return livingRoom();
    case "office": case "agent-office": case "airport": case "cafe": return counterRoom(kind);
    case "boardroom": return boardroom();
    case "warehouse": return warehouse();
    case "church": return church();
  }
}

/** Frees the GPU memory a set used. */
export function disposeSet(s: Set3D) {
  s.scene.traverse((o) => {
    const m = o as THREE.Mesh;
    if (m.geometry) m.geometry.dispose();
    const mats = m.material ? (Array.isArray(m.material) ? m.material : [m.material]) : [];
    for (const mat of mats) {
      (mat as THREE.MeshBasicMaterial).map?.dispose();
      mat.dispose();
    }
  });
}
