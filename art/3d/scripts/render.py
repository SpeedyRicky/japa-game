# Renders the Japa cast: a lineup still, or one character's animation as frames.
#   python render.py <blend> lineup <out.png> [width height samples]
#   python render.py <blend> anim <out_dir> <character_id> <action> [frames]
import math
import os
import sys

import bpy
from mathutils import Vector

blend, mode, out = sys.argv[1], sys.argv[2], sys.argv[3]
bpy.ops.wm.open_mainfile(filepath=blend)
scene = bpy.context.scene

# Cycles on the CPU, denoised; a soft studio look in the game's colours
scene.render.engine = "CYCLES"
scene.cycles.device = "CPU"
scene.cycles.use_denoising = True
scene.view_settings.view_transform = "Standard"
scene.view_settings.look = "None"

world = bpy.data.worlds.new("studio")
world.use_nodes = True
bg = world.node_tree.nodes["Background"]
bg.inputs["Color"].default_value = (0.045, 0.04, 0.06, 1)
bg.inputs["Strength"].default_value = 0.6
scene.world = world


def light(kind, loc, energy, size=1.0, color=(1, 1, 1), rot=None):
    ld = bpy.data.lights.new(kind, kind)
    ld.energy = energy
    ld.color = color
    if kind == "AREA":
        ld.size = size
    o = bpy.data.objects.new(kind, ld)
    scene.collection.objects.link(o)
    o.location = loc
    if rot:
        o.rotation_euler = rot
    else:
        d = Vector((0, 0, 0.9)) - Vector(loc)
        o.rotation_euler = d.to_track_quat("-Z", "Y").to_euler()
    return o


# floor: a soft disc that fades into the background
bpy.ops.mesh.primitive_plane_add(size=60, location=(0, 0, 0))
floor = bpy.context.active_object
fm = bpy.data.materials.new("floor")
fm.use_nodes = True
fm.node_tree.nodes["Principled BSDF"].inputs["Base Color"].default_value = (0.11, 0.1, 0.14, 1)
fm.node_tree.nodes["Principled BSDF"].inputs["Roughness"].default_value = 0.9
floor.data.materials.append(fm)

cam_d = bpy.data.cameras.new("cam")
cam = bpy.data.objects.new("cam", cam_d)
scene.collection.objects.link(cam)
scene.camera = cam


def aim(loc, target, lens):
    cam.location = loc
    cam.rotation_euler = (Vector(target) - Vector(loc)).to_track_quat("-Z", "Y").to_euler()
    cam_d.lens = lens


rigs = [o for o in scene.objects if o.type == "ARMATURE"]

if mode == "lineup":
    w, h, samples = (int(sys.argv[4]), int(sys.argv[5]), int(sys.argv[6])) if len(sys.argv) > 6 else (1920, 820, 48)
    scene.render.resolution_x, scene.render.resolution_y = w, h
    scene.cycles.samples = samples
    span = max(abs(r.location.x) for r in rigs)
    light("AREA", (-3, -6, 5), 1400, size=6, color=(1, 0.95, 0.88))
    light("AREA", (5, -4, 2.5), 500, size=5, color=(0.8, 0.88, 1))
    light("AREA", (0, 5, 4), 900, size=6, color=(1, 0.85, 0.6))  # rim
    aim((0, -span * 2.6 - 2.6, 1.3), (0, 0, 0.8), 50)
    scene.frame_set(1)
    scene.render.filepath = out
    bpy.ops.render.render(write_still=True)
elif mode == "portrait":  # head-and-shoulders of every character, side by side
    w, h, samples = (int(sys.argv[4]), int(sys.argv[5]), int(sys.argv[6])) if len(sys.argv) > 6 else (1920, 560, 64)
    scene.render.resolution_x, scene.render.resolution_y = w, h
    scene.cycles.samples = samples
    span = max(abs(r.location.x) for r in rigs)
    light("AREA", (-3, -6, 5), 1400, size=6, color=(1, 0.95, 0.88))
    light("AREA", (5, -4, 2.5), 500, size=5, color=(0.8, 0.88, 1))
    light("AREA", (0, 5, 4), 900, size=6, color=(1, 0.85, 0.6))
    cam_d.type = "ORTHO"
    cam_d.ortho_scale = span * 2 + 0.85
    cam.location = (0, -8, 1.22)
    cam.rotation_euler = (math.pi / 2, 0, 0)
    scene.frame_set(1)
    scene.render.filepath = out
    bpy.ops.render.render(write_still=True)
else:
    cid, action = sys.argv[4], sys.argv[5]
    frames = int(sys.argv[6]) if len(sys.argv) > 6 else 0
    rig = next(r for r in rigs if r.name == cid)
    for r in rigs:  # only this character
        hide = r is not rig
        r.hide_render = hide
        for ch in r.children:
            ch.hide_render = hide
    rig.location = (0, 0, 0)
    act = bpy.data.actions[f"{cid}|{action}"]
    rig.animation_data.action = act
    for tr in rig.animation_data.nla_tracks:
        tr.mute = True
    start, end = int(act.frame_range[0]), int(act.frame_range[1])
    scene.frame_start, scene.frame_end = start, (start + frames - 1 if frames else end - 1)
    scene.render.resolution_x, scene.render.resolution_y = 540, 676
    scene.cycles.samples = 14
    light("AREA", (-2.5, -4, 4), 700, size=4, color=(1, 0.95, 0.88))
    light("AREA", (3, -3, 2), 260, size=3, color=(0.8, 0.88, 1))
    light("AREA", (0, 3.5, 3), 500, size=4, color=(1, 0.85, 0.6))
    aim((1.1, -3.6, 1.2), (0, 0, 0.82), 50)
    scene.render.filepath = os.path.join(out, "f_")
    scene.render.image_settings.file_format = "PNG"
    bpy.ops.render.render(animation=True)
print("RENDERED", mode, out)
