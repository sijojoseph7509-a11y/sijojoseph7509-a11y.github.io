# The things that make the room lived in: a tall floor plant, a wall shelf, books, a glass of tea. blender -b -P props.py -- <out.glb>
# Written in the page's own axes (x right, y up, z towards you; 1 unit = 5 cm). Mesh names say which material the page gives them.
import bpy, bmesh, sys, math, random; from mathutils import Vector, Matrix
OUT = sys.argv[sys.argv.index('--') + 1]; bpy.ops.wm.read_factory_settings(use_empty=True); R = random.Random(11); G = {}
B = lambda v: (v[0], -v[2], v[1])
def put(key, vs, fs, smooth=True):
    me = bpy.data.meshes.new(key); me.from_pydata([B(v) for v in vs], [], fs); [setattr(p, 'use_smooth', smooth) for p in me.polygons]; o = bpy.data.objects.new(key, me); bpy.context.collection.objects.link(o); G.setdefault(key, []).append(o)
    bm = bmesh.new(); bm.from_mesh(me)
    if 'leaf' not in key: bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bm.to_mesh(me); bm.free(); return o
def lathe(key, prof, at, n=56, rib=0):
    vs, fs, m = [], [], len(prof)
    for i in range(n):
        a = i / n * 2 * math.pi
        for r, y in prof: q = r * (1 + (.03 * (abs(math.cos(a * rib / 2)) - .5) if rib else 0)); vs.append((at[0] + q * math.cos(a), at[1] + y, at[2] + q * math.sin(a)))
    for i in range(n):
        for j in range(m - 1): a, b = i * m + j, ((i + 1) % n) * m + j; fs.append((a, b, b + 1, a + 1))
    return put(key, vs, fs)
def tube(key, pts, r0, r1, n=8):
    P = [Vector(p) for p in pts]; vs, fs = [], []
    for i, p in enumerate(P):
        d = (P[min(i + 1, len(P) - 1)] - P[max(i - 1, 0)]).normalized(); u = d.cross(Vector((.3, .1, 1))).normalized(); w = d.cross(u); r = r0 + (r1 - r0) * i / (len(P) - 1)
        for k in range(n): a = k / n * 2 * math.pi; vs.append(tuple(p + u * math.cos(a) * r + w * math.sin(a) * r))
    for i in range(len(P) - 1):
        for k in range(n): a, b = i * n + k, i * n + (k + 1) % n; fs.append((a, b, b + n, a + n))
    return put(key, vs, fs)
def box(key, c, s, rot=(0, 0, 0), bev=.05):
    bpy.ops.mesh.primitive_cube_add(size=1); o = bpy.context.object; o.scale = (s[0], s[2], s[1]); o.location = B(c); o.rotation_euler = (rot[0], -rot[2], rot[1]); bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    b = o.modifiers.new('b', 'BEVEL'); b.width = bev; b.segments = 3; b.limit_method = 'ANGLE'; bpy.ops.object.modifier_apply(modifier='b'); [setattr(p, 'use_smooth', True) for p in o.data.polygons]; o.data.materials.clear(); bpy.ops.object.shade_auto_smooth(angle=.7); bpy.ops.object.modifier_apply(modifier=o.modifiers[-1].name) if o.modifiers else None; G.setdefault(key, []).append(o); return o
def leaf(key, root, d, L, W, droop, roll=0, fold=.22, N=16, K=6, wave=.03):   # a leaf blade along direction d, folded at the midrib, bending down
    d = Vector(d).normalized(); side = d.cross(Vector((0, 1, 0))).normalized(); up = side.cross(d).normalized(); side = (side * math.cos(roll) + up * math.sin(roll)).normalized(); up = side.cross(d).normalized(); vs, fs = [], []; ph = R.random() * 6
    for i in range(N + 1):
        t = i / N; c = Vector(root) + d * (L * t) + Vector((0, -1, 0)) * (droop * L * t * t); w = W * (math.sin(math.pi * t ** .72)) ** .85 * (1 - .15 * t) + .004
        for j in range(K + 1): s = (j / K - .5) * 2; vs.append(tuple(c + side * (s * w) + up * (abs(s) * w * fold + math.sin(t * 15 + ph) * wave * abs(s))))
    for i in range(N):
        for j in range(K): a = i * (K + 1) + j; fs.append((a, a + 1, a + K + 2, a + K + 1))
    return put(key, vs, fs)
F = -14.8
# floor plant: a rubber-leaf fig in a clay pot on a wooden stand, by the camera's left hand
px, pz = -13.6, 10.6
for k in range(3): a = k * 2.094 + .5; tube('plant__wood', [(px + 1.7 * math.cos(a), F, pz + 1.7 * math.sin(a)), (px + 1.45 * math.cos(a), F + 3.0, pz + 1.45 * math.sin(a))], .15, .17)
lathe('plant__wood', [(.01, F * 0 + 1.7), (1.62, 1.7), (1.66, 1.78), (1.62, 1.9), (.01, 1.9)], (px, F, pz))
lathe('plant__clay', [(.01, 1.9), (1.35, 1.9), (1.5, 2.05), (2.0, 4.55), (2.18, 4.6), (2.22, 4.75), (2.22, 5.15), (2.14, 5.24), (2.0, 5.2), (1.95, 4.7), (.01, 4.62)], (px, F, pz), 64)
lathe('plant__soil', [(.01, 4.86), (1.0, 4.84), (1.96, 4.75)], (px, F, pz), 40)
for st, (dx, dz, H) in enumerate(((.25, .1, 15.6), (-.9, .5, 13.2), (.8, -.6, 11.6), (-.3, -1.0, 9.6), (1.0, .9, 8.2))):
    a0 = st * 1.7; pts = [(px + dx * (.35 + t * 1.5) + math.sin(t * 3 + st) * .25, F + 4.7 + H * t * .92, pz + dz * (.35 + t * 1.5) + math.cos(t * 2.6 + st) * .2 - .2) for t in [i / 12 for i in range(13)]]; tube('plant__stem', pts, .15, .05)
    n = int(H * 1.05)
    for i in range(n):
        t = .22 + .78 * i / (n - 1); q = t * 12; k = min(11, int(q)); p = Vector(pts[k]).lerp(Vector(pts[k + 1]), q - k); a = a0 + i * 2.4; el = .15 + .95 * t ** 2; d = Vector((math.cos(a) * math.cos(el), math.sin(el), math.sin(a) * math.cos(el))); pe = p + d * (.35 + .25 * R.random())
        tube('plant__stem', [tuple(p), tuple(pe)], .045, .035, 6); big = 1 - .45 * t if i < n - 1 else .5
        leaf('plant__leaf', tuple(pe), d, (3.0 + R.random() * .8) * big, (.82 + R.random() * .2) * big, .20 + .30 * R.random(), R.uniform(-.35, .35))
# shelf on the back wall
W = -3.72; sx0, sx1, sy = 5.6, 11.6, 10.4
box('shelf__wood', ((sx0 + sx1) / 2, sy, W + 1.45), (sx1 - sx0, .26, 2.9), bev=.05)
for x in (sx0 + .8, sx1 - .8): tube('shelf__metal', [(x, sy - 1.5, W + .05), (x, sy - .14, W + .05)], .07, .07); tube('shelf__metal', [(x, sy - 1.45, W + .07), (x, sy - .2, W + 2.3)], .06, .06)
x = sx0 + .35
for i, (w, h, d, c) in enumerate(((.38, 2.5, 1.8, 'a'), (.55, 2.8, 2.0, 'b'), (.30, 2.35, 1.7, 'c'), (.46, 2.65, 1.9, 'd'), (.34, 2.2, 1.6, 'a'), (.50, 2.7, 1.95, 'c'))):
    lean = -.16 if i == 5 else 0; ox = .22 if lean else 0
    for key, sw, sh, sd, oz in (('book' + c, w, h, d, 0), ('bookp', w * .78, h * .955, d * .97, .06)): box(f'shelf__{key}', (x + w / 2 + ox, sy + .13 + h / 2 + .02, W + .35 + d / 2 + oz * 0 + (.05 if key == 'bookp' else 0)), (sw, sh, sd), (0, 0, lean), .02 if key == 'bookp' else .035)
    x += w + .03
# trailing plant on the shelf
cx, cz = sx1 - 1.25, W + 1.45; lathe('shelf__pot', [(.01, 0), (.55, 0), (.62, .06), (.78, 1.12), (.80, 1.2), (.74, 1.24), (.68, 1.1), (.01, 1.05)], (cx, sy + .13, cz), 48, 26)
for v in range(13):
    a = v * 2.4; out = .75 + R.random() * .35; dn = 1.0 + R.random() * 3.6 if math.sin(a) > -.15 else .5; pts = []
    for i in range(15): t = i / 14; r = out * min(1, t * 2.6) + .12 * math.sin(t * 6 + v); up = .55 * math.sin(min(1, t * 2.4) * math.pi * .55); z = max(W + .15, cz + math.sin(a) * r * 1.45); pts.append((cx + math.cos(a) * r, sy + 1.25 + up - dn * max(0, t - .3) ** 1.15 * 1.35, z))
    if dn < .6: pts = [(p[0], max(p[1], sy + 1.1), p[2]) for p in pts]
    tube('shelf__stem', pts, .03, .018, 5)
    for i in range(2, 15): b = a + (1 if i % 2 else -1) * 1.1 + R.uniform(-.4, .4); s = .42 + R.random() * .24; leaf('shelf__leaf', pts[i], (math.cos(b), .1 - .5 * (i / 14), abs(math.sin(b)) * .8 + .25), s, s * .42, .35, R.uniform(-.4, .4), .18, 6, 4, .01)
# a glass of tea on a coaster
gx, gz = -4.92, 1.75; lathe('tea__cork', [(.01, .0), (.52, .0), (.54, .03), (.54, .07), (.52, .09), (.01, .09)], (gx, .012, gz), 48)
lathe('tea__glass', [(.01, .10), (.30, .10), (.33, .14), (.345, .5), (.43, 1.28), (.45, 1.34), (.425, 1.35), (.405, 1.28), (.315, .5), (.30, .22), (.01, .20)], (gx, .012, gz), 64, 12); lathe('tea__tea', [(.01, .215), (.292, .225), (.306, .5), (.378, 1.10), (.36, 1.115), (.01, 1.105)], (gx, .012, gz), 48)
keep = []
for o in bpy.data.objects: o.hide_render = True
for key, obs in G.items():
    bpy.ops.object.select_all(action='DESELECT'); [x.select_set(True) for x in obs]; bpy.context.view_layer.objects.active = obs[0]
    if len(obs) > 1: bpy.ops.object.join()
    o = bpy.context.view_layer.objects.active; o.name = o.data.name = key; keep.append(o)
# shading in the folds, and a touch of colour difference from leaf to leaf (green channel)
sc = bpy.context.scene; sc.render.engine = 'CYCLES'; sc.cycles.samples = 96; sc.world = bpy.data.worlds.new('w'); sc.world.light_settings.distance = 3; pm = bpy.data.materials.new('p'); pm.use_nodes = True
for o in keep: o.hide_render = 'glass' in o.name
for o in keep:
    o.data.materials.append(pm); o.data.color_attributes.new('Col', 'FLOAT_COLOR', 'POINT'); o.data.color_attributes.active_color_index = 0
    if 'glass' in o.name: [setattr(c, 'color', (1, 1, 1, 1)) for c in o.data.color_attributes[0].data]; continue
    bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.context.view_layer.objects.active = o; bpy.ops.object.bake(type='AO', target='VERTEX_COLORS')
for o in keep: o.data.materials.clear()
bpy.ops.object.select_all(action='DESELECT'); [x.select_set(True) for x in keep]; print('PROPS', {o.name: len(o.data.polygons) for o in keep})
bpy.ops.export_scene.gltf(filepath=OUT, export_format='GLB', use_selection=True, export_materials='NONE', export_texcoords=False, export_apply=True, export_vertex_color='ACTIVE')
