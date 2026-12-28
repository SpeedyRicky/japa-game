# Japa 3D cast

The game's cast as rigged, animated 3D characters, built in Blender from a script. The 3D cast uses the same skin
tones, hair, outfits and colours as the 2D cast (`game/profile.ts`, `app/components/film/FilmPlayer.tsx`).

![The 3D cast](renders/japa-cast-lineup.png)

| File | What it is |
| --- | --- |
| `glb/<id>.glb` | One character each, with its skeleton and six animations. Works in three.js, Babylon.js, Unity, Godot and most 3D tools. |
| `glb/player.glb` | The mix-and-match player: every sign-up option as its own part (see below). |
| `japa_cast.blend` | All nine characters, rigs and animations, to open and edit in Blender 4.2 or newer. |
| `player.blend` | The mix-and-match player, to open and edit in Blender. |
| `renders/` | The lineup, the faces and a 21-second animated demo (`japa-cast-3d-demo.mp4`). |
| `scripts/japa_cast.py` | Builds every character, rigs and animates it, and writes the `.blend` and `.glb` files. |
| `scripts/japa_player.py` | Builds the mix-and-match player and writes `player.blend` and `glb/player.glb`. |
| `scripts/render.py` | Renders the lineup, the faces or one character's animation (Cycles, CPU). |
| `scripts/assemble.py` | Joins rendered animation frames into the demo video (needs Pillow and ffmpeg). |

## The cast

| id | Who | Look |
| --- | --- | --- |
| `tolu` | You (male) | Green T-shirt, jeans, low cut, full beard |
| `adaeze` | You (female) | Pink ankara dress with gold bands, gele, braids |
| `morenike` | Sister Morenike, in Hamilton | Red top, jeans, braids |
| `roommate` | Your roommate | Blue T-shirt, jeans, afro |
| `officer` | Visa / CBSA / Service Canada officer | Navy uniform, cap, badge, glasses |
| `kovacs` | Mr. Kovacs, the boss | Grey suit, gold tie, grey beard |
| `agent` | The agent | White senator outfit, glasses |
| `pastor` | The pastor | Black cassock, white collar, bald |
| `stranger` | Danfo stranger | Yellow T-shirt, jeans, fila |

## Skeleton and animations

Every character shares one 12-bone skeleton, so any animation plays on any character:
`root`, `hips`, `spine`, `head`, `upper_arm.L/R`, `forearm.L/R`, `thigh.L/R`, `shin.L/R`.
The characters face −Y in Blender, which becomes +Z in glTF, and stand about 1.6 units tall (1.6 m in most engines) on the ground.

| Animation | Length | Loops |
| --- | --- | --- |
| `idle` | 2.0 s | breathing and a slow look around |
| `walk` | 1.0 s | one full stride |
| `wave` | 1.5 s | right hand up, waving |
| `cheer` | 1.0 s | both arms up and a hop |
| `talk` | 1.5 s | explaining with both hands, nodding |
| `slump` | 2.0 s | bad news: head down, a heavy breath |

In three.js:

```js
const gltf = await new GLTFLoader().loadAsync("/3d/tolu.glb");
scene.add(gltf.scene);
const mixer = new THREE.AnimationMixer(gltf.scene);
mixer.clipAction(THREE.AnimationClip.findByName(gltf.animations, "walk")).play();
// each frame: mixer.update(deltaSeconds)
```

## Rebuild or change a character

Each character is a few lines in the `CAST` list at the top of `scripts/japa_cast.py`: skin, hair, outfit,
colours, beard, glasses and headwear. Change one, or add one, then rebuild:

```bash
pip install bpy            # Blender as a Python module (Python 3.11+), or use: blender -b -P scripts/japa_cast.py -- art/3d
python scripts/japa_cast.py art/3d
python scripts/render.py art/3d/japa_cast.blend lineup art/3d/renders/lineup.png
```

Hair options: `low-cut`, `afro`, `braids`, `bun`, `bald`. Outfits: `tee-jeans`, `ankara-dress`, `suit`, `uniform`,
`senator`, `cassock`. Headwear: `gele`, `fila`, `cap`. Body: `slim`, `average`, `plus`.

## The mix-and-match player

`glb/player.glb` holds one rigged body with every sign-up option as a separate mesh, named after the option:
`base`, `cheeks`, `hair-<low-cut|afro|braids|bun>`, `beard-<stubble|goatee|full>`, `glasses`,
`headwear-<gele|fila|headwrap|beanie>` and `outfit-<tee-jeans|ankara-dress|buba-iro|agbada|senator|suit|hoodie>`.
The game shows the parts the player chose and hides the rest. Materials named `skin`, `hair`, `outfit`, `pants`,
`headwear`, `accent` and `stubble` are recoloured from the avatar (`app/components/film3d/actors.ts`).

## In the game

The 3D film (`app/components/film3d`) plays when the player sets **Animations: 3D**. It loads the slimmed copies in
`public/3d`, made from these files with gltf-transform (no extra decoder needed in three.js):

```bash
npx @gltf-transform/cli dedup in.glb a.glb && npx @gltf-transform/cli weld a.glb b.glb
npx @gltf-transform/cli simplify b.glb c.glb --ratio 0.5 --error 0.0008 && npx @gltf-transform/cli quantize c.glb out.glb
```
