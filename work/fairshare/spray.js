// Small sprayed shapes: bars, colour swatches and the lines through dropped ideas. Same speckled edge as Alto.
const rnd = (x, y) => { const v = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return v - Math.floor(v); };
export function spray(c) {
  const d = Math.min(devicePixelRatio || 1, 2), w = Math.round(c.clientWidth * d), h = Math.round(c.clientHeight * d); if (!w || !h || c.width === w && c.dataset.done) return;
  c.width = w; c.height = h; c.dataset.done = 1;
  const g = c.getContext('2d'), grad = g.createLinearGradient(0, 0, w, h * .4); c.dataset.spray.split(',').forEach((s, i, l) => grad.addColorStop(l.length > 1 ? i / (l.length - 1) : 0, s));
  g.fillStyle = grad; g.fillRect(0, 0, w, h);
  const im = g.getImageData(0, 0, w, h), soft = Math.min(h * .16, 13 * d), r = Math.min(h / 2 - soft, (+c.dataset.round || 999) * d), cell = 1.15 * d;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const qx = Math.abs(x - w / 2) - (w / 2 - soft) + r, qy = Math.abs(y - h / 2) - (h / 2 - soft) + r;
    const e = Math.hypot(Math.max(qx, 0), Math.max(qy, 0)) + Math.min(Math.max(qx, qy), 0) - r, cx = Math.floor(x / cell), cy = Math.floor(y / cell), n = rnd(cx, cy), i = (y * w + x) * 4;
    const t = Math.min(1, Math.max(0, .5 - e / soft / 2)), k = (.94 + .13 * n) * (rnd(cx + 9, cy + 77) > .975 ? .74 : 1);
    im.data[i] *= k; im.data[i + 1] *= k; im.data[i + 2] *= k; im.data[i + 3] = 255 * Math.min(1, Math.max(0, (t * t * (3 - 2 * t) - n * .95) * 3.4 + .1));
  }
  g.putImageData(im, 0, 0);
}
