"""Rendus de contrôle des modèles .glb (vérification visuelle, non utilisés par le site).

    blender --background --factory-startup --python blender/render_previews.py -- public/models <dossier_sortie>
"""
import math
import os
import sys

import bpy
from mathutils import Vector

args = sys.argv[sys.argv.index('--') + 1:]
SRC, OUT = os.path.abspath(args[0]), os.path.abspath(args[1])
os.makedirs(OUT, exist_ok=True)

SHOTS = {
    'loco': [((5, -6, 2.6), (-2.5, 0, 1.4))],
    'car': [((-3.5, -9, 3), (-3.5, 0, 1.3))],
    'ferry': [((7, -8, 4), (0, 0, 1.5))],
    'lighthouse': [((4, -6, 4), (0, 0, 2.6))],
    'cliff_uk': [((20, -60, 18), (60, 25, -2))],
}

for name, shots in SHOTS.items():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=os.path.join(SRC, name + '.glb'))
    scn = bpy.context.scene
    for eng in ('BLENDER_EEVEE', 'BLENDER_EEVEE_NEXT', 'BLENDER_WORKBENCH'):
        try:
            scn.render.engine = eng
            break
        except TypeError:
            continue
    scn.render.resolution_x, scn.render.resolution_y = 960, 600
    world = bpy.data.worlds.new('W')
    world.use_nodes = True
    world.node_tree.nodes['Background'].inputs[0].default_value = (0.55, 0.7, 0.9, 1)
    world.node_tree.nodes['Background'].inputs[1].default_value = 0.8
    scn.world = world
    sun = bpy.data.objects.new('Sun', bpy.data.lights.new('Sun', 'SUN'))
    sun.data.energy = 3.5
    sun.rotation_euler = (math.radians(50), 0, math.radians(35))
    scn.collection.objects.link(sun)
    for i, (pos, target) in enumerate(shots):
        cam = bpy.data.objects.new('Cam', bpy.data.cameras.new('Cam'))
        cam.data.lens = 40
        scn.collection.objects.link(cam)
        cam.location = Vector(pos)
        cam.rotation_euler = (Vector(target) - Vector(pos)).to_track_quat('-Z', 'Y').to_euler()
        scn.camera = cam
        scn.render.filepath = os.path.join(OUT, f'{name}_{i}.png')
        bpy.ops.render.render(write_still=True)
        print('RENDERED', scn.render.filepath)
