import { beforeAll, describe, expect, it } from "vitest";
import RAPIER from "@dimforge/rapier3d-compat";

describe("Rapier WASM runtime",()=>{
 beforeAll(async()=>{await RAPIER.init();});
 it("initializes WASM and detects a falling box colliding with the floor",()=>{
  const world=new RAPIER.World({x:0,y:-9.81,z:0});
  const floorBody=world.createRigidBody(RAPIER.RigidBodyDesc.fixed());
  const floor=world.createCollider(RAPIER.ColliderDesc.cuboid(5,0.25,5),floorBody);
  const body=world.createRigidBody(RAPIER.RigidBodyDesc.dynamic().setTranslation(0,4,0));
  const box=world.createCollider(RAPIER.ColliderDesc.cuboid(0.45,0.45,0.45),body);
  let collided=false;
  for(let i=0;i<180;i++){
   world.step();
   world.contactPair(box,floor,manifold=>{if(manifold.numContacts()>0)collided=true;});
  }
  expect(collided).toBe(true);
  expect(body.translation().y).toBeGreaterThan(0.4);
  expect(body.translation().y).toBeLessThan(0.7);
  world.free();
 });
});