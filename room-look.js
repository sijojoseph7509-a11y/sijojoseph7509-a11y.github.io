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
export const light = { uDay: { value: blank }, uNight: { value: blank }, uK: { value: 1 }, uOn: { value: 0 }, uGain: { value: new THREE.Vector2(1, 1) }, uCage: { value: null }, uCageOn: { value: 0 }, uSpin: { value: 0 }, uLamp: { value: new THREE.Vector3(0.4, 13.9, -0.8) } };
export function baked(m, area, { keep = 0, gain = 1, box = false } = {}) {
  const [o, u, v, cx, cy] = AREA[area], V3 = (a) => new THREE.Vector3(...a), inv = (a) => { const q = V3(a); return q.divideScalar(q.lengthSq()); };
  const own = { uO: { value: V3(o) }, uU: { value: inv(u) }, uV: { value: inv(v) }, uCell: { value: new THREE.Vector2(cx, cy) }, uKeep: { value: keep }, uOwn: { value: gain } };
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, light, own);
    s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 vRoom;").replace("#include <project_vertex>", "#include <project_vertex>\nvRoom = (modelMatrix * vec4(transformed, 1.0)).xyz;");
    s.fragmentShader = s.fragmentShader.replace("#include <common>", `#include <common>
      varying vec3 vRoom; uniform sampler2D uDay, uNight; uniform float uK, uOn, uKeep, uOwn; uniform vec2 uGain, uCell; uniform vec3 uO, uU, uV; uniform samplerCube uCage; uniform vec3 uLamp; uniform float uSpin, uCageOn;`)
      .replace("#include <lights_fragment_end>", `#include <lights_fragment_end>
      { vec3 rel = vRoom - uO; vec2 q = (uCell + clamp(vec2(dot(rel, uU), dot(rel, uV)), .004, .996)) / vec2(3.0, 2.0);
        vec3 d = texture2D(uDay, q).rgb, n = texture2D(uNight, q).rgb;
        vec3 lit = mix(d * d * uGain.x, n * n * uGain.y, uK) * 6.0 * uOwn * material.diffuseColor;
        { vec3 cd = vRoom - uLamp; float cs = cos(uSpin), sn = sin(uSpin); cd = vec3(cd.x * cs - cd.z * sn, cd.y, cd.x * sn + cd.z * cs); float cg = textureLod(uCage, vec3(-cd.x, cd.yz), 1.6).r;
          lit *= 1.0 - uCageOn * uK * (1.0 - cg) * .62 * smoothstep(30.0, 9.0, length(cd)); }   // the woven lamp's shadow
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
  const V = (c, o = {}) => new THREE.MeshPhysicalMaterial({ color: c, roughness: .46, clearcoat: .4, clearcoatRoughness: .35, vertexColors: true, ...o });
  const M = { skin: V(0xc67d50, { sheen: .35, sheenColor: new THREE.Color(0xff9a6a), sheenRoughness: .5 }), nose: V(0xcf875c), hair: V(0x17120f, { roughness: .7, clearcoat: .12 }), wool: V(0x0b6ff0, { roughness: .92, clearcoat: 0, sheen: 1, sheenRoughness: .45, sheenColor: new THREE.Color(0x5aa6ff) }),
    lip: V(0xb0584a), tee: V(0xf6f4ef, { roughness: .85, clearcoat: 0 }), jean: V(0x33415c, { roughness: .9, clearcoat: 0 }), shoe: V(0xf7f7f5), sole: V(0x0a84ff) };
  const root = new THREE.Group(), tilt = new THREE.Group(), PIV = { head: [0, -1.02, 0], body: [0, -2.2, 0], armL: [.42, -1.36, -.04], armR: [-.42, -1.36, -.04], legL: [.27, -2.22, -.05], legR: [-.27, -2.22, -.05] }, P = {};
  root.add(tilt); tilt.position.y = -3.185; const up = new THREE.Group(); up.position.y = 3.185; tilt.add(up);
  for (const [k, v] of Object.entries(PIV)) { P[k] = new THREE.Group(); P[k].position.set(...v); up.add(P[k]); } P.brow = new THREE.Group(); P.head.add(P.brow);
  const parts = []; gltf.scene.updateMatrixWorld(true); gltf.scene.traverse((o) => { if (!o.isMesh) return; let n = o.name; for (let p = o; p && !/__/.test(n); p = p.parent) n = p.name; parts.push([o, n]); });
  for (const [o, n] of parts) { const [w, k] = n.split("__"), h = P[w], me = new THREE.Mesh(o.geometry, M[k.replace(/[._]?\d+$/, "")] || M.skin), at = PIV[w] || PIV.head; me.applyMatrix4(o.matrixWorld); me.position.x -= at[0]; me.position.y -= at[1]; me.position.z -= at[2]; h.add(me); me.castShadow = me.receiveShadow = true; }
  const eyes = [], lids = [], white = V(0xfffdf6, { roughness: .2, clearcoat: 1, vertexColors: false }), black = V(0x120d0b, { roughness: .1, clearcoat: 1, vertexColors: false }), glint = new THREE.MeshBasicMaterial({ color: 0xffffff }), lidM = M.skin.clone(); lidM.vertexColors = false; const lidGeo = new THREE.SphereGeometry(.287, 40, 20, 0, Math.PI * 2, 0, Math.PI / 2);
  for (const q of [-1, 1]) { const at = new THREE.Vector3(q * .272, 1.2, .985), e = new THREE.Group(); e.position.copy(at); e.add(new THREE.Mesh(new THREE.SphereGeometry(.262, 40, 28), white));
    const p = new THREE.Mesh(new THREE.SphereGeometry(.122, 28, 18), black); p.scale.z = .3; p.position.z = .238; const g = new THREE.Mesh(new THREE.SphereGeometry(.03, 12, 8), glint); g.position.set(-.04, .045, .275); e.add(p, g); P.head.add(e); eyes.push(e); const l = new THREE.Mesh(lidGeo, lidM); l.position.copy(at); P.head.add(l); lids.push(l); }
  const st = { yaw: 0, pitch: .34, lid: .5, ex: 0, ey: 0, awake: 0, blink: 0, next: 2, hop: 0, wave: 0, gait: 0, ph: 0, vy: 0, lift: 0, squash: 0, sx: 0, sz: 0, brow: 0 };
  const a = (c, to, k, dt) => c + (to - c) * (1 - Math.exp(-dt * k)), wrap = (x) => Math.atan2(Math.sin(x), Math.cos(x)), clamp = THREE.MathUtils.clamp;
  const u = root.userData = { S: 1, x: 0, z: 0, face: 0, goal: null, ground: () => 0, held: false, wake: () => { if (!st.awake) { st.awake = 1; st.hop = 1; } }, asleep: () => !st.awake, hop: () => { st.hop = 1; }, wave: () => { st.wave = 2.4; st.brow = 1; },
    goTo: (x, z, face) => { u.goal = { x, z, face }; }, walking: () => !!u.goal, pick: () => { u.held = true; u.goal = null; st.wave = 0; st.brow = 1; }, drop: () => { u.held = false; st.vy = 0; },
    update(dt, t, look) {   // look: a point in the room he looks at
      let move = 0, turn = 0;
      if (u.goal && !u.held && st.lift < .02 && st.awake) {   // walk there: turn first, then step
        const dx = u.goal.x - u.x, dz = u.goal.z - u.z, d = Math.hypot(dx, dz);
        if (d > .08) { turn = wrap(Math.atan2(dx, dz) - root.rotation.y); const go = clamp(1.25 - Math.abs(turn), 0, 1), v = Math.min(3.1 * go, d * 4 + .4) * dt; u.x += dx / d * Math.min(v, d); u.z += dz / d * Math.min(v, d); move = go; }
        else { turn = wrap(u.goal.face - root.rotation.y); if (Math.abs(turn) < .06) { u.goal = null; turn = 0; } }
        root.rotation.y += clamp(turn, -3.6 * dt, 3.6 * dt);
      }
      st.gait = a(st.gait, u.held ? 0 : Math.max(move, Math.min(1, Math.abs(turn) * 1.6) * .6), 9, dt); st.ph += dt * (7.5 + 2 * move) * (st.gait > .03 ? 1 : 0);
      // held in the air, then let go: he falls and lands with a small squash
      const floor = u.ground(u.x, u.z);
      if (u.held) st.lift = a(st.lift, 2.3, 9, dt); else if (st.lift > 0) { st.vy -= 34 * dt; st.lift += st.vy * dt; if (st.lift <= 0) { st.lift = 0; st.squash = clamp(-st.vy / 14, .2, 1); st.vy = 0; } }
      st.squash = a(st.squash, 0, 7, dt); st.hop = Math.max(0, st.hop - dt * 2.2); u.gy = a(u.gy ?? floor, floor, 14, dt);
      const s1 = Math.sin(st.ph), j = Math.sin(st.hop * Math.PI), sq = st.squash * Math.cos((1 - st.squash) * 9) * .2 - j * .05;
      root.position.set(u.x, u.gy + 3.185 * u.S + st.lift + j * .55 * u.S + Math.abs(s1) * .10 * st.gait * u.S, u.z);
      const vx = u.held ? clamp((u.x - (st.px ?? u.x)) / Math.max(dt, .004), -14, 14) : 0; st.px = u.x; st.sx = a(st.sx, -vx * .05, 6, dt);
      tilt.rotation.set(move * .05, 0, s1 * .075 * st.gait + st.sx); tilt.scale.set(1 + sq * .55, 1 - sq, 1 + sq * .55);
      // arms and legs
      st.wave = Math.max(0, st.wave - dt); const wv = Math.min(1, st.wave * 3) * Math.min(1, (2.4 - st.wave) * 4), dang = Math.min(1, st.lift), sw = Math.sin(t * 9) * .12 * dang;
      P.legL.rotation.x = s1 * .62 * st.gait + sw - dang * .25; P.legR.rotation.x = -s1 * .62 * st.gait - sw - dang * .1; P.armL.rotation.x = -s1 * .5 * st.gait; P.armR.rotation.x = s1 * .5 * st.gait * (1 - wv); P.armL.rotation.z = dang * 1.5 + sw * 2 + Math.sin(t * 1.6) * .015; P.armR.rotation.z = -dang * 1.5 - wv * (2.35 + Math.sin(t * 11) * .3) + sw * 2 - Math.sin(t * 1.6) * .015;
      P.body.scale.set(1, 1 + Math.sin(t * 1.6) * .006, 1);
      // head and eyes: the eyes get there first, the head follows
      const l = root.worldToLocal(look.clone()), yaw = st.awake ? clamp(Math.atan2(l.x, l.z), -2.2, 2.2) : 0, pitch = st.awake ? -Math.atan2(l.y - .2, Math.hypot(l.x, l.z)) : .34 + Math.sin(t * 1.1) * .05, k = Math.abs(yaw) > 1.7 ? .25 : 1;
      st.yaw = a(st.yaw, clamp(yaw * .7 * k, -.95, .95), 4, dt); st.pitch = a(st.pitch, clamp(pitch * .7, -.42, .4), st.awake ? 3.2 : 1.5, dt);
      st.ex = a(st.ex, clamp(yaw * k - st.yaw, -.5, .5), 11, dt); st.ey = a(st.ey, clamp(pitch - st.pitch, -.3, .3), 11, dt);
      if (st.awake && t > st.next) { st.blink = 1; st.next = t + 2.4 + Math.random() * 3.6; } st.blink = Math.max(0, st.blink - dt * 7);
      st.brow = a(st.brow, st.wave > 0 || u.held ? 1 : 0, 6, dt); P.brow.position.set(0, st.brow * .07, st.brow * .02); st.lid = a(st.lid, st.awake ? -.62 - st.brow * .15 : .5, 5, dt);
      P.head.rotation.set(st.pitch, st.yaw, Math.sin(t * .7) * .02 - s1 * .05 * st.gait + wv * .1);
      eyes.forEach((e) => e.rotation.set(st.ey, st.ex, 0)); lids.forEach((l2) => (l2.rotation.x = st.lid + (.5 - st.lid) * Math.sin(st.blink * Math.PI)));
      u.lift = st.lift + j * .4; } };
  return root;
}

/* ── the furniture made in Blender (tools/room-bake/props.py) ── */
export function props(gltf) {
  const S = (c, o = {}) => new THREE.MeshPhysicalMaterial({ color: c, roughness: .8, vertexColors: true, ...o }), wood = S(0x9a6a43, { roughness: .55, clearcoat: .15 });
  const leafM = S(0x2c5a2b, { roughness: .36, clearcoat: .35, clearcoatRoughness: .4, side: THREE.DoubleSide });
  const M = { plant__wood: wood, plant__clay: S(0xb4633f, { roughness: .88 }), plant__soil: S(0x2a1d15), plant__stem: S(0x5d5238), plant__leaf: leafM, shelf__wood: wood, shelf__metal: S(0x24211f, { roughness: .4, metalness: .8 }), shelf__booka: S(0x7d2f2c), shelf__bookb: S(0xd9cdb6), shelf__bookc: S(0x27435a), shelf__bookd: S(0xc78a35), shelf__bookp: S(0xefe6d2, { roughness: .95 }),
    shelf__pot: S(0xeae4d8, { roughness: .5 }), shelf__stem: S(0x5f7a3c), shelf__leaf: S(0x55893f, { roughness: .42, clearcoat: .25, side: THREE.DoubleSide }), tea__cork: S(0xb98d5f, { roughness: .95 }), tea__tea: S(0xa8622e, { roughness: .25, clearcoat: .6 }), tea__glass: S(0xffffff, { roughness: .04, transparent: true, opacity: .26, clearcoat: 1, depthWrite: false }) };
  const G = { plant: new THREE.Group(), shelf: new THREE.Group(), tea: new THREE.Group() }, list = []; gltf.scene.updateMatrixWorld(true); gltf.scene.traverse((o) => { if (!o.isMesh) return; let n = o.name; for (let p = o; p && !/__/.test(n); p = p.parent) n = p.name; list.push([o, n.replace(/[._]?\d+$/, "")]); });
  for (const [o, n] of list) { const me = new THREE.Mesh(o.geometry, M[n]); me.applyMatrix4(o.matrixWorld); me.receiveShadow = true; me.castShadow = !/glass|plant/.test(n); G[n.split("__")[0]].add(me); }
  return G;
}

/* ── a thing close to the camera, out of focus: drawn on its own, blurred like a lens would, laid over the picture ── */
export function nearFocus(renderer, scene, thing) {
  const LAYER = 1, rt = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: 4 }), cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), qs = new THREE.Scene(), size = new THREE.Vector2(), cc = new THREE.Color();
  const m = new THREE.ShaderMaterial({ uniforms: { tIn: { value: rt.texture }, uR: { value: new THREE.Vector2() }, uA: { value: 1 } }, transparent: true, depthTest: false, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, vertexShader: "varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }",
    fragmentShader: `varying vec2 vUv; uniform sampler2D tIn; uniform vec2 uR; uniform float uA; void main() { vec4 s = vec4(0.0); float w = 0.0;
      for (int i = 0; i < 56; i++) { float f = (float(i) + .5) / 56.0, r = sqrt(f), a = float(i) * 2.39996; vec4 c = texture2D(tIn, vUv + vec2(cos(a), sin(a)) * r * uR); float k = 1.0 + dot(c.rgb, vec3(.6)); s += c * k; w += k; }
      s /= w; gl_FragColor = vec4(s.rgb / max(s.a, 1e-4), 1.0);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
      gl_FragColor = vec4(gl_FragColor.rgb * s.a, s.a) * uA; }` });
  const q = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), m); q.frustumCulled = false; qs.add(q); let soft = false;
  scene.traverse((o) => { if (o.isLight) o.layers.enable(LAYER); });
  return { split(on) { if (on !== soft) { soft = on; thing.traverse((o) => o.layers.set(on ? LAYER : 0)); } },
    draw(camera, blur, alpha) {   // blur: radius as a share of the picture's height
      renderer.getDrawingBufferSize(size); const w = size.x >> 1, h = size.y >> 1; if (rt.width !== w || rt.height !== h) rt.setSize(w, h); m.uniforms.uR.value.set(blur * h / w, blur); m.uniforms.uA.value = alpha;
      const bg = scene.background, al = renderer.getClearAlpha(), au = renderer.autoClear; renderer.getClearColor(cc); scene.background = null; renderer.setClearColor(0, 0); camera.layers.set(LAYER); renderer.setRenderTarget(rt); renderer.clear(); renderer.render(scene, camera);
      renderer.setRenderTarget(null); camera.layers.set(0); scene.background = bg; renderer.setClearColor(cc, al); renderer.autoClear = false; renderer.render(qs, cam); renderer.autoClear = au; } };
}

/* ── the woven lamp's pattern, seen from its bulb ── */
export function cagePattern(renderer, cage, bulbY) {
  const rt = new THREE.WebGLCubeRenderTarget(256, { generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter }), sc = new THREE.Scene(), cam = new THREE.CubeCamera(.05, 20, rt), me = new THREE.Mesh(cage.geometry, new THREE.MeshBasicMaterial({ color: 0, side: THREE.DoubleSide, toneMapped: false }));
  sc.background = new THREE.Color(0xffffff); me.position.y = -bulbY; sc.add(me, cam); cam.update(renderer, sc); light.uCage.value = rt.texture; light.uCageOn.value = 1; me.material.dispose();
}

/* ── steam over the tea ── */
export function steam() {
  const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { uT: { value: 0 }, uA: { value: .3 } }, vertexShader: "varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
    fragmentShader: `varying vec2 vUv; uniform float uT, uA; float h(vec2 p) { return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5); } float n(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + 1.0), f.x), f.y); }
      void main() { vec2 p = vUv; p.x += (n(vec2(p.y * 2.2 - uT * .35, 3.0)) - .5) * .7 * p.y; float a = n(vec2(p.x * 5.0, p.y * 2.6 - uT * .55)) * n(vec2(p.x * 9.0 + 4.0, p.y * 4.0 - uT * .8)); float e = smoothstep(.5, .1, abs(p.x - .5)) * smoothstep(0.0, .12, vUv.y) * smoothstep(1.0, .35, vUv.y); gl_FragColor = vec4(vec3(1.0, .95, .88), smoothstep(.12, .6, a) * e * uA); }` });
  const o = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 2.6), m); o.renderOrder = 6; return o;
}
