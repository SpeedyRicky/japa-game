"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { Canvas } from "@react-three/fiber";

export interface JapaCanvasProps {
  children: ReactNode;
  className?: string;
  cameraPosition?: [number, number, number];
  fov?: number;
  background?: string;
  onUnavailable?: () => void;
}

/**
 * Shared, mobile-conscious R3F surface. Keep game UI outside this component;
 * scenes are presentation only and must not own story state or rewards.
 */
function CanvasUnavailable({ onUnavailable }: { onUnavailable?: () => void }) {
  const callback = useRef(onUnavailable);
  useEffect(() => { callback.current?.(); }, []);
  return <div className="flex h-full items-center justify-center bg-zinc-900 p-5 text-center text-sm text-zinc-200">3D is unavailable on this device. The game remains playable in 2D.</div>;
}

export function JapaCanvas({
  children,
  className,
  cameraPosition = [0, 5, 12],
  fov = 48,
  background = "#d8a66f",
  onUnavailable,
}: JapaCanvasProps) {
  return (
    <div className={className ?? "relative h-64 w-full overflow-hidden"}>
      <Canvas
        shadows
        dpr={[1, 1.5]}
        camera={{ position: cameraPosition, fov, near: 0.1, far: 100 }}
        gl={{ antialias: true, alpha: false, powerPreference: "high-performance" }}
        fallback={<CanvasUnavailable onUnavailable={onUnavailable} />}
      >
        <color attach="background" args={[background]} />
        {children}
      </Canvas>
    </div>
  );
}
