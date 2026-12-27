# Bakes the light that falls on the walls, floor, ceiling and desk top. blender -b -P bake.py -- <room.json> <outdir> <samples> [px] [only,these,surfaces]
import bpy, json, sys, os, math, numpy as np
from mathutils import Vector
a = sys.argv[sys.argv.index('--') + 1:]; SRC, OUT, SPP = a[0], a[1], int(a[2]); PX = int(a[3]) if len(a) > 3 else 640; os.makedirs(OUT, exist_ok=True)
bpy.ops.wm.read_factory_settings(use_empty=True); sc = bpy.context.scene; sc.render.engine = 'CYCLES'
pr = bpy.context.preferences.addons['cycles'].preferences; pr.compute_device_type = 'METAL'; pr.get_devices(); [setattr(d, 'use', True) for d in pr.devices]
sc.cycles.device = 'GPU'; sc.cycles.samples = SPP; sc.cycles.max_bounces = 10; sc.cycles.diffuse_bounces = 8; sc.cycles.sample_clamp_indirect = 6; sc.cycles.use_adaptive_sampling = False
B = lambda x, y, z: (x, -z, y)                                   # three.js axes to Blender axes
def M(n, c, glass=False):
    m = bpy.data.materials.new(n); m.use_nodes = True; b = m.node_tree.nodes['Principled BSDF']; b.inputs['Base Color'].default_value = (*c, 1); b.inputs['Roughness'].default_value = .7; b.inputs['Specular IOR Level'].default_value = .2
    if glass: b.inputs['Alpha'].default_value = .35
    return m
def obj(n, v, f, m):
    me = bpy.data.meshes.new(n); me.from_pydata(v, [], f); o = bpy.data.objects.new(n, me); bpy.context.collection.objects.link(o); me.materials.append(m); return o
X0, X1, Z0, Y0, Y1 = .2 - 26.4, .2 + 26.4, -3.75, -14.8, 40.2; Z1 = Z0 + 78
lin = lambda h: [((int(h[i:i + 2], 16) / 255 + .055) / 1.055) ** 2.4 if int(h[i:i + 2], 16) > 10 else int(h[i:i + 2], 16) / 3294 for i in (0, 2, 4)]
flat = 0
for k, r in enumerate(json.load(open(SRC))):
    mn, mx = r['mn'], r['mx']; big = max(mx[i] - mn[i] for i in range(3))
    if big > 50: continue                                        # the walls themselves
    if mn[1] > -.1 and mx[1] < .9 and mn[0] > -9.5 and mx[0] < 9.8 and mx[2] < 7: continue    # flat things on the desk: they have their own contact shadows
    if (mx[2] < Z0 + .35) or (mx[0] < X0 + .3): continue             # posters and plates lying on the wall take the wall's light
    if abs(mn[0] + 6.2) < .4 and mx[1] < -11 and big < 3.6: continue  # the football moves
    p = r['pos']; t = r['tri']; obj(f'm{k}', [B(*p[i:i + 3]) for i in range(0, len(p), 3)], [t[i:i + 3] for i in range(0, len(t), 3)], M(f'c{k}', [min(.85, c) for c in r['c']], r['glass']))
oat, tile, ceil = M('oat', lin('CDBEA5')), M('tile', lin('664139')), M('ceil', lin('E3D8C6'))
WIN = (9.35, 30.65, 4.5, 33.3)                                    # the hole in the right wall: z0 z1 y0 y1
S = {   # name: (origin, u edge, v edge) in three.js space, normals into the room
    'back': ((X0, Y0, Z0), (X1 - X0, 0, 0), (0, Y1 - Y0, 0), oat), 'floor': ((X0, Y0, Z1), (X1 - X0, 0, 0), (0, 0, Z0 - Z1), tile), 'ceil': ((X0, Y1, Z0), (X1 - X0, 0, 0), (0, 0, Z1 - Z0), ceil),
    'left': ((X0, Y0, Z1), (0, 0, Z0 - Z1), (0, Y1 - Y0, 0), oat), 'right': ((X1, Y0, Z0), (0, 0, Z1 - Z0), (0, Y1 - Y0, 0), oat), 'desk': ((-9.3, .012, 6.6), (19, 0, 0), (0, 0, -10), M('lam', (.017, .013, .012))) }
T = {}
for n, (o, u, v, m) in S.items():
    o, u, v = Vector(o), Vector(u), Vector(v); us, vs = [0, 1], [0, 1]
    if n == 'right': us = [0, (WIN[0] - Z0) / 78, (WIN[1] - Z0) / 78, 1]; vs = [0, (WIN[2] - Y0) / 55, (WIN[3] - Y0) / 55, 1]
    V, F, UV = [], [], []
    for i in range(len(us) - 1):
        for j in range(len(vs) - 1):
            if len(us) == 4 and i == 1 and j == 1: continue
            q = [(us[i], vs[j]), (us[i + 1], vs[j]), (us[i + 1], vs[j + 1]), (us[i], vs[j + 1])]; F.append([len(V) + x for x in range(4)]); UV += q; V += [B(*(o + u * a + v * b)) for a, b in q]
    ob = obj(n, V, F, m); l = ob.data.uv_layers.new(name='u'); [setattr(l.data[i], 'uv', UV[i]) for i in range(len(UV))]; T[n] = ob
obj('front', [B(X0, Y0, Z1), B(X1, Y0, Z1), B(X1, Y1, Z1), B(X0, Y1, Z1)], [(0, 1, 2, 3)], oat)
def light(kind, loc, e, c, **kw):
    d = bpy.data.lights.new('l', kind); d.energy = e; d.color = c; [setattr(d, k, x) for k, x in kw.items()]; o = bpy.data.objects.new('l', d); o.location = B(*loc); bpy.context.collection.objects.link(o); return o
lamp = light('POINT', (.4, 13.9, -.8), 9000, lin('FFB468'), shadow_soft_size=.55)
sun = light('SUN', (0, 60, 0), 30, (1, .88, .7), angle=rad if (rad := math.radians(1.6)) else 0); sun.rotation_euler = Vector(B(-1, -2.2, -.3)).to_track_quat('-Z', 'Y').to_euler()
scr = light('AREA', (-.83, 2.4, -1.35), 260, (.75, .8, 1), shape='RECTANGLE', size=5.6, size_y=3.4); scr.rotation_euler = Vector(B(.08, .15, 1)).to_track_quat('-Z', 'Y').to_euler()
sky = light('AREA', (X1 + 1.5, (WIN[2] + WIN[3]) / 2, (WIN[0] + WIN[1]) / 2), 60000, (.86, .93, 1), shape='RECTANGLE', size=26, size_y=34); sky.rotation_euler = Vector(B(-1, -.12, 0)).to_track_quat('-Z', 'Y').to_euler()
L = {'lamp': lamp, 'sun': sun, 'screen': scr, 'sky': sky}
sc.render.bake.margin = 6; ONLY = a[4].split(',') if len(a) > 4 else list(T); res = dict(np.load(OUT + '/layers.npz')) if len(a) > 4 else {}
for n, ob in T.items():
    if n not in ONLY: continue
    im = bpy.data.images.new(n, PX, PX, alpha=False, float_buffer=True); im.colorspace_settings.name = 'Non-Color'; m = ob.data.materials[0].copy(); ob.data.materials[0] = m; nd = m.node_tree.nodes.new('ShaderNodeTexImage'); nd.image = im; m.node_tree.nodes.active = nd
    bpy.ops.object.select_all(action='DESELECT'); ob.select_set(True); bpy.context.view_layer.objects.active = ob
    for k, li in L.items():
        for q, lo in L.items(): lo.hide_render = q != k
        pf = {'INDIRECT'} if n == 'desk' and k in ('lamp', 'sun') else {'DIRECT', 'INDIRECT'}
        bpy.ops.object.bake(type='DIFFUSE', pass_filter=pf, use_clear=True); x = np.empty(PX * PX * 4, 'f'); im.pixels.foreach_get(x); res[f'{n}_{k}'] = x.reshape(PX, PX, 4)[..., :3].copy(); print('BAKED', n, k, res[f'{n}_{k}'].mean())
np.savez(OUT + '/layers.npz', **res)
