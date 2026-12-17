# Dado delle idee: cubo arrotondato ocra con sei simboli incisi (scanalatura scavata spostando i punti, riempita di blu notte).
import bpy, bmesh, math, os, sys
import numpy as np
from mathutils import Vector, Euler, Matrix
D = os.path.dirname(os.path.abspath(__file__)); OUT = D + '/render'; os.makedirs(OUT, exist_ok=True)
SAMPLI = int(os.environ.get('SAMPLI', '96')); RES = int(os.environ.get('RES', '384')); N = int(os.environ.get('N', '150'))
R = .22; W = .085; DEPTH = float(os.environ.get('DEPTH', '.055'))
def hexc(h): h = h.lstrip('#'); return [pow(int(h[i:i+2], 16) / 255, 2.2) for i in (0, 2, 4)] + [1]
bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene; sc.render.engine = 'CYCLES'; sc.cycles.device = 'CPU'; sc.cycles.samples = SAMPLI; sc.cycles.use_denoising = True
sc.render.film_transparent = True; sc.view_settings.view_transform = 'Standard'
# ---- icone: SVG → polilinee 2D (in unità del dado, lato ≈ 1.15)
FACCE = {'lightbulb': (math.pi / 2, 0, 0), 'pen-tool': (math.pi / 2, 0, math.pi / 2), 'video': (0, 0, 0),
         'camera': (math.pi / 2, 0, -math.pi / 2), 'mic': (math.pi / 2, 0, math.pi), 'audio-lines': (math.pi, 0, 0)}
def polilinee(nome):
    before = set(bpy.data.objects); bpy.ops.import_curve.svg(filepath=f'{D}/svg/{nome}.svg')
    nuovi = [o for o in bpy.data.objects if o not in before and o.type == 'CURVE']
    for o in nuovi: o.select_set(True)
    bpy.context.view_layer.objects.active = nuovi[0]; bpy.ops.object.join(); o = bpy.context.object
    o.data.dimensions = '3D'; o.data.resolution_u = 24; bpy.ops.object.origin_set(type='ORIGIN_GEOMETRY', center='BOUNDS')
    mx = max(o.dimensions.x, o.dimensions.y); f = 1.15 / mx; o.scale = (f, f, f); bpy.ops.object.transform_apply(scale=True)
    bpy.ops.object.convert(target='MESH'); o = bpy.context.object
    V = np.array([v.co[:2] for v in o.data.vertices]); E = np.array([[e.vertices[0], e.vertices[1]] for e in o.data.edges])
    bpy.data.objects.remove(o, do_unlink=True); return V[E[:, 0]], V[E[:, 1]]
def dist_seg(P, A, B):   # distanza minima di ogni punto P (n,2) da un insieme di segmenti A-B (m,2)
    out = np.full(len(P), 9.0)
    for i in range(0, len(P), 4000):
        p = P[i:i + 4000, None, :]; ab = (B - A)[None]; t = np.clip(((p - A[None]) * ab).sum(-1) / np.maximum((ab ** 2).sum(-1), 1e-12), 0, 1)
        out[i:i + 4000] = np.sqrt(((p - (A[None] + t[..., None] * ab)) ** 2).sum(-1)).min(1)
    return out
SEG = {n: polilinee(n) for n in FACCE}
# ---- cubo arrotondato con maglia fitta
bpy.ops.mesh.primitive_cube_add(size=2); die = bpy.context.object; die.name = 'dado'
bm = bmesh.new(); bm.from_mesh(die.data); bmesh.ops.subdivide_edges(bm, edges=bm.edges[:], cuts=N, use_grid_fill=True)
for v in bm.verts:
    p = v.co.copy(); c = Vector((max(-1 + R, min(1 - R, p.x)), max(-1 + R, min(1 - R, p.y)), max(-1 + R, min(1 - R, p.z))))
    d = p - c; v.co = c + (d.normalized() * R if d.length > 1e-9 else Vector((0, 0, 0)))
bm.to_mesh(die.data); bm.free()
co = np.array([v.co[:] for v in die.data.vertices]); ink = np.zeros(len(co))
for nome, rot in FACCE.items():
    M = np.array(Euler(rot, 'XYZ').to_matrix()); n = M[:, 2]; sel = np.where((co @ n) > 1 - 1e-4)[0]   # punti sulla faccia piatta
    q = co[sel] @ M      # coordinate nel piano dell'icona: (u, v, w)
    d = dist_seg(q[:, :2], *SEG[nome])
    t = np.clip((W - d) / (W * .45), 0, 1); prof = t * t * (3 - 2 * t)        # bordo morbido della scanalatura
    co[sel] -= n[None] * (DEPTH * prof)[:, None]; ink[sel] = np.clip((W * .86 - d) / (W * .12), 0, 1)
for v, c in zip(die.data.vertices, co): v.co = Vector(c)
at = die.data.attributes.new('ink', 'FLOAT', 'POINT'); at.data.foreach_set('value', ink)
bpy.ops.object.shade_smooth()
# ---- materiale: ocra con la scanalatura blu notte
m = bpy.data.materials.new('dado'); m.use_nodes = True; nt = m.node_tree; b = nt.nodes['Principled BSDF']
a = nt.nodes.new('ShaderNodeAttribute'); a.attribute_name = 'ink'; mix = nt.nodes.new('ShaderNodeMix'); mix.data_type = 'RGBA'
mix.inputs['A'].default_value = hexc('#BC9640'); mix.inputs['B'].default_value = hexc('#2F4B6E')
nt.links.new(a.outputs['Fac'], mix.inputs['Factor']); nt.links.new(mix.outputs['Result'], b.inputs['Base Color'])
b.inputs['Roughness'].default_value = .36; b.inputs['Coat Weight'].default_value = .3; b.inputs['Coat Roughness'].default_value = .15
die.data.materials.append(m)
# ---- scena
mondo = bpy.data.worlds.new('w'); sc.world = mondo; mondo.use_nodes = True
bg = mondo.node_tree.nodes['Background']; bg.inputs['Color'].default_value = (.92, .94, .97, 1); bg.inputs['Strength'].default_value = .55
def luce(nome, loc, pot, dim, col=(1, 1, 1)):
    l = bpy.data.lights.new(nome, 'AREA'); l.energy = pot; l.size = dim; l.color = col; o = bpy.data.objects.new(nome, l)
    sc.collection.objects.link(o); o.location = loc; o.rotation_euler = (Vector((0, 0, 0)) - Vector(loc)).to_track_quat('-Z', 'Y').to_euler()
luce('chiave', (-4, -5, 6), 520, 5, (1, .96, .9)); luce('riempimento', (6, -3, 2), 140, 6, (.9, .95, 1)); luce('controluce', (2, 6, 4), 220, 4); luce('sotto', (1, -2, -7), 260, 6, (1, .97, .92))
cam = bpy.data.cameras.new('c'); cam.lens = 70; co_ = bpy.data.objects.new('c', cam); sc.collection.objects.link(co_); sc.camera = co_
def punta(loc, up=(0, 0, 1)):
    co_.location = loc; z = (Vector(loc)).normalized(); x = Vector(up).cross(z).normalized(); y = z.cross(x); co_.rotation_euler = Matrix((x, y, z)).transposed().to_euler()
modo = os.environ.get('MODO', 'facce')
if modo == 'facce':
    cam.type = 'ORTHO'; cam.ortho_scale = 2.0; sc.render.resolution_x = sc.render.resolution_y = RES
    FV = {'davanti': ((0, -1, 0), (0, 0, 1)), 'destra': ((1, 0, 0), (0, 0, 1)), 'sopra': ((0, 0, 1), (0, 1, 0)), 'sinistra': ((-1, 0, 0), (0, 0, 1)), 'dietro': ((0, 1, 0), (0, 0, 1)), 'sotto': ((0, 0, -1), (0, -1, 0))}
    for nome, (n, up) in FV.items():
        punta(tuple(8 * x for x in n), up); sc.render.filepath = f'{OUT}/faccia_{nome}.png'; bpy.ops.render.render(write_still=True); print('FATTO', nome)
else:
    sc.render.resolution_x = sc.render.resolution_y = 640
    bpy.ops.mesh.primitive_plane_add(size=30, location=(0, 0, -1.0)); bpy.context.object.is_shadow_catcher = True
    for nome, (inc, az) in {'hero': (62, -35), 'dietro': (62, 145)}.items():
        inc, az = math.radians(inc), math.radians(az); loc = (9.5 * math.sin(inc) * math.sin(az), -9.5 * math.sin(inc) * math.cos(az), 9.5 * math.cos(inc))
        co_.location = loc; co_.rotation_euler = (-Vector(loc)).to_track_quat('-Z', 'Y').to_euler()
        sc.render.filepath = f'{OUT}/dado_{nome}.png'; bpy.ops.render.render(write_still=True); print('FATTO', nome)
