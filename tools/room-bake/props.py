# The things that make the room lived in: a tall floor plant, notebooks, a phone, a glass of tea. blender -b -P props.py -- <out.glb>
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
px, pz = -12.6, 9.6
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
# a glass of tea on a coaster
gx, gz = -4.92, 1.75; lathe('tea__cork', [(.01, .0), (.52, .0), (.54, .03), (.54, .07), (.52, .09), (.01, .09)], (gx, .012, gz), 48)
lathe('tea__glass', [(.01, .10), (.30, .10), (.33, .14), (.345, .5), (.43, 1.28), (.45, 1.34), (.425, 1.35), (.405, 1.28), (.315, .5), (.30, .22), (.01, .20)], (gx, .012, gz), 64, 12); lathe('tea__tea', [(.01, .215), (.292, .225), (.306, .5), (.378, 1.10), (.36, 1.115), (.01, 1.105)], (gx, .012, gz), 48)
# ── things already in the room, made again with real shapes. Each is written around its own origin and put in place by the page ──
def torus(key, c, R0, r, axis='y', n=48, k=12, sc=(1, 1, 1)):
    vs, fs = [], []
    for i in range(n):
        a = i / n * 2 * math.pi
        for j in range(k):
            b = j / k * 2 * math.pi; q = R0 + r * math.cos(b); p = (q * math.cos(a), r * math.sin(b), q * math.sin(a)); p = {'y': p, 'z': (p[0], p[2], p[1]), 'x': (p[1], p[0], p[2])}[axis]; vs.append(tuple(c[m] + p[m] * sc[m] for m in range(3)))
    for i in range(n):
        for j in range(k): fs.append((i * k + j, i * k + (j + 1) % k, ((i + 1) % n) * k + (j + 1) % k, ((i + 1) % n) * k + j))
    return put(key, vs, fs)
def ell(key, c, r, n=48, k=28, f=None):
    vs, fs = [], []
    for i in range(k + 1):
        t = i / k * math.pi
        for j in range(n): a = j / n * 2 * math.pi; d = (math.sin(t) * math.cos(a), math.cos(t), math.sin(t) * math.sin(a)); g = f(d) if f else 1; vs.append(tuple(c[m] + d[m] * r[m] * g for m in range(3)))
    for i in range(k):
        for j in range(n): fs.append((i * n + j, i * n + (j + 1) % n, (i + 1) * n + (j + 1) % n, (i + 1) * n + j))
    return put(key, vs, fs)
def limb(key, pts, rs, n=28, fold=0, sub=5):   # a sleeve or a trouser leg: rings along a line, with soft folds in the cloth
    P = [Vector(p) for p in pts]; Q, W2 = [], []
    for i in range(len(P) - 1):
        for q in range(sub): t = q / sub; u = t * t * (3 - 2 * t); Q.append(P[i].lerp(P[i + 1], t)); W2.append(rs[i] + (rs[i + 1] - rs[i]) * u)
    Q.append(P[-1]); W2.append(rs[-1]); vs, fs = [], []
    for i, p in enumerate(Q):
        d = (Q[min(i + 1, len(Q) - 1)] - Q[max(i - 1, 0)]).normalized(); u = d.cross(Vector((.02, .03, 1))).normalized(); w = d.cross(u)
        for j in range(n): a = j / n * 2 * math.pi; r = W2[i] * (1 + fold * math.sin(i * 1.9 + math.sin(a * 2) * 1.3)); vs.append(tuple(p + u * math.cos(a) * r + w * math.sin(a) * r))
    for i in range(len(Q) - 1):
        for j in range(n): a, b = i * n + j, i * n + (j + 1) % n; fs.append((a, b, b + n, a + n))
    return put(key, vs, fs)
arc = lambda cx, cy, r, a0, a1, n=8: [(cx + r * math.cos(math.radians(a0 + (a1 - a0) * i / n)), cy + r * math.sin(math.radians(a0 + (a1 - a0) * i / n))) for i in range(n + 1)]
O = (0, 0, 0)
# bottle: moulded plastic, grip rings, water inside, knurled cap with a loop
rings = []
for i in range(9): y = .42 + i * .19; rings += [(.505, y - .07), (.535, y - .03), (.54, y), (.535, y + .03), (.505, y + .07)]
lathe('bottle__plastic', [(.01, .07), (.30, .05), (.36, .0)] + arc(.40, .12, .12, -90, 0, 5) + rings + [(.52, 2.25), (.525, 3.0), (.52, 3.92)] + arc(.40, 3.95, .12, 0, 50, 5) + [(.36, 4.28), (.345, 4.36), (.345, 4.42)], O, 72)
lathe('bottle__water', [(.01, .12), (.38, .13), (.47, .25), (.475, 2.9), (.01, 2.9)], O, 48)
lathe('bottle__cap', [(.36, 4.36), (.385, 4.38), (.39, 4.44), (.39, 4.86)] + arc(.33, 4.87, .06, 0, 90, 5) + [(.01, 4.93)], O, 120, 40); lathe('bottle__cap', [(.352, 4.27), (.372, 4.28), (.372, 4.34), (.352, 4.35)], O, 60)
tube('bottle__cap', [(-.24 * math.cos(a), 4.9 + .36 * math.sin(a), 0) for a in [i / 16 * math.pi for i in range(17)]], .055, .055, 12)
# desk plant: glazed pot on a saucer, three stems
lathe('deskplant__glaze', [(.01, .0), (.70, .0), (.95, .10), (1.02, .20), (.98, .22), (.72, .12), (.01, .11)], O, 72); lathe('deskplant__glaze', [(.01, .12), (.62, .12), (.70, .16), (.74, .24), (.90, 1.62), (.95, 1.68), (.965, 1.78), (.965, 1.94), (.94, 2.0), (.89, 2.0), (.86, 1.93), (.84, 1.66), (.01, 1.62)], O, 80)
lathe('deskplant__soil', [(.01, 1.80), (.45, 1.83), (.86, 1.76)], O, 40)
for i in range(60): a, q = R.random() * 6.3, .82 * math.sqrt(R.random()); z = .035 + R.random() * .04; ell('deskplant__soil', (q * math.cos(a), 1.82, q * math.sin(a)), (z, z * .7, z * 1.1), 7, 5)
for st, (a, H, ln) in enumerate(((.5, 3.0, .9), (2.2, 3.7, .75), (4.1, 2.5, 1.0), (5.4, 3.2, .7))):
    pts = [(.22 * math.cos(a) + math.cos(a) * ln * t * t, 1.78 + H * t, .22 * math.sin(a) + math.sin(a) * ln * t * t * .8) for t in [i / 10 for i in range(11)]]; tube('deskplant__stem', pts, .065, .032); n = 7 + st % 2
    for i in range(n):
        t = .30 + .70 * i / (n - 1); k = min(9, int(t * 10)); p = Vector(pts[k]).lerp(Vector(pts[k + 1]), t * 10 - k); b = a + (1.35 if i % 2 else -1.35) + R.uniform(-.25, .25); el = .35 + .6 * t; d = (math.cos(b) * math.cos(el), math.sin(el), math.sin(b) * math.cos(el))
        if i == n - 1: d = tuple(Vector(pts[-1]) - Vector(pts[-3]))
        leaf('deskplant__leaf', tuple(p), d, 1.25 + R.random() * .35 - t * .2, .30 + R.random() * .06, .22 + .2 * R.random(), R.uniform(-.3, .3), .24, 14, 6, .012)
# soundbar: cloth front in a soft black body, rubber keys
box('speaker__body', (0, .95, 0), (6.8, 1.25, 1.35), bev=.3); box('speaker__cloth', (0, .95, .64), (6.35, .98, .12), bev=.05)
for i in range(27): box('speaker__cloth', (0, .505 + i * .0345, .70), (6.28, .016, .022), bev=.006)
for sx in (-1, 1): box('speaker__rubber', (sx * 2.6, .17, 0), (1.3, .34, 1.1), bev=.1); torus('speaker__metal', (sx * 3.36, .95, 0), .42, .025, 'x', 48, 8); lathe('speaker__rubber', [(.01, 0)], O, 3) if False else None
for k in range(4): lathe('speaker__rubber', [(.15, 0), (.15, .03), (.13, .045), (.01, .04)], (-.6 + k * .4, 1.57, 0), 28)
box('speaker__metal', (0, .95, .715), (.55, .10, .02), bev=.008)
# astronaut: padded suit with folds, rings at the joints, backpack with hoses; the helmet is its own part (it tips back)
def rock(d): return 1 + .06 * math.sin(d[0] * 5 + 1) * math.cos(d[2] * 4) + .035 * math.sin(d[0] * 11 + d[2] * 9) + .02 * math.sin(d[2] * 21 + d[1] * 13)
ell('astro__rock', (0, .16, 0), (1.32, .42, 1.22), 96, 40, rock)
for k in range(8): a = k * 2.4; q = .55 + .35 * (k % 3) / 2; torus('astro__rock', (q * math.cos(a), .53 - q * q * .13, q * math.sin(a)), .10 + .05 * (k % 3), .035, 'y', 24, 8)
for sx in (-1, 1):
    limb('astro__suit', [(sx * .27, .72, .02), (sx * .27, 1.15, .03), (sx * .25, 1.6, 0), (sx * .22, 1.85, 0)], [.235, .26, .285, .27], fold=.035); torus('astro__trim', (sx * .27, .82, .02), .235, .035, 'y'); box('astro__patch', (sx * .27, 1.2, .285), (.26, .24, .06), bev=.03)
    box('astro__suit', (sx * .28, .66, .10), (.48, .26, .70), bev=.11); box('astro__trim', (sx * .28, .55, .10), (.50, .09, .73), bev=.03)
    limb('astro__suit', [(sx * .50, 2.62, 0), (sx * .72, 2.35, .02), (sx * .80, 1.98, .08), (sx * .78, 1.68, .16)], [.22, .235, .20, .165], fold=.04); torus('astro__trim', (sx * .785, 1.70, .155), .165, .035, 'y'); ell('astro__glove', (sx * .78, 1.52, .19), (.165, .20, .19), 24, 16); ell('astro__glove', (sx * .66, 1.56, .28), (.06, .10, .07), 12, 10); box('astro__patch', (sx * .80, 2.36, .22), (.17, .15, .05), (0, sx * .25, 0), .02)
ell('astro__suit', (0, 2.22, 0), (.60, .66, .44), 48, 32, lambda d: 1 + .018 * math.sin(d[1] * 14 + d[0] * 3)); torus('astro__trim', (0, 1.80, 0), .43, .055, 'y', sc=(1.05, 1, .85)); torus('astro__trim', (0, 2.80, 0), .40, .065, 'y')
box('astro__panel', (0, 2.33, .45), (.60, .40, .12), (-.10, 0, 0), .035); [ell('astro__' + c, (x, 2.40, .525), (.045, .045, .025), 14, 8) for x, c in ((-.17, 'patch'), (-.05, 'blue'), (.07, 'trim'))]; box('astro__glass', (.02, 2.27, .515), (.40, .10, .02), (-.10, 0, 0), .008)
box('astro__suit', (0, 2.30, -.58), (.95, 1.05, .46), bev=.13); box('astro__trim', (0, 2.62, -.82), (.62, .12, .05), bev=.02); [lathe('astro__trim', [(.01, -.42), (.12, -.42), (.15, -.36), (.15, .36), (.12, .42), (.01, .42)], (sx * .30, 2.2, -.86), 24) for sx in (-1, 1)]
[tube('astro__trim', [(sx * .20, 2.24, .48), (sx * .46, 2.10, .46), (sx * .60, 2.28, .10), (sx * .46, 2.40, -.40)], .04, .04, 10) for sx in (-1, 1)]
ell('astrohead__suit', (0, .9, 0), (1.06, 1.0, 1.03), 72, 48); ell('astrohead__visor', (0, .88, .50), (.80, .68, .62), 64, 40); torus('astrohead__trim', (0, .88, .70), 1, .055, 'z', 96, 14, (.80, .68, 1)); torus('astrohead__trim', (0, .03, 0), .46, .09, 'y')
for sx in (-1, 1): lathe_o = ell('astrohead__trim', (sx * 1.04, .92, -.02), (.13, .30, .30), 36, 24); torus('astrohead__patch', (sx * 1.13, .92, -.02), .17, .03, 'x', 32, 8); tube('astrohead__trim', [(sx * 1.08, 1.15, -.1), (sx * 1.13, 1.75, -.16)], .022, .016, 8) if sx > 0 else None
ell('astrohead__patch', (1.13, 1.78, -.16), (.05, .05, .05), 14, 10); limb('astrohead__trim', [(0, 1.86, .30), (0, 1.94, -.1), (0, 1.80, -.55), (0, 1.45, -.88)], [.05, .06, .06, .05], 12)
# 61-key keyboard standing on its end: local x across the keys, y along them, z the top face
box('piano__body', (0, 0, -.12), (6.6, 19, 1.35), bev=.24); box('piano__body', (-1.42, 0, .62), (3.66, 18.9, .42), bev=.12); box('piano__trim', (-.02 + .42, 0, .72), (.07, 17.4, .16), bev=.02); [box('piano__body', (1.78, s * 9.08, .62), (2.9, .72, .55), bev=.12) for s in (-1, 1)]
N, span = 36, 17.36; kw = span / N; y0 = -span / 2 + kw / 2; nb = 0; box('piano__shadow', (1.78, 0, .52), (2.75, span + .05, .1), bev=.01)
for i in range(N):
    dz = R.uniform(-.008, .008); box('piano__white', (1.79, y0 + i * kw, .72 + dz), (2.70, kw * .955, .40), bev=.035)
    if i % 7 in (0, 1, 3, 4, 5) and i < N - 1: box('piano__black', (1.24 - .02, y0 + (i + .5) * kw, 1.00), (1.60, kw * .54, .34), (0, -.03, 0), .05)
for s in (-1, 1):
    for i in range(17): h = 1.18 * math.sqrt(max(0, 1 - ((i - 8) / 8.8) ** 2)); box('piano__shadow', (-1.5 + (i - 8) * .15, s * 6.9, .835), (.062, h * 2, .03), bev=.012)
    torus('piano__trim', (-1.5, s * 6.9, .835), 1.36, .03, 'z', 72, 8)
box('piano__shadow', (-1.9, .2, .835), (1.5, 3.1, .04), bev=.03); box('piano__screen', (-1.9, .2, .85), (1.24, 2.8, .03), bev=.015)
for r in range(4):
    for c in range(6): box('piano__button', (-.35 + (r % 2) * .0 - (0 if r < 2 else 0) - (r % 2) * .34, (3.0 if r < 2 else -4.6) + c * .36, .86), (.22, .24, .09), bev=.03)
for k in range(5): box('piano__' + ('red' if k == 0 else 'button'), (-2.7, 2.6 + k * .5, .86), (.26, .34, .10), bev=.035)
lathe_k = [(.01, .16), (.20, .16), (.24, .13), (.26, 0)]; vs = lathe('piano__trim', lathe_k, O, 40, 20); vs.matrix_world = Matrix.Translation(B((-2.6, -3.0, .83))) @ Matrix.Rotation(math.radians(90), 4, 'X')
# fluted plaster column and a peace lily
n, prof = 28, []; vs, fs = [], []; ys = [.55, .62, .8, 3.0, 6.0, 8.2, 8.38, 8.45]; seg = n * 12
for i in range(seg):
    a = i / seg * 2 * math.pi; f = 1 - .075 * max(0, math.cos(a * n)) ** .7 if math.cos(a * n) > 0 else 1
    for j, y in enumerate(ys): e = 0 if j in (0, 7) else .55 if j in (1, 6) else 1; r = (2.24 - .012 * y) * (1 - (1 - f) * e); vs.append((r * math.cos(a), y, r * math.sin(a)))
for i in range(seg):
    for j in range(7): a, b = i * 8 + j, ((i + 1) % seg) * 8 + j; fs.append((a, b, b + 1, a + 1))
put('ped__plaster', vs, fs); lathe('ped__plaster', [(.01, 0), (2.44, 0)] + arc(2.40, .10, .09, -60, 60, 4) + [(2.42, .24)] + arc(2.30, .38, .13, -70, 80, 6) + [(2.24, .56)], O, 96); lathe('ped__plaster', [(2.12, 8.42)] + arc(2.24, 8.52, .08, -90, 60, 5) + [(2.40, 8.62), (2.42, 8.92), (2.37, 9.0), (.01, 9.0)], O, 96)
lathe('lily__pot', [(.01, 0), (.92, 0), (.98, .05), (1.30, 1.72), (1.36, 1.78), (1.38, 1.9), (1.34, 1.98), (1.26, 1.96), (1.2, 1.7), (.01, 1.66)], O, 72); lathe('lily__soil', [(.01, 1.80), (1.23, 1.74)], O, 36)
for i in range(26):
    a = i * 2.4; in_ = i / 26; el = 1.25 - .75 * in_ + R.uniform(-.1, .1); L = 1.5 + 1.0 * R.random(); d = Vector((math.cos(a) * math.cos(el), math.sin(el), math.sin(a) * math.cos(el))); p0 = Vector((.25 * math.cos(a), 1.75, .25 * math.sin(a))); p1 = p0 + d * L; pts = [tuple(p0.lerp(p1, t) + Vector((0, .12 * math.sin(t * 3), 0))) for t in [k / 6 for k in range(7)]]; tube('lily__stem', pts, .05, .035, 7)
    leaf('lily__leaf', tuple(p1), tuple(d + Vector((0, -.12, 0))), 2.0 + R.random() * .7, .44 + R.random() * .12, .42 + R.random() * .25, R.uniform(-.3, .3), .20, 20, 6, .025)
for a, H in ((.9, 5.4), (2.7, 4.9), (4.6, 5.8)):
    p1 = Vector((.7 * math.cos(a), H, .7 * math.sin(a))); tube('lily__stem', [(.15 * math.cos(a), 1.75, .15 * math.sin(a)), (.45 * math.cos(a), H * .6, .45 * math.sin(a)), tuple(p1)], .04, .03, 7); leaf('lily__flower', tuple(p1), (math.cos(a) * .35, 1, math.sin(a) * .35), 1.25, .42, -.05, 0, .55, 16, 8, .0); tube('lily__spike', [tuple(p1 + Vector((math.cos(a) * .10, .12, math.sin(a) * .10))), tuple(p1 + Vector((math.cos(a) * .16, .75, math.sin(a) * .16)))], .07, .05, 10)
# ── the desk chair: a black high-back office chair with headrest and T arms, modelled from Sijo's picture (no logo). Origin on the floor, faces +z ──
def pad(key, place, T1, T2, n=96, k=16, p=5.0):   # an upholstered cushion: place(u, v, off) puts a point of the unit square in space, off = along its front
    vs, fs = [], []
    for side in (1, -1):
        for i in range(k + 1):
            q = math.sin(i / k * math.pi / 2)
            for j in range(n):
                a = j / n * 2 * math.pi; c, s = math.cos(a), math.sin(a); r = (abs(c) ** p + abs(s) ** p) ** (-1 / p); h = (1 - q ** 5) ** .5 if q < 1 else 0
                vs.append(tuple(place(c * r * q, s * r * q, h * (T1 if side > 0 else -T2))))
    for m in range(2):
        o = m * (k + 1) * n
        for i in range(k):
            for j in range(n): a, b = o + i * n + j, o + i * n + (j + 1) % n; fs.append((a, b, b + n, a + n) if m == 0 else (a, a + n, b + n, b))
    vs = [vs[0] if i < n else vs[(k + 1) * n] if (k + 1) * n <= i < (k + 2) * n else v for i, v in enumerate(vs)]; ix = {}; keepv = []   # one point at the centre, not a ring of them
    for i, v in enumerate(vs):
        if v not in ix: ix[v] = len(keepv); keepv.append(v)
    fs = [t for t in (tuple(dict.fromkeys(ix[vs[i]] for i in q)) for q in fs) if len(t) > 2]; vs = keepv
    return put(key, vs, fs)
def crease(u, v, k):   # upholstery is never perfectly smooth: soft pulls toward the corners, a little slack
    return .035 * math.sin(u * 9 * k + 2.1 * math.sin(v * 5 + k)) * math.exp(-((abs(v) - .75) / .28) ** 2) + .028 * math.sin(v * 13 + 2.5 * math.sin(u * 4 * k)) * math.exp(-((abs(u) - .82) / .2) ** 2) + .012 * math.sin(u * 23 + v * 17 * k)
groove = lambda x, w=.022: math.exp(-(x / w) ** 2)   # where a seam pulls the foam in
def seat(u, v, o):
    if o > .2: o += crease(u, v, 1) - .13 * groove(abs(u) - .66) - .10 * groove(v + .52) * (abs(u) < .66) - .16 * math.exp(-(u / .38) ** 2 - ((v + .15) / .5) ** 2)
    return (u * (4.75 + .22 * v - .28 * v * v), 8.72 + o * (1 + .14 * u * u) - 1.15 * max(0, v - .45) ** 2 + .30 * u * u, .30 + v * 4.75)
def back(u, v, o):
    if o > .2: o += crease(u, v, 1.3) - .12 * groove(abs(u) - .62) - .11 * groove(v - .56, .016) - .11 * groove(v + .38, .016)
    w = 4.02 + .52 * v + .20 * v * v; return (u * w, 16.6 + v * 6.1 + .16 * (1 - u * u) * max(0, v) ** 4, -4.55 - .52 * (v + 1) + .62 * math.cos((v + .42) * 2.3) + .85 * u * u + o)
def head(u, v, o):
    if o > .2: o += crease(u, v, .8) * .7 - .09 * groove(abs(u) - .70, .03)
    return (u * (2.85 + .12 * v), 26.0 + v * 1.55 - .18 * u * u, -5.35 + 1.15 * u * u - .30 * v * v + .12 * v + o)
shell = lambda f, g, d: (lambda u, v, o: f(u * g, v * g, min(o, .19) - d))
pad('chair__fabric', seat, 1.05, .25, 168, 44, 5.5); pad('chair__plastic', shell(seat, 1.03, .40), .19, .42, 96, 10, 5.5); pad('chair__fabric', back, .74, .15, 168, 52, 7.5); pad('chair__plastic', shell(back, 1.022, .30), .19, .28, 120, 12, 7.5); pad('chair__fabric', head, .66, .12, 128, 26, 4.6); pad('chair__plastic', shell(head, .975, .26), .15, .25, 80, 12, 4.6)
def ring(f, g, o, p, n=145):
    R = []
    for j in range(n): a = j / (n - 1) * 2 * math.pi; r = g * (abs(math.cos(a)) ** p + abs(math.sin(a)) ** p) ** (-1 / p); R.append(f(math.cos(a) * r, math.sin(a) * r, o))
    return R
for f, p in ((seat, 5.5), (back, 7.5), (head, 4.6)): tube('chair__piping', ring(f, 1.004, .02, p), .062, .062, 8)
def stitch(f, T, path, p, n=60):   # a row of small thread stitches lying in a seam
    P = []
    for i in range(n + 1): u, v = path(i / n); e = (abs(u) ** p + abs(v) ** p) ** (1 / p); q = math.asin(min(1, e)) / (math.pi / 2); P.append(Vector(f(u, v, T * math.sqrt(max(0, 1 - min(1, e) ** 5)) + .012)))
    for i in range(0, n - 1, 2): d = P[i + 1] - P[i]; m = (P[i] + P[i + 1]) / 2; tube('chair__thread', [tuple(P[i]), tuple(m + Vector((0, .006, .012))), tuple(P[i + 1])], .018, .018, 5)
for s in (-1, 1): 
    for k in (.024, -.024): stitch(back, .74, lambda t, s=s, k=k: (s * (.62 + k), -.94 + 1.88 * t), 7.5, 150); stitch(seat, 1.05, lambda t, s=s, k=k: (s * (.66 + k), -.93 + 1.86 * t), 5.5, 120)
for k in (.026, -.026): stitch(back, .74, lambda t, k=k: (-.6 + 1.2 * t, .56 + k), 7.5, 80); stitch(back, .74, lambda t, k=k: (-.6 + 1.2 * t, -.38 + k), 7.5, 70); stitch(seat, 1.05, lambda t, k=k: (-.63 + 1.26 * t, -.52 + k), 5.5, 80)
for sx in (-.42, .42): tube('chair__plastic', [(sx * 1.5, 21.4, -6.2), (sx * 1.3, 23.2, -6.45), (sx, 25.4, -5.95)], .24, .20, 16)
box('chair__plastic', (0, 25.5, -5.85), (1.7, .9, .45), bev=.16); box('chair__plastic', (0, 21.3, -6.15), (2.2, 1.6, .4), bev=.16)
tube('chair__plastic', [(0, 7.7, -1.5), (0, 7.6, -4.6), (0, 8.8, -5.5), (0, 12.5, -5.0), (0, 17.0, -4.95)], .56, .44, 24); box('chair__plastic', (0, 13.8, -4.75), (3.2, 4.6, .5), bev=.2)
box('chair__plastic', (0, 7.75, 0), (4.4, .9, 5.4), bev=.25); box('chair__plastic', (0, 7.75, .4), (9.2, .35, 2.2), bev=.12)
for s in (-1, 1):
    tube('chair__plastic', [(s * 4.2, 7.75, .4), (s * 5.3, 7.75, .3), (s * 5.75, 8.2, .2), (s * 5.8, 9.4, .15)], .45, .5, 16); box('chair__plastic', (s * 5.8, 10.6, .15), (.62, 4.2, 1.75), (0, 0, 0), .22); box('chair__plastic2', (s * 5.8, 12.4, .15), (.46, 2.4, 1.35), bev=.16); box('chair__rubber', (s * 5.75, 13.75, .55), (1.85, .62, 5.3), bev=.28); box('chair__plastic2', (s * 6.14, 11.9, .15), (.12, .42, .7), bev=.05)
tube('chair__plastic2', [(1.6, 7.6, 1.2), (4.6, 7.5, 1.5), (6.0, 7.35, 1.5)], .13, .13, 10); box('chair__plastic2', (6.3, 7.32, 1.5), (1.3, .16, .6), bev=.07); tube('chair__plastic2', [(-1.6, 7.6, .6), (-5.6, 7.45, .8)], .13, .13, 10); lathe('chair__rubber', [(.01, -.3), (.30, -.3), (.34, 0), (.30, .3), (.01, .3)], (-5.7, 7.45, .8), 24)
lathe('chairbase__chrome', [(.42, 3.0), (.42, 7.5), (.01, 7.5)], O, 40); lathe('chairbase__plastic', [(.62, 1.9), (.66, 4.9), (.60, 5.0), (.4, 5.02)], O, 40); lathe('chairbase__plastic', [(.01, 1.25), (1.0, 1.25), (1.12, 1.5), (1.05, 2.3), (.8, 2.5), (.5, 2.52)], O, 48)
for i in range(5):
    a = i / 5 * 2 * math.pi + .3; c, s = math.cos(a), math.sin(a); vs, fs = [], []; n = 14
    for m in range(13):
        t = m / 12; r = .7 + 5.6 * t; y = 2.0 - .42 * t * t; w = .62 - .26 * t; h = .42 - .18 * t
        for j in range(n): b = j / n * 2 * math.pi; X = w * math.copysign(abs(math.cos(b)) ** .6, math.cos(b)); Y = h * math.copysign(abs(math.sin(b)) ** .7, math.sin(b)); vs.append((c * r - s * X, y + Y, s * r + c * X))
    for m in range(12):
        for j in range(n): p, q = m * n + j, m * n + (j + 1) % n; fs.append((p, q, q + n, p + n))
    fs.append(tuple(range(12 * n, 13 * n))); put('chairbase__plastic', vs, fs)
    cx, cz = c * 6.25, s * 6.25; tube('chairbase__chrome', [(cx, 1.7, cz), (cx, 1.0, cz)], .12, .12, 10); g = a + .9 * math.sin(i * 2.3)
    for w in (-1, 1): X, Z = cx + math.cos(g) * .32 * w, cz + math.sin(g) * .32 * w; whl = lathe('chairbase__rubber', [(.01, -.17), (.44, -.17), (.53, -.11), (.56, 0), (.53, .11), (.44, .17), (.01, .17)], O, 32, 35); whl.matrix_world = Matrix.Translation(B((X, .56, Z))) @ Matrix.Rotation(-g, 4, 'Z') @ Matrix.Rotation(math.pi / 2, 4, 'Y')
    box('chairbase__plastic', (cx, .95, cz), (.95, .5, .62), (0, -g, 0), .16)
# ── the small things on the desk ──
def turn(c, ry, p): return (c[0] + p[0] * math.cos(ry) + p[2] * math.sin(ry), c[1] + p[1], c[2] - p[0] * math.sin(ry) + p[2] * math.cos(ry))
def slab(key, c, s, ry=0): x, y, z = (q / 2 for q in s); return put(key, [turn(c, ry, (a, b, d)) for a in (-x, x) for b in (-y, y) for d in (-z, z)], [(0, 1, 3, 2), (4, 6, 7, 5), (0, 4, 5, 1), (2, 3, 7, 6), (0, 2, 6, 4), (1, 5, 7, 3)], False)
def book(cover, c, w, t, d, ry, sheets):   # two boards, a rounded spine, a block of pages that never line up perfectly
    b = .05
    for s in (-1, 1): box(cover, turn(c, ry, (0, s * (t - b) / 2, 0)), (w, b, d), (0, ry, 0), .02)
    vs, fs = [], []
    for z in (-d / 2 + .005, d / 2 - .005):
        for r in (t / 2 - .002, t / 2 - b):
            for k in range(11): a = math.pi / 2 + k / 10 * math.pi; vs.append(turn(c, ry, (-w / 2 + .03 + math.cos(a) * r * .55, math.sin(a) * r, z)))
    for k in range(10): fs += [(k, k + 1, k + 23, k + 22), (k + 11, k + 33, k + 34, k + 12), (k, k + 11, k + 12, k + 1), (k + 22, k + 23, k + 34, k + 33)]
    put(cover, vs, fs); h = t - 2 * b
    for i in range(sheets): slab('books__page', turn(c, ry, (-.02 + R.uniform(-.008, .012), -h / 2 + h * (i + .5) / sheets, R.uniform(-.01, .01))), (w - .10, h / sheets * .86, d - .10), ry + R.uniform(-.004, .004))
book('books__cloth', (0, .15, 0), 1.9, .30, 1.4, .06, 15); hc, hr = (0, .415, 0), -.12; book('books__linen', hc, 1.75, .21, 1.3, hr, 11)
for p, s in (((.68, .118, 0), (.07, .016, 1.33)), ((.68, -.118, 0), (.07, .016, 1.33)), ((.68, 0, .662), (.07, .25, .016)), ((.68, 0, -.662), (.07, .25, .016))): box('books__elastic', turn(hc, hr, p), s, (0, hr, 0), .007)
rb = [turn(hc, hr, (-.42 + .03 * math.sin(k * .9), .01 - .30 * (k / 10) ** 2.2, .60 + .26 * k / 10)) for k in range(11)]
put('books__ribbon', [(p[0] + s * .035, p[1], p[2]) for p in rb for s in (-1, 1)], [(2 * k, 2 * k + 1, 2 * k + 3, 2 * k + 2) for k in range(10)])
def rod(key, x0, x1, r0, r1, n, smooth=True): put(key, [turn((0, .565, 0), hr + .06, (x, (r0, r1)[i] * math.sin(j / n * 6.2832), -.5 + (r0, r1)[i] * math.cos(j / n * 6.2832))) for i, x in enumerate((x0, x1)) for j in range(n)], [(j, (j + 1) % n, n + (j + 1) % n, n + j) for j in range(n)] + [tuple(range(n)), tuple(range(n, 2 * n))], smooth)
rod('books__paint', -.02, 1.02, .042, .042, 6, False); rod('books__cwood', -.02, -.14, .040, .012, 24); rod('books__lead', -.14, -.175, .012, .002, 16); rod('books__rubber', 1.12, 1.19, .038, .036, 24)
for k in range(5): rod('books__metal', 1.02 + k * .02, 1.04 + k * .02, .043 if k % 2 else .039, .039 if k % 2 else .043, 24)
# a switch board: a frame, four rockers (one is on), a socket with three round holes
box('sw__plate', (0, 0, .07), (4.2, 2.1, .14), bev=.05); box('sw__plate', (0, 0, .13), (3.86, 1.76, .06), bev=.02)
for k in range(4):
    x = -1.59 + k * .557; box('sw__dark', (x, 0, .145), (.50, 1.28, .05), bev=.01); box('sw__rocker', (x, 0, .185), (.455, 1.23, .09), ((.075 if k == 1 else -.075), 0, 0), .025); box('sw__red' if k == 1 else 'sw__dark', (x, .42, .231 + (.0318 if k == 1 else -.0318) ), (.12, .05, .02), ((.075 if k == 1 else -.075), 0, 0), .006)
torus('sw__plate', (1.14, 0, .16), .56, .035, 'z'); box('sw__dark', (.33 + .28, 0, .150), (.02, 1.4, .03), bev=.004)
for x, y in ((.95, -.15), (1.33, -.15), (1.14, .22)): torus('sw__dark', (x, y, .155), .05, .035, 'z', 24, 8)
for x in (-1.98, 1.98): ell('sw__rocker', (x, 0, .15), (.055, .055, .025), 20, 10)
# an old keyboard in the cubby, and a small charger
def key(k, c, w, d, h=.12): put(k, [(c[0] + sx * (w / 2 - i * .03), c[1] + i * h, c[2] + sz * (d / 2 - i * .028) - i * .008) for i in (0, 1) for sx, sz in ((-1, -1), (1, -1), (1, 1), (-1, 1))], [(0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7), (4, 5, 6, 7)], False)
box('kb__body', (0, .11, 0), (4.6, .20, 1.72), bev=.06); box('kb__dark', (0, .205, 0), (4.36, .03, 1.48), bev=.01); u = 4.30 / 15
for r, row in enumerate(((1,) * 13 + (2,), (1.5,) + (1,) * 12 + (1.5,), (1.75,) + (1,) * 11 + (2.25,), (2.25,) + (1,) * 10 + (2.75,), (1.25, 1.25, 1.25, 6.25, 1.25, 1.25, 1.25, 1.25))):
    x = -2.15
    for i, w in enumerate(row): mod = w != 1 and w < 6; key('kb__accent' if (r, i) in ((0, 0), (2, 12)) else 'kb__mod' if mod else 'kb__key', (x + w * u / 2, .215, -.58 + r * .29), w * u - .025, .265); x += w * u
box('kb__white', (3.0, .40, .4), (.8, .8, .8), (0, .35, 0), .15); box('kb__dark', turn((3.0, .40, .4), .35, (0, 0, .40)), (.26, .08, .02), (0, .35, 0), .008)
tube('kb__white', [turn((3.0, .40, .4), .35, p) for p in ((0, 0, .40), (0, 0, .62), (.02, -.12, .84), (.1, -.33, 1.0), (.4, -.37, 1.05), (.75, -.37, .8), (.8, -.37, .3), (.72, -.37, -.6))], .035, .035, 8)
# the phone: a metal band with round corners, black glass on top, buttons, the thin lines of the aerial
def plate(k, w, l, rc, rings, smooth=True):   # rings: (inset, height), from the bottom to the top
    n, vs = 10, []
    for ins, y in rings:
        for cx, cz, a0 in ((1, 1, 0), (-1, 1, 90), (-1, -1, 180), (1, -1, 270)):
            for i in range(n + 1): a = math.radians(a0 + 90 * i / n); rr = rc - ins; vs.append((cx * (w / 2 - rc) + math.cos(a) * rr, y, cz * (l / 2 - rc) + math.sin(a) * rr))
    m = 4 * (n + 1); fs = [(j * m + i, j * m + (i + 1) % m, (j + 1) * m + (i + 1) % m, (j + 1) * m + i) for j in range(len(rings) - 1) for i in range(m)] + [tuple(range(m)), tuple(range((len(rings) - 1) * m, len(rings) * m))]; return put(k, vs, fs, smooth)
e = .055; plate('phone__metal', 1.43, 2.95, .26, [(.05, 0)] + [(e * (1 - math.sin(a)), e * (1 - math.cos(a))) for a in [math.radians(x) for x in (30, 60, 90)]] + [(e * (1 - math.cos(a)), .16 - e + e * math.sin(a)) for a in [math.radians(x) for x in (0, 30, 60, 90)]])
plate('phone__black', 1.36, 2.88, .225, [(0, .150), (0, .164), (.008, .170), (.02, .172)])
for z, l in ((-.75, .17), (-.42, .30), (-.06, .30)): box('phone__metal', (-.722, .08, z), (.03, .05, l), bev=.012)
box('phone__metal', (.722, .08, -.35), (.03, .05, .45), bev=.012)
for x, z in ((.716, -1.05), (.716, 1.05), (-.716, -1.05), (-.716, 1.05)): box('phone__line', (x, .08, z), (.004, .105, .025), bev=.001)
keep = []
for o in bpy.data.objects: o.hide_render = True
for key, obs in G.items():
    bpy.ops.object.select_all(action='DESELECT'); [x.select_set(True) for x in obs]; bpy.context.view_layer.objects.active = obs[0]
    if len(obs) > 1: bpy.ops.object.join()
    o = bpy.context.view_layer.objects.active; o.name = o.data.name = key; keep.append(o)
# shading in the folds, and a touch of colour difference from leaf to leaf (green channel)
sc = bpy.context.scene; sc.render.engine = 'CYCLES'; sc.cycles.samples = 96; sc.world = bpy.data.worlds.new('w'); sc.world.light_settings.distance = 2; pm = bpy.data.materials.new('p'); pm.use_nodes = True
for o in keep: o.hide_render = 'glass' in o.name
for o in keep:
    o.data.materials.append(pm); o.data.color_attributes.new('Col', 'FLOAT_COLOR', 'POINT'); o.data.color_attributes.active_color_index = 0
    if 'tea__glass' in o.name or 'plastic' in o.name: [setattr(c, 'color', (1, 1, 1, 1)) for c in o.data.color_attributes[0].data]; continue
    g = o.name.split('__')[0].replace('astrohead', 'astro!'); [setattr(x, 'hide_render', x.name.split('__')[0].replace('astrohead', 'astro!') != g or 'glass' in x.name or 'plastic' in x.name) for x in keep]; o.hide_render = False
    bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.context.view_layer.objects.active = o; bpy.ops.object.bake(type='AO', target='VERTEX_COLORS')
for o in keep: o.data.materials.clear()
bpy.ops.object.select_all(action='DESELECT'); [x.select_set(True) for x in keep]; print('PROPS', {o.name: len(o.data.polygons) for o in keep})
bpy.ops.export_scene.gltf(filepath=OUT, export_format='GLB', use_selection=True, export_materials='NONE', export_texcoords=False, export_apply=True, export_vertex_color='ACTIVE')
