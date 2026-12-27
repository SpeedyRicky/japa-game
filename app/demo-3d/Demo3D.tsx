"use client";
// A demo of the game with the 3D cast (art/3d): a Lagos Life moment. Tolu walks down a Lagos street, the choice
// card comes up, and choosing "Call Sister Morenike" cuts to a split-screen call with Hamilton.
import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";

type Actor = { root: THREE.Object3D; mixer: THREE.AnimationMixer; play: (name: string, fade?: number) => void };

const CHOICES = [
  "Danfo to Computer Village, Ikeja and hunt remote jobs",
  "Call Sister Morenike in Hamilton about the visa story",
  "Sleep. Waka the street when dusk is cheaper.",
];

async function loadActor(url: string): Promise<Actor> {
  const gltf = await new GLTFLoader().loadAsync(url);
  const root = gltf.scene;
  root.traverse((o) => {
    if ((o as THREE.Mesh).isMesh) o.castShadow = true;
  });
  const mixer = new THREE.AnimationMixer(root);
  let current: THREE.AnimationAction | null = null;
  const play = (name: string, fade = 0.3) => {
    const clip = THREE.AnimationClip.findByName(gltf.animations, name);
    if (!clip) return;
    const next = mixer.clipAction(clip);
    if (next === current) return;
    next.reset().play();
    if (current) current.crossFadeTo(next, fade, false);
    current = next;
  };
  return { root, mixer, play };
}

function signTexture(text: string, bg: string) {
  const c = document.createElement("canvas");
  c.width = 512;
  c.height = 128;
  const g = c.getContext("2d")!;
  g.fillStyle = bg;
  g.fillRect(0, 0, 512, 128);
  g.fillStyle = "#ffffff";
  g.font = "bold 58px Arial, sans-serif";
  g.textAlign = "center";
  g.textBaseline = "middle";
  g.fillText(text, 256, 68);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function box(w: number, h: number, d: number, color: string, x: number, y: number, z: number) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshStandardMaterial({ color, roughness: 0.9 }));
  m.position.set(x, y, z);
  m.receiveShadow = true;
  m.castShadow = true;
  return m;
}

/** The Lagos street, in the 2D game's colours: warm dusk sky, shop fronts with painted signs, a road with dashes. */
function lagosSet(scene: THREE.Scene) {
  scene.background = new THREE.Color("#f6b97a");
  scene.fog = new THREE.Fog("#f6b97a", 9, 22);
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(40, 20), new THREE.MeshStandardMaterial({ color: "#3f3a36" }));
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  scene.add(ground);
  scene.add(box(40, 0.08, 2.2, "#b9a58b", 0, 0.04, -0.6)); // pavement
  for (let x = -12; x < 12; x += 1.6) scene.add(box(0.8, 0.02, 0.1, "#facc15", x, 0.011, 2.2)); // road dashes
  const shops: [string, string, string, number][] = [
    ["ADEKUNLE PHONES", "#ea580c", "#e8d3b4", -4.2],
    ["MAMA T FOOD", "#15803d", "#e2c9a6", 0],
    ["PRINTING & CAC", "#1d4ed8", "#ead7bb", 4.2],
  ];
  for (const [label, signColor, wall, x] of shops) {
    scene.add(box(3.9, 3.2, 1, wall, x, 1.6, -2.4));
    scene.add(box(1.1, 1.9, 0.05, "#5b4636", x - 0.9, 0.95, -1.88)); // door
    scene.add(box(1.2, 0.9, 0.05, "#a5d8ff", x + 0.9, 1.35, -1.88)); // window
    const sign = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 0.62), new THREE.MeshBasicMaterial({ map: signTexture(label, signColor) }));
    sign.position.set(x, 2.55, -1.86);
    scene.add(sign);
  }
  scene.add(box(0.12, 4.2, 0.12, "#57534e", -2.1, 2.1, -1.4)); // pole
  const wire = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 12, 6), new THREE.MeshBasicMaterial({ color: "#292524" }));
  wire.rotation.z = Math.PI / 2;
  wire.position.set(0, 4.0, -1.4);
  scene.add(wire);
  const sun = new THREE.Mesh(new THREE.CircleGeometry(0.7, 32), new THREE.MeshBasicMaterial({ color: "#fde68a", fog: false }));
  sun.position.set(5.5, 5.5, -8);
  scene.add(sun);
}

/** Hamilton in winter: grey-blue sky, snow on the ground, a house front and falling snow. */
function hamiltonSet(scene: THREE.Scene) {
  scene.background = new THREE.Color("#a9b8c9");
  scene.fog = new THREE.Fog("#a9b8c9", 7, 18);
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(30, 20), new THREE.MeshStandardMaterial({ color: "#f1f5f9" }));
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  scene.add(ground);
  scene.add(box(5, 3, 1, "#7c2d12", 0.4, 1.5, -2.6)); // brick house
  scene.add(box(1, 2, 0.06, "#1e3a8a", 0.4, 1, -2.08));
  scene.add(box(5.4, 0.25, 1.3, "#f8fafc", 0.4, 3.1, -2.6)); // snow on the roof
  for (const x of [-1.4, 2.2]) scene.add(box(1, 0.9, 0.06, "#fef3c7", x, 1.7, -2.07));
  for (const x of [-3.4, 3.6]) {
    scene.add(box(0.18, 1.4, 0.18, "#57534e", x, 0.7, -1.6));
    const tree = new THREE.Mesh(new THREE.ConeGeometry(0.75, 1.9, 10), new THREE.MeshStandardMaterial({ color: "#14532d" }));
    tree.position.set(x, 2.1, -1.6);
    tree.castShadow = true;
    scene.add(tree);
  }
  const flakes = new THREE.BufferGeometry();
  const pos = new Float32Array(600 * 3);
  for (let i = 0; i < 600; i++) {
    pos[i * 3] = (Math.random() - 0.5) * 12;
    pos[i * 3 + 1] = Math.random() * 6;
    pos[i * 3 + 2] = (Math.random() - 0.5) * 6;
  }
  flakes.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  const snow = new THREE.Points(flakes, new THREE.PointsMaterial({ color: "#ffffff", size: 0.06 }));
  snow.name = "snow";
  scene.add(snow);
}

function lights(scene: THREE.Scene, warm: boolean) {
  scene.add(new THREE.HemisphereLight(warm ? "#fff3e0" : "#e0f2fe", warm ? "#5b4636" : "#94a3b8", 1.6));
  const key = new THREE.DirectionalLight(warm ? "#ffe2b8" : "#ffffff", warm ? 2.4 : 1.6);
  key.position.set(-3, 6, 5);
  key.castShadow = true;
  key.shadow.mapSize.set(1024, 1024);
  key.shadow.camera.left = -6;
  key.shadow.camera.right = 6;
  key.shadow.camera.top = 6;
  key.shadow.camera.bottom = -2;
  scene.add(key);
}

type Phase = "walk" | "choose" | "call" | "result";

export function Demo3D() {
  const host = useRef<HTMLDivElement>(null);
  const [phase, setPhase] = useState<Phase>("walk");
  const [subtitle, setSubtitle] = useState<{ who: string; text: string } | null>(null);
  const [picked, setPicked] = useState<number | null>(null);
  const chooseRef = useRef<(i: number) => void>(() => {});

  useEffect(() => {
    const el = host.current;
    if (!el) return;
    const renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    el.appendChild(renderer.domElement);

    const lagos = new THREE.Scene();
    lagosSet(lagos);
    lights(lagos, true);
    const canada = new THREE.Scene();
    hamiltonSet(canada);
    lights(canada, false);
    const cam = new THREE.PerspectiveCamera(40, 1, 0.1, 60);
    const cam2 = new THREE.PerspectiveCamera(40, 1, 0.1, 60);
    cam2.position.set(0.6, 1.3, 3.9);
    cam2.lookAt(0, 0.95, 0);

    let tolu: Actor | null = null;
    let roommate: Actor | null = null;
    let stranger: Actor | null = null;
    let sister: Actor | null = null;
    let disposed = false;
    let mode: Phase = "walk";
    let t0 = performance.now();
    const timers: number[] = [];
    const later = (ms: number, fn: () => void) => timers.push(window.setTimeout(fn, ms));

    Promise.all(["tolu", "roommate", "stranger", "morenike"].map((id) => loadActor(`/3d/${id}.glb`))).then(([a, b, c, d]) => {
      if (disposed) return;
      tolu = a;
      roommate = b;
      stranger = c;
      sister = d;
      tolu.root.position.set(-4.5, 0, 0);
      tolu.root.rotation.y = Math.PI / 2; // face along the street (+X)
      tolu.play("walk", 0);
      roommate.root.position.set(2.1, 0, -0.9);
      roommate.root.rotation.y = -0.5;
      roommate.play("idle", 0);
      stranger.root.position.set(5, 0, -1.25);
      stranger.root.rotation.y = -Math.PI / 2;
      stranger.play("walk", 0);
      stranger.root.scale.setScalar(0.92);
      lagos.add(tolu.root, roommate.root, stranger.root);
      sister.root.position.set(0, 0, 0);
      sister.play("idle", 0);
      canada.add(sister.root);
      t0 = performance.now();
    });

    chooseRef.current = (i: number) => {
      if (mode !== "choose") return;
      setPicked(i);
      later(700, () => {
        mode = "call";
        setPhase("call");
        tolu?.root.rotation.set(0, 0.15, 0);
        tolu?.root.position.set(0, 0, 0.6);
        tolu?.play("idle");
        sister?.play("wave");
        setSubtitle({ who: "SISTER MORENIKE", text: "Hello? Hello? The network is bad… okay, I can hear you now." });
        later(3400, () => {
          tolu?.play("wave");
          sister?.play("idle");
          setSubtitle({ who: "TOLU", text: "Sister, I want to start the paper trail. Talk me through it." });
        });
        later(6800, () => {
          sister?.play("cheer");
          tolu?.play("cheer");
          setSubtitle({ who: "SISTER MORENIKE", text: "Now this one makes sense. I'm telling the whole family group." });
        });
        later(10200, () => {
          mode = "result";
          setPhase("result");
          setSubtitle(null);
        });
      });
    };

    const clock = new THREE.Clock();
    let raf = 0;
    const frame = () => {
      raf = requestAnimationFrame(frame);
      const dt = Math.min(clock.getDelta(), 0.05);
      const w = el.clientWidth;
      const h = el.clientHeight;
      renderer.setSize(w, h, false);
      [tolu, roommate, stranger, sister].forEach((a) => a?.mixer.update(dt));
      const t = (performance.now() - t0) / 1000;

      if (stranger) {
        stranger.root.position.x -= dt * 0.9;
        if (stranger.root.position.x < -6.5) stranger.root.position.x = 6.5;
      }
      if (mode === "walk" || mode === "choose") {
        if (tolu && mode === "walk") {
          const x = Math.min(-0.2, -4.5 + t * 1.15);
          tolu.root.position.x = x;
          if (x >= -0.2) {
            tolu.play("idle");
            tolu.root.rotation.y = 0.25;
            roommate?.play("wave");
            mode = "choose";
            setPhase("choose");
            setSubtitle({ who: "TOLU", text: "Everybody has advice. Nobody is paying the fees." });
          }
        }
        const k = Math.min(1, t / 4.5);
        const tx = tolu ? tolu.root.position.x : -2;
        // a phone held upright sees less width, so the camera stands further back and keeps Tolu centred
        const back = w < h ? 1.55 : 1;
        cam.position.set(tx * 0.9 + 0.3, 1.6 + 0.2 * (back - 1), (6.2 - 1.6 * k) * back);
        cam.lookAt(tx * 0.9, 0.95, 0);
        cam.aspect = w / h;
        cam.updateProjectionMatrix();
        renderer.setScissorTest(false);
        renderer.setViewport(0, 0, w, h);
        renderer.render(lagos, cam);
      } else {
        // the call: Lagos on top, Hamilton below (side by side on a wide screen)
        const snow = canada.getObjectByName("snow") as THREE.Points | undefined;
        if (snow) {
          const p = snow.geometry.attributes.position as THREE.BufferAttribute;
          for (let i = 0; i < p.count; i++) {
            const y = p.getY(i) - dt * 0.6;
            p.setY(i, y < 0 ? 6 : y);
          }
          p.needsUpdate = true;
        }
        const tall = h > w;
        const a = tall ? { x: 0, y: h / 2, w, h: h / 2 } : { x: 0, y: 0, w: w / 2, h };
        const b = tall ? { x: 0, y: 0, w, h: h / 2 } : { x: w / 2, y: 0, w: w / 2, h };
        renderer.setScissorTest(true);
        cam.position.set(0.5, 1.3, 4.1);
        cam.lookAt(0, 0.95, 0.6);
        cam.aspect = a.w / a.h;
        cam.updateProjectionMatrix();
        renderer.setViewport(a.x, a.y, a.w, a.h);
        renderer.setScissor(a.x, a.y, a.w, a.h);
        renderer.render(lagos, cam);
        cam2.aspect = b.w / b.h;
        cam2.updateProjectionMatrix();
        renderer.setViewport(b.x, b.y, b.w, b.h);
        renderer.setScissor(b.x, b.y, b.w, b.h);
        renderer.render(canada, cam2);
      }
    };
    frame();
    return () => {
      disposed = true;
      cancelAnimationFrame(raf);
      timers.forEach((id) => window.clearTimeout(id));
      renderer.dispose();
      el.removeChild(renderer.domElement);
    };
  }, []);

  return (
    <main className="relative h-[100dvh] w-full overflow-hidden bg-black text-white">
      <div ref={host} className="absolute inset-0 [&>canvas]:h-full [&>canvas]:w-full" />
      <div className="pointer-events-none absolute inset-x-0 top-0 flex items-center justify-between p-4">
        <span className="rounded-full bg-black/55 px-3 py-1 text-xs font-bold tracking-widest text-amber-300">
          {phase === "call" || phase === "result" ? "LAGOS ⇄ HAMILTON" : "YABA · LAGOS"}
        </span>
        <span className="rounded-full bg-black/55 px-3 py-1 text-[11px] font-semibold text-zinc-200">3D demo</span>
      </div>
      {phase === "call" ? (
        <span className="pointer-events-none absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 rounded-full bg-black/70 px-3 py-1 text-[11px] font-bold tracking-widest text-white">
          ON THE PHONE
        </span>
      ) : null}
      {subtitle ? (
        <div className={`pointer-events-none absolute inset-x-4 mx-auto max-w-md rounded-2xl bg-black/65 px-4 py-2.5 text-center ${phase === "choose" ? "top-16" : "bottom-6 sm:bottom-10"}`}>
          <p className="text-[11px] font-black tracking-[0.2em] text-amber-300">{subtitle.who}</p>
          <p className="mt-1 text-base font-bold leading-snug text-white">
            {subtitle.text}
          </p>
        </div>
      ) : null}
      {phase === "choose" ? (
        <div className="absolute inset-x-3 bottom-3 rounded-2xl border border-white/10 bg-zinc-950/90 p-3 shadow-2xl backdrop-blur">
          <p className="px-1 pb-2 text-[11px] font-bold uppercase tracking-widest text-amber-300">Waka, danfo, call Morenike.</p>
          <ul className="space-y-2">
            {CHOICES.map((c, i) => (
              <li key={c}>
                <button
                  type="button"
                  onClick={() => chooseRef.current(i)}
                  className={`flex w-full items-start gap-3 rounded-xl border px-3 py-2.5 text-left text-sm font-semibold transition ${picked === i ? "border-amber-300 bg-amber-300/15" : "border-white/10 bg-white/5"}`}
                >
                  <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-md bg-white/10 text-[11px]">{i + 1}</span>
                  {c}
                </button>
              </li>
            ))}
          </ul>
          <p className="px-1 pt-2 text-[10px] text-zinc-500">Demo: any choice plays the call with Sister Morenike.</p>
        </div>
      ) : null}
      {phase === "result" ? (
        <div className="absolute inset-x-6 bottom-8 rounded-2xl border border-emerald-400/30 bg-zinc-950/90 p-4 text-center">
          <p className="text-xs font-bold tracking-widest text-emerald-300">WHAT CHANGED</p>
          <div className="mt-2 flex justify-center gap-2 text-sm font-bold">
            <span className="rounded-full bg-rose-500/20 px-3 py-1 text-rose-200">−₦2,000 cash</span>
            <span className="rounded-full bg-emerald-500/20 px-3 py-1 text-emerald-200">+4 papers</span>
          </div>
          <a href="/demo-3d" className="mt-3 inline-block text-xs font-semibold text-zinc-300 underline">Play the demo again</a>
        </div>
      ) : null}
    </main>
  );
}
