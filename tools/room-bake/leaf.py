# The soft plant close to the camera (transparent picture, out of focus). blender -b -P leaf.py -- <out.png>
import bpy, sys, math, random; from mathutils import Vector
random.seed(5); bpy.ops.wm.read_factory_settings(use_empty=True); sc = bpy.context.scene; sc.render.engine = 'CYCLES'; pr = bpy.context.preferences.addons['cycles'].preferences; pr.compute_device_type = 'METAL'; pr.get_devices(); [setattr(d, 'use', True) for d in pr.devices]
sc.cycles.device = 'GPU'; sc.cycles.samples = 256; sc.render.film_transparent = True; sc.render.resolution_x = 900; sc.render.resolution_y = 1100
m = bpy.data.materials.new('leaf'); m.use_nodes = True; b = m.node_tree.nodes['Principled BSDF']; b.inputs['Base Color'].default_value = (.035, .11, .03, 1); b.inputs['Roughness'].default_value = .38; b.inputs['Subsurface Weight'].default_value = .15
def leaf(root, yaw, lift, L, W):
    vs, fs, N, K = [], [], 26, 8
    for i in range(N + 1):
        t = i / N; r = L * t; z = lift * math.sin(t * 2.5) * L * .6 - t * t * L * .22; w = W * math.sin(math.pi * min(1, t * .97 + .03)) ** .75 * (1 - .25 * t) if t > .22 else .018
        for j in range(K + 1): s = (j / K - .5) * 2; vs.append((s * w, r, z + abs(s) * w * .28 + math.sin(t * 17) * .012 * abs(s)))
    for i in range(N):
        for j in range(K): a = i * (K + 1) + j; fs.append((a, a + 1, a + K + 2, a + K + 1))
    me = bpy.data.meshes.new('l'); me.from_pydata(vs, [], fs); o = bpy.data.objects.new('l', me); bpy.context.collection.objects.link(o); me.materials.append(m); [setattr(p, 'use_smooth', True) for p in me.polygons]; o.location = root; o.rotation_euler = (random.uniform(-.1, .2), 0, yaw); s = o.modifiers.new('s', 'SUBSURF'); s.render_levels = 1
for i in range(15): leaf((random.uniform(-.15, .15), 0, -.9 + random.uniform(-.1, .1)), -1.9 + i * .27 + random.uniform(-.1, .1), .55 + random.random() * .75, 1.5 + random.random() * .9, .20 + random.random() * .13)
def area(loc, e, c, s=3):
    d = bpy.data.lights.new('a', 'AREA'); d.energy = e; d.color = c; d.size = s; o = bpy.data.objects.new('a', d); o.location = loc; o.rotation_euler = (Vector((0, 0, 0)) - Vector(loc)).to_track_quat('-Z', 'Y').to_euler(); bpy.context.collection.objects.link(o)
area((2, 4, 3), 260, (1, .75, .48), 2); area((-3, -3, 2), 60, (.7, .8, 1), 4); area((3, -2, 4), 60, (1, .95, .9), 3)
c = bpy.data.cameras.new('c'); o = bpy.data.objects.new('c', c); bpy.context.collection.objects.link(o); o.location = (0, -6, 1.2); o.rotation_euler = (Vector((0, 0, .1)) - o.location).to_track_quat('-Z', 'Y').to_euler(); c.lens = 50; c.dof.use_dof = True; c.dof.focus_distance = 13; c.dof.aperture_fstop = .085; sc.camera = o
sc.view_settings.view_transform = 'Standard'; sc.render.filepath = sys.argv[sys.argv.index('--') + 1]; bpy.ops.render.render(write_still=True)
