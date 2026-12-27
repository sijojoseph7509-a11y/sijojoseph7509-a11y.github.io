// The look of the room: light baked in Blender, reflections of the room itself, worn surfaces, dust, a soft-focus leaf close
// to the camera, and Sijo's mascot standing on the desk. main.js builds the room; this file only dresses it.
import * as THREE from "three";

const canvas = (w, h, draw, srgb) => { const c = document.createElement("canvas"); c.width = w; c.height = h; draw(c.getContext("2d"), w, h);
  const t = new THREE.CanvasTexture(c); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };
const seeded = (s) => () => ((s = (s * 16807) % 2147483647) / 2147483647);

/* ── 1. Light: what falls on walls, floor, ceiling and desk top, baked by tools/room-bake (day and night), looked up by position ── */
const X0 = -26.2, X1 = 26.6, Y0 = -14.8, Y1 = 40.2, Z0 = -3.75, Z1 = 74.25;
const AREA = {   // corner, one edge, the other edge, cell in the picture (as in bake.py)
  back: [[X0, Y0, Z0], [X1 - X0, 0, 0], [0, Y1 - Y0, 0], 0, 0], floor: [[X0, Y0, Z1], [X1 - X0, 0, 0], [0, 0, Z0 - Z1], 1, 0], ceil: [[X0, Y1, Z0], [X1 - X0, 0, 0], [0, 0, Z1 - Z0], 2, 0],
  left: [[X0, Y0, Z1], [0, 0, Z0 - Z1], [0, Y1 - Y0, 0], 0, 1], right: [[X1, Y0, Z0], [0, 0, Z1 - Z0], [0, Y1 - Y0, 0], 1, 1], desk: [[-9.3, 0, 6.6], [19, 0, 0], [0, 0, -10], 2, 1]
};
const blank = new THREE.DataTexture(new Uint8Array([90, 90, 90, 255]), 1, 1); blank.needsUpdate = true;
export const light = { uDay: { value: blank }, uNight: { value: blank }, uK: { value: 1 }, uOn: { value: 0 }, uGain: { value: new THREE.Vector2(1, 1) } };
export function baked(m, area, { keep = 0, gain = 1, box = false } = {}) {
  const [o, u, v, cx, cy] = AREA[area], V3 = (a) => new THREE.Vector3(...a), inv = (a) => { const q = V3(a); return q.divideScalar(q.lengthSq()); };
  const own = { uO: { value: V3(o) }, uU: { value: inv(u) }, uV: { value: inv(v) }, uCell: { value: new THREE.Vector2(cx, cy) }, uKeep: { value: keep }, uOwn: { value: gain } };
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, light, own);
    s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 vRoom;").replace("#include <project_vertex>", "#include <project_vertex>\nvRoom = (modelMatrix * vec4(transformed, 1.0)).xyz;");
    s.fragmentShader = s.fragmentShader.replace("#include <common>", `#include <common>
      varying vec3 vRoom; uniform sampler2D uDay, uNight; uniform float uK, uOn, uKeep, uOwn; uniform vec2 uGain, uCell; uniform vec3 uO, uU, uV;`)
      .replace("#include <lights_fragment_end>", `#include <lights_fragment_end>
      { vec3 rel = vRoom - uO; vec2 q = (uCell + clamp(vec2(dot(rel, uU), dot(rel, uV)), .004, .996)) / vec2(3.0, 2.0);
        vec3 d = texture2D(uDay, q).rgb, n = texture2D(uNight, q).rgb;
        vec3 lit = mix(d * d * uGain.x, n * n * uGain.y, uK) * 6.0 * uOwn * material.diffuseColor;
        // the grain of the plaster, lit from the side by the lamp at night and by the window by day
        vec3 from = normalize(mix(vec3(24.0, 14.0, 9.0), vec3(0.4, 13.5, 1.5), uK) - vRoom), nL = normalize((viewMatrix * vec4(from, 0.0)).xyz);
        lit *= clamp(1.0 + (dot(normal, nL) - dot(nonPerturbedNormal, nL)) * 1.1, 0.55, 1.5);
        reflectedLight.directDiffuse *= mix(1.0, uKeep, uOn); reflectedLight.indirectDiffuse = mix(reflectedLight.indirectDiffuse, lit, uOn); }`);
    // reflections that line up with the room: the ray is followed to the wall it meets, instead of to infinity
    if (box) s.fragmentShader = s.fragmentShader.replace("#include <envmap_physical_pars_fragment>", THREE.ShaderChunk.envmap_physical_pars_fragment.replace("vec4 envMapColor = textureCubeUV( envMap, envMapRotation * reflectVec, roughness );",
      `vec3 far = max((vec3(${X1}, ${Y1}, 60.0) - vRoom) / reflectVec, (vec3(${X0}, ${Y0}, ${Z0}) - vRoom) / reflectVec);
       reflectVec = normalize(vRoom + reflectVec * min(min(far.x, far.y), far.z) - vec3(${EYE.join(", ")}));
       vec4 envMapColor = textureCubeUV( envMap, envMapRotation * reflectVec, roughness );`));
  };
  m.customProgramCacheKey = () => "baked" + box; m.needsUpdate = true; return m;
}
const EYE = ["1.0", "7.0", "10.0"];   // where the reflections are photographed from: just above the front of the desk
export async function loadLight(asset) {
  const L = new THREE.TextureLoader(), get = (n) => L.loadAsync(asset(`assets/room/light-${n}.webp`)).then((t) => { t.generateMipmaps = false; t.minFilter = THREE.LinearFilter; return t; });
  const [d, n] = await Promise.all([get("day"), get("night")]); light.uDay.value = d; light.uNight.value = n;
}

/* ── 3. Reflections: the room photographed from the desk, once by day and once by night ── */
export function photographRoom(renderer, scene, { hide = [], setMix, boost }) {
  const rt = new THREE.WebGLCubeRenderTarget(256, { type: THREE.HalfFloatType }), cam = new THREE.CubeCamera(0.3, 200, rt), pm = new THREE.PMREMGenerator(renderer), was = hide.map((o) => o.visible);
  cam.position.set(...EYE.map(Number)); scene.add(cam); hide.forEach((o) => (o.visible = false)); const fog = scene.fog; scene.fog = null;
  const out = {}; for (const [n, k] of [["day", 0], ["night", 1]]) { setMix(k); boost(true, k); renderer.shadowMap.needsUpdate = true; cam.update(renderer, scene); out[n] = pm.fromCubemap(rt.texture).texture; boost(false, k); }
  scene.fog = fog; scene.remove(cam); hide.forEach((o, i) => (o.visible = was[i])); rt.dispose(); pm.dispose(); return out;
}

/* ── 2. Surfaces ── */
export function woodTextures(turn) {   // black-brown oak laminate: long grain, a few cathedral arches, pores; edges rubbed lighter
  const W = 2048, H = 1024, R = seeded(41), line = [];
  for (let i = 0; i < 420; i++) line.push([R() * H, .4 + R() * 2.2, R(), R() * 6, .3 + R() * .9, 3 + R() * 14]);
  const grain = (g, dark, lite, a) => { for (const [y, w, t, p, f, amp] of line) { g.strokeStyle = t > .42 ? dark : lite; g.globalAlpha = a * (.25 + t * .75); g.lineWidth = w; g.beginPath(); for (let x = 0; x <= W; x += 32) g.lineTo(x, y + Math.sin(x / W * 6.283 * f + p) * amp + Math.sin(x / 190 + p) * 1.6); g.stroke(); } g.globalAlpha = 1; };
  const map = canvas(W, H, (g) => { g.fillStyle = "#8d8078"; g.fillRect(0, 0, W, H);
    for (let i = 0; i < 26; i++) { const y = R() * H, h = 30 + R() * 110, lg = g.createLinearGradient(0, y - h, 0, y + h), c = R() > .5 ? "255,226,200" : "20,10,5"; lg.addColorStop(0, `rgba(${c},0)`); lg.addColorStop(.5, `rgba(${c},${.05 + R() * .1})`); lg.addColorStop(1, `rgba(${c},0)`); g.fillStyle = lg; g.fillRect(0, y - h, W, h * 2); }
    grain(g, "#3c302a", "#c5b3a5", .5);
    g.fillStyle = "rgba(20,12,8,.5)"; for (let i = 0; i < 5200; i++) g.fillRect(R() * W, R() * H, 5 + R() * 26, 1);
    const e = 13; for (const [x, y, w, h] of [[0, 0, W, e], [0, H - e, W, e], [0, 0, e, H], [W - e, 0, e, H]]) for (let i = 0; i < 260; i++) { g.fillStyle = `rgba(235,215,195,${.04 + R() * .16})`; g.fillRect(x + R() * w, y + R() * h, w > h ? 10 + R() * 60 : 2 + R() * 5, w > h ? 1 + R() * 4 : 8 + R() * 40); } }, true);
  const rough = canvas(1024, 512, (g, w, h) => { g.fillStyle = "#969696"; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 90; i++) { const x = R() * w, y = R() * h, r = 14 + R() * 90, rg = g.createRadialGradient(x, y, 0, x, y, r), c = R() > .45 ? "70,70,70" : "205,205,205"; rg.addColorStop(0, `rgba(${c},${.1 + R() * .22})`); rg.addColorStop(1, `rgba(${c},0)`); g.fillStyle = rg; g.fillRect(x - r, y - r, r * 2, r * 2); }
    g.lineCap = "round"; for (let i = 0; i < 46; i++) { const x = R() * w, y = R() * h, a = R() * 6.3, l = 8 + R() * 70; g.strokeStyle = `rgba(225,225,225,${.12 + R() * .3})`; g.lineWidth = .6 + R(); g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke(); } });
  const all = [map, rough]; if (turn) for (const t of all) { t.center.set(.5, .5); t.rotation = Math.PI / 2; }
  return { map, rough };
}
export function smudges(seed, base = 120, prints = 14) {   // finger marks: invisible head-on, they show where light catches the metal or the glass
  const R = seeded(seed); return canvas(1024, 1024, (g, w, h) => { g.fillStyle = `rgb(${base},${base},${base})`; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 24; i++) { const x = R() * w, y = R() * h, r = 60 + R() * 200, rg = g.createRadialGradient(x, y, 0, x, y, r); rg.addColorStop(0, `rgba(210,210,210,${.05 + R() * .12})`); rg.addColorStop(1, "rgba(210,210,210,0)"); g.fillStyle = rg; g.fillRect(x - r, y - r, r * 2, r * 2); }
    for (let i = 0; i < prints; i++) { g.save(); g.translate(R() * w, R() * h); g.rotate(R() * 6.3); g.scale(1, 1.35); g.globalAlpha = .25 + R() * .45; g.strokeStyle = "#f2f2f2"; g.lineWidth = 1.5; for (let r = 2; r < 21; r += 3.1) { g.beginPath(); g.ellipse(0, r * .12, r, r * 1.02, 0, R() * 2, 5 + R() * 1.2); g.stroke(); } g.restore(); }
    for (let i = 0; i < 9; i++) { const x = R() * w, y = R() * h, a = R() * 6.3, l = 60 + R() * 170; g.strokeStyle = `rgba(230,230,230,${.05 + R() * .1})`; g.lineWidth = 14 + R() * 26; g.lineCap = "round"; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + Math.cos(a) * l * .5 + 20, y + Math.sin(a) * l * .5, x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke(); } });
}

/* ── 5. Air: dust in the sunbeam by day, a few warm specks around the lamp by night ── */
export function dust(count) {
  const R = seeded(7), P = new Float32Array(count * 3), S = new Float32Array(count * 2);
  for (let i = 0; i < count; i++) { P.set([R(), R(), R()], i * 3); S.set([R(), R() * 6.283], i * 2); }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.BufferAttribute(P, 3)); g.setAttribute("aS", new THREE.BufferAttribute(S, 2));
  const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uT: { value: 0 }, uK: { value: 1 }, uPx: { value: 800 } },
    vertexShader: `attribute vec2 aS; uniform float uT, uK, uPx; varying float vA;
      void main() { vec3 c = position, p; float t = uT * .012;
        vec3 day = mix(vec3(-13., -12., -3.), vec3(25., 24., 24.), fract(c + vec3(-t, -t * .7, t * .4) * (.5 + aS.x))), night = vec3(.4, 13., -.8) + (fract(c + vec3(t, t * .8, -t) * .5) - .5) * vec3(15., 17., 9.) + vec3(0., 0., 3.);
        p = mix(day, night, step(.5, uK)); p += sin(uT * .25 + aS.y + p.yzx * .3) * .5;
        float beam = exp(-pow((p.x * .42 + 6. - p.y) / 7.5, 2.)), halo = exp(-dot(p - vec3(.4, 13., -.8), p - vec3(.4, 13., -.8)) / 34.);
        vA = mix(beam, halo, step(.5, uK)) * (.35 + .65 * sin(uT * .6 + aS.y * 3.) * sin(uT * .6 + aS.y * 3.)) * abs(uK - .5) * 2.;
        vec4 v = viewMatrix * vec4(p, 1.); gl_Position = projectionMatrix * v; gl_PointSize = clamp((.045 + .07 * aS.x) * uPx / -v.z, 1., 14.); }`,
    fragmentShader: `uniform float uK; varying float vA; void main() { float d = length(gl_PointCoord - .5); if (d > .5) discard; gl_FragColor = vec4(mix(vec3(1., .93, .8), vec3(1., .72, .4), uK), vA * smoothstep(.5, .1, d) * mix(.75, .5, uK)); }` });
  const pts = new THREE.Points(g, m); pts.frustumCulled = false; pts.renderOrder = 6; return pts;
}

/* ── 6. The mascot on the desk: vinyl, 17 cm tall. Dozes until you arrive, then looks up, follows the pointer, blinks ── */
export function mascot(gltf) {
  const V = (c, o = {}) => new THREE.MeshPhysicalMaterial({ color: c, roughness: .42, clearcoat: .55, clearcoatRoughness: .28, ...o });
  const M = { skin: V(0xc67d50), nose: V(0xcf875c), hair: V(0x17120f, { roughness: .6, clearcoat: .2 }), wool: V(0x0b6ff0, { roughness: .8, clearcoat: 0, sheen: .6, sheenColor: new THREE.Color(0x6fb0ff) }), ye: V(0xffb21c), wood: V(0xe6bf8a), lead: V(0x1b1b1d), met: V(0xc9ccd2, { metalness: 1, roughness: .25 }), rub: V(0xf0706e),
    lip: V(0xc4604f), in: V(0x3a0f10), tee: V(0xf6f4ef), jean: V(0x33415c), shoe: V(0xf7f7f5), sole: V(0x0a84ff) };
  const root = new THREE.Group(), body = new THREE.Group(), head = new THREE.Group(), NECK = -1.02; head.position.y = NECK; root.add(body, head);
  const parts = []; gltf.scene.updateMatrixWorld(true); gltf.scene.traverse((o) => { if (!o.isMesh) return; let n = o.name; for (let p = o; p && !/__/.test(n); p = p.parent) n = p.name; parts.push([o, n]); });
  for (const [o, n] of parts) { const [w, k] = n.split("__"), h = w === "head", g = o.geometry, me = new THREE.Mesh(g, M[k.replace(/[._]?\d+$/, "")] || M.skin); me.applyMatrix4(o.matrixWorld); if (h) me.position.y -= NECK; (h ? head : body).add(me); me.castShadow = me.receiveShadow = true; }
  const eyes = [], lids = [], white = V(0xfffdf6, { roughness: .2, clearcoat: 1 }), black = V(0x120d0b, { roughness: .15, clearcoat: 1 }), lidGeo = new THREE.SphereGeometry(.287, 40, 20, 0, Math.PI * 2, 0, Math.PI / 2);
  for (const s of [-1, 1]) { const at = new THREE.Vector3(s * .272, .18 - NECK, .985), e = new THREE.Group(); e.position.copy(at); e.add(new THREE.Mesh(new THREE.SphereGeometry(.262, 40, 28), white));
    const p = new THREE.Mesh(new THREE.SphereGeometry(.1, 28, 18), black); p.scale.z = .3; p.position.z = .243; e.add(p); head.add(e); eyes.push(e); const l = new THREE.Mesh(lidGeo, M.skin); l.position.copy(at); head.add(l); lids.push(l); }
  const st = { yaw: 0, pitch: .34, lid: .5, ex: 0, ey: 0, awake: 0, blink: 0, next: 2, hop: 0 };
  root.userData = { wake: () => { if (!st.awake) { st.awake = 1; st.hop = 1; } }, hop: () => { st.hop = 1; }, asleep: () => !st.awake,
    update(dt, t, look) {   // look: where to look, in his own space
      const a = (c, to, k) => c + (to - c) * (1 - Math.exp(-dt * k)), yaw = st.awake ? Math.atan2(look.x, look.z) : 0, pitch = st.awake ? -Math.atan2(look.y - .2, Math.hypot(look.x, look.z)) : .34 + Math.sin(t * 1.1) * .05;
      st.yaw = a(st.yaw, THREE.MathUtils.clamp(yaw * .6, -.75, .75), 4); st.pitch = a(st.pitch, THREE.MathUtils.clamp(pitch * .6, -.42, .4), st.awake ? 3.2 : 1.5);
      st.ex = a(st.ex, THREE.MathUtils.clamp(yaw - st.yaw, -.55, .55), 9); st.ey = a(st.ey, THREE.MathUtils.clamp(pitch - st.pitch, -.3, .3), 9);
      if (st.awake && t > st.next) { st.blink = 1; st.next = t + 2.4 + Math.random() * 3.6; } st.blink = Math.max(0, st.blink - dt * 7);
      st.lid = a(st.lid, st.awake ? -.42 : .5, 5); head.rotation.set(st.pitch, st.yaw, Math.sin(t * .7) * .02);
      eyes.forEach((e) => e.rotation.set(st.ey, st.ex, 0)); lids.forEach((l) => (l.rotation.x = st.lid + (.5 - st.lid) * Math.sin(st.blink * Math.PI)));
      st.hop = Math.max(0, st.hop - dt * 2.2); const j = Math.sin(st.hop * Math.PI); root.position.y = root.userData.y0 + j * .28; body.scale.set(1 - j * .02, 1 + j * .03 + Math.sin(t * 1.6) * .004, 1 - j * .02); } };
  return root;
}
