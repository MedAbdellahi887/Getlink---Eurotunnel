"""
Génère les modèles 3D du site avec Blender (sans interface) et les exporte en .glb.

    blender --background --factory-startup --python blender/build_models.py -- public/models

Conventions : unités = mètres de la scène Three.js. On calcule les points dans le repère
Three.js (x = longueur, y = hauteur, z = profondeur) puis on les convertit vers Blender
(Z en haut) ; l'export glTF (+Y en haut) les remet dans le repère Three.js.
Les noms de matériaux (Windows, Lamp, Beacon...) et d'objets (Wheel*) sont utilisés par
le code du site pour animer les roues et piloter les lumières.
"""
import math
import os
import sys

import bmesh
import bpy
from mathutils import Vector, noise

OUT = os.path.abspath(sys.argv[sys.argv.index('--') + 1] if '--' in sys.argv else 'models')
os.makedirs(OUT, exist_ok=True)


# ---------------------------------------------------------------- utilitaires

def T(x, y, z):
    """Repère Three.js -> repère Blender."""
    return Vector((x, -z, y))


def srgb(h):
    """Couleur hexadécimale sRGB -> linéaire (ce qu'attendent Blender et glTF)."""
    h = h.lstrip('#')
    c = [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    return tuple(v / 12.92 if v <= 0.04045 else ((v + 0.055) / 1.055) ** 2.4 for v in c)


def smoothstep(a, b, x):
    t = max(0.0, min(1.0, (x - a) / (b - a)))
    return t * t * (3 - 2 * t)


def fbm(x, y, z=0.0, octaves=4):
    v, amp, f = 0.0, 0.5, 1.0
    for _ in range(octaves):
        v += amp * noise.noise(Vector((x * f, y * f, z * f)))
        amp *= 0.5
        f *= 2.03
    return v


def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)


def set_input(node, names, value):
    for n in names:
        if n in node.inputs:
            node.inputs[n].default_value = value
            return


def material(name, color, metal=0.0, rough=0.5, emit=None, strength=1.0, alpha=1.0, coat=0.0, vcol=False):
    m = bpy.data.materials.get(name)
    if m:
        return m
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    nt = m.node_tree
    b = nt.nodes['Principled BSDF']
    set_input(b, ['Base Color'], (*srgb(color), 1))
    set_input(b, ['Metallic'], metal)
    set_input(b, ['Roughness'], rough)
    if coat:
        set_input(b, ['Coat Weight', 'Clearcoat'], coat)
    if emit:
        set_input(b, ['Emission Color', 'Emission'], (*srgb(emit), 1))
        set_input(b, ['Emission Strength'], strength)
    if alpha < 1:
        set_input(b, ['Alpha'], alpha)
        if hasattr(m, 'surface_render_method'):
            m.surface_render_method = 'BLENDED'
        if hasattr(m, 'blend_method'):
            m.blend_method = 'BLEND'
    if vcol:
        ca = nt.nodes.new('ShaderNodeVertexColor')
        ca.layer_name = 'Col'
        nt.links.new(ca.outputs['Color'], b.inputs['Base Color'])
    return m


def new_object(name, bm, mats, smooth=True):
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me)
    bm.free()
    for m in mats:
        me.materials.append(m)
    if smooth:
        for p in me.polygons:
            p.use_smooth = True
    ob = bpy.data.objects.new(name, me)
    bpy.context.scene.collection.objects.link(ob)
    return ob


def box(name, size, center, mat, bevel=0.03, segments=2):
    """Boîte biseautée (dimensions et centre en repère Three.js)."""
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1.0)
    sx, sy, sz = size
    for v in bm.verts:
        v.co = T(v.co.x * sx, v.co.z * sy, -v.co.y * sz) + T(*center)
    if bevel > 0:
        bmesh.ops.bevel(bm, geom=list(bm.edges), offset=min(bevel, min(size) * 0.45), segments=segments, affect='EDGES', profile=0.5)
    return new_object(name, bm, [mat], smooth=bevel > 0)


def cylinder(name, radius, length, center, axis, mat, segs=24, radius2=None, cap=True):
    """Cylindre (ou tronc de cône) aligné sur un axe Three.js 'x', 'y' ou 'z'."""
    bm = bmesh.new()
    bmesh.ops.create_cone(bm, cap_ends=cap, segments=segs, radius1=radius, radius2=radius2 if radius2 is not None else radius, depth=length)
    for v in bm.verts:
        a, b, c = v.co.x, v.co.y, v.co.z  # axe local = Z Blender
        if axis == 'x':
            p = (c, a, b)
        elif axis == 'y':
            p = (a, c, b)
        else:
            p = (a, b, c)
        v.co = T(*p)
    ob = new_object(name, bm, [mat])
    ob.location = T(*center)
    return ob


def sphere(name, radius, center, mat, scale=(1, 1, 1), segs=20):
    bm = bmesh.new()
    bmesh.ops.create_uvsphere(bm, u_segments=segs, v_segments=max(8, segs // 2), radius=radius)
    for v in bm.verts:
        v.co = T(v.co.x * scale[0], v.co.z * scale[1], -v.co.y * scale[2]) + T(*center)
    return new_object(name, bm, [mat])


def ring_points(hw, zb, zt, r, side_levels, top_n=4, arc_n=6):
    """
    Section en rectangle arrondi dans le plan (largeur w, hauteur h).
    `side_levels` : hauteurs absolues des points sur les flancs (rabattues dans les limites),
    pour obtenir des frontières nettes de bandes de couleur ; nombre de points constant.
    """
    r = max(0.01, min(r, hw * 0.98, (zt - zb) * 0.49))
    pts = []
    # fond, de gauche à droite (w négatif -> positif)
    for i in range(3):
        pts.append((-hw + r + (2 * hw - 2 * r) * i / 2, zb))
    # coin bas droit
    for i in range(1, arc_n):
        a = -math.pi / 2 + (math.pi / 2) * i / arc_n
        pts.append((hw - r + r * math.cos(a), zb + r + r * math.sin(a)))
    # flanc droit
    lo, hi = zb + r, zt - r
    for z in [lo] + side_levels + [hi]:
        pts.append((hw, min(hi, max(lo, z))))
    # coin haut droit
    for i in range(1, arc_n):
        a = (math.pi / 2) * i / arc_n
        pts.append((hw - r + r * math.cos(a), zt - r + r * math.sin(a)))
    # dessus
    for i in range(top_n + 1):
        pts.append((hw - r - (2 * hw - 2 * r) * i / top_n, zt))
    # coin haut gauche
    for i in range(1, arc_n):
        a = math.pi / 2 + (math.pi / 2) * i / arc_n
        pts.append((-hw + r + r * math.cos(a), zt - r + r * math.sin(a)))
    # flanc gauche (de haut en bas)
    for z in [hi] + side_levels[::-1] + [lo]:
        pts.append((-hw, min(hi, max(lo, z))))
    # coin bas gauche
    for i in range(1, arc_n):
        a = math.pi + (math.pi / 2) * i / arc_n
        pts.append((-hw + r + r * math.cos(a), zb + r + r * math.sin(a)))
    return pts


def loft(name, stations, side_levels, mats, classify, cap_start=True, cap_end=True):
    """
    Surface lissée passant par une suite de sections (le long de x Three.js).
    stations : liste de (x, hw, zb, zt, r). classify(center, normal) -> index de matériau.
    """
    bm = bmesh.new()
    rings = []
    for (x, hw, zb, zt, r) in stations:
        rings.append([bm.verts.new(T(x, h, w)) for (w, h) in ring_points(hw, zb, zt, r, side_levels)])
    n = len(rings[0])
    for a, b in zip(rings, rings[1:]):
        for k in range(n):
            k2 = (k + 1) % n
            try:
                bm.faces.new((a[k], a[k2], b[k2], b[k]))
            except ValueError:
                pass
    for idx, ok in ((0, cap_start), (-1, cap_end)):
        if not ok:
            continue
        ring = rings[idx]
        c = bm.verts.new(sum((v.co for v in ring), Vector()) / n)
        for k in range(n):
            try:
                f = bm.faces.new((ring[k], ring[(k + 1) % n], c) if idx == -1 else (ring[(k + 1) % n], ring[k], c))
            except ValueError:
                pass
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-5)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    for f in bm.faces:
        c = f.calc_center_median()
        # retour en repère Three.js pour la classification
        hs = [v.co.z for v in f.verts]
        f.material_index = classify((c.x, c.z, -c.y), (f.normal.x, f.normal.z, -f.normal.y), min(hs), max(hs))
    return new_object(name, bm, mats)


def export(filename):
    path = os.path.join(OUT, filename)
    kw = dict(filepath=path, export_format='GLB', use_selection=False, export_apply=True, export_yup=True)
    try:
        bpy.ops.export_scene.gltf(**kw, export_vertex_color='MATERIAL')
    except TypeError:
        bpy.ops.export_scene.gltf(**kw)
    print('EXPORTED', path, os.path.getsize(path))


# ---------------------------------------------------------------- matériaux partagés

def train_materials():
    return dict(
        body=material('Body', '#e9edf3', metal=0.55, rough=0.24, coat=0.8),
        glass=material('Glass', '#0a1424', metal=0.9, rough=0.04, coat=1.0),
        red=material('Red', '#c8102e', metal=0.3, rough=0.3, coat=0.6),
        blue=material('Blue', '#1d4ea2', metal=0.3, rough=0.3, coat=0.6),
        dark=material('Dark', '#1b2130', metal=0.6, rough=0.55),
        steel=material('Steel', '#9aa3ae', metal=0.95, rough=0.28),
        windows=material('Windows', '#2b1d08', rough=0.3, emit='#ffc56e', strength=1.4),
        lamp=material('Lamp', '#ffffff', emit='#fff4d6', strength=4.0),
        rubber=material('Rubber', '#222222', rough=0.9),
    )


SIDE = [0.62, 1.0, 1.13, 1.15, 1.24, 1.55, 1.62, 2.04, 2.1, 2.35]  # hauteurs des bandes


def stripe_class(M, lo, hi, base):
    e = 1e-3
    if hi < 0.66:
        return M.index('dark')
    if lo >= 1.0 - e and hi <= 1.13 + e:
        return M.index('red')
    if lo >= 1.15 - e and hi <= 1.24 + e:
        return M.index('blue')
    return base


def bogie(prefix, x, mats, W=1.7):
    """Bogie : châssis, longerons, ressorts, boîtes d'essieu et quatre roues séparées (animées)."""
    box(f'{prefix}_frame', (2.1, 0.18, W - 0.35), (x, 0.5, 0), mats['dark'], 0.03)
    for s in (-1, 1):
        box(f'{prefix}_side{s}', (2.3, 0.26, 0.12), (x, 0.42, s * 0.78), mats['dark'], 0.04)
        for dx in (-0.62, 0.62):
            cylinder(f'{prefix}_spring{s}{dx}', 0.08, 0.2, (x + dx, 0.6, s * 0.78), 'y', mats['steel'], segs=12)
            box(f'{prefix}_axlebox{s}{dx}', (0.26, 0.22, 0.14), (x + dx, 0.32, s * 0.84), mats['dark'], 0.03)
    for dx in (-0.62, 0.62):
        cylinder(f'{prefix}_axle{dx}', 0.06, 1.5, (x + dx, 0.32, 0), 'z', mats['steel'], segs=10)
        for s in (-1, 1):
            w = cylinder(f'Wheel_{prefix}_{dx}_{s}', 0.32, 0.12, (0, 0, 0), 'z', mats['steel'], segs=28)
            fl = cylinder(f'Flange_{prefix}_{dx}_{s}', 0.36, 0.03, (0, 0, -s * 0.06), 'z', mats['dark'], segs=28)
            hub = cylinder(f'Hub_{prefix}_{dx}_{s}', 0.12, 0.14, (0, 0, 0.01 * s), 'z', mats['dark'], segs=12)
            spoke = box(f'Spoke_{prefix}_{dx}_{s}', (0.5, 0.06, 0.13), (0, 0, 0), mats['dark'], 0.01)
            for o in (fl, hub, spoke):
                o.parent = w
            w.location = T(x + dx, 0.32, s * 0.66)


# ---------------------------------------------------------------- locomotive

def build_loco():
    reset()
    m = train_materials()
    order = ['body', 'glass', 'red', 'blue', 'dark']
    mats = [m[k] for k in order]
    L = 6.6

    def section(d):
        k = max(0.0, 1 - d / 1.9)
        zt = 2.65 - 1.6 * k ** 1.55
        zb = 0.55 + 0.18 * max(0.0, 1 - d / 0.35) ** 2
        hw = 0.85 - 0.28 * max(0.0, 1 - d / 0.95) ** 2.2
        r = 0.22 + 0.16 * max(0.0, 1 - d / 1.3)
        return (-d, hw, zb, zt, r)

    ds = [L * (i / 56) ** 1.45 for i in range(57)]
    stations = [section(d) for d in ds]

    def classify(c, nrm, lo, hi):
        x, h, w = c
        d = -x
        nx, ny, nz = nrm
        if 0.45 < d < 1.85 and lo >= 1.6 and nx > 0.2 and abs(w) < 0.8:
            return order.index('glass')  # pare-brise
        if 2.0 < d < 2.75 and lo >= 1.62 - 1e-3 and hi <= 2.35 + 1e-3 and abs(nz) > 0.8:
            return order.index('glass')  # vitres latérales de cabine
        if d < 0.45:
            return 0  # pas de bandes sur la pointe du nez
        if d < 1.6:
            return stripe_class(order, h, h, 0)  # nez : classement au centre de la face
        return stripe_class(order, lo, hi, 0)

    loft('LocoBody', stations, SIDE, mats, classify)

    # Phares encastrés et feux de position.
    for s in (-1, 1):
        sphere(f'Headlight{s}', 0.085, (-0.16, 0.94, s * 0.46), m['lamp'], scale=(0.6, 1, 1))
        box(f'HeadlightBezel{s}', (0.06, 0.2, 0.3), (-0.2, 0.94, s * 0.46), m['dark'], 0.02)
    box('Coupler', (0.25, 0.16, 0.22), (0.02, 0.7, 0), m['dark'], 0.03)
    # Grille d'aération sous les phares (lamelles horizontales).
    for i in range(4):
        box(f'Grille{i}', (0.05, 0.035, 0.5), (-0.12, 0.72 + i * 0.06, 0), m['dark'], 0.0)
    for s in (-1, 1):
        # Porte de cabine : joint sombre, petite vitre, poignée et marchepied.
        box(f'CabDoorL{s}', (0.02, 1.25, 0.012), (-2.85, 1.55, s * 0.858), m['dark'], 0.0)
        box(f'CabDoorR{s}', (0.02, 1.25, 0.012), (-3.5, 1.55, s * 0.858), m['dark'], 0.0)
        box(f'CabDoorT{s}', (0.67, 0.02, 0.012), (-3.175, 2.17, s * 0.858), m['dark'], 0.0)
        box(f'CabDoorWin{s}', (0.4, 0.42, 0.03), (-3.175, 1.86, s * 0.85), m['glass'], 0.04)
        box(f'CabHandle{s}', (0.04, 0.3, 0.03), (-2.95, 1.3, s * 0.875), m['steel'], 0.01)
        box(f'CabStep{s}', (0.5, 0.04, 0.16), (-3.175, 0.66, s * 0.86), m['steel'], 0.01)
        # Rétroviseur caméra sur le flanc du nez.
        box(f'Mirror{s}', (0.16, 0.08, 0.05), (-1.95, 1.72, s * 0.9), m['dark'], 0.02)
        # Grilles latérales du compartiment moteur.
        for i in range(8):
            box(f'SideVent{s}_{i}', (0.035, 0.42, 0.012), (-4.0 - i * 0.12, 2.05, s * 0.856), m['dark'], 0.0)
    # Essuie-glaces.
    for s in (-1, 1):
        box(f'Wiper{s}', (0.03, 0.5, 0.03), (-1.0, 1.95, s * 0.25), m['dark'], 0.0)

    # Bogies et équipements sous caisse.
    bogie('B1', -1.55, m)
    bogie('B2', -5.15, m)
    box('Tank', (1.6, 0.32, 1.2), (-3.35, 0.4, 0), m['dark'], 0.06)
    for s in (-1, 1):
        box(f'Skirt{s}', (6.0, 0.2, 0.04), (-3.3, 0.6, s * 0.84), m['dark'], 0.01)

    # Toit : pantographe articulé et équipements.
    box('RoofBox', (1.6, 0.18, 0.9), (-3.0, 2.72, 0), m['dark'], 0.05)
    for dx in (-4.6, -4.0):
        cylinder(f'Insulator{dx}', 0.05, 0.16, (dx, 2.73, 0.3), 'y', m['red'], segs=10)
        cylinder(f'Insulator{dx}b', 0.05, 0.16, (dx, 2.73, -0.3), 'y', m['red'], segs=10)
    box('PantoBase', (0.9, 0.06, 0.7), (-4.3, 2.82, 0), m['steel'], 0.02)
    low = cylinder('PantoLow', 0.03, 0.9, (-4.0, 3.12, 0), 'x', m['steel'], segs=8)
    low.rotation_euler = (0, math.radians(-35), 0)
    up = cylinder('PantoUp', 0.025, 0.9, (-4.0, 3.62, 0), 'x', m['steel'], segs=8)
    up.rotation_euler = (0, math.radians(35), 0)
    cylinder('PantoHead', 0.03, 1.3, (-4.37, 3.88, 0), 'z', m['steel'], segs=8)
    box('Horn', (0.25, 0.08, 0.08), (-2.2, 2.74, 0.25), m['steel'], 0.02)
    export('loco.glb')


# ---------------------------------------------------------------- wagon

def build_car():
    reset()
    m = train_materials()
    order = ['body', 'glass', 'red', 'blue', 'dark']
    mats = [m[k] for k in order]
    L = 7.0

    def section(d):
        e = min(d, L - d)  # distance à l'extrémité la plus proche
        k = max(0.0, 1 - e / 0.18)
        return (-d, 0.85 - 0.05 * k * k, 0.55 + 0.04 * k, 2.65 - 0.06 * k * k, 0.22)

    ds = [0, 0.05, 0.12, 0.2] + [0.2 + (L - 0.4) * i / 14 for i in range(1, 14)] + [L - 0.2, L - 0.12, L - 0.05, L]
    seam = material('Seam', '#aeb6c2', metal=0.5, rough=0.4)
    loft('CarBody', [section(d) for d in ds], SIDE, mats, lambda c, n, lo, hi: stripe_class(order, lo, hi, 0))

    # Fenêtres : petites baies arrondies, lumineuses la nuit / dans le tunnel.
    n = 6
    for s in (-1, 1):
        for i in range(n):
            x = -1.25 - i * (L - 2.5) / (n - 1)
            box(f'Win{s}_{i}', (0.62, 0.42, 0.06), (x, 2.05, s * 0.835), m['windows'], 0.06, 3)
            box(f'WinFrame{s}_{i}', (0.7, 0.5, 0.04), (x, 2.05, s * 0.825), m['dark'], 0.06, 2)
        # Rainures de panneaux, entre les fenêtres et sous la ligne des vitres.
        for i in range(n - 1):
            x = -1.25 - (i + 0.5) * (L - 2.5) / (n - 1)
            box(f'Panel{s}_{i}', (0.02, 0.5, 0.012), (x, 1.5, s * 0.852), seam, 0.0)
        box(f'Skirt{s}', (L - 1.2, 0.2, 0.04), (-L / 2, 0.6, s * 0.84), m['dark'], 0.01)
        # Portes coulissantes aux deux extrémités (entre la dernière fenêtre et le soufflet).
        for dx in (-0.5, -L + 0.5):
            for e in (-0.32, 0.32):
                box(f'DoorEdge{s}_{dx}_{e}', (0.02, 1.6, 0.012), (dx + e, 1.45, s * 0.858), m['dark'], 0.0)
            box(f'DoorTop{s}_{dx}', (0.66, 0.02, 0.012), (dx, 2.25, s * 0.858), m['dark'], 0.0)
            box(f'DoorMid{s}_{dx}', (0.012, 1.58, 0.012), (dx, 1.45, s * 0.86), m['dark'], 0.0)
            box(f'DoorWin{s}_{dx}', (0.22, 0.5, 0.03), (dx - 0.15, 1.85, s * 0.85), m['windows'], 0.04)
            box(f'DoorWin2{s}_{dx}', (0.22, 0.5, 0.03), (dx + 0.15, 1.85, s * 0.85), m['windows'], 0.04)
            box(f'DoorStep{s}_{dx}', (0.66, 0.04, 0.14), (dx, 0.66, s * 0.86), m['steel'], 0.01)
        # Gouttière de toit.
        cylinder(f'Gutter{s}', 0.018, L - 0.3, (-L / 2, 2.52, s * 0.8), 'x', m['steel'], segs=6)
    bogie('B1', -1.3, m)
    bogie('B2', -L + 1.3, m)
    box('Tank', (2.4, 0.3, 1.1), (-L / 2, 0.4, 0), m['dark'], 0.06)
    box('AC', (2.2, 0.2, 1.0), (-L / 2, 2.74, 0), m['dark'], 0.06)
    for i in range(6):
        box(f'Vent{i}', (0.12, 0.03, 0.8), (-L / 2 - 0.9 + i * 0.36, 2.85, 0), m['steel'], 0.0)
    export('car.glb')


# ---------------------------------------------------------------- ferry

def build_ferry():
    reset()
    white = material('White', '#f4f6fa', rough=0.35)
    navy = material('Hull', '#14305a', metal=0.2, rough=0.45)
    red = material('HullRed', '#a8142a', rough=0.6)
    stripe = material('Stripe', '#c8102e', rough=0.4)
    deck = material('Deck', '#5b6b70', rough=0.8)
    win = material('FerryWindows', '#0a1424', metal=0.6, rough=0.1, emit='#ffd28a', strength=0.08)
    glass = material('FerryGlass', '#0a1424', metal=0.9, rough=0.05)
    dark = material('FerryDark', '#111111', rough=0.6)
    orange = material('Lifeboat', '#ff7a1a', rough=0.5)
    steel = material('FerrySteel', '#c8ccd2', metal=0.8, rough=0.35)

    hull_m = [navy, red, stripe, white, deck]
    X0, X1 = -3.6, 3.9

    def hsec(t):
        x = X0 + (X1 - X0) * t
        bow = smoothstep(0.62, 1.0, t)
        stern = 1 - smoothstep(0.0, 0.08, t)
        hw = 0.8 * (1 - 0.9 * bow ** 1.6) - 0.05 * stern
        zb = -0.45 + 0.95 * bow ** 2 + 0.15 * stern
        zt = 1.15 + 0.3 * smoothstep(0.75, 1.0, t)
        return (x, max(0.06, hw), zb, zt, min(0.55, max(0.05, hw * 0.65)))

    def hclass(c, n, lo, hi):
        e = 1e-3
        if n[1] > 0.7 and lo > 1.0:
            return 4  # pont
        if hi <= 0.15 + e:
            return 1  # carène sous la flottaison
        if lo >= 0.72 - e and hi <= 0.86 + e:
            return 2
        if lo >= 0.86 - e:
            return 3
        return 0

    loft('Hull', [hsec(i / 40) for i in range(41)], [0.15, 0.72, 0.86], hull_m, hclass)

    def deck_block(name, x0, x1, hb, ht, hw, bands, round_front=0.5):
        mats = [white, win, glass]

        def sec(t):
            x = x0 + (x1 - x0) * t
            f = smoothstep(1 - round_front / (x1 - x0), 1.0, t)
            return (x, hw * (1 - 0.45 * f ** 2), hb, ht, 0.08)

        levels = sorted({v for b in bands for v in b[:2]})

        def cls(c, n, flo, fhi):
            for lo, hi, mi in bands:
                if flo >= lo - 1e-3 and fhi <= hi + 1e-3 and (abs(n[2]) > 0.5 or n[0] > 0.5):
                    return mi
            return 0
        loft(name, [sec(i / 16) for i in range(17)], levels, mats, cls)

    deck_block('Deck1', -3.0, 2.3, 1.15, 2.0, 0.76, [(1.42, 1.7, 1)])
    deck_block('Deck2', -2.4, 1.7, 2.0, 2.7, 0.7, [(2.22, 2.46, 1)])
    deck_block('Bridge', 0.55, 1.55, 2.7, 3.25, 0.78, [(2.86, 3.08, 2)], round_front=0.12)
    # Montants entre les vitres des ponts.
    for s in (-1, 1):
        for i in range(24):
            box(f'Mul1_{s}_{i}', (0.05, 0.3, 0.03), (-2.9 + i * 0.2, 1.56, s * 0.765), white, 0.0)
        for i in range(19):
            box(f'Mul2_{s}_{i}', (0.05, 0.26, 0.03), (-2.3 + i * 0.2, 2.34, s * 0.705), white, 0.0)

    # Cheminée inclinée avec bande noire.
    f1 = cylinder('Funnel', 0.34, 1.0, (-1.25, 3.2, 0), 'y', stripe, segs=28, radius2=0.3)
    f2 = cylinder('FunnelTop', 0.31, 0.22, (-1.25, 3.81, 0), 'y', dark, segs=28)
    for o in (f1, f2):
        o.scale = (1.35, 1, 1)
        o.rotation_euler = (0, math.radians(8), 0)

    # Canots de sauvetage, mât, radar.
    for s in (-1, 1):
        for x in (-1.9, -0.3):
            sphere(f'Lifeboat{s}{x}', 0.5, (x, 2.25, s * 0.86), orange, scale=(1, 0.22, 0.24))
            box(f'Davit{s}{x}', (0.06, 0.4, 0.06), (x, 2.4, s * 0.74), steel, 0.0)
    cylinder('Mast', 0.03, 1.1, (1.0, 3.8, 0), 'y', steel, segs=8)
    box('Yard', (0.05, 0.04, 0.7), (1.0, 4.05, 0), steel, 0.0)
    box('Radar', (0.4, 0.05, 0.08), (0.8, 3.45, 0), dark, 0.01)

    # Hublots de la coque (anneau clair + verre sombre) sur deux rangées.
    for s in (-1, 1):
        for row, (y, n0) in enumerate(((0.45, 18), (0.62, 16))):
            for i in range(n0):
                x = -3.0 + row * 0.2 + i * 0.32
                if x > 2.55:
                    continue
                cylinder(f'PortRim{s}_{row}_{i}', 0.065, 0.03, (x, y, s * 0.8), 'z', steel, segs=12)
                cylinder(f'PortGlass{s}_{row}_{i}', 0.045, 0.034, (x, y, s * 0.8), 'z', win, segs=12)
        # Ancre et écubier à la proue.
        cylinder(f'Hawse{s}', 0.1, 0.04, (3.05, 0.95, s * 0.36), 'z', dark, segs=14)
        box(f'Anchor{s}', (0.08, 0.32, 0.05), (3.0, 0.74, s * 0.39), dark, 0.01)
        box(f'AnchorFluke{s}', (0.26, 0.06, 0.05), (3.0, 0.6, s * 0.39), dark, 0.01)
    # Porte arrière du garage à voitures.
    box('SternDoor', (0.05, 0.62, 1.1), (-3.62, 0.62, 0), dark, 0.02)
    # Rambardes le long du pont.
    for s in (-1, 1):
        cylinder(f'Rail{s}', 0.015, 6.4, (-0.3, 1.5, s * 0.78), 'x', steel, segs=6)
        for i in range(17):
            cylinder(f'Post{s}{i}', 0.012, 0.35, (-3.4 + i * 0.4, 1.33, s * 0.78), 'y', steel, segs=5)
    export('ferry.glb')


# ---------------------------------------------------------------- phare

def build_lighthouse():
    reset()
    red = material('LhRed', '#c8102e', rough=0.45)
    white = material('LhWhite', '#f4f4f0', rough=0.5)
    dark = material('LhDark', '#1b2130', metal=0.4, rough=0.5)
    glass = material('LhGlass', '#cfe8ff', metal=0.1, rough=0.05, alpha=0.35)
    beacon = material('Beacon', '#332200', emit='#ffe9a8', strength=5.0)
    stone = material('LhStone', '#9a958a', rough=0.9)

    # Tour : rayures rouges / blanches en anneaux successifs.
    bands = 6
    H = 4.0
    for i in range(bands):
        z0, z1 = H * i / bands, H * (i + 1) / bands
        r0, r1 = 0.72 - 0.27 * z0 / H, 0.72 - 0.27 * z1 / H
        cylinder(f'Tower{i}', r0, z1 - z0, (0, (z0 + z1) / 2, 0), 'y', red if i % 2 else white, segs=40, radius2=r1, cap=False)
    cylinder('Plinth', 0.95, 0.35, (0, 0.17, 0), 'y', stone, segs=8)
    box('Door', (0.36, 0.7, 0.1), (0, 0.6, 0.67), dark, 0.03)
    for i, y in enumerate((1.6, 2.6)):
        box(f'Window{i}', (0.2, 0.32, 0.08), (0, y, 0.66 - 0.07 * y), dark, 0.02)
    cylinder('Gallery', 0.72, 0.1, (0, H + 0.05, 0), 'y', dark, segs=40)
    for i in range(20):
        a = 2 * math.pi * i / 20
        cylinder(f'RailPost{i}', 0.015, 0.4, (0.68 * math.cos(a), H + 0.3, 0.68 * math.sin(a)), 'y', dark, segs=5)
    bpy.ops.mesh.primitive_torus_add(major_radius=0.68, minor_radius=0.02, location=T(0, H + 0.5, 0))
    bpy.context.active_object.data.materials.append(dark)
    bpy.context.active_object.name = 'RailTop'
    cylinder('Lantern', 0.42, 0.62, (0, H + 0.42, 0), 'y', glass, segs=16)
    sphere('BeaconLamp', 0.22, (0, H + 0.42, 0), beacon)
    for i in range(8):
        a = 2 * math.pi * i / 8
        cylinder(f'Mullion{i}', 0.012, 0.62, (0.42 * math.cos(a), H + 0.42, 0.42 * math.sin(a)), 'y', dark, segs=4)
    bm = bmesh.new()
    bmesh.ops.create_uvsphere(bm, u_segments=24, v_segments=12, radius=0.5)
    for v in list(bm.verts):
        if v.co.z < -0.01:
            v.co.z = 0
    for v in bm.verts:
        v.co = Vector((v.co.x, v.co.y, v.co.z * 0.75)) + T(0, H + 0.73, 0)
    new_object('Dome', bm, [dark])
    cylinder('Finial', 0.03, 0.3, (0, H + 1.25, 0), 'y', dark, segs=6)
    export('lighthouse.glb')


# ---------------------------------------------------------------- falaises de craie

COAST, FRONT_Z, BACK_Z, BOTTOM, W = 38.0, 2.52, -57.5, -8.0, 120.0


def chalk_color(h, x, z, seed, recess=0.0):
    """Craie blanche à strates, plus verte/grise sous la ligne d'eau, lits de silex sombres.
    recess : recul de la paroi à cet endroit ; les creux reçoivent moins de lumière (occlusion peinte)."""
    base = Vector(srgb('#eeeae0'))
    strata = fbm(h * 0.9 + seed, x * 0.02, z * 0.02, 3)
    c = base * (0.9 + 0.12 * strata)
    c = c * (1.0 - 0.32 * smoothstep(0.2, 1.6, recess))  # creux et ravines dans l'ombre
    c = c.lerp(Vector(srgb('#c9b99a')), 0.25 * smoothstep(0.6, 1.0, fbm(x * 0.3, h * 0.4, z * 0.3 + seed, 2)))  # coulures ocre
    if -0.7 < h < 0.6:
        c = c.lerp(Vector(srgb('#55604a')), 0.55 * (1 - abs(h + 0.05) / 0.65))  # bande humide et algues
    flint = math.sin(h * 3.1 + fbm(x * 0.05, z * 0.05, seed) * 4)
    if flint > 0.96:
        c = c * 0.55
    if h < 0.4:
        k = smoothstep(0.4, -2.0, h)
        c = c.lerp(Vector(srgb('#6f7d6a')), 0.75 * k)
    return (c.x, c.y, c.z, 1.0)


def grass_color(x, z, edge, seed):
    g = Vector(srgb('#5f8f3e')).lerp(Vector(srgb('#7da34f')), 0.5 + 0.5 * fbm(x * 0.08, z * 0.08, seed, 3))
    if fbm(x * 0.03 + 7, z * 0.03, seed) > 0.25:
        g = g.lerp(Vector(srgb('#a9a25a')), 0.4)  # champs
    g = g.lerp(Vector(srgb('#d9d6c8')), smoothstep(1.2, 0.0, edge) * 0.7)  # bord crayeux
    return (g.x, g.y, g.z, 1.0)


def build_cliff(side, top_y, seed, filename):
    reset()
    mat = material('Cliff', '#ffffff', rough=0.92, vcol=True)
    bm = bmesh.new()
    col = bm.loops.layers.float_color.new('Col')

    def d(v, s):
        """Recul de la paroi (vers l'intérieur des terres) : stries verticales, corniches, sommet arrondi."""
        streaks = 0.55 * fbm(v * 0.9 + seed, s * 0.6, 3.0, 3)
        ledges = 0.35 * fbm(v * 0.12 + seed, s * 6.0, 1.0, 3)
        bay = 1.6 * fbm(v * 0.035 + seed, 0.5, 2.0, 2)
        top = 1.8 * smoothstep(0.86, 1.0, s) ** 1.5
        foot = -0.8 * smoothstep(0.25, 0.0, s)  # éboulis au pied
        return streaks + ledges + bay + top + foot - 0.2

    def h(u, v):
        inland = 1.8 * smoothstep(2, 40, u)
        return top_y + 0.5 * fbm(u * 0.06 + seed, v * 0.06, 5.0) + inland - 0.25 * smoothstep(3, 0, u)

    Nv, Nt, Nu = 90, 32, 48
    vs = [FRONT_Z + (BACK_Z - FRONT_Z) * j / Nv for j in range(Nv + 1)]
    us = [W * (i / Nu) ** 1.6 for i in range(Nu + 1)]

    def X(u):
        return side * (COAST + u)

    def faces(grid, colfn, flip):
        for r in range(len(grid) - 1):
            for c in range(len(grid[0]) - 1):
                q = (grid[r][c], grid[r][c + 1], grid[r + 1][c + 1], grid[r + 1][c])
                if flip:
                    q = q[::-1]
                try:
                    f = bm.faces.new(q)
                except ValueError:
                    continue
                for loop in f.loops:
                    p = loop.vert.co
                    loop[col] = colfn(p.x, p.z, -p.y)

    # 1. Paroi face à la mer (x ~ ±38), du fond marin au sommet.
    sea = []
    for j, v in enumerate(vs):
        row = []
        for k in range(Nt + 1):
            s = k / Nt
            dd = d(v, s)
            row.append(bm.verts.new(T(X(dd), BOTTOM + (h(dd, v) - BOTTOM) * s, v)))
        sea.append(row)
    faces(sea, lambda x, y, z: chalk_color(y, x, z, seed, abs(x) - COAST - d(z, 0.5) + 0.6), flip=side > 0)

    # 2. Dessus herbeux.
    top = []
    for v in vs:
        d1 = d(v, 1.0)
        row = []
        for u in us:
            uu = d1 + (W - d1) * (u / W)
            row.append(bm.verts.new(T(X(uu), h(uu, v), v)))
        top.append(row)
    faces(top, lambda x, y, z: grass_color(x, z, abs(x) - COAST - d(z, 1.0), seed), flip=side < 0)

    # 3. Face de coupe (plan z = FRONT_Z) : coupe géologique plane.
    cut = []
    for k in range(Nt + 1):
        s = k / Nt
        d0 = d(FRONT_Z, s)
        row = []
        for u in us:
            uu = d0 + (W - d0) * (u / W)
            row.append(bm.verts.new(T(X(uu), BOTTOM + (h(uu, FRONT_Z) - BOTTOM) * s, FRONT_Z)))
        cut.append(row)
    faces(cut, lambda x, y, z: chalk_color(y, x, z, seed) if y < h(abs(x) - COAST, FRONT_Z) - 0.35 else grass_color(x, z, 5, seed), flip=side > 0)

    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-4)
    ob = new_object('Cliff', bm, [mat])
    ob.data.polygons.foreach_set('use_smooth', [True] * len(ob.data.polygons))
    export(filename)


if __name__ == '__main__':
    build_loco()
    build_car()
    build_ferry()
    build_lighthouse()
    build_cliff(-1, 2.2, 3.0, 'cliff_fr.glb')
    build_cliff(1, 4.2, 11.0, 'cliff_uk.glb')
    print('DONE')
