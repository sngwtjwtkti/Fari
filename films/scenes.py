"""Fari product films, built entirely in code and path-traced with Blender Cycles.

Each film is a function that builds its set and returns update(t) for t in [0, 1).
render_frame(name, frame) builds the set, moves it to that moment and renders one PNG.
"""
import math
import os
import sys

import bpy
from mathutils import Vector

FPS = 24
SECONDS = 6
FRAMES = FPS * SECONDS
W, H = 720, 900


# ───────────── helpers ─────────────
def lin(hexstr):
    h = hexstr.lstrip("#")
    c = [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    return tuple(x / 12.92 if x <= 0.04045 else ((x + 0.055) / 1.055) ** 2.4 for x in c)


def ease(x):
    x = max(0.0, min(1.0, x))
    return x * x * (3 - 2 * x)


def smooth(a, b, t):
    return a + (b - a) * ease(t)


def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    sc = bpy.context.scene
    sc.render.engine = "CYCLES"
    sc.render.resolution_x, sc.render.resolution_y = W, H
    sc.render.fps = FPS
    sc.cycles.use_denoising = True
    sc.cycles.use_adaptive_sampling = True
    sc.cycles.max_bounces = 12
    sc.cycles.transmission_bounces = 12
    sc.cycles.glossy_bounces = 8
    sc.cycles.caustics_reflective = False
    sc.cycles.caustics_refractive = False
    sc.cycles.blur_glossy = 1.0
    sc.view_settings.view_transform = "AgX"
    for look in ("AgX - Punchy", "Punchy", "AgX - Medium High Contrast"):
        try:
            sc.view_settings.look = look
            break
        except Exception:
            pass
    world = bpy.data.worlds.new("World")
    world.use_nodes = True
    sc.world = world
    return sc


def exposure(ev):
    bpy.context.scene.view_settings.exposure = ev


def world_color(hexstr, strength):
    bg = bpy.context.scene.world.node_tree.nodes["Background"]
    bg.inputs[0].default_value = (*lin(hexstr), 1)
    bg.inputs[1].default_value = strength


def haze(density):
    """Light fog in the whole room, so beams and glows read on camera."""
    w = bpy.context.scene.world.node_tree
    vol = w.nodes.new("ShaderNodeVolumePrincipled")
    vol.inputs["Density"].default_value = density
    vol.inputs["Anisotropy"].default_value = 0.35
    w.links.new(vol.outputs[0], w.nodes["World Output"].inputs["Volume"])


def material(name, color="#ffffff", rough=0.4, metal=0.0, trans=0.0, coat=0.0, emit=None, estr=0.0, aniso=0.0, ior=1.45, sheen=0.0):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    b = m.node_tree.nodes["Principled BSDF"]
    b.inputs["Base Color"].default_value = (*lin(color), 1)
    b.inputs["Roughness"].default_value = rough
    b.inputs["Metallic"].default_value = metal
    b.inputs["IOR"].default_value = ior
    b.inputs["Transmission Weight"].default_value = trans
    b.inputs["Coat Weight"].default_value = coat
    b.inputs["Anisotropic"].default_value = aniso
    b.inputs["Sheen Weight"].default_value = sheen
    if emit:
        b.inputs["Emission Color"].default_value = (*lin(emit), 1)
        b.inputs["Emission Strength"].default_value = estr
    return m


def bsdf(m):
    return m.node_tree.nodes["Principled BSDF"]


def wood(name="Walnut", a="#5a3520", b="#2e1a0f"):
    m = material(name, a, rough=0.38, coat=0.5)
    nt = m.node_tree
    tc = nt.nodes.new("ShaderNodeTexCoord")
    mp = nt.nodes.new("ShaderNodeMapping")
    mp.inputs["Scale"].default_value = (1.0, 14.0, 1.0)
    noise = nt.nodes.new("ShaderNodeTexNoise")
    noise.inputs["Scale"].default_value = 3.0
    noise.inputs["Detail"].default_value = 8.0
    wave = nt.nodes.new("ShaderNodeTexWave")
    wave.inputs["Scale"].default_value = 6.0
    wave.inputs["Distortion"].default_value = 9.0
    wave.inputs["Detail"].default_value = 6.0
    ramp = nt.nodes.new("ShaderNodeValToRGB")
    ramp.color_ramp.elements[0].color = (*lin(b), 1)
    ramp.color_ramp.elements[1].color = (*lin(a), 1)
    nt.links.new(tc.outputs["Object"], mp.inputs["Vector"])
    nt.links.new(mp.outputs["Vector"], wave.inputs["Vector"])
    nt.links.new(wave.outputs["Fac"], ramp.inputs["Fac"])
    nt.links.new(ramp.outputs["Color"], bsdf(m).inputs["Base Color"])
    return m


def finish(obj, m=None, smooth_angle=35, shadow=True):
    if m:
        obj.data.materials.clear()
        obj.data.materials.append(m)
    try:
        obj.data.shade_smooth()
        obj.data.set_sharp_from_angle(angle=math.radians(smooth_angle))
    except Exception:
        pass
    obj.visible_shadow = shadow
    return obj


def apply_mods(obj):
    bpy.context.view_layer.objects.active = obj
    for md in list(obj.modifiers):
        bpy.ops.object.modifier_apply(modifier=md.name)


def bevel(obj, width, segs=6):
    md = obj.modifiers.new("Bevel", "BEVEL")
    md.width = width
    md.segments = segs
    md.limit_method = "ANGLE"
    apply_mods(obj)
    return obj


def rbox(name, size, loc, r, m):
    bpy.ops.mesh.primitive_cube_add(size=1, location=loc)
    o = bpy.context.object
    o.name = name
    o.scale = size
    bpy.ops.object.transform_apply(scale=True)
    bevel(o, r)
    return finish(o, m)


def rcyl(name, radius, depth, loc, r, m, verts=128):
    bpy.ops.mesh.primitive_cylinder_add(vertices=verts, radius=radius, depth=depth, location=loc)
    o = bpy.context.object
    o.name = name
    bevel(o, r)
    return finish(o, m)


def sphere(name, radius, loc, m, subdiv=5):
    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=subdiv, radius=radius, location=loc)
    o = bpy.context.object
    o.name = name
    return finish(o, m, smooth_angle=180)


def cyclorama(m, width=8, depth=6, height=4, radius=1.2, y_back=1.5):
    """A seamless photo-studio sweep: floor curving up into the back wall."""
    import bmesh
    bm = bmesh.new()
    cy = y_back - radius
    prof = [(-depth, 0.0)]
    for i in range(25):
        a = (math.pi / 2) * i / 24
        prof.append((cy + radius * math.sin(a), radius - radius * math.cos(a)))
    prof.append((y_back, height))
    rows = []
    for x in (-width / 2, width / 2):
        rows.append([bm.verts.new((x, y, z)) for (y, z) in prof])
    for i in range(len(prof) - 1):
        bm.faces.new((rows[0][i], rows[1][i], rows[1][i + 1], rows[0][i + 1]))
    me = bpy.data.meshes.new("Cyc")
    bm.to_mesh(me)
    o = bpy.data.objects.new("Cyc", me)
    bpy.context.collection.objects.link(o)
    return finish(o, m, smooth_angle=60)


def area(name, loc, target, power, color="#ffffff", size=1.0, size_y=None, spread=None, visible=False):
    ld = bpy.data.lights.new(name, "AREA")
    ld.energy = power
    ld.color = lin(color)
    if size_y:
        ld.shape = "RECTANGLE"
        ld.size, ld.size_y = size, size_y
    else:
        ld.size = size
    if spread:
        ld.spread = math.radians(spread)
    o = bpy.data.objects.new(name, ld)
    bpy.context.collection.objects.link(o)
    o.location = loc
    aim(o, target)
    o.visible_camera = visible
    o.visible_transmission = visible
    return o


def point(name, loc, power, color="#ffffff", radius=0.02):
    ld = bpy.data.lights.new(name, "POINT")
    ld.energy = power
    ld.color = lin(color)
    ld.shadow_soft_size = radius
    o = bpy.data.objects.new(name, ld)
    bpy.context.collection.objects.link(o)
    o.location = loc
    o.visible_camera = False
    o.visible_glossy = False
    o.visible_transmission = False
    return o


def aim(o, target):
    d = Vector(target) - Vector(o.location)
    o.rotation_euler = d.to_track_quat("-Z", "Y").to_euler()


def camera(lens=85, fstop=2.0):
    cd = bpy.data.cameras.new("Cam")
    cd.lens = lens
    cd.dof.use_dof = True
    cd.dof.aperture_fstop = fstop
    cd.sensor_width = 36
    o = bpy.data.objects.new("Cam", cd)
    bpy.context.collection.objects.link(o)
    bpy.context.scene.camera = o
    return o


def place_cam(cam, target, dist, yaw_deg, pitch_deg, focus=None):
    yaw, pitch = math.radians(yaw_deg), math.radians(pitch_deg)
    t = Vector(target)
    cam.location = t + Vector((math.sin(yaw) * math.cos(pitch), -math.cos(yaw) * math.cos(pitch), math.sin(pitch))) * dist
    aim(cam, t)
    cam.data.dof.focus_distance = (Vector(focus or target) - cam.location).length


# ───────────── 1. Levitating moon lamp ─────────────
def levitate():
    reset()
    world_color("#05060d", 0.0)
    haze(0.025)
    exposure(-1.2)
    cyclorama(material("Backdrop", "#0b0d1c", rough=0.7))
    rbox("Plinth", (0.34, 0.34, 0.5), (0, 0, -0.25), 0.004, material("Stone", "#0e0e12", rough=0.35, coat=0.4))
    base = rbox("Base", (0.16, 0.16, 0.035), (0, 0, 0.0175), 0.006, wood())
    rcyl("Coil", 0.05, 0.004, (0, 0, 0.0365), 0.0015, material("Brass", "#c9a46a", rough=0.22, metal=1.0))
    moon_m = material("Moon", "#efe9df", rough=0.75)
    b = bsdf(moon_m)
    b.inputs["Subsurface Weight"].default_value = 1.0
    b.inputs["Subsurface Radius"].default_value = (0.03, 0.022, 0.014)
    b.inputs["Subsurface Scale"].default_value = 1.0
    nt = moon_m.node_tree
    vo = nt.nodes.new("ShaderNodeTexVoronoi")
    vo.inputs["Scale"].default_value = 5.0
    vo2 = nt.nodes.new("ShaderNodeTexVoronoi")
    vo2.inputs["Scale"].default_value = 15.0
    nz = nt.nodes.new("ShaderNodeTexNoise")
    nz.inputs["Scale"].default_value = 2.2
    nz.inputs["Detail"].default_value = 10.0
    nz.inputs["Roughness"].default_value = 0.62
    cr = nt.nodes.new("ShaderNodeMath"); cr.operation = "MINIMUM"
    nt.links.new(vo.outputs["Distance"], cr.inputs[0])
    sc2 = nt.nodes.new("ShaderNodeMath"); sc2.operation = "MULTIPLY"; sc2.inputs[1].default_value = 2.2
    nt.links.new(vo2.outputs["Distance"], sc2.inputs[0])
    nt.links.new(sc2.outputs[0], cr.inputs[1])
    pw = nt.nodes.new("ShaderNodeMath"); pw.operation = "POWER"; pw.inputs[1].default_value = 0.5
    nt.links.new(cr.outputs[0], pw.inputs[0])
    add = nt.nodes.new("ShaderNodeMath"); add.operation = "ADD"
    nt.links.new(pw.outputs[0], add.inputs[0])
    nm = nt.nodes.new("ShaderNodeMath"); nm.operation = "MULTIPLY"; nm.inputs[1].default_value = 0.35
    nt.links.new(nz.outputs["Fac"], nm.inputs[0])
    nt.links.new(nm.outputs[0], add.inputs[1])
    bump = nt.nodes.new("ShaderNodeBump")
    bump.inputs["Strength"].default_value = 0.18
    bump.inputs["Distance"].default_value = 0.002
    nt.links.new(add.outputs[0], bump.inputs["Height"])
    nt.links.new(bump.outputs["Normal"], b.inputs["Normal"])
    rmp = nt.nodes.new("ShaderNodeValToRGB")
    rmp.color_ramp.elements[0].position = 0.42
    rmp.color_ramp.elements[1].position = 0.62
    rmp.color_ramp.elements[0].color = (*lin("#a89c8a"), 1)
    rmp.color_ramp.elements[1].color = (*lin("#f6f1e8"), 1)
    nt.links.new(nz.outputs["Fac"], rmp.inputs["Fac"])
    nt.links.new(rmp.outputs["Color"], b.inputs["Base Color"])
    # it glows from inside: warm light, dimmer in the craters
    em = nt.nodes.new("ShaderNodeMix"); em.data_type = "RGBA"
    em.inputs["A"].default_value = (*lin("#7a4a1f"), 1)
    em.inputs["B"].default_value = (*lin("#ffd7a0"), 1)
    nt.links.new(rmp.outputs["Color"], em.inputs["Factor"])
    nt.links.new(em.outputs["Result"], b.inputs["Emission Color"])
    b.inputs["Emission Strength"].default_value = 1.4
    moon = sphere("Moon", 0.055, (0, 0, 0.16), moon_m, subdiv=6)
    moon.visible_shadow = False
    glow = point("Glow", (0, 0, 0.16), 6.0, "#ffc27a", radius=0.05)
    rim = area("Rim", (0.45, 0.7, 0.45), (0, 0, 0.12), 12, "#6f7dff", size=0.5)
    area("Fill", (-0.8, -0.6, 0.5), (0, 0, 0.1), 1.2, "#ffb98a", size=1.2)
    beam = area("Beam", (-0.3, 0.9, 1.5), (0, 0.25, 0.0), 30, "#93a6ff", size=0.08, spread=8)
    cam = camera(lens=70, fstop=1.8)

    def update(t):
        bob = math.sin(t * math.tau) * 0.008
        moon.location.z = 0.16 + bob
        glow.location.z = moon.location.z
        moon.rotation_euler = (0.3, 0.15, t * math.tau * 0.25)
        glow.data.energy = smooth(3.0, 6.0, t) + 0.8 * math.sin(t * math.tau * 2) ** 2
        bsdf(moon_m).inputs["Emission Strength"].default_value = smooth(1.0, 2.0, t)
        place_cam(cam, (0, 0, 0.115), smooth(0.92, 0.74, t), smooth(-28, -12, t), smooth(9, 5, t), focus=(0, 0, 0.16))
        rim.data.energy = 10 + 4 * math.sin(t * math.tau)
    return update


# ───────────── 2. Ferrofluid speaker ─────────────
def ferro():
    reset()
    world_color("#020204", 0.0)
    exposure(-1.0)
    cyclorama(material("Backdrop", "#040405", rough=0.45))
    alu = material("Anodized", "#1b1c22", rough=0.32, metal=1.0, aniso=0.5)
    rcyl("Base", 0.085, 0.04, (0, 0, 0.02), 0.004, alu)
    rcyl("Puck", 0.05, 0.006, (0, 0, 0.043), 0.002, material("Steel", "#9aa0aa", rough=0.18, metal=1.0))
    glass = material("Glass", "#ffffff", rough=0.0, trans=1.0, ior=1.5)
    bpy.ops.mesh.primitive_cylinder_add(vertices=160, radius=0.078, depth=0.15, location=(0, 0, 0.115))
    tube = bpy.context.object
    tube.name = "Tube"
    md = tube.modifiers.new("Solid", "SOLIDIFY")
    md.thickness = 0.003
    bevel(tube, 0.0012, 3)
    finish(tube, glass, smooth_angle=60, shadow=False)
    rcyl("Cap", 0.085, 0.012, (0, 0, 0.196), 0.003, alu)
    # the fluid: a dense sphere pushed out into spikes by a voronoi field
    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=7, radius=0.036, location=(0, 0, 0.05))
    blob = bpy.context.object
    blob.name = "Ferro"
    blob.scale = (1.0, 1.0, 0.62)
    tex = bpy.data.textures.new("Spikes", "VORONOI")
    tex.distance_metric = "DISTANCE"
    tex.noise_scale = 0.0055
    tex.noise_intensity = 1.0
    disp = blob.modifiers.new("Spikes", "DISPLACE")
    disp.texture = tex
    disp.texture_coords = "LOCAL"
    disp.mid_level = 0.55
    sm = blob.modifiers.new("Smooth", "SMOOTH")
    sm.factor = 0.25
    sm.iterations = 1
    finish(blob, material("Ferrofluid", "#030303", rough=0.05, metal=1.0, coat=1.0), smooth_angle=180)
    area("SoftboxL", (-0.35, -0.1, 0.25), (0, 0, 0.07), 45, "#ffffff", size=0.04, size_y=0.6, visible=True)
    area("SoftboxR", (0.35, -0.05, 0.22), (0, 0, 0.07), 32, "#ff8fc7", size=0.04, size_y=0.6, visible=True)
    area("Top", (0, 0.1, 0.6), (0, 0, 0.05), 10, "#7f8cff", size=0.3)
    area("Strip", (0, -0.25, 0.3), (0, 0, 0.05), 12, "#ffffff", size=0.5, size_y=0.03)
    area("Back", (0, 0.6, 0.2), (0, 0, 0.1), 4, "#3d4bff", size=0.4)
    pulse_l = point("Pulse", (0, 0, 0.01), 0.0, "#4f5bff", radius=0.03)
    cam = camera(lens=90, fstop=2.2)

    def update(t):
        beat = (math.sin(t * math.tau * 4) * 0.5 + 0.5) ** 3
        swell = 0.55 + 0.45 * math.sin(t * math.tau * 0.5 + 1.0) ** 2
        disp.strength = 0.006 + 0.03 * swell * (0.65 + 0.35 * beat)
        blob.rotation_euler = (0, 0, t * math.tau * 0.15)
        pulse_l.data.energy = 2 + 10 * beat
        place_cam(cam, (0, 0, 0.058), smooth(0.42, 0.33, t), smooth(16, -8, t), smooth(9, 15, t), focus=(0, 0, 0.055))
    return update


# ───────────── 3. Titanium ring ─────────────
def ring():
    reset()
    world_color("#000000", 0.0)
    exposure(-1.5)
    floor = material("BlackGlass", "#000000", rough=0.03, coat=0.0)
    bsdf(floor).inputs["Specular IOR Level"].default_value = 0.3
    bpy.ops.mesh.primitive_plane_add(size=6, location=(0, 0, 0))
    finish(bpy.context.object, floor)
    bpy.ops.mesh.primitive_torus_add(major_radius=0.0108, minor_radius=0.0026, major_segments=256, minor_segments=64, location=(0, 0, 0.0))
    r = bpy.context.object
    r.name = "Ring"
    r.scale = (1, 1, 1.45)
    bpy.ops.object.transform_apply(scale=True)
    ti = material("Titanium", "#b9b4ad", rough=0.2, metal=1.0, aniso=0.5)
    finish(r, ti, smooth_angle=180)
    r.rotation_euler = (math.radians(90), 0, 0)
    r.location = (0, 0, 0.0136)
    # sensor window and three tiny status lights on the inside of the band
    sens = material("Sensor", "#050505", rough=0.05, coat=1.0)
    leds = []
    for i, a in enumerate((-14, 0, 14)):
        ang = math.radians(270 + a)
        bpy.ops.mesh.primitive_uv_sphere_add(radius=0.00055, location=(math.cos(ang) * 0.0086, 0, 0.0136 + math.sin(ang) * 0.0086))
        led = bpy.context.object
        m = material(f"Led{i}", "#000000", emit="#2dff9a", estr=0.0)
        finish(led, m, smooth_angle=180, shadow=False)
        leds.append(m)
    bpy.ops.mesh.primitive_cube_add(size=1, location=(0, 0, 0.0136 - 0.0084))
    win = bpy.context.object
    win.scale = (0.004, 0.006, 0.0006)
    finish(win, sens)
    sweep = area("Sweep", (-0.2, -0.05, 0.1), (0, 0, 0.012), 2.5, "#ffffff", size=0.01, size_y=0.25)
    rim = area("Rim", (0.0, 0.3, 0.06), (0, 0, 0.012), 0.6, "#8f9bff", size=0.08)
    rim.visible_glossy = False
    area("Warm", (0.2, -0.1, 0.06), (0, 0, 0.012), 0.4, "#ffb36b", size=0.06)
    area("Key", (-0.12, -0.12, 0.1), (0, 0, 0.012), 1.6, "#ffffff", size=0.04, size_y=0.12)
    area("Key2", (0.12, -0.12, 0.1), (0, 0, 0.012), 1.2, "#dfe3ff", size=0.04, size_y=0.12)
    area("Ceiling", (0, 0, 0.25), (0, 0, 0.012), 2.0, "#cfd4ff", size=0.5)
    cam = camera(lens=100, fstop=2.8)

    def update(t):
        r.rotation_euler = (math.radians(90), 0, math.radians(smooth(-22, 10, t)))
        x = smooth(-0.18, 0.18, t)
        sweep.location = (x, -0.06, 0.09)
        aim(sweep, (0, 0, 0.012))
        hb = t * 4 % 1
        beat = math.exp(-((hb - 0.1) ** 2) / 0.002) + 0.6 * math.exp(-((hb - 0.28) ** 2) / 0.002)
        for m in leds:
            bsdf(m).inputs["Emission Strength"].default_value = 40 * beat
        place_cam(cam, (0, 0, 0.0136), smooth(0.13, 0.1, t), smooth(-10, 10, t), smooth(12, 8, t), focus=(0, -0.003, 0.0136))
    return update


# ───────────── 4. Glass cube clock ─────────────
def clock():
    reset()
    world_color("#0a0a12", 0.0)
    haze(0.015)
    exposure(-1.3)
    cyclorama(material("Backdrop", "#141226", rough=0.6))
    rbox("Desk", (1.6, 0.9, 0.04), (0, 0.1, -0.02), 0.004, wood("Oak", "#6e4a2c", "#3d2613"))
    cube = rbox("Cube", (0.1, 0.1, 0.1), (0, 0, 0.05), 0.008, material("Crystal", "#ffffff", rough=0.0, trans=1.0, ior=1.52))
    cube.visible_shadow = False
    digits = []
    m_on = material("Digits", "#000000", emit="#8f9bff", estr=6.0)
    for i, ch in enumerate("10:31"):
        bpy.ops.object.text_add(location=(-0.026 + i * 0.013, 0, 0.044))
        tx = bpy.context.object
        tx.data.body = ch
        tx.data.size = 0.02
        tx.data.align_x = "CENTER"
        tx.data.extrude = 0.0006
        tx.rotation_euler = (math.radians(90), 0, 0)
        tx.data.materials.append(m_on)
        tx.visible_shadow = False
        digits.append(tx)
    glow = point("Glow", (0, 0, 0.05), 0.4, "#7f8cff", radius=0.03)
    sweep = area("Sweep", (-0.6, -0.3, 0.4), (0, 0, 0.05), 12, "#ffffff", size=0.03, size_y=0.8, visible=True)
    area("Window", (0.7, 0.4, 0.7), (0, 0, 0.05), 25, "#ffd1a1", size=0.8, spread=25)
    area("Rim", (0, 0.6, 0.2), (0, 0, 0.05), 6, "#ff8fc7", size=0.5)
    cam = camera(lens=65, fstop=2.0)

    def update(t):
        digits[2].hide_render = (t * 6) % 1 > 0.5
        digits[4].data.body = "1" if t < 0.62 else "2"
        cube.rotation_euler = (0, 0, math.radians(smooth(-6, 6, t)))
        for d in digits:
            pass
        sweep.location = (smooth(-0.6, 0.6, t), -0.35, 0.4)
        aim(sweep, (0, 0, 0.05))
        glow.data.energy = 0.4 + 0.1 * math.sin(t * math.tau * 3)
        place_cam(cam, (0, 0, 0.05), smooth(0.5, 0.42, t), smooth(-18, -4, t), smooth(10, 6, t), focus=(0, 0, 0.05))
    return update


FILMS = {"levitate": levitate, "ferro": ferro, "ring": ring, "clock": clock}


def use_gpu():
    prefs = bpy.context.preferences.addons["cycles"].preferences
    for kind in ("OPTIX", "CUDA"):
        try:
            prefs.compute_device_type = kind
            prefs.get_devices()
            gpus = [d for d in prefs.devices if d.type == kind]
            if gpus:
                for d in prefs.devices:
                    d.use = d.type == kind
                bpy.context.scene.cycles.device = "GPU"
                return kind
        except Exception:
            continue
    return "CPU"


def render_frame(name, frame, out, samples=256, scale=100, gpu=True):
    update = FILMS[name]()
    sc = bpy.context.scene
    sc.cycles.samples = samples
    sc.render.resolution_percentage = scale
    dev = use_gpu() if gpu else "CPU"
    update(frame / FRAMES)
    sc.render.filepath = out
    sc.render.image_settings.file_format = "PNG"
    bpy.ops.render.render(write_still=True)
    return dev


if __name__ == "__main__":
    # local preview: python scenes.py <film> <frame> <out.png> [samples] [scale]
    n, f, o = sys.argv[1], int(sys.argv[2]), sys.argv[3]
    s = int(sys.argv[4]) if len(sys.argv) > 4 else 16
    p = int(sys.argv[5]) if len(sys.argv) > 5 else 25
    print(render_frame(n, f, os.path.abspath(o), s, p, gpu=False))
