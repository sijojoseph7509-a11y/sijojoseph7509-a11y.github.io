// writes the room's geometry (world space) for Blender: node dump.mjs <url> <out.json>
import { createRequire } from 'module'; import fs from 'fs';
const pp = createRequire(process.env.QA_DEPS + '/')('puppeteer-core');
const b = await pp.launch({ executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', headless: 'new', args: ['--use-angle=metal'] });
const p = await b.newPage(); await p.setViewport({ width: 1440, height: 900 }); await p.goto(process.argv[2]);
await p.waitForFunction(() => window.Desk && Desk.state().started && Desk.state().cat && Desk.state().ball, { timeout: 60000 }); await new Promise((r) => setTimeout(r, 3000));
const out = await p.evaluate(() => {
  const S = Desk.scene, res = []; S.updateMatrixWorld(true);
  S.traverse((o) => {
    if (!o.isMesh || o.isSkinnedMesh) return; for (let q = o; q; q = q.parent) if (!q.visible || q.userData.noBake) return;
    const m = [].concat(o.material)[0]; if (!m || !(m.isMeshStandardMaterial) || (m.opacity < .95 && !(m.transmission > 0))) return;
    const g = o.geometry, P = g.attributes.position, idx = g.index ? Array.from(g.index.array) : [...Array(P.count).keys()], v = o.position.clone();
    const mats = o.isInstancedMesh ? [...Array(o.count).keys()].map((i) => { const x = o.matrixWorld.clone(); o.getMatrixAt(i, x); return x.premultiply(o.matrixWorld); }) : [o.matrixWorld];
    const pos = [], tri = []; for (const M of mats) { const k = pos.length / 3; for (let i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i).applyMatrix4(M); pos.push(+v.x.toFixed(3), +v.y.toFixed(3), +v.z.toFixed(3)); } for (const i of idx) tri.push(i + k); }
    let c = m.color.toArray(); const im = m.map && m.map.image;
    if (im && im.width > 1) try { const cv = document.createElement('canvas'); cv.width = cv.height = 8; const x = cv.getContext('2d'); x.drawImage(im, 0, 0, 8, 8); const d = x.getImageData(0, 0, 8, 8).data; let a = [0, 0, 0]; for (let i = 0; i < 256; i += 4) for (let j = 0; j < 3; j++) a[j] += (d[i + j] / 255) ** 2.2 / 64; c = c.map((q, j) => q * a[j]); } catch (_) {}
    let mn = [1e9, 1e9, 1e9], mx = [-1e9, -1e9, -1e9]; pos.forEach((q, i) => { mn[i % 3] = Math.min(mn[i % 3], q); mx[i % 3] = Math.max(mx[i % 3], q); });
    if (Math.max(...mx.map((q, i) => q - mn[i])) > 190) return;
    res.push({ c: c.map((q) => +q.toFixed(3)), pos, tri, mn, mx, glass: m.transmission > 0 || m.opacity < 1 });
  }); return res; });
fs.writeFileSync(process.argv[3], JSON.stringify(out)); console.log(out.length, 'meshes', out.reduce((a, m) => a + m.tri.length / 3, 0), 'triangles'); await b.close();
