"use client";

import { useEffect } from "react";
import * as THREE from "three";
import { useThree } from "@react-three/fiber";
import * as THREE from "three";

type Mode = "quick" | "watch" | "mayhem";

function Stall({ position, colours }: { position: [number, number, number]; colours: string[] }) {
  return (
    <group position={position}>
      <mesh position={[0, 1.05, 0]} castShadow receiveShadow><boxGeometry args={[3.1, 0.22, 1.35]} /><meshStandardMaterial color="#765039" /></mesh>
      {[-1.35, 1.35].map((x) => <mesh key={x} position={[x, 1.2, -0.48]} castShadow><boxGeometry args={[0.16, 2.35, 0.16]} /><meshStandardMaterial color="#60402c" /></mesh>)}
      {Array.from({ length: 8 }, (_, i) => <mesh key={i} position={[-1.42 + (i + 0.5) * (3.25 / 8), 2.25, -0.48]} castShadow><boxGeometry args={[3.25 / 8, 0.12, 1.35]} /><meshStandardMaterial color={colours[i % colours.length]} /></mesh>)}
      {[-0.85, 0.85].map((x) => <mesh key={x} position={[x, 0.37, 0.04]} castShadow><boxGeometry args={[0.8, 0.45, 0.55]} /><meshStandardMaterial color="#9b6234" /></mesh>)}
      {Array.from({ length: 10 }, (_, i) => <mesh key={i} position={[(i < 5 ? -1.18 : 0.45) + (i % 5) * 0.2, 1.24, 0.08]} castShadow><sphereGeometry args={[0.13, 12, 10]} /><meshStandardMaterial color={["#e64b32", "#f0b72f", "#65a84c"][i % 3]} /></mesh>)}
    </group>
  );
}

function Person({ position, shirt, skin, scale = 1 }: { position: [number, number, number]; shirt: string; skin: string; scale?: number }) {
  return (
    <group position={position} scale={scale}>
      <mesh position={[0, 0.88, 0]} castShadow><capsuleGeometry args={[0.28, 0.62, 4, 8]} /><meshStandardMaterial color={shirt} /></mesh>
      <mesh position={[0, 1.52, 0]} castShadow><sphereGeometry args={[0.22, 16, 12]} /><meshStandardMaterial color={skin} /></mesh>
      <mesh position={[0, 1.58, 0]}><sphereGeometry args={[0.225, 16, 10, 0, Math.PI * 2, 0, Math.PI * 0.56]} /><meshStandardMaterial color="#21150f" /></mesh>
      <mesh position={[0, 0.28, 0]} castShadow><boxGeometry args={[0.34, 0.48, 0.25]} /><meshStandardMaterial color="#282c36" /></mesh>
    </group>
  );
}

function MarketCameraControls() {
  const { camera, gl } = useThree();
  useEffect(() => {
    let yaw = 0;
    let dragging = false;
    let lastX = 0;
    const update = () => {
      camera.position.set(Math.sin(yaw) * 14, 7.1, Math.cos(yaw) * 14);
      camera.lookAt(0, 1.05, 0);
    };
    update();
    const down = (event: PointerEvent) => { dragging = true; lastX = event.clientX; };
    const move = (event: PointerEvent) => { if (!dragging) return; yaw += (event.clientX - lastX) * 0.006; lastX = event.clientX; update(); };
    const up = () => { dragging = false; };
    const element = gl.domElement;
    element.addEventListener("pointerdown", down);
    element.addEventListener("pointermove", move);
    element.addEventListener("pointerup", up);
    element.addEventListener("pointercancel", up);
    return () => {
      element.removeEventListener("pointerdown", down);
      element.removeEventListener("pointermove", move);
      element.removeEventListener("pointerup", up);
      element.removeEventListener("pointercancel", up);
    };
  }, [camera, gl]);
  return null;
}

export function MarketHustleScene({ mode }: { mode: Mode; round: number }) {
  return (
    <>
      <MarketCameraControls />
      <hemisphereLight args={["#ffe8c7", "#5d4938", 2]} />
      <directionalLight position={[-5, 12, 7]} intensity={2.3} castShadow shadow-mapSize-width={1024} shadow-mapSize-height={1024} />
      <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow><planeGeometry args={[48, 48]} /><meshStandardMaterial color="#b98a59" /></mesh>
      {Array.from({ length: 5 }, (_, i) => <mesh key={i} position={[(i - 2) * 1.8, 0.012, 0]}><boxGeometry args={[0.035, 0.012, 22]} /><meshStandardMaterial color="#8c6749" /></mesh>)}
      <Stall position={[-5.2, 0, -3.3]} colours={["#287b63", "#f2d49b"]} />
      <Stall position={[5.2, 0, -3.3]} colours={["#b94332", "#f4d6ad"]} />
      <Stall position={[-5.2, 0, 4]} colours={["#d9a42e", "#397c66"]} />
      <Stall position={[5.2, 0, 4]} colours={["#3d6694", "#f0d4a2"]} />
      {Array.from({ length: 8 }, (_, i) => <mesh key={i} position={[i % 2 ? 3.25 : -3.25, 0.28, -1.8 + Math.floor(i / 2) * 1.45]} rotation={[0, (i % 3) * 0.12, 0]} castShadow><boxGeometry args={[0.72, 0.55, 0.65]} /><meshStandardMaterial color="#875b36" /></mesh>)}
      <mesh position={[-2.8, 0.38, 5.3]} scale={[1, 0.75, 1]} castShadow><sphereGeometry args={[0.55, 18, 14]} /><meshStandardMaterial color="#c5a16c" /></mesh>
      <mesh position={[2.7, 0.28, 5.2]} castShadow><cylinderGeometry args={[0.48, 0.38, 0.55, 16, 1, true]} /><meshStandardMaterial color="#8d572e" side={THREE.DoubleSide} /></mesh>
      {[
        [-1.6, -5.5, "#2b7891", "#8a5438"], [1.5, -6.8, "#b94736", "#6c402d"],
        [-2.2, 3.3, "#6e4d9b", "#9b6345"], [2.1, 2.8, "#2c8b63", "#75452f"], [0.1, 7, "#d19a27", "#87553a"],
      ].map(([x, z, shirt, skin], i) => <Person key={i} position={[Number(x), 0, Number(z)]} shirt={String(shirt)} skin={String(skin)} scale={0.9} />)}
      <Person position={[0, 0, 5.9]} shirt="#2457a6" skin="#9a6448" scale={1.1} />
      <mesh position={[0.37, 1.02, 6.12]} castShadow><boxGeometry args={[0.46, 0.52, 0.24]} /><meshStandardMaterial color="#282b35" /></mesh>
      <mesh position={[0, 3.6, -8.2]}><planeGeometry args={[4.8, 1.2]} /><meshBasicMaterial color={mode === "mayhem" ? "#572d1c" : "#572d1c"} /></mesh>
    </>
  );
}
