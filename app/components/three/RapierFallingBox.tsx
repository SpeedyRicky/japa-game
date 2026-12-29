"use client";
import { useCallback, useRef, useState } from "react";
import { useFrame } from "@react-three/fiber";
import { Physics, RigidBody } from "@react-three/rapier";
import { JapaCanvas } from "./JapaCanvas";
type Metrics={fps:number;heapMb:number|null};
function FrameReporter({onSample}:{onSample:(metrics:Metrics)=>void}){
 const frames=useRef(0),elapsed=useRef(0);
 useFrame((_,delta)=>{
  frames.current+=1;elapsed.current+=delta;
  if(elapsed.current>=1){
   const memory=(performance as Performance&{memory?:{usedJSHeapSize:number}}).memory;
   onSample({fps:Math.round(frames.current/elapsed.current),heapMb:memory?Math.round(memory.usedJSHeapSize/1048576):null});
   frames.current=0;elapsed.current=0;
  }
 });
 return null;
}
function FallingBox({onHit}:{onHit:()=>void}){
 return <RigidBody position={[0,4,0]} colliders="cuboid" restitution={0.15} onCollisionEnter={onHit}>
  <mesh castShadow><boxGeometry args={[0.9,0.9,0.9]}/><meshStandardMaterial color="#f59e0b"/></mesh>
 </RigidBody>;
}
export function RapierFallingBox(){
 const [collisions,setCollisions]=useState(0);
 const [metrics,setMetrics]=useState<Metrics>({fps:0,heapMb:null});
 const sample=useCallback((value:Metrics)=>setMetrics(value),[]);
 return <section className="space-y-3">
  <div className="flex flex-wrap items-center justify-between gap-2 text-sm text-zinc-200"><span>Rapier collision test</span><span aria-live="polite">Collisions detected: {collisions}</span></div>
  <div className="flex flex-wrap gap-3 text-xs text-zinc-400" aria-live="polite"><span>Frame rate: {metrics.fps||"—"} FPS</span><span>JS heap: {metrics.heapMb===null?"not exposed by this browser":`${metrics.heapMb} MB`}</span></div>
  <JapaCanvas className="h-72 w-full overflow-hidden rounded-xl" cameraPosition={[5,4,7]} background="#182235">
   <FrameReporter onSample={sample}/><ambientLight intensity={0.8}/><directionalLight position={[4,8,5]} intensity={2} castShadow/>
   <Physics gravity={[0,-9.81,0]}>
    <RigidBody type="fixed" colliders="cuboid"><mesh position={[0,-0.25,0]} receiveShadow><boxGeometry args={[8,0.5,8]}/><meshStandardMaterial color="#64748b"/></mesh></RigidBody>
    <FallingBox onHit={()=>setCollisions(n=>n+1)}/>
   </Physics>
  </JapaCanvas>
  <p className="text-xs text-zinc-400">The box should fall, hit the fixed floor and increment the collision counter. FPS is measured in this scene. JS heap is shown only where the browser exposes its non-standard memory API.</p>
 </section>;
}