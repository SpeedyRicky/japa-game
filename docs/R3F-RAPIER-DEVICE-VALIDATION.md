# Japa cross-platform 3D delivery and device validation

## Implemented on this feature branch
- R3F 9.8.1 and React Three Rapier 2.2.0 are pinned against React 19.3.0 and Three 0.170.0.
- CI generates and commits the npm lockfile, then uses `npm ci`.
- Market Hustle uses the shared R3F Canvas; its prompts, scoring, daily reward and saved best score remain in the existing React/game layer.
- The production 3D cinematic now renders through the R3F stage adapter, reusing existing set builders, GLB character models, avatar dressing and animation clips.
- Nine GLB models are embedded into standalone HTML and Capacitor web payloads, and precached by the PWA service worker.
- Vitest initializes the actual Rapier WASM runtime and checks a falling body's floor contact.
- CI builds an unsigned Android App Bundle and compiles an unsigned iOS Simulator target.

## iOS setup on a Mac
Install Xcode, then run:
```bash
npm ci
npm run ios:add       # one time: creates native ios/ project
npm run ios:sync
npm run ios:build
```
The macOS CI job creates the native project on its runner, verifies the copied offline payload, compiles the simulator target, and commits the generated `ios/` project back to this feature branch for local Xcode work. A simulator build is not an App Store archive or signed iPhone install. Device distribution still requires Apple Developer signing, team/bundle configuration, privacy declarations, TestFlight and App Store review.

## What CI proves
CI checks dependency resolution, Rapier WASM initialization/collision in Node, tests, lint, Next production build, standalone/Capacitor web packaging, GLB inclusion, Android release bundle compilation and iOS Simulator compilation.

CI verifies that the Android and iOS Capacitor web payloads match the standalone HTML and contain all nine local GLB models. It cannot certify physical-device airplane-mode behaviour, WebView GPU compatibility, sustained frame rate, thermal throttling, native memory pressure or battery drain. The FPS/JS-heap HUD on `/3d-lab` is diagnostic only; iOS Safari may not expose heap metrics. Those require physical-device runs.

## Physical-device acceptance matrix
Run on at least one lower/mid-range Android phone and one supported iPhone:
1. Install while online; launch once and visit a 3D cinematic and Market Hustle.
2. Force-close, enable Airplane Mode, reopen; play main story, Market Hustle, 3D cinematic, and save/reload. Confirm no network request is needed for assets or WASM.
3. Open `/3d-lab` in a development build. Confirm the box falls, collides with the floor and increments the counter.
4. Record 60 seconds per scene. Target 30 FPS minimum on lower-tier devices and 50–60 FPS on recent devices; record average and 1% lows.
5. Capture memory at idle, after 10 minutes, and after 20 scene open/close cycles. Look for monotonic growth.
6. Run a fixed 20-minute loop at consistent brightness and starting charge; record battery percentage, temperature/thermal warnings and frame-time degradation. Compare against a 2D-only baseline.
7. Repeat with low-power mode and a low-memory device. The game must fall back to 2D if WebGL is unavailable or memory pressure is high.

Record device model, OS, app SHA, battery start/end, temperature, average/1% low FPS, peak memory and crashes. Do not claim device metrics until these tests have actually run.

## Physics policy
Use Rapier only for gameplay-relevant movable props and collision events. Decorative stalls, distant shoppers and cinematic set dressing remain static meshes to protect CPU, battery and memory.
