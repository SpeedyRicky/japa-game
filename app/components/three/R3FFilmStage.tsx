"use client";
import { useEffect, useRef, useState } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import { Vector3, type Object3D } from "three";
import type { Avatar } from "@/game/profile";
import { buildSet, disposeSet, type Set3D } from "../film3d/sets";
import { loadModel, makeActor, type Actor3D, type CastModel } from "../film3d/actors";
import type { SetKind } from "../film/Sets";

export type FilmBeat = "arrive" | "say" | "hear" | "pov" | "react" | "reply" | "close";
export type FilmMood = "up" | "down" | "neutral";
export interface R3FFilmStageProps {
  kind: SetKind; other?: CastModel; playerAvatar?: Avatar; beat: FilmBeat; mood: FilmMood; onFallback?: () => void;
}

/** Production R3F adapter reusing Japa's authored sets, GLB cast, avatar dressing and animation clips. */
export function R3FFilmStage({kind,other="roommate",playerAvatar,beat,mood,onFallback}:R3FFilmStageProps) {
  const [active,setActive]=useState<{kind:SetKind;stage:Set3D}|null>(null);
  const stage=active?.kind===kind?active.stage:null;
  const actors=useRef<Actor3D[]>([]);
  const clock=useRef(0);
  const arrival=useRef(0);
  const fallback=useRef(onFallback);
  const {camera}=useThree();
  const cameraTarget=useRef(new Vector3(0,3.5,11));
  const lookTarget=useRef(new Vector3(0,1.1,0));
  useEffect(()=>{fallback.current=onFallback;},[onFallback]);

  useEffect(()=>{
    let alive=true;
    const next=buildSet(kind);
    actors.current=[];
    setActive(null);
    Promise.all([loadModel("player"),loadModel(other)]).then(([p,o])=>{
      if(!alive)return;
      const player=makeActor(p,playerAvatar), character=makeActor(o);
      player.root.position.set(next.enter[0],0,next.enter[1]); player.root.rotation.y=next.enter[2];
      character.root.position.set(next.them[0],0,next.them[1]); character.root.rotation.y=next.them[2];
      next.scene.add(player.root,character.root);
      actors.current=[player,character];
      setActive({kind,stage:next});
    }).catch(()=>{if(alive)fallback.current?.();});
    return ()=>{
      alive=false;
      actors.current.forEach(a=>{a.dispose();next.scene.remove(a.root);});
      actors.current=[];
      disposeSet(next);
    };
  },[kind,other,playerAvatar]);

  useEffect(()=>{
    const [player,character]=actors.current;
    if(!stage||!player||!character)return;
    arrival.current=0;
    if(beat==="arrive"){player.play("walk",0);character.play("idle",0);}
    if(beat==="say"){player.play("talk");character.play("idle");}
    if(beat==="hear"||beat==="pov"){player.play("idle");character.play("talk");}
    if(beat==="react"){
      player.play(mood==="up"?"cheer":mood==="down"?"slump":"idle");
      character.play(mood==="up"?"cheer":mood==="down"?"slump":"idle");
    }
    if(beat==="reply"){player.play("talk");character.play(mood==="up"?"cheer":"idle");}
    if(beat==="close"){player.play(mood==="up"?"cheer":mood==="down"?"slump":"idle");character.play("idle");}
  },[stage,beat,mood]);

  useFrame((_,delta)=>{
    const dt=Math.min(delta,0.05); clock.current+=dt; stage?.update(clock.current,dt);
    const [player,character]=actors.current;
    if(player&&character&&stage){
      if(beat==="arrive"){
        arrival.current=Math.min(1,arrival.current+dt/2.8); const k=arrival.current;
        player.root.position.set(stage.enter[0]+(stage.you[0]-stage.enter[0])*k,0,stage.enter[1]+(stage.you[1]-stage.enter[1])*k);
        if(k>=1)player.root.rotation.y=stage.you[2];
      }
      player.mixer.update(dt); character.mixer.update(dt);
      const focus=(beat==="hear"||beat==="pov"||beat==="react")?character.root.position:player.root.position;
      const close=beat==="pov"||beat==="react", outdoor=stage.outdoors;
      cameraTarget.current.set(focus.x+(close?0.15:0.5),close?2.6:outdoor?3.8:3.1,focus.z+(close?5.2:outdoor?10:8));
      if(beat==="arrive"||beat==="close")cameraTarget.current.set(0,outdoor?4.2:3.6,outdoor?12.5:10.5);
      lookTarget.current.set(focus.x,close?1.25:1.15,focus.z);
    }
    camera.position.lerp(cameraTarget.current,Math.min(1,dt*2.8));
    camera.lookAt(lookTarget.current);
  });
  return stage?<primitive object={stage.scene as Object3D}/>:null;
}