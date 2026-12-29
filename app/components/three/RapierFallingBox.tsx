"use client";

import { useState } from "react";
import { Physics, RigidBody } from "@react-three/rapier";
import { JapaCanvas } from "./JapaCanvas";

function FallingBox({ onHit }: { onHit: () => void }) {
  return (
    <RigidBody position={[0, 4, 0]} colliders="cuboid" restitution={0.15} onCollisionEnter={onHit}>
      <mesh castShadow>
        <boxGeometry args={[0.9, 0.9, 0.9]} />
        <meshStandardMaterial color="#f59e0b" />
      </mesh>
    </RigidBody>
  );
}

export function RapierFallingBox() {
  const [collisions, setCollisions] = useState(0);
  return (
    <section className="space-y-3">
      <div className="flex items-center justify-between text-sm text-zinc-200">
        <span>Rapier collision test</span>
        <span aria-live="polite">Collisions detected: {collisions}</span>
      </div>
      <JapaCanvas className="h-72 w-full overflow-hidden rounded-xl" cameraPosition={[5, 4, 7]} background="#182235">
        <ambientLight intensity={0.8} />
        <directionalLight position={[4, 8, 5]} intensity={2} castShadow />
        <Physics gravity={[0, -9.81, 0]}>
          <RigidBody type="fixed" colliders="cuboid">
            <mesh position={[0, -0.25, 0]} receiveShadow>
              <boxGeometry args={[8, 0.5, 8]} />
              <meshStandardMaterial color="#64748b" />
            </mesh>
          </RigidBody>
          <FallingBox onHit={() => setCollisions((n) => n + 1)} />
        </Physics>
      </JapaCanvas>
      <p className="text-xs text-zinc-400">The box should fall under gravity, hit the fixed floor, and increment the collision counter. Reload to repeat.</p>
    </section>
  );
}
