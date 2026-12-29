"use client";

import { useEffect, useRef, useState } from "react";
import { useFrame } from "@react-three/fiber";
import type { Object3D } from "three";
import type { Avatar } from "@/game/profile";
import { buildSet, disposeSet, type Set3D } from "../film3d/sets";
import { loadModel, makeActor, type Actor3D, type CastModel } from "../film3d/actors";
import type { SetKind } from "../film/Sets";

export interface R3FFilmStageProps {
  kind: SetKind;
  other?: CastModel;
  playerAvatar?: Avatar;
}

/**
 * R3F presentation adapter for the existing Japa film sets and character rig.
 * It deliberately reuses buildSet/loadModel/makeActor; story and choice state remain outside the renderer.
 */
export function R3FFilmStage({ kind, other = "roommate", playerAvatar }: R3FFilmStageProps) {
  const [active, setActive] = useState<{ kind: SetKind; stage: Set3D } | null>(null);
  const stage = active?.kind === kind ? active.stage : null;
  const actors = useRef<Actor3D[]>([]);
  const clock = useRef(0);

  useEffect(() => {
    let alive = true;
    const next = buildSet(kind);
    actors.current = [];
    Promise.all([loadModel("player"), loadModel(other)]).then(([playerModel, otherModel]) => {
      if (!alive) return;
      const player = makeActor(playerModel, playerAvatar);
      const character = makeActor(otherModel);
      player.root.position.set(next.enter[0], 0, next.enter[1]);
      player.root.rotation.y = next.enter[2];
      character.root.position.set(next.them[0], 0, next.them[1]);
      character.root.rotation.y = next.them[2];
      next.scene.add(player.root, character.root);
      player.play("idle", 0);
      character.play("idle", 0);
      actors.current = [player, character];
      setActive({ kind, stage: next });
    }).catch(() => {
      // Keep the environment visible; the existing 2D film remains the product fallback for missing characters.
      if (alive) setActive({ kind, stage: next });
    });
    return () => {
      alive = false;
      actors.current.forEach((actor) => { actor.dispose(); next.scene.remove(actor.root); });
      actors.current = [];
      disposeSet(next);
    };
  }, [kind, other, playerAvatar]);

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.05);
    clock.current += dt;
    stage?.update(clock.current, dt);
    actors.current.forEach((actor) => actor.mixer.update(dt));
  });

  return stage ? <primitive object={stage.scene as Object3D} /> : null;
}
