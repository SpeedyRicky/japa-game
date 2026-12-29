"use client";

import { useEffect, useRef, useState } from "react";
import * as THREE from "three";

type MarketMode = "quick" | "watch" | "mayhem";

function makeMaterial(color: number, roughness = 0.82) {
  return new THREE.MeshStandardMaterial({ color, roughness });
}

function addBox(parent: THREE.Group, size: [number, number, number], color: number, position: [number, number, number], material?: THREE.Material) {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(...size), material ?? makeMaterial(color));
  mesh.position.set(...position);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
}

function addPerson(parent: THREE.Group, x: number, z: number, shirt: number, skin: number, scale = 1) {
  const person = new THREE.Group();
  person.position.set(x, 0, z);
  person.scale.setScalar(scale);
  const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.28, 0.62, 4, 8), makeMaterial(shirt));
  body.position.y = 0.88;
  body.castShadow = true;
  person.add(body);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.22, 16, 12), makeMaterial(skin));
  head.position.y = 1.52;
  head.castShadow = true;
  person.add(head);
  const hair = new THREE.Mesh(new THREE.SphereGeometry(0.225, 16, 10, 0, Math.PI * 2, 0, Math.PI * 0.56), makeMaterial(0x21150f));
  hair.position.y = 1.58;
  person.add(hair);
  const legs = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.48, 0.25), makeMaterial(0x282c36));
  legs.position.y = 0.28;
  person.add(legs);
  parent.add(person);
  return person;
}

function addFruit(parent: THREE.Group, x: number, y: number, z: number, color: number) {
  const fruit = new THREE.Mesh(new THREE.SphereGeometry(0.13, 12, 10), makeMaterial(color));
  fruit.position.set(x, y, z);
  fruit.scale.set(1, 0.88, 1);
  fruit.castShadow = true;
  parent.add(fruit);
}

function buildStall(scene: THREE.Scene, x: number, z: number, colors: number[]) {
  const stall = new THREE.Group();
  stall.position.set(x, 0, z);
  addBox(stall, [3.1, 0.22, 1.35], 0x765039, [0, 1.05, 0]);
  addBox(stall, [0.16, 2.35, 0.16], 0x60402c, [-1.35, 1.2, -0.48]);
  addBox(stall, [0.16, 2.35, 0.16], 0x60402c, [1.35, 1.2, -0.48]);
  const roof = new THREE.Group();
  roof.position.set(0, 2.25, -0.48);
  const stripe = 8;
  for (let i = 0; i < stripe; i++) {
    const panel = new THREE.Mesh(new THREE.BoxGeometry(3.25 / stripe, 0.12, 1.35), makeMaterial(colors[i % colors.length]));
    panel.position.x = -1.42 + (i + 0.5) * (3.25 / stripe);
    panel.castShadow = true;
    roof.add(panel);
  }
  stall.add(roof);
  addBox(stall, [0.8, 0.45, 0.55], 0x9b6234, [-0.85, 0.37, 0.04]);
  addBox(stall, [0.8, 0.45, 0.55], 0x9b6234, [0.85, 0.37, 0.04]);
  for (let i = 0; i < 5; i++) {
    addFruit(stall, -1.18 + i * 0.2, 1.24, 0.08, [0xe64b32, 0xf0b72f, 0x65a84c][i % 3]);
    addFruit(stall, 0.45 + i * 0.2, 1.24, 0.08, [0xf0b72f, 0x65a84c, 0xe64b32][i % 3]);
  }
  scene.add(stall);
}

export function MarketHustle3D({ mode, round }: { mode: MarketMode; round: number }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false, powerPreference: "high-performance" });
    } catch {
      setFailed(true);
      return;
    }

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(mode === "mayhem" ? 0xd48a4d : 0xe7b77a);
    scene.fog = new THREE.Fog(0xe7b77a, 18, 42);
    const camera = new THREE.PerspectiveCamera(48, 1, 0.1, 100);
    let yaw = 0;
    let dragging = false;
    let lastX = 0;
    const target = new THREE.Vector3(0, 1.05, 0);
    const updateCamera = () => {
      camera.position.set(Math.sin(yaw) * 14, 7.1, Math.cos(yaw) * 14);
      camera.lookAt(target);
    };
    updateCamera();

    scene.add(new THREE.HemisphereLight(0xffe8c7, 0x5d4938, 2.0));
    const sun = new THREE.DirectionalLight(0xfff1d7, 2.3);
    sun.position.set(-5, 12, 7);
    sun.castShadow = true;
    sun.shadow.mapSize.set(1024, 1024);
    scene.add(sun);

    const ground = new THREE.Mesh(new THREE.PlaneGeometry(48, 48), makeMaterial(0xb98a59));
    ground.rotation.x = -Math.PI / 2;
    ground.receiveShadow = true;
    scene.add(ground);
    for (let i = -2; i <= 2; i++) {
      const strip = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.012, 22), makeMaterial(0x8c6749));
      strip.position.set(i * 1.8, 0.012, 0);
      scene.add(strip);
    }

    buildStall(scene, -5.2, -3.3, [0x287b63, 0xf2d49b]);
    buildStall(scene, 5.2, -3.3, [0xb94332, 0xf4d6ad]);
    buildStall(scene, -5.2, 4.0, [0xd9a42e, 0x397c66]);
    buildStall(scene, 5.2, 4.0, [0x3d6694, 0xf0d4a2]);

    const crateMat = makeMaterial(0x875b36);
    for (let i = 0; i < 8; i++) {
      const crate = addBox(scene as unknown as THREE.Group, [0.72, 0.55, 0.65], 0x875b36, [i % 2 ? 3.25 : -3.25, 0.28, -1.8 + Math.floor(i / 2) * 1.45], crateMat);
      crate.rotation.y = (i % 3) * 0.12;
    }
    const sack = new THREE.Mesh(new THREE.SphereGeometry(0.55, 18, 14), makeMaterial(0xc5a16c));
    sack.scale.set(1, 0.75, 1);
    sack.position.set(-2.8, 0.38, 5.3);
    scene.add(sack);
    const basket = new THREE.Mesh(new THREE.CylinderGeometry(0.48, 0.38, 0.55, 16, 1, true), makeMaterial(0x8d572e));
    basket.position.set(2.7, 0.28, 5.2);
    scene.add(basket);
    for (let i = 0; i < 6; i++) addFruit(scene as unknown as THREE.Group, 2.45 + (i % 3) * 0.22, 0.63, 5.05 + Math.floor(i / 3) * 0.22, [0xe94b35, 0xeab536, 0x5c9a4e][i % 3]);

    const crowd = [
      addPerson(scene as unknown as THREE.Group, -1.6, -5.5, 0x2b7891, 0x8a5438, 0.9),
      addPerson(scene as unknown as THREE.Group, 1.5, -6.8, 0xb94736, 0x6c402d, 1.05),
      addPerson(scene as unknown as THREE.Group, -2.2, 3.3, 0x6e4d9b, 0x9b6345, 0.92),
      addPerson(scene as unknown as THREE.Group, 2.1, 2.8, 0x2c8b63, 0x75452f, 0.95),
      addPerson(scene as unknown as THREE.Group, 0.1, 7.0, 0xd19a27, 0x87553a, 0.88),
    ];
    const player = addPerson(scene as unknown as THREE.Group, 0, 5.9, 0x2457a6, 0x9a6448, 1.1);
    const bag = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.52, 0.24), makeMaterial(0x282b35));
    bag.position.set(0.34, 1.02, 0.22);
    bag.castShadow = true;
    player.add(bag);

    const signCanvas = document.createElement("canvas");
    signCanvas.width = 512; signCanvas.height = 128;
    const ctx = signCanvas.getContext("2d");
    if (ctx) {
      ctx.fillStyle = "#572d1c"; ctx.fillRect(0, 0, 512, 128);
      ctx.fillStyle = "#ffe0a3"; ctx.font = "900 58px sans-serif"; ctx.textAlign = "center";
      ctx.fillText("OJA  •  MARKET", 256, 82);
    }
    const signTexture = new THREE.CanvasTexture(signCanvas);
    const sign = new THREE.Mesh(new THREE.PlaneGeometry(4.8, 1.2), new THREE.MeshBasicMaterial({ map: signTexture }));
    sign.position.set(0, 3.6, -8.2);
    scene.add(sign);

    let pointerDownX = 0;
    const onDown = (event: PointerEvent) => { dragging = true; lastX = event.clientX; pointerDownX = event.clientX; canvas.setPointerCapture(event.pointerId); };
    const onMove = (event: PointerEvent) => {
      if (!dragging) return;
      yaw += (event.clientX - lastX) * 0.006;
      lastX = event.clientX;
      updateCamera();
    };
    const onUp = () => { dragging = false; };
    canvas.addEventListener("pointerdown", onDown);
    canvas.addEventListener("pointermove", onMove);
    canvas.addEventListener("pointerup", onUp);
    canvas.addEventListener("pointercancel", onUp);

    let frame = 0;
    let animation = 0;
    const resize = () => {
      const width = Math.max(1, canvas.clientWidth);
      const height = Math.max(1, canvas.clientHeight);
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.6));
      renderer.setSize(width, height, false);
      camera.aspect = width / height;
      camera.updateProjectionMatrix();
    };
    const observer = new ResizeObserver(resize);
    observer.observe(canvas);
    resize();
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    const tick = () => {
      animation = window.requestAnimationFrame(tick);
      frame += 0.012;
      crowd.forEach((person, index) => {
        person.position.x += Math.sin(frame * 0.55 + index * 1.7) * 0.0025;
        person.rotation.y = Math.sin(frame * 0.8 + index) * 0.16;
      });
      player.position.x = Math.sin(frame * 0.35) * 0.16;
      player.rotation.y = Math.sin(frame * 0.55) * 0.12;
      if (mode === "mayhem") {
        sack.rotation.y = Math.sin(frame * 2) * 0.18;
        basket.rotation.y = Math.sin(frame * 1.4) * 0.12;
      }
      renderer.render(scene, camera);
    };
    tick();

    return () => {
      window.cancelAnimationFrame(animation);
      observer.disconnect();
      canvas.removeEventListener("pointerdown", onDown);
      canvas.removeEventListener("pointermove", onMove);
      canvas.removeEventListener("pointerup", onUp);
      canvas.removeEventListener("pointercancel", onUp);
      scene.traverse((object) => {
        if (object instanceof THREE.Mesh) {
          object.geometry.dispose();
          const materials = Array.isArray(object.material) ? object.material : [object.material];
          materials.forEach((material) => {
            const texture = (material as THREE.MeshStandardMaterial).map;
            texture?.dispose();
            material.dispose();
          });
        }
      });
      renderer.dispose();
    };
  }, [mode, round]);

  return (
    <div className="relative mt-5 overflow-hidden rounded-2xl border border-orange-200/25 bg-[#b98a59]">
      {failed ? (
        <div className="flex h-64 items-center justify-center bg-gradient-to-br from-amber-800 to-orange-950 p-6 text-center text-sm text-orange-50">
          Your device could not start the 3D market view. The challenge remains playable below.
        </div>
      ) : (
        <canvas ref={canvasRef} aria-label="Interactive 3D Nigerian market scene. Drag to look around." className="block h-64 w-full touch-pan-y sm:h-[300px]" />
      )}
      <div className="pointer-events-none absolute left-3 top-3 rounded-full border border-white/20 bg-black/45 px-3 py-1.5 text-[10px] font-black uppercase tracking-[0.16em] text-white">
        Oja market · 3D
      </div>
      <div className="pointer-events-none absolute bottom-3 right-3 rounded-full bg-black/45 px-3 py-1.5 text-[10px] font-semibold text-white/90">
        Drag to look around · Day {round + 1}
      </div>
    </div>
  );
}
