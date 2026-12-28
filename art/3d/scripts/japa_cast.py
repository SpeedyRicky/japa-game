# Japa: The Great Escape, 3D cast. Builds every character from simple shapes in the game's flat, friendly style,
# rigs each one with a shared skeleton, adds idle / walk / wave / cheer animations, and exports:
#   <out>/japa_cast.blend   all characters, rigs and animations
#   <out>/glb/<id>.glb      one file per character, with its animations (for the web game or any engine)
# Run: python japa_cast.py <out_dir>        (needs the `bpy` module, Blender 4.2+)
import math
import os
import sys

import bpy  # noqa: I001  (bpy first: it makes bmesh importable)
import bmesh
from mathutils import Matrix, Quaternion, Vector

OUT = os.path.abspath(sys.argv[-1] if len(sys.argv) > 1 and not sys.argv[-1].endswith(".py") else "out")
os.makedirs(os.path.join(OUT, "glb"), exist_ok=True)

# --- The cast: the same looks as the 2D game (game/profile.ts, app/components/film/FilmPlayer.tsx) ----------------
CAST = [
    dict(id="tolu", name="Tolu (you)", skin="#8d4a24", hair="low-cut", hair_color="#111827", outfit="tee-jeans",
         color="#16a34a", pants="#1e3a8a", beard="full"),
    dict(id="adaeze", name="Adaeze (you)", skin="#a0613a", hair="braids", hair_color="#111827", outfit="ankara-dress",
         color="#db2777", accent="#f59e0b", headwear="gele", headwear_color="#f59e0b", female=True),
    dict(id="morenike", name="Sister Morenike", skin="#6d3416", hair="braids", hair_color="#111827", outfit="tee-jeans",
         color="#9f1239", pants="#1e3a8a", body="slim", female=True),
    dict(id="roommate", name="Roommate", skin="#a16207", hair="afro", hair_color="#1c1917", outfit="tee-jeans",
         color="#2563eb", pants="#1e3a8a"),
    dict(id="officer", name="Visa officer", skin="#c68863", hair="low-cut", hair_color="#1c1917", outfit="uniform",
         color="#1e3a8a", glasses=True, headwear="cap", headwear_color="#1e3a8a"),
    dict(id="kovacs", name="Mr. Kovacs", skin="#e5b48f", hair="low-cut", hair_color="#57534e", outfit="suit",
         color="#334155", tie="#a16207", beard="full", body="plus"),
    dict(id="agent", name="The agent", skin="#92400e", hair="low-cut", hair_color="#0f172a", outfit="senator",
         color="#e2e8f0", glasses=True),
    dict(id="pastor", name="The pastor", skin="#5b3410", hair="bald", hair_color="#0b0b0b", outfit="cassock",
         color="#111827", body="plus"),
    dict(id="stranger", name="Danfo stranger", skin="#7c3a12", hair="low-cut", hair_color="#1c1917", outfit="tee-jeans",
         color="#f59e0b", pants="#1e3a8a", headwear="fila", headwear_color="#b45309"),
]

INK = "#1b1210"
WHITE = "#f8fafc"
SHOE = "#1f1a17"
LIPS = "#5a1a14"

# --- Skeleton (character faces -Y; its left is +X) -----------------------------------------------------------------
BONES = {
    #  name          head                 tail                 parent
    "root":        ((0, 0, 0),          (0, 0, 0.12),        None),
    "hips":        ((0, 0, 0.56),       (0, 0, 0.70),        "root"),
    "spine":       ((0, 0, 0.70),       (0, 0, 1.02),        "hips"),
    "head":        ((0, 0, 1.02),       (0, 0, 1.62),        "spine"),
    "upper_arm.L": ((0.215, 0, 0.97),   (0.26, 0, 0.75),     "spine"),
    "forearm.L":   ((0.26, 0, 0.75),    (0.285, 0, 0.55),    "upper_arm.L"),
    "upper_arm.R": ((-0.215, 0, 0.97),  (-0.26, 0, 0.75),    "spine"),
    "forearm.R":   ((-0.26, 0, 0.75),   (-0.285, 0, 0.55),   "upper_arm.R"),
    "thigh.L":     ((0.085, 0, 0.56),   (0.085, 0, 0.31),    "hips"),
    "shin.L":      ((0.085, 0, 0.31),   (0.085, 0, 0.06),    "thigh.L"),
    "thigh.R":     ((-0.085, 0, 0.56),  (-0.085, 0, 0.31),   "hips"),
    "shin.R":      ((-0.085, 0, 0.31),  (-0.085, 0, 0.06),   "thigh.R"),
}


def hex_rgba(h):
    h = h.lstrip("#")
    srgb = [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    lin = [c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4 for c in srgb]
    return (*lin, 1.0)


_mats = {}


# Colour roles for the mix-and-match player: a colour written "@skin" makes one material named "skin", which the
# game recolours at runtime from the player's own choices. The hex here is only the default look.
ROLE_DEFAULTS = {"skin": "#8d4a24", "hair": "#111827", "outfit": "#16a34a", "pants": "#1e3a8a",
                 "headwear": "#f59e0b", "accent": "#f59e0b", "stubble": "#3a2a22"}


def mat(color, rough=0.62, name=None):
    key = (color, rough)
    if key in _mats:
        return _mats[key]
    if color.startswith("@"):
        role = color[1:]
        m = bpy.data.materials.new(role)
        color = ROLE_DEFAULTS[role]
        m.use_nodes = True
        bsdf = m.node_tree.nodes.get("Principled BSDF")
        bsdf.inputs["Base Color"].default_value = hex_rgba(color)
        bsdf.inputs["Roughness"].default_value = rough
        m.diffuse_color = hex_rgba(color)
        _mats[key] = m
        return m
    m = bpy.data.materials.new(name or f"japa_{color.lstrip('#')}")
    m.use_nodes = True
    bsdf = m.node_tree.nodes.get("Principled BSDF")
    bsdf.inputs["Base Color"].default_value = hex_rgba(color)
    bsdf.inputs["Roughness"].default_value = rough
    m.diffuse_color = hex_rgba(color)
    _mats[key] = m
    return m


# --- Shape helpers: every part is a mesh object with one material and one vertex group (its bone) ------------------
class Builder:
    def __init__(self, cid):
        self.cid = cid
        self.parts = []

    def _finish(self, obj, color, bone, rough=0.62, smooth=True):
        obj.name = f"{self.cid}_{bone}_{len(self.parts)}"
        obj.data.materials.append(mat(color, rough))
        if smooth:
            for p in obj.data.polygons:
                p.use_smooth = True
        vg = obj.vertex_groups.new(name=bone)
        vg.add(list(range(len(obj.data.vertices))), 1.0, "REPLACE")
        self.parts.append(obj)
        return obj

    def sphere(self, loc, r, color, bone, scale=(1, 1, 1), seg=24, rings=12, cut=None, rough=0.62, rot=None):
        """cut: list of (plane_co, plane_no) - keeps the side the normal points away from."""
        bpy.ops.mesh.primitive_uv_sphere_add(segments=seg, ring_count=rings, radius=r, location=(0, 0, 0))
        o = bpy.context.active_object
        o.scale = scale
        bpy.ops.object.transform_apply(scale=True)
        if cut:
            bm = bmesh.new()
            bm.from_mesh(o.data)
            for co, no in cut:  # cut planes are given in world space; the sphere is still at the origin
                geom = bm.verts[:] + bm.edges[:] + bm.faces[:]
                bmesh.ops.bisect_plane(bm, geom=geom, plane_co=Vector(co) - Vector(loc), plane_no=no,
                                       clear_outer=True)
            bm.to_mesh(o.data)
            bm.free()
        if rot:
            o.rotation_euler = rot
            bpy.ops.object.transform_apply(rotation=True)
        o.location = loc
        return self._finish(o, color, bone, rough)

    def capsule(self, a, b, r, color, bone, r2=None, seg=24):
        """A rounded limb from a to b (a cone if r2 differs), capped with spheres."""
        a, b = Vector(a), Vector(b)
        d = b - a
        bpy.ops.mesh.primitive_cone_add(vertices=seg, radius1=r, radius2=r2 if r2 is not None else r, depth=d.length,
                                        location=(a + b) / 2)
        o = bpy.context.active_object
        o.rotation_mode = "QUATERNION"
        o.rotation_quaternion = Vector((0, 0, 1)).rotation_difference(d.normalized())
        self._finish(o, color, bone)
        self.sphere(a, r, color, bone, seg=seg, rings=12)
        self.sphere(b, r2 if r2 is not None else r, color, bone, seg=seg, rings=12)
        return o

    def cylinder(self, loc, r, depth, color, bone, r2=None, seg=32, rot=None, smooth=True, rough=0.62):
        bpy.ops.mesh.primitive_cone_add(vertices=seg, radius1=r, radius2=r2 if r2 is not None else r, depth=depth,
                                        location=loc)
        o = bpy.context.active_object
        if rot:
            o.rotation_euler = rot
            bpy.ops.object.transform_apply(rotation=True)
        o.location = loc
        return self._finish(o, color, bone, rough, smooth)

    def torus(self, loc, major, minor, color, bone, rot=(0, 0, 0), scale=(1, 1, 1)):
        bpy.ops.mesh.primitive_torus_add(major_radius=major, minor_radius=minor, major_segments=32, minor_segments=10,
                                         location=(0, 0, 0))
        o = bpy.context.active_object
        o.scale = scale
        o.rotation_euler = rot
        bpy.ops.object.transform_apply(scale=True, rotation=True)
        o.location = loc
        return self._finish(o, color, bone)

    def box(self, loc, size, color, bone, rot=(0, 0, 0), bevel=0.01):
        bpy.ops.mesh.primitive_cube_add(size=1, location=(0, 0, 0))
        o = bpy.context.active_object
        o.scale = size
        o.rotation_euler = rot
        bpy.ops.object.transform_apply(scale=True, rotation=True)
        if bevel:
            m = o.modifiers.new("bevel", "BEVEL")
            m.width = bevel
            m.segments = 3
            bpy.ops.object.modifier_apply(modifier=m.name)
        o.location = loc
        return self._finish(o, color, bone, smooth=False)

    def curve(self, points, thick, color, bone):
        """A thin tube along points (eyebrows, the mouth)."""
        cu = bpy.data.curves.new("c", "CURVE")
        cu.dimensions = "3D"
        cu.bevel_depth = thick
        cu.bevel_resolution = 4
        sp = cu.splines.new("BEZIER")
        sp.bezier_points.add(len(points) - 1)
        for bp, p in zip(sp.bezier_points, points):
            bp.co = p
            bp.handle_left_type = bp.handle_right_type = "AUTO"
        sp.use_endpoint_u = True
        o = bpy.data.objects.new("c", cu)
        bpy.context.collection.objects.link(o)
        bpy.context.view_layer.objects.active = o
        o.select_set(True)
        bpy.ops.object.convert(target="MESH")
        o = bpy.context.active_object
        return self._finish(o, color, bone)


# --- One character -----------------------------------------------------------------------------------------------
def build(c):
    b = Builder(c["id"])
    skin, col = c["skin"], c["color"]
    body = c.get("body", "average")
    wx = {"slim": 0.86, "average": 1.0, "plus": 1.28}[body]
    wy = {"slim": 0.9, "average": 1.0, "plus": 1.3}[body]
    outfit = c["outfit"]
    long_sleeves = outfit in ("suit", "uniform", "senator", "cassock")
    pants = c.get("pants", col)
    robe = outfit in ("senator", "cassock", "ankara-dress")

    # Head (big, like the 2D cast), ears, neck
    H = Vector((0, 0, 1.30))
    b.sphere(H, 0.27, skin, "head", scale=(1, 0.94, 1.04))
    for s in (1, -1):
        b.sphere((s * 0.262, 0.0, 1.29), 0.055, skin, "head", scale=(0.6, 1, 1))
    b.cylinder((0, 0, 1.04), 0.07, 0.12, skin, "head")

    # Eyes: white, a dark iris, a highlight - large and friendly
    for s in (1, -1):
        b.sphere((s * 0.095, -0.215, 1.335), 0.062, WHITE, "head", scale=(1, 0.6, 1.12), rough=0.3)
        b.sphere((s * 0.095, -0.248, 1.33), 0.036, INK, "head", scale=(1, 0.55, 1.1), rough=0.2)
        b.sphere((s * 0.083, -0.268, 1.348), 0.011, WHITE, "head", rough=0.1)
        # brows
        b.curve([(s * 0.05, -0.245, 1.425), (s * 0.095, -0.255, 1.44), (s * 0.14, -0.235, 1.425)], 0.011,
                c["hair_color"] if c["hair"] != "bald" else INK, "head")
    # nose and smile
    b.sphere((0, -0.262, 1.27), 0.03, skin, "head", scale=(1, 0.8, 0.8))
    mouth_y = -0.258 if c.get("beard") != "full" else -0.272
    b.curve([(-0.065, mouth_y, 1.205), (0, mouth_y - 0.012, 1.178), (0.065, mouth_y, 1.205)], 0.012, LIPS, "head")
    if not c.get("beard"):
        for s in (1, -1):  # cheeks
            b.sphere((s * 0.165, -0.2, 1.235), 0.04, "#e07a6a" if c.get("female") else skin, "head",
                     scale=(1, 0.5, 0.7))

    # Hair
    hc = c["hair_color"]
    hair = c["hair"]
    # keep the top and back of the head: the hairline sits high on the forehead, lower behind the ears
    cap_cut = [((0, 0, 1.3), (0, 0, -1)), ((0, -0.1, 1.47), (0, -1, -1.1))]
    if hair in ("low-cut", "braids", "bun"):
        b.sphere(H, 0.283, hc, "head", scale=(1, 0.96, 1.05), cut=cap_cut)
    if hair == "afro":
        b.sphere((0, 0.06, 1.44), 0.35, hc, "head", scale=(1, 0.95, 0.9),
                 cut=[((0, -0.1, 1.5), (0, -1, -1.0)), ((0, 0, 1.17), (0, 0, -1))],
                 rough=0.9)
    if hair == "braids":
        for i, ang in enumerate([-140, -115, -90, -65, -40, 40, 65, 90, 115, 140]):
            a = math.radians(ang + 90)
            x, y = 0.25 * math.cos(a) * (1 if ang > 0 else 1), 0.25 * math.sin(a)
            x = math.copysign(abs(0.23 * math.sin(math.radians(abs(ang)))), ang)
            y = 0.23 * -math.cos(math.radians(abs(ang)))
            if y < -0.05:
                continue
            b.capsule((x, y + 0.02, 1.34), (x * 1.18, y + 0.06, 0.98), 0.024, hc, "head")
    if hair == "bun":
        b.sphere((0, 0.08, 1.6), 0.1, hc, "head")

    # Beard
    beard = c.get("beard")
    if beard == "full":
        b.sphere(H + Vector((0, -0.01, -0.01)), 0.282, hc, "head", scale=(1, 0.96, 1.04),
                 cut=[((0, 0, 1.2), (0, 0, 1)), ((0, 0.02, 0), (0, 1, 0))], rough=0.9)
        for s in (1, -1):  # sideburns joining the beard to the hair
            b.box((s * 0.25, -0.05, 1.27), (0.04, 0.09, 0.16), hc, "head", rot=(0, 0, s * 0.35), bevel=0.015)
        # moustache
        b.curve([(-0.08, -0.27, 1.228), (0, -0.287, 1.238), (0.08, -0.27, 1.228)], 0.018, hc, "head")

    # Glasses
    if c.get("glasses"):
        for s in (1, -1):
            b.torus((s * 0.095, -0.272, 1.335), 0.07, 0.009, INK, "head", rot=(math.pi / 2, 0, 0))
        b.curve([(-0.03, -0.29, 1.345), (0, -0.295, 1.35), (0.03, -0.29, 1.345)], 0.008, INK, "head")
        for s in (1, -1):
            b.curve([(s * 0.165, -0.265, 1.34), (s * 0.255, -0.1, 1.34), (s * 0.27, 0.02, 1.32)], 0.008, INK, "head")

    # Headwear
    hw, hwc = c.get("headwear"), c.get("headwear_color")
    if hw == "gele":  # the folded head-tie: stacked, tilted folds with a fan at the back
        for i, (z, r, tilt) in enumerate([(1.47, 0.3, 0.12), (1.54, 0.27, -0.1), (1.61, 0.22, 0.14)]):
            b.torus((0, 0.02, z), r * 0.8, 0.07, hwc, "head", rot=(tilt, tilt * 0.6, 0), scale=(1.05, 0.95, 0.75))
        b.sphere((0, 0.03, 1.56), 0.24, hwc, "head", scale=(1, 0.95, 0.65))
        for s in (1, -1):
            b.sphere((s * 0.2, 0.16, 1.66), 0.12, c.get("accent", hwc), "head", scale=(0.9, 0.35, 0.8),
                     rot=(0.3, s * 0.4, 0))
    elif hw == "fila":  # the soft cap, tilted
        # a soft cap hugging the head, puffed up and slightly to one side, with a darker band
        b.sphere(H + Vector((0, 0.01, 0.0)), 0.292, hwc, "head", scale=(1, 0.97, 1.06),
                 cut=[((0, 0, 1.4), (0, 0, -1))])
        b.sphere((0.03, 0.02, 1.6), 0.25, hwc, "head", scale=(1.05, 1.0, 0.42), rot=(0.04, -0.14, 0))
        b.torus(H + Vector((0, 0.01, 0.105)), 0.285, 0.02, "#78350f", "head", scale=(1, 0.97, 1))
    elif hw == "cap":  # officer's cap with visor and badge
        b.cylinder((0, 0.0, 1.535), 0.268, 0.13, hwc, "head", r2=0.3)
        b.cylinder((0, 0.0, 1.605), 0.3, 0.025, hwc, "head")
        b.sphere((0, -0.2, 1.475), 0.2, INK, "head", scale=(1, 0.8, 0.12), cut=[((0, -0.02, 0), (0, 1, 0))], rough=0.3)
        b.sphere((0, -0.27, 1.55), 0.04, "#eab308", "head", scale=(1, 0.4, 1), rough=0.25)

    # Torso
    T = Vector((0, 0, 0.84))
    top = col
    b.sphere(T, 0.2, top, "spine", scale=(1.08 * wx, 0.72 * wy, 1.0))
    b.sphere((0, 0, 0.71), 0.19, top if robe else pants, "hips", scale=(1.08 * wx, 0.74 * wy, 0.55))
    if outfit == "tee-jeans":
        b.torus((0, -0.005, 0.995), 0.07, 0.014, top, "spine", scale=(1, 0.9, 1))  # collar
    if outfit == "suit":
        b.sphere(T + Vector((0, -0.005, 0.04)), 0.2, WHITE, "spine", scale=(0.4 * wx, 0.72 * wy, 0.85),
                 cut=[((0, -0.05, 0), (0, 1, 0))])
        b.box((0, -0.147 * wy, 0.88), (0.05, 0.02, 0.2), c["tie"], "spine", rot=(0.12, 0, 0))
        for s in (1, -1):  # lapels
            b.box((s * 0.065, -0.142 * wy, 0.92), (0.05, 0.02, 0.18), "#1e293b", "spine", rot=(0.1, 0, s * 0.35))
    if outfit == "uniform":
        b.box((0.09 * wx, -0.14 * wy, 0.93), (0.045, 0.02, 0.05), "#eab308", "spine", rot=(0.15, 0, 0))  # badge
        b.box((0, -0.143 * wy, 0.78), (0.3 * wx, 0.02, 0.035), INK, "spine", rot=(0.1, 0, 0))  # belt
        for s in (1, -1):
            b.box((s * 0.17 * wx, 0, 0.99), (0.08, 0.13, 0.02), "#eab308", "spine")  # epaulettes
    if outfit == "cassock":
        b.torus((0, -0.005, 0.995), 0.075, 0.018, WHITE, "spine")  # clerical collar
        b.box((0, -0.135 * wy, 0.88), (0.03, 0.02, 0.16), "#eab308", "spine", rot=(0.1, 0, 0))  # small cross
        b.box((0, -0.138 * wy, 0.91), (0.09, 0.02, 0.03), "#eab308", "spine", rot=(0.1, 0, 0))
    if outfit == "senator":  # embroidery down the chest
        b.box((0, -0.14 * wy, 0.88), (0.018, 0.02, 0.26), "#a16207", "spine", rot=(0.12, 0, 0))

    # Long garments: a flared skirt from the waist (dress, senator top, cassock)
    if robe:
        length = {"ankara-dress": 0.36, "senator": 0.32, "cassock": 0.58}[outfit]
        z0 = 0.72
        b.cylinder((0, 0, z0 - length / 2), 0.2 * wx, length, col, "hips", r2=None, seg=32)
        o = b.parts[-1]
        for v in o.data.vertices:  # flare the bottom
            t = (z0 - (v.co.z + o.location.z)) / length if False else (0.5 - v.co.z / length)
            v.co.x *= 1 + 0.35 * t
            v.co.y *= (0.76 * wy) * (1 + 0.3 * t)
        if outfit == "ankara-dress":  # print bands in the accent colour
            for z, rr in ((0.62, 0.21), (0.5, 0.235), (0.4, 0.26)):
                b.torus((0, 0, z), rr * wx, 0.014, c["accent"], "hips", scale=(1, 0.78 * wy, 1))
            for k in range(8):
                ang = k / 8 * 2 * math.pi
                b.sphere((math.cos(ang) * 0.2 * wx, math.sin(ang) * 0.155 * wy, 0.85), 0.022, c["accent"], "spine",
                         scale=(1, 0.5, 1))

    # Arms (sleeves in the outfit colour, then skin)
    for s, side in ((1, "L"), (-1, "R")):
        sh = Vector((s * 0.2 * wx, 0, 0.965))
        el = Vector((s * (0.245 + 0.02 * (wx - 1) * 3), 0, 0.75))
        wr = Vector((s * (0.27 + 0.02 * (wx - 1) * 3), -0.01, 0.56))
        b.sphere(sh, 0.068, top, f"upper_arm.{side}")
        b.capsule(sh, el, 0.055 * (1.1 if body == "plus" else 1), top if True else skin, f"upper_arm.{side}")
        b.capsule(el, wr, 0.048 * (1.1 if body == "plus" else 1), top if long_sleeves else skin, f"forearm.{side}")
        if not long_sleeves:  # sleeve edge
            b.torus(sh + (el - sh) * 0.75, 0.058, 0.012, top, f"upper_arm.{side}",
                    rot=(0, s * math.atan2(abs(el.x - sh.x), sh.z - el.z), 0))
        else:
            b.torus(wr + Vector((0, 0, 0.02)), 0.05, 0.012, top, f"forearm.{side}")
        b.sphere(wr + Vector((s * 0.008, -0.005, -0.05)), 0.058, skin, f"forearm.{side}", scale=(0.85, 0.8, 1))

    # Legs and shoes
    for s, side in ((1, "L"), (-1, "R")):
        hip = Vector((s * 0.085 * min(wx, 1.15), 0, 0.6))
        kn = Vector((s * 0.085 * min(wx, 1.15), 0, 0.32))
        an = Vector((s * 0.085 * min(wx, 1.15), 0, 0.085))
        leg = skin if outfit == "ankara-dress" else pants
        b.capsule(hip, kn, 0.075 * (1.12 if body == "plus" else 1), leg, f"thigh.{side}")
        b.capsule(kn, an, 0.062 * (1.1 if body == "plus" else 1), leg, f"shin.{side}")
        b.sphere(an + Vector((0, -0.04, -0.045)), 0.075, SHOE, f"shin.{side}", scale=(0.85, 1.45, 0.62),
                 cut=[((0, 0, an.z - 0.085), (0, 0, -1))], rough=0.4)

    # Join into one mesh and rig it
    bpy.ops.object.select_all(action="DESELECT")
    for p in b.parts:
        p.select_set(True)
    bpy.context.view_layer.objects.active = b.parts[0]
    bpy.ops.object.join()
    mesh = bpy.context.active_object
    mesh.name = f"{c['id']}_body"
    mesh.data.name = f"{c['id']}_mesh"
    bpy.ops.object.shade_auto_smooth(angle=math.radians(50)) if hasattr(bpy.ops.object, "shade_auto_smooth") else None

    arm_data = bpy.data.armatures.new(f"{c['id']}_skeleton")
    arm = bpy.data.objects.new(c["id"], arm_data)
    bpy.context.collection.objects.link(arm)
    bpy.context.view_layer.objects.active = arm
    bpy.ops.object.mode_set(mode="EDIT")
    eb = {}
    for name, (h, t, parent) in BONES.items():
        e = arm_data.edit_bones.new(name)
        e.head, e.tail = h, t
        e.roll = 0
        if parent:
            e.parent = eb[parent]
            e.use_connect = False
        eb[name] = e
    bpy.ops.object.mode_set(mode="OBJECT")
    mesh.parent = arm
    mod = mesh.modifiers.new("skeleton", "ARMATURE")
    mod.object = arm
    arm["display_name"] = c["name"]
    return arm, mesh


# --- Animations ----------------------------------------------------------------------------------------------------
def pose_rot(pb, axis, deg):
    """Rotate a pose bone about a world axis (rest pose), whatever the bone's own axes are."""
    rest = pb.bone.matrix_local.to_3x3()
    q = Quaternion(Vector(axis).normalized(), math.radians(deg))
    pb.rotation_mode = "QUATERNION"
    pb.rotation_quaternion = (rest.inverted() @ q.to_matrix() @ rest).to_quaternion()


def key(arm, frame, pose):
    """pose: {bone: [(axis, deg), ...]} plus optional "lift": hip height offset."""
    for pb in arm.pose.bones:
        pb.rotation_mode = "QUATERNION"
        pb.rotation_quaternion = (1, 0, 0, 0)
        pb.location = (0, 0, 0)
    for bone, rots in pose.items():
        if bone == "lift":
            continue
        pb = arm.pose.bones[bone]
        q = Quaternion()
        for axis, deg in rots:
            pose_rot(pb, axis, deg)
            q = pb.rotation_quaternion @ q if False else q
        if len(rots) > 1:  # compose several rotations
            rest = pb.bone.matrix_local.to_3x3()
            m = Matrix.Identity(3)
            for axis, deg in rots:
                m = Quaternion(Vector(axis).normalized(), math.radians(deg)).to_matrix() @ m
            pb.rotation_quaternion = (rest.inverted() @ m @ rest).to_quaternion()
    hips = arm.pose.bones["hips"]
    lift = pose.get("lift", 0.0)
    hips.location = (hips.bone.matrix_local.to_3x3().inverted() @ Vector((0, 0, lift)))
    for pb in arm.pose.bones:
        pb.keyframe_insert("rotation_quaternion", frame=frame)
        pb.keyframe_insert("location", frame=frame)


X, Y, Z = (1, 0, 0), (0, 1, 0), (0, 0, 1)
# Arms rest slightly out; "out" angle about the forward axis.
REST = {"upper_arm.L": [(Y, -6)], "upper_arm.R": [(Y, 6)]}


def P(**kw):
    d = {k: list(v) for k, v in REST.items()}
    for k, v in kw.items():
        d[k.replace("_L", ".L").replace("_R", ".R")] = v
    return d


def make_actions(arm):
    arm.animation_data_create()
    acts = {}

    def action(name, frames):
        a = bpy.data.actions.new(f"{arm.name}|{name}")
        a.use_fake_user = True
        arm.animation_data.action = a
        for f, pose in frames:
            key(arm, f, pose)
        for fc in getattr(a, "fcurves", []):
            for kp in fc.keyframe_points:
                kp.interpolation = "BEZIER"
        acts[name] = a
        return a

    # idle: breathing, a slow look around (2 s loop)
    action("idle", [
        (1, P(head=[(Z, -4)], lift=0.0)),
        (13, P(head=[(Z, 0), (X, 3)], spine=[(X, 2)], lift=0.008)),
        (25, P(head=[(Z, 4)], lift=0.0)),
        (37, P(head=[(Z, 0), (X, 3)], spine=[(X, 2)], lift=0.008)),
        (49, P(head=[(Z, -4)], lift=0.0)),
    ])
    # walk: 1 s loop
    def walk(phase):
        s = math.sin(phase)
        c = math.cos(phase)
        return P(thigh_L=[(X, 28 * s)], thigh_R=[(X, -28 * s)],
                 shin_L=[(X, -max(0, 35 * -c) - 5)], shin_R=[(X, -max(0, 35 * c) - 5)],
                 upper_arm_L=[(Y, -6), (X, -24 * s)], upper_arm_R=[(Y, 6), (X, 24 * s)],
                 forearm_L=[(X, 14)], forearm_R=[(X, 14)],
                 spine=[(Z, 5 * s)], head=[(Z, -4 * s)], lift=0.018 * abs(math.cos(phase)))
    action("walk", [(1 + i * 3, walk(i / 8 * 2 * math.pi)) for i in range(9)])
    # wave: right hand up, waving (1.5 s loop)
    up = [(Y, 150)]
    action("wave", [
        (1, P(upper_arm_R=up, forearm_R=[(Y, 20)], head=[(Z, -6)], spine=[(Y, -3)])),
        (10, P(upper_arm_R=up, forearm_R=[(Y, -25)], head=[(Z, -6)], spine=[(Y, -3)])),
        (19, P(upper_arm_R=up, forearm_R=[(Y, 20)], head=[(Z, -6)], spine=[(Y, -3)])),
        (28, P(upper_arm_R=up, forearm_R=[(Y, -25)], head=[(Z, -6)], spine=[(Y, -3)])),
        (37, P(upper_arm_R=up, forearm_R=[(Y, 20)], head=[(Z, -6)], spine=[(Y, -3)])),
    ])
    # cheer: both arms up and a hop (1 s loop)
    action("cheer", [
        (1, P(upper_arm_L=[(Y, -40)], upper_arm_R=[(Y, 40)], lift=0.0)),
        (7, P(upper_arm_L=[(Y, -160)], upper_arm_R=[(Y, 160)], forearm_L=[(Y, -10)], forearm_R=[(Y, 10)],
              thigh_L=[(X, 10)], thigh_R=[(X, 10)], shin_L=[(X, -20)], shin_R=[(X, -20)], head=[(X, -8)],
              lift=0.09)),
        (13, P(upper_arm_L=[(Y, -150)], upper_arm_R=[(Y, 150)], lift=0.0)),
        (19, P(upper_arm_L=[(Y, -40)], upper_arm_R=[(Y, 40)], lift=0.0)),
        (25, P(upper_arm_L=[(Y, -40)], upper_arm_R=[(Y, 40)], lift=0.0)),
    ])
    # talk: explaining with both hands, a nod (1.5 s loop)
    action("talk", [
        (1, P(forearm_L=[(X, 50)], forearm_R=[(X, 35)], upper_arm_L=[(Y, -14), (X, 15)], upper_arm_R=[(Y, 10)],
              head=[(X, 3), (Z, 4)])),
        (10, P(forearm_L=[(X, 30)], forearm_R=[(X, 65)], upper_arm_L=[(Y, -8)], upper_arm_R=[(Y, 16), (X, 18)],
               head=[(X, -3), (Z, -3)], spine=[(Z, -3)])),
        (19, P(forearm_L=[(X, 55)], forearm_R=[(X, 40)], upper_arm_L=[(Y, -16), (X, 20)], upper_arm_R=[(Y, 10)],
               head=[(X, 4), (Z, 3)], spine=[(Z, 3)])),
        (28, P(forearm_L=[(X, 30)], forearm_R=[(X, 60)], upper_arm_L=[(Y, -8)], upper_arm_R=[(Y, 14), (X, 15)],
               head=[(X, -2), (Z, -4)])),
        (37, P(forearm_L=[(X, 50)], forearm_R=[(X, 35)], upper_arm_L=[(Y, -14), (X, 15)], upper_arm_R=[(Y, 10)],
               head=[(X, 3), (Z, 4)])),
    ])
    # slump: bad news - head down, shoulders forward, a slow heavy breath (2 s loop)
    down = dict(head=[(X, 24)], spine=[(X, 12)], upper_arm_L=[(Y, -3), (X, -8)], upper_arm_R=[(Y, 3), (X, -8)],
                forearm_L=[(X, 6)], forearm_R=[(X, 6)])
    action("slump", [
        (1, P(**down, lift=-0.01)),
        (25, P(**{**down, "head": [(X, 28)], "spine": [(X, 15)]}, lift=-0.025)),
        (49, P(**down, lift=-0.01)),
    ])
    # every action on its own NLA track, so the .blend and the glTF exporter both list them
    for name, a in acts.items():
        tr = arm.animation_data.nla_tracks.new()
        tr.name = name
        tr.strips.new(name, int(a.frame_range[0]), a)
        tr.mute = True
    arm.animation_data.action = acts["idle"]
    return acts


# --- Build everything ----------------------------------------------------------------------------------------------
def clear():
    bpy.ops.wm.read_factory_settings(use_empty=True)


def main():
    clear()
    scene = bpy.context.scene
    scene.render.fps = 24
    rigs = []
    for i, c in enumerate(CAST):
        coll = bpy.data.collections.new(c["name"])
        scene.collection.children.link(coll)
        layer_coll = bpy.context.view_layer.layer_collection.children[coll.name]
        bpy.context.view_layer.active_layer_collection = layer_coll
        arm, mesh = build(c)
        make_actions(arm)
        arm.location.x = (i - (len(CAST) - 1) / 2) * 0.85
        rigs.append((c, arm, mesh, coll))

    # one glb per character
    for c, arm, mesh, coll in rigs:
        bpy.ops.object.select_all(action="DESELECT")
        loc = arm.location.copy()
        arm.location = (0, 0, 0)
        arm.select_set(True)
        mesh.select_set(True)
        # Only this character's own four animations, named idle / walk / wave / cheer (one per NLA track)
        active = arm.animation_data.action
        arm.animation_data.action = None
        for tr in arm.animation_data.nla_tracks:
            tr.mute = False
        bpy.ops.export_scene.gltf(filepath=os.path.join(OUT, "glb", f"{c['id']}.glb"), use_selection=True,
                                  export_animations=True, export_animation_mode="NLA_TRACKS", export_apply=False,
                                  export_yup=True, export_texcoords=False)  # no textures, so no UVs
        for tr in arm.animation_data.nla_tracks:
            tr.mute = True
        arm.animation_data.action = active
        arm.location = loc
    bpy.ops.wm.save_as_mainfile(filepath=os.path.join(OUT, "japa_cast.blend"), compress=True)
    print("BUILT", len(rigs), "characters ->", OUT)


if __name__ == "__main__":
    main()
