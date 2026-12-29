"use client";

import type { ReactNode } from "react";
import { Canvas } from "@react-three/fiber";

export interface JapaCanvasProps {
  children: ReactNode;
  className?: string;
  cameraPosition?: [number, number, number];
  fov?: number;
  background?: string;
}

/**
 * Shared, mobile-conscious R3F surface. Keep game UI outside this component;
 * scenes are presentation only and must not own story state or rewards.
 */
export function JapaCanvas({
  children,
  className,
  cameraPosition = [0, 5, 12],
  fov = 48,
  background = "#d8a66f",
}: JapaCanvasProps) {
  return (
    <div className={className ?? "relative h-64 w-full overflow-hidden"}>
      <Canvas
        shadows
        dpr={[1, 1.5]}
        camera={{ position: cameraPosition, fov, near: 0.1, far: 100 }}
        gl={{ antialias: true, alpha: false, powerPreference: "high-performance" }}
        fallback={<div className="flex h-full items-center justify-center bg-zinc-900 p-5 text-center text-sm text-zinc-200">3D is unavailable on this device. The game remains playable in 2D.</div>}
        onCreated={({ scene }) => { scene.background = { isColor: true, set: (value: string) => { scene.background = value as never; } } as never; }}
      >
        <color attach="background" args={[background]} />
        {children}
      </Canvas>
    </div>
  );
}
