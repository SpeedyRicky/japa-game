# Japa R3F + Rapier compatibility and source audit

Audit date: 2026-12-28

Repository: https://github.com/SpeedyRicky/japa-game

Audited source ref: `feature/market-hustle-side-game` at `9bb0fa402d13ca59970841a6aa15255aa9d04ca6`.
The audit branch `feature/japa-r3f-rapier-foundation` is based on that feature ref. This is intentionally not a change to `main`.

## Executive finding

R3F and Rapier are technically compatible with Japa's current React/Three versions. The right approach is an incremental 3D platform built on top of Japa's existing Three.js work—not a wholesale replacement of the game engine and not an immediate rewrite of every 3D scene.

There is already substantial 3D code and art in Japa:
- `three@0.170.0` and `@types/three@0.170.0` are production dependencies.
- React and React DOM are both `19.3.0`.
- `app/components/film3d/Film3D.tsx` is an existing lazy-loaded Three.js cinematic.
- `app/components/film3d/actors.ts` loads local GLB character models with GLTFLoader, clones skinned meshes, dresses the player avatar, and runs animation clips.
- `app/components/film3d/sets.ts` builds reusable Three.js sets and environments.
- `public/3d/` contains nine GLB models (approximately 5.5 MB total; player.glb is approximately 2.2 MB).
- `app/components/MarketHustle3D.tsx` is a separate imperative Three.js scene currently used by Market Hustle.
- `game/engine.ts` is pure TypeScript game logic; `game/types.ts` defines game state. This separation is an important architectural boundary to preserve.

## Package compatibility

The repository's current package manifest specifies:
- `react@19.3.0`
- `react-dom@19.3.0`
- `three@0.170.0`
- `@types/three@0.170.0`
- `next@16.4.6`
- `typescript@^5`

The inspected upstream package metadata shows:
- `@react-three/fiber@9.8.1` declares React and React DOM peer ranges `>=19 <19.4`, and Three `>=0.156`. Japa's React 19.3.0 and Three 0.170.0 satisfy those declared ranges.
- `@react-three/rapier@2.2.0` declares peers `@react-three/fiber ^9.0.4`, `react ^19`, and `three >=0.159.0`. Those ranges are compatible with the proposed R3F 9 line and Japa's Three version.
- Drei's inspected package metadata declares React 19, R3F 9 and Three >=0.159 peer support; select and pin a published release whose peer ranges match the exact versions resolved in Japa's lockfile.

All four upstream projects (R3F, Rapier, Drei and Three.js) identify their code as MIT-licensed. Preserve licence notices. Third-party model, texture, audio and font licences remain separate.

**Compatibility conclusion:** no React or Three major-version upgrade is required for the initial integration. This is a peer-range assessment from upstream package metadata, not a substitute for installing the exact versions, generating the lockfile and running Japa's CI.

## Exact Japa files: reuse, adapt, leave alone

### Reuse as-is initially
- `game/engine.ts`, `game/machine.ts`, `game/types.ts`, `game/save.ts`: keep authoritative game rules, story state, choices, consequences and saves independent of rendering.
- `app/components/film3d/actors.ts`: reuse its cast model mapping, avatar dressing logic, skinned model cloning and animation vocabulary. Refactor the Three-specific loading/ownership boundary only where needed.
- `app/components/film3d/sets.ts`: reuse the environment design and set definitions as reference; migrate set components one at a time rather than rewriting all layouts.
- `app/components/film3d/Film3D.tsx`: keep as the working Three.js reference and fallback until an R3F version passes feature parity and device tests.
- `app/components/MarketHustle.tsx` and `game/market-hustle.ts`: preserve the side-game UI, scoring, reward and local-best logic. Replace only the scene implementation when the new 3D scene is ready.
- Existing tests and `.github/workflows/ci.yml`: extend, do not remove.

### Adapt / add
- `app/components/MarketHustle3D.tsx`: treat as the first migration candidate. It currently creates its own renderer, scene, camera, animation loop and disposal lifecycle. Replace this imperative renderer with an R3F Canvas scene, then add Rapier only for interactable objects.
- `app/components/film3d/actors.ts`: extract shared model/animation/avatar utilities into a renderer-neutral data layer plus R3F model components. Avoid having two independent copies of character definitions.
- `app/components/film3d/sets.ts`: move reusable environment geometry into R3F components gradually; retain current direct Three.js film until each migrated set is verified.
- Add a focused `app/components/3d/` module: `JapaCanvas`, `JapaScene`, `JapaCameraRig`, `JapaPhysicsWorld`, `JapaCharacterController`, `Interactable`, `PhysicsProp`, and a typed event bridge. Keep the API small until the first scene proves it.
- Add scene/physics unit or component tests around deterministic event contracts and collision outcomes.

### Leave alone
- Do not put the whole `Game` component or the story engine inside a Canvas.
- Do not replace the existing React DOM interface, dialogue, accessibility controls, onboarding, route engine, save schema or scoring rules with 3D equivalents.
- Do not add physics to decorative props, distant NPCs or every mesh.
- Do not migrate the 2D film or all stage layouts in the first milestone.
- Do not introduce an online asset CDN, account requirement or network-dependent physics initialisation.

## Critical offline-first finding

The current standalone build is deliberately a single self-contained HTML file:
- `scripts/build-standalone.mjs` bundles the React game with esbuild into one IIFE HTML file.
- `scripts/android-web.mjs` copies only that HTML file and app icons into `android-web/`.
- The service worker `public/sw.js` currently precaches only the root page, manifest and app icon; its runtime cache rules cover Next static assets, icons and music, not `/3d/*.glb`.

The existing 3D film's `loadModel()` fetches GLBs from absolute same-origin paths such as `/3d/player.glb`. Those model files are not inlined by the standalone builder or copied by the Android web preparation script. Therefore the current standalone/Android offline path must be tested and the model asset pipeline corrected before expanding 3D. Do not assume that because source files are local in the repository they are automatically available offline at runtime.

Required asset decision before broad rollout:
1. For web/PWA, precache the exact GLB files needed by the selected scenes and verify first-launch/offline behaviour.
2. For the single-file standalone/Android build, either embed the GLBs into the bundle (with a measured size cost) or revise the offline package format to include a local `3d/` asset directory and ensure the wrapper serves it locally. Keep every asset local; no CDN.
3. Measure the current approximately 5.5 MB character-model payload plus any new environment assets on real mobile devices.

The current `public/sw.js` uses network-first navigation and caches only selected same-origin assets. That policy must be explicitly tested, not presumed to guarantee all 3D assets are offline.

## Build and runtime risks to verify

1. **Standalone esbuild:** R3F's Canvas and Rapier's WASM dependency must bundle correctly with the existing esbuild IIFE configuration. Test the actual standalone output, not only Next's production build. If WASM is emitted as an external asset, update the standalone pipeline deliberately.
2. **Lazy loading and bundle size:** the current 3D cinematic uses React lazy loading. Preserve the ability to keep 3D code out of initial 2D startup where possible. The single-file esbuild build may still include a dynamically imported module in the same file when code splitting is not enabled; measure output size.
3. **Canvas/WebGL:** create Canvas only when a 3D scene is active. Provide the existing 2D/HTML fallback if WebGL creation fails or the device is underpowered.
4. **Rapier scope:** use primitive colliders and a small active physics world. Avoid triangle-mesh colliders for dynamic objects and avoid simulating decorative crowds.
5. **Lifecycle:** test mount/unmount, modal close/reopen, route changes and React Strict Mode for leaked renderers, RAF loops, event listeners, geometries, textures, rigid bodies and WASM state.
6. **Mobile input:** pointer/touch gestures must not block page scrolling or conflict with the current modal UI. Provide accessible HTML controls for critical actions.
7. **Native packaging:** Android Capacitor is present. The repository tree inspected for this branch does not contain an iOS project; iOS packaging is a separate later task and must not be described as already configured.

## Prioritized implementation plan

### Milestone 0 — Baseline and dependency lock
- Record baseline CI and standalone output size.
- Add exact compatible R3F, Drei and Rapier versions to a feature branch.
- Generate and commit `package-lock.json` using npm; do not hand-edit lockfile metadata.
- Run `npm ci`, unit tests, lint, Next production build and standalone build.
- Confirm R3F Canvas and Rapier WASM work in both Next and standalone contexts.

### Milestone 1 — Small shared 3D foundation
- Build a client-only, scene-scoped `JapaCanvas` with capped DPR, quality profile, resize handling and WebGL fallback.
- Build a minimal Rapier scene with a static floor, one dynamic box and a collision callback.
- Send a typed interaction event to React/game UI; keep story-state mutation in the existing game engine.
- Add cleanup tests and verify no rendering when a 3D modal/scene is closed.

### Milestone 2 — Market Hustle as first R3F/Rapier scene
- Preserve MarketHustle UI, challenge logic, score, reward and local best score.
- Replace the imperative Three.js renderer with R3F components.
- Add only meaningful physical interactions (e.g. movable crate/basket) and collision-triggered game events.
- Add mobile camera controls and a simple player controller only if the gameplay needs free movement.
- Verify offline assets and performance before adding more props/NPCs.

### Milestone 3 — Share existing 3D cinematic assets
- Extract shared GLB loading, avatar dressing and animation mapping.
- Convert one simple cinematic set to R3F and compare visual/animation parity with the existing direct Three.js implementation.
- Keep a fallback until tested; migrate remaining sets only when justified.

### Milestone 4 — More environments
- Create reusable Lagos market/street, airport, office, home and Canadian street components.
- Use collision volumes, doors, counters and interactables only where they support a gameplay objective.
- Use LOD/asset compression and quality tiers; profile lower-end Android and iPhone.

## Acceptance checklist

- [ ] Exact dependency versions resolve without peer warnings.
- [ ] `npm ci`, unit tests, lint and Next build pass.
- [ ] Standalone HTML build passes and has a measured size.
- [ ] Rapier WASM loads from local bundled assets, with no external network request.
- [ ] Test scene works in airplane mode after installation/caching.
- [ ] Dynamic object falls and collides with the floor; collision callback fires once as expected.
- [ ] Closing and reopening the 3D scene does not leak render loops or GPU resources.
- [ ] Existing 2D game, saves, rewards and cinematic fallback remain functional.
- [ ] Market Hustle remains playable when WebGL is unavailable.
- [ ] Android WebView tested on device; iOS project/toolchain separately assessed before claiming iOS readiness.
