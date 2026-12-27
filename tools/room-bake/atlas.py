# mixes the baked light layers into the day and night pictures. python3 atlas.py <layers.npz> <assets/room>
import numpy as np, sys, os; from PIL import Image
d = np.load(sys.argv[1]); OUT = sys.argv[2]; os.makedirs(OUT, exist_ok=True)
MIX = {'night': {'lamp': 1.0, 'screen': .35, 'sky': np.array([.0035, .0055, .0125]), 'sun': np.array([.004, .006, .013])}, 'day': {'lamp': .10, 'screen': .05, 'sky': 1.0, 'sun': 1.15}}
def blur(a, s):
    r = int(3 * s + 1); k = np.exp(-np.arange(-r, r + 1) ** 2 / (2 * s * s)); k /= k.sum()
    for ax in (0, 1): p = np.pad(a, [(r, r) if i == ax else (0, 0) for i in range(3)], mode='edge'); a = sum(w * np.take(p, range(i, i + a.shape[ax]), axis=ax) for i, w in enumerate(k))
    return a
def clean(a):   # fireflies out, then a light blur
    p = np.pad(a, ((1, 1), (1, 1), (0, 0)), mode='edge'); s = np.stack([p[1 + i:p.shape[0] - 1 + i, 1 + j:p.shape[1] - 1 + j] for i in (-1, 0, 1) for j in (-1, 0, 1)]); return blur(np.minimum(a, np.median(s, 0) * 1.25), 1.3)
N = ['back', 'floor', 'ceil', 'left', 'right', 'desk']; P = d['back_lamp'].shape[0]
for name, w in MIX.items():
    ch = {n: sum(clean(d[f'{n}_{k}']) * v for k, v in w.items()) for n in N}
    for n in N: g = ch[n].mean(2, keepdims=True); ch[n] = g + (ch[n] - g) * (.62 if name == 'night' else .85)      # the camera's white balance
    ref = np.median(ch['back'].mean(2)); print(name, {n: round(float(np.median(c.mean(2)) / ref), 2) for n, c in ch.items()})
    A = np.zeros((2 * P, 3 * P, 3))
    for i, n in enumerate(N): A[(i // 3) * P:(i // 3 + 1) * P, (i % 3) * P:(i % 3 + 1) * P] = ch[n] / ref
    if name == 'night': A = np.where(A > 1.2, 1.2 + (A - 1.2) * .42, A)   # the pool of light behind the lamp, without burning out
    img = np.sqrt(np.clip(A / 6, 0, 1))                             # the page squares it again and multiplies by 6
    Image.fromarray((img[::-1] * 255 + .5).astype('u1')).save(f'{OUT}/light-{name}.webp', quality=90, method=6)
