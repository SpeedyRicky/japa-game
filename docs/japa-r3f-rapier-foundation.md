# Japa 3D Foundation: R3F + Rapier

## Decision

Adopt React Three Fiber (R3F) as the reusable React/Three.js scene layer and React Three Rapier as the optional physics layer. Keep the existing Japa TypeScript story engine, save model, 2D scenes, and standalone/offline build. Do not replace the game engine or make every scene 3D.

## Integration boundary

- The Japa game engine remains authoritative for story state, choices, rewards, consequences, and persistence.
- R3F owns rendering, scene composition, cameras, lights, model instances, and visual interaction.
- Rapier owns physical simulation only for objects and characters that need it.
- 3D scenes communicate with the game engine through typed gameplay events; physics callbacks must not mutate story state directly.
- Existing direct-Three.js Market Hustle remains a working baseline until an R3F migration is implemented and tested.

## Proposed reusable modules

- `JapaCanvas`: shared Canvas configuration, renderer defaults, error boundary, device-quality profile.
- `JapaScene`: scene composition and lifecycle.
- `JapaCameraRig`: reusable orbit/third-person camera controls.
- `JapaCharacterController`: input abstraction and movement; keyboard and touch support.
- `JapaPhysicsWorld`: opt-in Rapier world with tuned timestep and sleeping.
- `Interactable`: proximity/raycast interaction contract.
- `PhysicsProp`: reusable rigid-body props with simple collider shapes.
- `SceneEventBridge`: typed events from 3D interactions to the existing game engine.

## Offline-first requirements

- Pin compatible dependency versions and commit the generated lockfile.
- Bundle JavaScript and Rapier WASM with the application; do not load runtime code from a CDN.
- Bundle or precache all scene assets needed for offline play.
- Keep each scene independently loadable and avoid loading 3D dependencies into 2D-only routes where practical.
- Provide a graceful fallback when WebGL is unavailable.
- Keep local saves and core gameplay independent of accounts, network calls, or cloud services.
- Test the standalone Android web bundle as well as the Next.js web build.

## Performance requirements

- Start with low-poly geometry and simple primitive colliders.
- Use physics only for nearby/active objects; avoid a rigid body for every decorative prop.
- Cap device pixel ratio and support quality tiers.
- Pause or reduce rendering and simulation when the scene is hidden.
- Test on representative lower-end Android hardware and iOS Safari/WebView.
- Measure startup bundle size, frame time, memory, and battery impact before expanding the framework.

## Implementation sequence

1. Add R3F, Drei, Rapier, and required type/runtime dependencies with a generated, committed lockfile. Confirm React 19 compatibility.
2. Add a minimal R3F smoke-test scene and confirm Next.js client-only loading and standalone bundling.
3. Add a minimal Rapier smoke test with ground, dynamic rigid body, and collision event.
4. Build shared Japa components and typed event bridge.
5. Port Market Hustle as the first production scene only after the smoke tests pass.
6. Validate tests, lint, production build, standalone build, offline operation, and mobile performance.

## Acceptance criteria

- Existing 2D gameplay and save data remain unchanged.
- Market Hustle can run without network access once the app is installed/cached.
- A test object falls, collides, and can be interacted with in the 3D test scene.
- Gameplay events reach the existing game engine through a typed boundary.
- No external CDN or remote asset is required for the test scene.
- CI passes for unit tests, lint, production build, and standalone build.
