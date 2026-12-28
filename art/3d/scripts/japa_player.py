# Japa: The Great Escape, the mix-and-match 3D player. One rigged character holding every sign-up option as its own
# part (a separate skinned mesh named after the option), so the game shows only what the player chose and recolours
# it: skin, hair, outfit, pants, headwear and accent colours are materials named after their role.
#   python japa_player.py <out_dir>   ->  <out_dir>/glb/player.glb, <out_dir>/player.blend
# Parts: base, cheeks, hair-<style>, beard-<stubble|goatee|full>, glasses, headwear-<gele|fila|headwrap|beanie>,
#        outfit-<tee-jeans|ankara-dress|buba-iro|agbada|senator|suit|hoodie>
import math
import os
import sys

import bpy  # noqa: I001
from mathutils import Vector

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import japa_cast as jc  # noqa: E402

OUT = os.path.abspath(sys.argv[-1] if len(sys.argv) > 1 and not sys.argv[-1].endswith(".py") else "out")
os.makedirs(os.path.join(OUT, "glb"), exist_ok=True)

SKIN, HAIR, OUT_C, PANTS, HW, ACC, STUB = "@skin", "@hair", "@outfit", "@pants", "@headwear", "@accent", "@stubble"
INK, WHITE, SHOE, LIPS, GOLD = jc.INK, jc.WHITE, jc.SHOE, jc.LIPS, "#eab308"
H = Vector((0, 0, 1.30))


class Slots:
    """Collects parts per slot; each slot becomes one mesh."""

    def __init__(self):
        self.b = jc.Builder("player")
        self.slots = {}
        self._start = 0

    def begin(self, name):
        self._start = len(self.b.parts)
        self._name = name

    def end(self):
        self.slots.setdefault(self._name, []).extend(self.b.parts[self._start:])


def build_player():
    S = Slots()
    b = S.b

    # --- base: head, face, neck, hands (skin), shoes -------------------------------------------------------------
    S.begin("base")
    b.sphere(H, 0.27, SKIN, "head", scale=(1, 0.94, 1.04))
    for s in (1, -1):
        b.sphere((s * 0.262, 0.0, 1.29), 0.055, SKIN, "head", scale=(0.6, 1, 1))
    b.cylinder((0, 0, 1.04), 0.07, 0.12, SKIN, "head")
    for s in (1, -1):
        b.sphere((s * 0.095, -0.215, 1.335), 0.062, WHITE, "head", scale=(1, 0.6, 1.12), rough=0.3)
        b.sphere((s * 0.095, -0.248, 1.33), 0.036, INK, "head", scale=(1, 0.55, 1.1), rough=0.2)
        b.sphere((s * 0.083, -0.268, 1.348), 0.011, WHITE, "head", rough=0.1)
        b.curve([(s * 0.05, -0.245, 1.425), (s * 0.095, -0.255, 1.44), (s * 0.14, -0.235, 1.425)], 0.011, HAIR, "head")
    b.sphere((0, -0.262, 1.27), 0.03, SKIN, "head", scale=(1, 0.8, 0.8))
    b.curve([(-0.065, -0.262, 1.205), (0, -0.276, 1.178), (0.065, -0.262, 1.205)], 0.012, LIPS, "head")
    for s, side in ((1, "L"), (-1, "R")):
        wr = Vector((s * 0.27, -0.01, 0.56))
        b.sphere(wr + Vector((s * 0.008, -0.005, -0.05)), 0.058, SKIN, f"forearm.{side}", scale=(0.85, 0.8, 1))
        an = Vector((s * 0.085, 0, 0.085))
        b.sphere(an + Vector((0, -0.04, -0.045)), 0.075, SHOE, f"shin.{side}", scale=(0.85, 1.45, 0.62),
                 cut=[((0, 0, an.z - 0.085), (0, 0, -1))], rough=0.4)
    S.end()

    S.begin("cheeks")  # blush, shown for women and clean-shaven men
    for s in (1, -1):
        b.sphere((s * 0.165, -0.2, 1.235), 0.04, "#e07a6a", "head", scale=(1, 0.5, 0.7))
    S.end()

    # --- hair -------------------------------------------------------------------------------------------------------
    cap_cut = [((0, 0, 1.3), (0, 0, -1)), ((0, -0.1, 1.47), (0, -1, -1.1))]
    S.begin("hair-low-cut")
    b.sphere(H, 0.283, HAIR, "head", scale=(1, 0.96, 1.05), cut=cap_cut)
    S.end()
    S.begin("hair-afro")
    b.sphere((0, 0.06, 1.44), 0.35, HAIR, "head", scale=(1, 0.95, 0.9),
             cut=[((0, -0.1, 1.5), (0, -1, -1.0)), ((0, 0, 1.17), (0, 0, -1))], rough=0.9)
    S.end()
    S.begin("hair-braids")
    b.sphere(H, 0.283, HAIR, "head", scale=(1, 0.96, 1.05), cut=cap_cut)
    for ang in [-140, -115, -90, -65, 65, 90, 115, 140]:
        x = math.copysign(abs(0.23 * math.sin(math.radians(abs(ang)))), ang)
        y = 0.23 * -math.cos(math.radians(abs(ang)))
        b.capsule((x, y + 0.02, 1.34), (x * 1.18, y + 0.06, 0.98), 0.024, HAIR, "head")
    S.end()
    S.begin("hair-bun")
    b.sphere(H, 0.283, HAIR, "head", scale=(1, 0.96, 1.05), cut=cap_cut)
    b.sphere((0, 0.08, 1.6), 0.1, HAIR, "head")
    S.end()

    # --- beards -----------------------------------------------------------------------------------------------------
    jaw = [((0, 0, 1.2), (0, 0, 1)), ((0, 0.02, 0), (0, 1, 0))]
    S.begin("beard-full")
    b.sphere(H + Vector((0, -0.01, -0.01)), 0.282, HAIR, "head", scale=(1, 0.96, 1.04), cut=jaw, rough=0.9)
    b.curve([(-0.08, -0.27, 1.228), (0, -0.287, 1.238), (0.08, -0.27, 1.228)], 0.018, HAIR, "head")
    for s in (1, -1):
        b.box((s * 0.25, -0.05, 1.27), (0.04, 0.09, 0.16), HAIR, "head", rot=(0, 0, s * 0.35), bevel=0.015)
    S.end()
    S.begin("beard-stubble")  # a thin shadow over the jaw, in a softened hair colour
    b.sphere(H + Vector((0, -0.004, -0.005)), 0.273, STUB, "head", scale=(1, 0.945, 1.04), cut=jaw, rough=1.0)
    S.end()
    S.begin("beard-goatee")
    b.sphere((0, -0.235, 1.135), 0.06, HAIR, "head", scale=(1, 0.75, 1.1), rough=0.9)
    b.curve([(-0.07, -0.268, 1.226), (0, -0.284, 1.236), (0.07, -0.268, 1.226)], 0.015, HAIR, "head")
    S.end()

    # --- glasses ----------------------------------------------------------------------------------------------------
    S.begin("glasses")
    for s in (1, -1):
        b.torus((s * 0.095, -0.272, 1.335), 0.07, 0.009, INK, "head", rot=(math.pi / 2, 0, 0))
        b.curve([(s * 0.165, -0.265, 1.34), (s * 0.255, -0.1, 1.34), (s * 0.27, 0.02, 1.32)], 0.008, INK, "head")
    b.curve([(-0.03, -0.29, 1.345), (0, -0.295, 1.35), (0.03, -0.29, 1.345)], 0.008, INK, "head")
    S.end()

    # --- headwear ---------------------------------------------------------------------------------------------------
    S.begin("headwear-gele")
    for z, r, tilt in [(1.47, 0.3, 0.12), (1.54, 0.27, -0.1), (1.61, 0.22, 0.14)]:
        b.torus((0, 0.02, z), r * 0.8, 0.07, HW, "head", rot=(tilt, tilt * 0.6, 0), scale=(1.05, 0.95, 0.75))
    b.sphere((0, 0.03, 1.56), 0.24, HW, "head", scale=(1, 0.95, 0.65))
    for s in (1, -1):
        b.sphere((s * 0.2, 0.16, 1.66), 0.12, HW, "head", scale=(0.9, 0.35, 0.8), rot=(0.3, s * 0.4, 0))
    S.end()
    S.begin("headwear-fila")
    b.sphere(H + Vector((0, 0.01, 0.0)), 0.292, HW, "head", scale=(1, 0.97, 1.06), cut=[((0, 0, 1.4), (0, 0, -1))])
    b.sphere((0.03, 0.02, 1.6), 0.25, HW, "head", scale=(1.05, 1.0, 0.42), rot=(0.04, -0.14, 0))
    b.torus(H + Vector((0, 0.01, 0.105)), 0.285, 0.02, "#78350f", "head", scale=(1, 0.97, 1))
    S.end()
    S.begin("headwear-headwrap")  # a wrap covering the hair, with a knot at the front
    b.sphere(H + Vector((0, 0.02, 0.03)), 0.296, HW, "head", scale=(1, 0.98, 1.12),
             cut=[((0, 0, 1.36), (0, 0, -1)), ((0, -0.1, 1.46), (0, -1, -1.0))])
    b.sphere((0, -0.2, 1.55), 0.07, HW, "head", scale=(1.3, 0.8, 1))
    for s in (1, -1):
        b.sphere((s * 0.07, -0.21, 1.6), 0.055, HW, "head", scale=(1.2, 0.6, 0.9), rot=(0, s * 0.5, 0))
    S.end()
    S.begin("headwear-beanie")
    b.sphere(H + Vector((0, 0.01, 0.02)), 0.293, HW, "head", scale=(1, 0.97, 1.1),
             cut=[((0, 0, 1.4), (0, 0, -1))], rough=0.95)
    b.torus(H + Vector((0, 0.01, 0.115)), 0.29, 0.035, HW, "head", scale=(1, 0.97, 1))
    b.sphere((0, 0.01, 1.64), 0.05, HW, "head", rough=0.95)
    S.end()

    # --- outfits: torso, arms and legs together, since sleeves and legs follow the outfit -----------------------------
    def limbs(top, long_sleeves, legs, sleeve_edge=True):
        for s, side in ((1, "L"), (-1, "R")):
            sh, el, wr = Vector((s * 0.2, 0, 0.965)), Vector((s * 0.245, 0, 0.75)), Vector((s * 0.27, -0.01, 0.56))
            b.sphere(sh, 0.068, top, f"upper_arm.{side}")
            b.capsule(sh, el, 0.055, top, f"upper_arm.{side}")
            b.capsule(el, wr, 0.048, top if long_sleeves else SKIN, f"forearm.{side}")
            if long_sleeves:
                b.torus(wr + Vector((0, 0, 0.02)), 0.05, 0.012, top, f"forearm.{side}")
            elif sleeve_edge:
                b.torus(sh + (el - sh) * 0.75, 0.058, 0.012, top, f"upper_arm.{side}",
                        rot=(0, s * math.atan2(abs(el.x - sh.x), sh.z - el.z), 0))
            hip, kn, an = Vector((s * 0.085, 0, 0.6)), Vector((s * 0.085, 0, 0.32)), Vector((s * 0.085, 0, 0.085))
            b.capsule(hip, kn, 0.075, legs, f"thigh.{side}")
            b.capsule(kn, an, 0.062, legs, f"shin.{side}")

    def torso(top, hips_color):
        b.sphere((0, 0, 0.84), 0.2, top, "spine", scale=(1.08, 0.72, 1.0))
        b.sphere((0, 0, 0.71), 0.19, hips_color, "hips", scale=(1.08, 0.74, 0.55))

    def skirt(color, length, flare=0.35, z0=0.72, width=0.2):
        b.cylinder((0, 0, z0 - length / 2), width, length, color, "hips", seg=32)
        o = b.parts[-1]
        for v in o.data.vertices:
            t = 0.5 - v.co.z / length
            v.co.x *= 1 + flare * t
            v.co.y *= 0.76 * (1 + flare * 0.85 * t)

    S.begin("outfit-tee-jeans")
    torso(OUT_C, PANTS)
    b.torus((0, -0.005, 0.995), 0.07, 0.014, OUT_C, "spine", scale=(1, 0.9, 1))
    limbs(OUT_C, False, PANTS)
    S.end()

    S.begin("outfit-hoodie")
    torso(OUT_C, PANTS)
    b.torus((0, 0.07, 1.02), 0.13, 0.05, OUT_C, "spine", rot=(-0.5, 0, 0), scale=(1.1, 1, 0.8))  # hood behind the neck
    b.box((0, -0.15, 0.76), (0.2, 0.03, 0.09), OUT_C, "spine", rot=(0.15, 0, 0), bevel=0.02)  # front pocket
    for s in (1, -1):
        b.curve([(s * 0.035, -0.135, 1.0), (s * 0.04, -0.16, 0.93), (s * 0.045, -0.165, 0.88)], 0.006, WHITE, "spine")
    limbs(OUT_C, True, PANTS)
    S.end()

    S.begin("outfit-suit")
    torso(OUT_C, OUT_C)
    b.sphere((0, -0.005, 0.88), 0.2, WHITE, "spine", scale=(0.4, 0.72, 0.85), cut=[((0, -0.05, 0), (0, 1, 0))])
    b.box((0, -0.147, 0.88), (0.05, 0.02, 0.2), ACC, "spine", rot=(0.12, 0, 0))
    for s in (1, -1):
        b.box((s * 0.065, -0.142, 0.92), (0.05, 0.02, 0.18), "#1e293b", "spine", rot=(0.1, 0, s * 0.35))
    limbs(OUT_C, True, OUT_C)
    S.end()

    S.begin("outfit-senator")
    torso(OUT_C, OUT_C)
    b.box((0, -0.14, 0.88), (0.018, 0.02, 0.26), ACC, "spine", rot=(0.12, 0, 0))
    skirt(OUT_C, 0.32)
    limbs(OUT_C, True, OUT_C)
    S.end()

    S.begin("outfit-agbada")  # the wide flowing robe over a senator top and trousers
    torso(OUT_C, OUT_C)
    b.box((0, -0.14, 0.9), (0.06, 0.02, 0.16), ACC, "spine", rot=(0.12, 0, 0), bevel=0.01)  # embroidery
    skirt(OUT_C, 0.5, flare=0.5, z0=0.8, width=0.24)
    for s, side in ((1, "L"), (-1, "R")):  # the wide sleeves falling from the shoulders
        b.sphere((s * 0.26, 0.0, 0.82), 0.2, OUT_C, f"upper_arm.{side}", scale=(0.55, 0.85, 1.0))
    limbs(OUT_C, True, OUT_C)
    S.end()

    S.begin("outfit-ankara-dress")
    torso(OUT_C, OUT_C)
    skirt(OUT_C, 0.36)
    for z, rr in ((0.62, 0.21), (0.5, 0.235), (0.4, 0.26)):
        b.torus((0, 0, z), rr, 0.014, ACC, "hips", scale=(1, 0.78, 1))
    for k in range(8):
        ang = k / 8 * 2 * math.pi
        b.sphere((math.cos(ang) * 0.2, math.sin(ang) * 0.155, 0.85), 0.022, ACC, "spine", scale=(1, 0.5, 1))
    limbs(OUT_C, False, SKIN)
    S.end()

    S.begin("outfit-buba-iro")  # a loose blouse (buba) over an ankle-length wrapper (iro)
    torso(OUT_C, OUT_C)
    skirt(OUT_C, 0.16, flare=0.25, z0=0.8, width=0.21)  # the blouse hem
    skirt(ACC, 0.6, flare=0.12, z0=0.68, width=0.19)  # the wrapper
    b.torus((0, 0, 0.66), 0.19, 0.02, ACC, "hips", scale=(1.05, 0.78, 1))  # the tuck
    limbs(OUT_C, False, SKIN, sleeve_edge=True)
    S.end()

    return S


def main():
    jc.clear()
    scene = bpy.context.scene
    scene.render.fps = 24
    S = build_player()
    b = S.b

    arm_data = bpy.data.armatures.new("player_skeleton")
    arm = bpy.data.objects.new("player", arm_data)
    scene.collection.objects.link(arm)
    bpy.context.view_layer.objects.active = arm
    bpy.ops.object.mode_set(mode="EDIT")
    eb = {}
    for name, (h, t, parent) in jc.BONES.items():
        e = arm_data.edit_bones.new(name)
        e.head, e.tail = h, t
        if parent:
            e.parent = eb[parent]
        eb[name] = e
    bpy.ops.object.mode_set(mode="OBJECT")

    meshes = []
    for slot, parts in S.slots.items():
        bpy.ops.object.select_all(action="DESELECT")
        for p in parts:
            p.select_set(True)
        bpy.context.view_layer.objects.active = parts[0]
        if len(parts) > 1:
            bpy.ops.object.join()
        m = bpy.context.active_object
        m.name = slot
        m.data.name = slot
        m.parent = arm
        mod = m.modifiers.new("skeleton", "ARMATURE")
        mod.object = arm
        meshes.append(m)

    jc.make_actions(arm)
    bpy.ops.object.select_all(action="DESELECT")
    arm.select_set(True)
    for m in meshes:
        m.select_set(True)
    arm.animation_data.action = None
    for tr in arm.animation_data.nla_tracks:
        tr.mute = False
    bpy.ops.export_scene.gltf(filepath=os.path.join(OUT, "glb", "player.glb"), use_selection=True,
                              export_animations=True, export_animation_mode="NLA_TRACKS", export_apply=False,
                              export_yup=True, export_texcoords=False)  # no textures, so no UVs
    for tr in arm.animation_data.nla_tracks:
        tr.mute = True
    bpy.ops.wm.save_as_mainfile(filepath=os.path.join(OUT, "player.blend"), compress=True)
    print("BUILT player with parts:", ", ".join(sorted(S.slots)))


if __name__ == "__main__":
    main()
