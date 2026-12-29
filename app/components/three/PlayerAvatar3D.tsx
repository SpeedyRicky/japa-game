"use client";

import { useEffect, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import { Box3 } from "three";
import type { Avatar } from "@/game/profile";
import { JapaCanvas } from "./JapaCanvas";
import { loadModel, makeActor, type Actor3D, type Clip } from "../film3d/actors";

export type PlayerAvatarPose = "idle" | "walk" | "run" | "sit" | "talk" | "wave" | "cheer" | "slump";

function clipFor(pose: PlayerAvatarPose, moving: boolean): Clip {
  if (moving) return "walk";
  if (pose === "run") return "run";
  if (pose === "walk") return "walk";
  if (pose === "sit") return "sit";
  if (pose === "talk") return "talk";
  if (pose === "wave" || pose === "cheer" || pose === "slump") return pose;
  return "idle";
}

function AvatarActor({ avatar, pose, moving, rotation = 0, onUnavailable }: {
  avatar: Avatar; pose: PlayerAvatarPose; moving: boolean; rotation?: number; onUnavailable?: () => void;
}) {
  const actor = useRef<Actor3D | null>(null);
  const poseRef = useRef(pose);
  const movingRef = useRef(moving);
  const unavailableRef = useRef(onUnavailable);
  const { scene, camera } = useThree();

  useEffect(() => {
    poseRef.current = pose;
    movingRef.current = moving;
    unavailableRef.current = onUnavailable;
  }, [pose, moving, onUnavailable]);

  useEffect(() => {
    camera.position.set(0, 1.05, 4.25);
    camera.lookAt(0, 0.86, 0);
    camera.updateProjectionMatrix();
  }, [camera]);

  useEffect(() => {
    let alive = true;
    let instance: Actor3D | null = null;
    loadModel("player").then((gltf) => {
      if (!alive) return;
      instance = makeActor(gltf, avatar);
      // Normalize the authored model to a consistent 1.7 m character height.
      const bounds = new Box3().setFromObject(instance.root);
      const height = Math.max(0.01, bounds.max.y - bounds.min.y);
      const factor = 1.7 / height;
      instance.root.scale.multiplyScalar(factor);
      instance.root.position.y = -bounds.min.y * factor;
      scene.add(instance.root);
      instance.play(clipFor(poseRef.current, movingRef.current), 0);
      actor.current = instance;
    }).catch(() => {
      if (alive) unavailableRef.current?.();
    });
    return () => {
      alive = false;
      if (instance) {
        scene.remove(instance.root);
        instance.dispose();
      }
      actor.current = null;
    };
  }, [avatar, scene]);

  useEffect(() => {
    actor.current?.play(clipFor(pose, moving));
  }, [pose, moving]);

  useFrame((_, delta) => {
    if (actor.current) {
      actor.current.mixer.update(Math.min(delta, 0.05));
      actor.current.root.rotation.y += (rotation - actor.current.root.rotation.y) * Math.min(1, delta * 5);
    }
  });
  return null;
}

// Keep Three.js constructors in the component module without creating a second renderer.
export function PlayerAvatar3D({
  avatar, pose = "idle", moving = false, rotation = 0, className, onUnavailable,
}: {
  avatar: Avatar; pose?: PlayerAvatarPose; moving?: boolean; rotation?: number; className?: string; onUnavailable?: () => void;
}) {
  return (
    <JapaCanvas
      className={className ?? "relative h-full w-full overflow-hidden"}
      cameraPosition={[0, 1.05, 4.25]}
      fov={35}
      background="#c8d8dc"
      onUnavailable={onUnavailable}
    >
      <ambientLight intensity={1.35} />
      <hemisphereLight args={["#e8f3ff", "#604b3d", 0.8]} />
      <directionalLight position={[-3, 6, 5]} intensity={2.1} castShadow />
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.015, 0]} receiveShadow>
        <circleGeometry args={[3.5, 48]} />
        <meshStandardMaterial color="#d8c4a7" roughness={0.92} />
      </mesh>
      {pose === "sit" ? (
        <group>
          <mesh position={[0, 0.56, -0.12]} castShadow receiveShadow><boxGeometry args={[0.78, 0.075, 0.62]} /><meshStandardMaterial color="#80512f" roughness={0.82} /></mesh>
          {[-0.29, 0.29].flatMap((x) => [-0.21, 0.21].map((z) => <mesh key={`${x}-${z}`} position={[x, 0.275, z - 0.12]} castShadow><boxGeometry args={[0.065, 0.55, 0.065]} /><meshStandardMaterial color="#694127" roughness={0.86} /></mesh>))}
        </group>
      ) : null}
      <AvatarActor avatar={avatar} pose={pose} moving={moving} rotation={rotation} onUnavailable={onUnavailable} />
    </JapaCanvas>
  );
}
