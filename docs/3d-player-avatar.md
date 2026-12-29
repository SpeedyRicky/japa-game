# Japa 3D player avatar milestone

## What this branch changes

- Reuses the existing `public/3d/player.glb` player model, GLTF loader, avatar dressing and animation mixer already used by Japa's 3D cinematic system.
- Replaces the CSS-drawn player with the same dressed 3D model in normal story-stage scenes. Non-player characters remain on the existing 2D renderer.
- Uses the same `makeActor` / `dress` path as cinematics so skin, hair, outfit, headwear and glasses are driven by the same `Avatar` profile.
- Keeps a 2D player fallback if WebGL is unavailable or the local GLB cannot load.
- Adds `/avatar-demo`, an interactive character studio for skin tone, hairstyle, hair colour, outfit, outfit colour, headwear and glasses. Studio choices are saved locally and can be applied to the saved Japa profile.
- Uses the existing standalone asset embedding pipeline, which embeds the player GLB for offline app builds.

## Animation coverage and honest limitations

The model's existing authored clips are the source of truth. The shared actor system currently names idle, walk, wave, cheer, talk and slump. This branch maps story poses to those clips. The studio's Run option currently reuses Walk; Sit currently uses Idle until dedicated authored clips are added. This branch does not claim those two animations are complete.

## Verification still required

- CI typecheck/lint/test/build and Android/iOS packaging on this branch.
- Verify the GLB's actual scale, facing direction, animation clip availability and skin/material part naming in browser.
- Verify player visibility and framing across representative story stages and cinematic scenes.
- Test airplane mode on installed Android and iOS builds.
- Measure frame time, GPU memory and battery on a lower-end and a current-generation phone.
- Review and refine the procedural run and seated clips against the actual model; replace them with hand-authored Blender takes if visual quality requires it.

## Demo

Open `/avatar-demo` on the deployed preview. Use the studio controls, choose an animation, and select **Apply look to my Japa profile** to carry the appearance into the game profile on that same browser/device.
