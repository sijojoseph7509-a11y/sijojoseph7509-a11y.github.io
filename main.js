import * as THREE from "three";
import * as Look from "./room-look.js?v=246";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/addons/libs/meshopt_decoder.module.js";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { Sound } from "./sound.js?v=225";
import { sharpen, rr, bezier, tileNoise, wrapText } from "./room-utils.js?v=225";

const S = window.SITE;
const TOUCH = matchMedia("(pointer: coarse)").matches;   // phones & tablets: say "tap", no hover effects
const $ = (s) => document.querySelector(s);
const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
let shownProgress = 0;
const setProgress = (p) => {
  p = shownProgress = Math.max(shownProgress, p);   // never runs backwards (models report progress while fonts load)
  $("#loaderBar").style.width = p + "%"; window.__deskProgress = p;
  $("#loaderPct").textContent = p >= 100 ? "Ready" : `Loading ${Math.round(p)}%`;
};

// Start the model downloads right away (the 3D engine has arrived — this module only runs after it).
// They run in the background while fonts load and the desk is built; the loaders below pick them up.
const T0 = performance.now();
let started = false;            // true once the desk is on screen and the render loop runs
const fading = [];              // models currently fading in (see reveal)
const manager = new THREE.LoadingManager();
let modelFrac = 0, deskBuilt = false;   // model progress only drives the bar once the desk itself is built
manager.onProgress = (url, loaded, total) => { modelFrac = loaded / total; if (deskBuilt) setProgress(50 + modelFrac * 45, "loading models…"); };
const fetched = new Map();
function fetchAsset(url) {   // one download per file; a failed download is forgotten so a retry fetches it again
  if (!fetched.has(url)) {
    const loader = /\.(jpe?g|png)(\?|$)/.test(url) ? new THREE.ImageLoader(manager) : new THREE.FileLoader(manager).setResponseType("arraybuffer");
    fetched.set(url, loader.loadAsync(url).catch((err) => { fetched.delete(url); throw err; }));
  }
  return fetched.get(url);
}
// every model file, in one place: prefetched here, used by loadCat / loadBall below
// Release number (main.js is loaded as main.js?v=N): appended to every asset URL so a new release never shows
// stale cached images/models (files keep their names when replaced).
const BUILD = new URL(import.meta.url).searchParams.get("v") || "dev";
const asset = (u) => `${u}?v=${BUILD}`;
const MODEL = {
  shea: asset("models/cat/shea.glb"), catDiffuse: asset("models/cat/cat_diffuse.jpg"), catBump: asset("models/cat/cat_bump.jpg"),
  sijo: asset("models/mascot/sijo.glb"),
  ball: asset("models/football/football.glb"), ballColor: asset("models/football/color.jpg"), ballNormal: asset("models/football/normal.jpg"), ballARM: asset("models/football/arm.jpg")
};
Object.values(MODEL).forEach((u) => fetchAsset(u).catch(() => {}));

// Apple-style type: the system font where available (San Francisco on Apple devices), Inter elsewhere
const UI = '-apple-system, BlinkMacSystemFont, "Inter", system-ui, sans-serif';

// Wait for webfonts first so every canvas texture is drawn with the right type
setProgress(15, "loading fonts…");
try {
  await Promise.race([
    Promise.all(['800 40px "Inter"', '700 40px "Inter"', '600 40px "Inter"', '500 40px "Inter"', '400 40px "Inter"', '600 40px "Caveat"'].map((f) => document.fonts.load(f))),
    new Promise((r) => setTimeout(r, 3000))
  ]);
} catch (_) {}
setProgress(45, "assembling desk…");

window.Sound = Sound;
$("#soundBtn").classList.toggle("muted", Sound.muted);
// Every real gesture re-tries until audio is actually running (phones may refuse the first one,
// and iOS suspends audio when you switch apps — the next tap brings it back)
const gestureUnlock = () => { if (Sound.state !== "running") Sound.unlock(); };
for (const ev of ["pointerup", "touchend", "click", "keydown"]) addEventListener(ev, gestureUnlock, true);
$("#soundBtn").addEventListener("click", () => { if (!Sound.toggle()) setTimeout(() => Sound.click(), 60); });

/* Open the portfolio without 3D */
$("#skipLink").addEventListener("click", (e) => { e.preventDefault(); window.OS.open("about"); });
// Top nav: Work · Resume · Contact boot the laptop straight into that window
document.querySelectorAll("[data-boot]").forEach((a) => a.addEventListener("click", (e) => { e.preventDefault(); boot(a.dataset.boot); }));

/* ───────────────────────── Renderer / scene ───────────────────────── */
let renderer;
try {
  renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: "high-performance" });
} catch (err) {
  // No WebGL — open the simple portfolio and say why. v174: there is no desk to go back to, so the Mac stays open (os.js close)
  window.__no3D = true; document.documentElement.classList.add("no3d");
  $("#loader").classList.add("done");
  window.OS.open("about");
  window.OS.toast("3D isn't available in this browser — here's the simple version");
  throw err;
}
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));   // v143: lowered to 1.5× below for non-Apple GPUs (most Windows laptops)
// Software rendering (browser hardware acceleration off, or no GPU driver: SwiftShader / llvmpipe / Microsoft Basic
// Render) draws 3D on the CPU and crawls even on a gaming laptop. Start at the lightest quality straight away.
const GPU_NAME = (() => { try { const gl = renderer.getContext(), x = gl.getExtension("WEBGL_debug_renderer_info");
  return String(x ? gl.getParameter(x.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER)); } catch (_) { return ""; } })();
// v146: also ask the browser directly — a context requested with failIfMajorPerformanceCaveat is refused when 3D would be drawn
// on the CPU. Needed for Brave (and others) that hide the GPU name, where the name check below can't see it.
const CPU_3D = (() => { try { const c = document.createElement("canvas"), o = { failIfMajorPerformanceCaveat: true };
  const g = c.getContext("webgl2", o) || c.getContext("webgl", o); if (!g) return true; g.getExtension("WEBGL_lose_context")?.loseContext(); return false; } catch (_) { return false; } })();
const SOFTWARE_GL = CPU_3D || /swiftshader|llvmpipe|softpipe|basic render|software/i.test(GPU_NAME);
// v159: Apple graphics, also when the browser hides the GPU's name (Brave, privacy modes) on a Mac, iPhone or iPad: full sharpness
const APPLE_GPU = /apple/i.test(GPU_NAME) || (/Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent) && !/intel|amd|radeon|nvidia|geforce/i.test(GPU_NAME));
if (SOFTWARE_GL) renderer.setPixelRatio(1);
else if (!APPLE_GPU) renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5));
// v143: built-in laptop graphics (Intel UHD/Iris/HD, AMD "Radeon Graphics"/Vega, phone GPUs) start on the light settings instead of
// stuttering first and stepping down later: ≤1.25× resolution, plain (not soft) shadows; the lamp's shadow is switched off once it exists
const LIGHT_GPU = !SOFTWARE_GL && /intel|uhd|iris|hd graphics|radeon\(tm\) graphics|radeon graphics|vega|adreno|mali|powervr/i.test(GPU_NAME) && !/radeon rx|nvidia|geforce|rtx|gtx|arc a/i.test(GPU_NAME);
if (LIGHT_GPU) renderer.setPixelRatio(Math.min(devicePixelRatio, devicePixelRatio >= 2 ? 1.5 : 1.25));   // v159: phones (2×–3× screens) start at 1.5×; the live ladder can still step to 1.25×
// Some phones drop the GPU context under memory pressure: offer a clean reload instead of a frozen/black desk
renderer.domElement.addEventListener("webglcontextlost", (e) => { e.preventDefault(); $("#glitch").hidden = false; });
$("#glitchReload").addEventListener("click", () => location.reload());
$("#glitchSimple").addEventListener("click", (e) => { e.preventDefault(); $("#glitch").hidden = true; window.OS.open("about"); });
renderer.setSize(innerWidth, innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.autoUpdate = false;   // v143: shadow maps are redrawn on a schedule in loop(), not every frame
let shadowTick = 0, shadowDirty = true, dragging = false;
renderer.shadowMap.type = LIGHT_GPU ? THREE.PCFShadowMap : THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.05;
$("#stage").appendChild(renderer.domElement);

const BG = 0x1d1d1f;
const scene = new THREE.Scene();
scene.background = new THREE.Color(BG);
scene.fog = new THREE.Fog(BG, 70, 170);
const pmrem = new THREE.PMREMGenerator(renderer);
scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;

// Scale reference: the 13" laptop is 6 units wide (≈30 cm), so 1 unit ≈ 5 cm.
// Two camera views, each found by a small solver: the nearest distance at which a list of points fits on
// screen (clear of the top menu pill and the hint pill).
//  · HOME — like a desk-setup photo: from the front-left, low (just above the desk), fairly close. The desk runs
//    across the frame, the laptop sits right of centre, the poster and lamp rise above it (top of the poster may crop).
//  · ROOM (zoom button) — seated eye level of a 6 ft person (eyes ≈124 cm above the floor = 10 units above the
//    desk top), taking in the whole room: poster, name, desk and the football on the floor to play with.
const EYE_Y = 10, VIEW_X = 0.2, WALL_FACE = -3.7;   // VIEW_X = the desk's centre line, so the room view is centred on the desk
const fovFor = (aspect) => (aspect < 1 ? 62 : 56);
const camera = new THREE.PerspectiveCamera(fovFor(innerWidth / innerHeight), innerWidth / innerHeight, 0.5, 400);
const V = (list) => list.map(([x, y, z]) => new THREE.Vector3(x, y, z));
const ROOM_SEE = V([
  [-13.75, 21.4, WALL_FACE], [-1.9, 21.4, WALL_FACE], [-13.75, 4.8, WALL_FACE],   // poster
  [12.6, 10.9, WALL_FACE], [12.6, 6.2, WALL_FACE],                                  // name + roles
  [-3.1, 0, 2.6], [3.1, 0, 2.6], [8.3, 5.2, 0.4], [8.3, 0, 2.8],                    // laptop, cat
  [-8.6, 0, 5.4], [9.2, 0, 6.0],                                                     // front corners of the desk (mat labels, folders)
  [-4.5, -14.8, 7.7], [-4.5, -11.8, 6.2]                                             // the football on the floor at the front of the desk
]);
const DESK_SEE = V([
  [-9.0, 0, 6.2], [9.4, 0, 6.2], [-9.0, 0, -1.0], [9.4, 0, -3.0],                   // desk corners (front + back right), connect tiles
  [-8.5, 3.3, -2.9], [-3.9, 3.4, -2.7], [0, 4.4, -1.6], [8.3, 5.2, 0.4]   // bottle, plant, laptop lid, cat
]);
const HOME_SEE = V([   // what the opening shot frames (desk ends and the poster's top are allowed to crop, like a photo)
  [-8.5, 3.3, -2.9], [-3.9, 3.4, -2.7],                 // bottle, plant
  [-3.1, 0, 2.6], [3.1, 0, 2.6], [0, 4.4, -1.6],        // laptop
  [8.3, 5.2, 0.4], [8.3, 0, 2.8],     // cat
  [-6.5, 0, 6.3], [2.0, 0, 6.3],                         // front edge of the mat (Work › Skills › … labels)
  [0.4, 13.6, -0.8]                                      // the lamp's bulb
]);
const HOME_AZ = -0.45, HOME_EL = 0.22;   // ≈26° to the left, ≈13° above the desk (a low, photographic angle)
const DESK_DIR = new THREE.Vector3(Math.sin(HOME_AZ) * Math.cos(HOME_EL), Math.sin(HOME_EL), Math.cos(HOME_AZ) * Math.cos(HOME_EL));
const _p = new THREE.Vector3(), _look = new THREE.Vector3();
function fitScore(points) {   // 0…1 = how much of the safe screen area the points use; -1 = something doesn't fit
  camera.updateMatrixWorld();
  let worst = 0;
  for (const v of points) { _p.copy(v).project(camera); if (_p.z > 1) return -1; worst = Math.max(worst, Math.abs(_p.x) / 0.94, _p.y / 0.8, -_p.y / 0.8); }
  return worst <= 1 ? worst : -1;
}
function solveRoom(out) {   // eye height fixed; find the chair distance + up/down look
  let best = null;
  for (let z = 12; z <= 160 && !best; z += 0.25) {
    for (let ty = -12; ty <= 13; ty += 0.25) {
      camera.position.set(VIEW_X, EYE_Y, z); camera.lookAt(_look.set(VIEW_X, ty, WALL_FACE));
      const w = fitScore(ROOM_SEE);
      if (w >= 0 && (!best || w < best.w)) best = { z, ty, w };
    }
  }
  best = best || { z: 45, ty: 4 };
  out.pos.set(VIEW_X, EYE_Y, best.z);
  // orbit around a point on the desk's centre line (not the far wall), so dragging feels like turning your head
  const dir = new THREE.Vector3(0, best.ty - EYE_Y, WALL_FACE - best.z).normalize();
  out.target.copy(out.pos).addScaledVector(dir, best.z / -dir.z);
  out.dist = out.pos.distanceTo(out.target);
  return out;
}
const HOME_AIM_X = -2.0;   // aim a little left of the laptop, so (as in the reference photo) the laptop sits right of centre
function solveDesk(out, points) {   // fixed viewing direction; find the closest distance + the best aim point
  let best = null;
  for (let d = 8; d <= 120 && !best; d += 0.25) {
    for (let ty = -2; ty <= 10; ty += 0.5) for (let tz = -1; tz <= 3; tz += 1) {
      _look.set(HOME_AIM_X, ty, tz);
      camera.position.copy(_look).addScaledVector(DESK_DIR, d); camera.lookAt(_look);
      const w = fitScore(points);
      if (w >= 0 && (!best || w < best.w)) best = { d, ty, tz, w };
    }
  }
  best = best || { d: 30, ty: 1, tz: 1 };
  out.target.set(HOME_AIM_X, best.ty, best.tz);
  out.pos.copy(out.target).addScaledVector(DESK_DIR, best.d);
  out.dist = best.d;
  return out;
}
const HOME = { pos: new THREE.Vector3(), target: new THREE.Vector3(), zoom: 1, dist: 20 };   // desk close-up (start)
const ROOM = { pos: new THREE.Vector3(), target: new THREE.Vector3(), zoom: 1, dist: 30 };   // the whole room
function fitCamera() {
  camera.aspect = innerWidth / innerHeight;
  camera.fov = fovFor(camera.aspect);
  const zoom = camera.zoom, savedPos = camera.position.clone(), savedQ = camera.quaternion.clone();
  camera.zoom = 1; camera.updateProjectionMatrix();   // solve for the un-zoomed view
  solveDesk(HOME, HOME_SEE); solveRoom(ROOM);
  camera.position.copy(savedPos); camera.quaternion.copy(savedQ); camera.zoom = zoom; camera.updateProjectionMatrix();   // the solver only measured
  scene.fog.near = ROOM.dist + 40; scene.fog.far = ROOM.dist + 150;   // fog always starts behind the room
}
fitCamera();
camera.position.copy(HOME.pos);

const controls = new OrbitControls(camera, renderer.domElement);
controls.target.copy(HOME.target);
controls.enableDamping = true;
controls.dampingFactor = 0.08;
controls.enablePan = false;
controls.zoomToCursor = true;   // scroll / pinch zooms toward what you point at, so nothing slides out of reach
// zoom / look-around limits cover both views (recomputed on resize)
function setZoomLimits() {
  controls.minDistance = HOME.dist * 0.55; controls.maxDistance = Math.max(ROOM.dist, HOME.dist) * 1.2;
  const angles = (v) => { const o = new THREE.Vector3().subVectors(v.pos, v.target); return [Math.acos(o.y / o.length()), Math.atan2(o.x, o.z)]; };
  const [ph, ah] = angles(HOME), [pr, ar] = angles(ROOM);
  controls.minPolarAngle = Math.max(0.3, Math.min(ph, pr) - 0.35); controls.maxPolarAngle = Math.min(1.62, Math.max(ph, pr) + 0.12);
  controls.minAzimuthAngle = Math.min(ah, ar) - 0.5; controls.maxAzimuthAngle = Math.max(ah, ar) + 0.5;
}
setZoomLimits();
controls.update();
// the room is snug, so looking around never swings the camera through a side wall: it slides in closer instead
const _off = new THREE.Vector3();
function keepInsideRoom() {
  const lim = ROOM_HALF - 2.5, x = camera.position.x - TABLE.x;
  if (Math.abs(x) <= lim) return;
  _off.subVectors(camera.position, controls.target);
  const s = (Math.sign(x) * lim + TABLE.x - controls.target.x) / _off.x;
  if (s > 0 && s < 1) camera.position.copy(controls.target).addScaledVector(_off, s);
}

// Lights — a dark room lit by cool moonlight, with the pendant lamp always on
const hemi = new THREE.HemisphereLight(0xffffff, 0x2a2a2e, 0.45);
scene.add(hemi);
const sun = new THREE.DirectionalLight(0x9fb4ff, 1.1);
sun.position.set(-7, 16, 9);
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
Object.assign(sun.shadow.camera, { left: -20, right: 20, top: 20, bottom: -20, near: 1, far: 70 });
sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.02; sun.shadow.radius = 6;
scene.add(sun);
const rim = new THREE.DirectionalLight(0xc8d4ff, 0.5);
rim.position.set(10, 6, -8);
scene.add(rim);
const fill = new THREE.PointLight(0xffd2a0, 0, 26, 1.6); fill.position.set(3.5, 9, 13); scene.add(fill);   // the room's bounce back onto the front of things at night

/* ───────────────────────── Helpers ───────────────────────── */
const mat = (color, o = {}) => new THREE.MeshPhysicalMaterial({ color, roughness: 0.55, metalness: 0, ...o });
const PLASTIC = mat(0xfbfbfd, { roughness: 0.35, clearcoat: 0.4 });
const DARK = mat(0x2a2a2c, { roughness: 0.5 });
function rbox(w, h, d, r, material, segs = 4) {
  const m = new THREE.Mesh(new RoundedBoxGeometry(w, h, d, segs, r), material);
  m.castShadow = m.receiveShadow = true;
  return m;
}
function mesh(geo, material) {
  const m = new THREE.Mesh(geo, material);
  m.castShadow = m.receiveShadow = true;
  return m;
}
function canvasTex(w, h, draw) {
  const c = document.createElement("canvas"); c.width = w; c.height = h;
  const g = c.getContext("2d");
  draw(g, w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = renderer.capabilities.getMaxAnisotropy();
  return { tex: t, canvas: c, g };
}
// Flat text that lies on the floor
function floorText(lines, { size = 120, font = UI, weight = 700, color = "#f5f5f7", width = 6, italic = false, gap = 1.15, align = "left", bg = null } = {}) {
  const pad = 20;
  const W = 2048;
  const H = Math.ceil(lines.reduce((s, l) => s + (l.size || size) * gap, 0) + pad * 2);
  const { tex } = canvasTex(W, H, (g) => {
    if (bg) {
      g.font = `${weight} ${lines[0].size || size}px ${font}`;
      const tw = Math.max(...lines.map((l) => g.measureText(l.text).width)) * 1.02 + pad * 3;
      g.fillStyle = bg; g.beginPath(); g.roundRect(0, 0, Math.min(W, tw), H, H / 2.2); g.fill();
    }
    let y = pad;
    for (const l of lines) {
      const sz = l.size || size;
      g.font = `${italic ? "italic " : ""}${l.weight || weight} ${sz}px ${l.font || font}`;
      g.fillStyle = l.color || color;
      g.textBaseline = "top";
      g.textAlign = align;
      if ("letterSpacing" in g) g.letterSpacing = (l.spacing ?? -0.02) * sz + "px";
      g.fillText(l.text, align === "left" ? pad : align === "center" ? W / 2 : W - pad, y);
      y += sz * gap;
    }
  });
  const h = (width * H) / W;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(width, h), new THREE.MeshStandardMaterial({ map: tex, transparent: true, roughness: 1, depthWrite: false }));
  m.rotation.x = -Math.PI / 2;
  m.receiveShadow = true;
  return m;
}

const dummy = new THREE.Object3D();

/* ───────────────────────── Interactivity registry ───────────────────────── */
const hoverables = []; // { obj, label, onClick }
// Hover feedback: the tooltip and pointer cursor, plus — for small things lying on the desk (folders, phone, sketchbook) —
// a lift of a few mm, as if about to be picked up. Nothing scales any more: scaling pushed the laptop screen out of its
// lid, the curtains into the wall and props into the desk.
function interactive(obj, label, onClick, raise = 0) {
  obj.userData.hover = { label, onClick, baseY: obj.position.y, raise, lift: 0 };
  hoverables.push(obj);
  return obj;
}

/* ───────────────────────── Floor ───────────────────────── */
// Glazed ceramic floor tiles in Mulberry (#664139), 60 cm square (12 units), with recessed grout lines.
// One texture holds 4 × 4 tiles; each tile varies a touch in tone and has a faint glaze mottle, like real ceramic.
const TILE = 12, TILES_PER_TEX = 4;
// The room's lights brighten and cool what you see, so base colours are pre-darkened until the rendered
// colour on screen matches the swatch (measured in daylight): Mulberry #664139 floor, Oat #CDBEA5 walls.
const FLOOR_TINT = 0x8a6357, WALL_PAINT = 0xab9271;
function tileTextures() {
  const S = 2048, T = S / TILES_PER_TEX, G = 8;   // px per tile; grout ≈ 9 mm
  const col = document.createElement("canvas"), bump = document.createElement("canvas");
  col.width = col.height = bump.width = bump.height = S;
  const g = col.getContext("2d"), b = bump.getContext("2d");
  g.fillStyle = "#a8988c"; g.fillRect(0, 0, S, S);           // grout: warm light grey, so every joint reads
  b.fillStyle = "#000"; b.fillRect(0, 0, S, S);              // grout sits low
  let seed = 11; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  for (let ty = 0; ty < TILES_PER_TEX; ty++) for (let tx = 0; tx < TILES_PER_TEX; tx++) {
    const x = tx * T + G / 2, y = ty * T + G / 2, w = T - G, k = 0.94 + rnd() * 0.1;
    const c = [0x66, 0x41, 0x39].map((v) => Math.round(v * k));
    const lg = g.createLinearGradient(x, y, x + w, y + w);   // gentle glaze sheen across the tile
    lg.addColorStop(0, `rgb(${c.map((v) => v + 6)})`); lg.addColorStop(1, `rgb(${c.map((v) => v - 5)})`);
    g.fillStyle = lg; g.fillRect(x, y, w, w);
    for (let n = 0; n < 260; n++) {                          // glaze mottle
      g.fillStyle = `rgba(${rnd() > 0.5 ? "255,235,225" : "40,15,10"},${0.015 + rnd() * 0.025})`;
      g.beginPath(); g.arc(x + rnd() * w, y + rnd() * w, 6 + rnd() * 40, 0, 7); g.fill();
    }
    g.strokeStyle = "rgba(0,0,0,0.22)"; g.lineWidth = 2; g.strokeRect(x + 1, y + 1, w - 2, w - 2);       // soft bevel shadow
    g.strokeStyle = "rgba(255,230,220,0.07)"; g.lineWidth = 1; g.strokeRect(x + 3, y + 3, w - 6, w - 6);
    b.fillStyle = "#fff"; b.fillRect(x + 2, y + 2, w - 4, w - 4);   // tile face raised
    b.fillStyle = "#bbb"; b.fillRect(x, y, w, 2); b.fillRect(x, y, 2, w); b.fillRect(x, y + w - 2, w, 2); b.fillRect(x + w - 2, y, 2, w);
  }
  const mk = (c, srgb) => { const t = new THREE.CanvasTexture(c); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = renderer.capabilities.getMaxAnisotropy(); return t; };
  return [mk(col, true), mk(bump, false)];
}
const [tileMap, tileBump] = tileTextures();
const floor = new THREE.Mesh(new THREE.PlaneGeometry(600, 600), new THREE.MeshPhysicalMaterial({ map: tileMap, bumpMap: tileBump, bumpScale: 1.2, color: FLOOR_TINT, roughness: 0.42, clearcoat: 0.25, clearcoatRoughness: 0.25 }));   // glazed ceramic
floor.rotation.x = -Math.PI / 2;
floor.receiveShadow = true;
floor.position.y = -14.8; // desk height ≈ 74 cm
scene.add(floor);
Look.baked(floor.material, "floor", { box: true });


/* ───────────────────────── Sijo's desk (from the photo) ─────────────────────────
   Dark laminate desk: solid side panel on the left, open cubby shelf on the right,
   a desk mat on the bare top. Top surface at y = 0.   */
const TABLE = { x: 0.2, z: 1.6, w: 19, d: 10, t: 0.5 };
const DESK_H = 14.8;                                   // ≈ 74 cm
const X0 = TABLE.x - TABLE.w / 2, X1 = TABLE.x + TABLE.w / 2, Z0 = TABLE.z - TABLE.d / 2, Z1 = TABLE.z + TABLE.d / 2;
const wood = Look.woodTextures(false), woodUp = Look.woodTextures(true);   // grain along the top, and upright on the panels
const woodMat = (t) => mat(0x544a45, { map: t.map, bumpMap: t.map, bumpScale: 0.6, roughness: 0.85, roughnessMap: t.rough, clearcoat: 0.12, clearcoatRoughness: 0.45 });
const laminate = woodMat(woodUp), deskTopMat = Look.baked(woodMat(wood), "desk", { keep: 1, gain: 0.4, box: true });
const deskPart = (w, h, d, x, y, z, m = laminate) => { const p = rbox(w, h, d, 0.08, m, 3); p.position.set(x, y, z); scene.add(p); return p; };
const LEG_Y = -(DESK_H + TABLE.t) / 2, LEG_H = DESK_H - TABLE.t;
deskPart(TABLE.w, TABLE.t, TABLE.d, TABLE.x, -TABLE.t / 2, TABLE.z, deskTopMat);            // top
deskPart(0.6, LEG_H, TABLE.d - 0.3, X0 + 0.5, LEG_Y, TABLE.z - 0.1);             // left side panel
const CX0 = 2.9, CX1 = X1 - 0.2, CXM = (CX0 + CX1) / 2, CW = CX1 - CX0;          // right cubby unit
deskPart(0.5, LEG_H, TABLE.d - 0.3, CX1 - 0.25, LEG_Y, TABLE.z - 0.1);
deskPart(0.5, LEG_H, TABLE.d - 0.3, CX0 + 0.25, LEG_Y, TABLE.z - 0.1);
deskPart(CW - 1, 0.4, TABLE.d - 0.6, CXM, -5.2, TABLE.z - 0.2);                  // shelf
deskPart(CW - 1, 0.4, TABLE.d - 0.6, CXM, -DESK_H + 0.9, TABLE.z - 0.2);         // bottom
deskPart(CW, LEG_H, 0.2, CXM, LEG_Y, Z0 + 0.25);                                  // back of the cubby
deskPart(TABLE.w - 1.2, 1.8, 0.25, TABLE.x, -1.4, Z0 + 0.35);                    // back rail
// on the shelf: a keyboard and a small white charger, like in the photo
const shelfTop = -5.0;
const shelfKb = canvasTex(512, 160, (g, w, h) => {
  g.fillStyle = "#2a2a2c"; g.fillRect(0, 0, w, h);
  g.fillStyle = "#4a4a4e";
  for (let r = 0; r < 5; r++) for (let c = 0; c < 15; c++) g.fillRect(10 + c * 33, 10 + r * 29, 28, 24);
});
const kb2 = rbox(4.6, 0.3, 1.6, 0.08, mat(0x2a2a2c), 2);
kb2.position.set(CXM - 0.6, shelfTop + 0.15, TABLE.z + 1.4); kb2.rotation.y = 0.05;
const kb2Face = new THREE.Mesh(new THREE.PlaneGeometry(4.4, 1.4), new THREE.MeshStandardMaterial({ map: shelfKb.tex, roughness: 0.7 }));
kb2Face.rotation.x = -Math.PI / 2; kb2Face.position.y = 0.16; kb2.add(kb2Face);
const charger = rbox(0.8, 0.8, 0.8, 0.12, mat(0xf5f5f7, { roughness: 0.4 }), 3);
charger.position.set(CXM + 2.4, shelfTop + 0.4, TABLE.z + 1.8);
scene.add(kb2, charger);


// Desk mat — original storm/lightning artwork made for this site (assets/deskmat.webp, 3:1). The procedural blue-violet
// design below is only a placeholder while the photo loads.
const deskMatTex = canvasTex(2048, 680, (g, w, h) => {
  const lg = g.createLinearGradient(0, 0, w, h);
  lg.addColorStop(0, "#0d1030"); lg.addColorStop(0.45, "#2a1f6b"); lg.addColorStop(0.75, "#3657c9"); lg.addColorStop(1, "#7fb6ff");
  g.fillStyle = lg; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 6; i++) {   // soft light streaks
    g.strokeStyle = `rgba(190,210,255,${0.05 + i * 0.015})`; g.lineWidth = 2 + i * 1.5;
    g.beginPath(); g.moveTo(w * (0.3 + i * 0.08), h); g.bezierCurveTo(w * (0.45 + i * 0.07), h * 0.5, w * (0.55 + i * 0.06), h * 0.35, w, h * (0.1 + i * 0.05)); g.stroke();
  }
  for (let i = 0; i < 160; i++) { g.fillStyle = `rgba(255,255,255,${Math.random() * 0.35})`; g.beginPath(); g.arc(Math.random() * w, Math.random() * h, Math.random() * 1.8, 0, 7); g.fill(); }
  g.strokeStyle = "rgba(255,255,255,.35)"; g.lineWidth = 3; g.setLineDash([10, 8]);
  g.strokeRect(14, 14, w - 28, h - 28);
});
const MAT = { x: -3.1, z: 4.6, w: 11.4, d: 3.8 };
const deskMat = rbox(MAT.w, 0.06, MAT.d, 0.03, mat(0x0d1030, { roughness: 0.8 }), 2);
deskMat.position.set(MAT.x, 0.04, MAT.z);
const deskMatFace = new THREE.Mesh(new THREE.PlaneGeometry(MAT.w - 0.06, MAT.d - 0.06), new THREE.MeshStandardMaterial({ map: deskMatTex.tex, roughness: 0.85 }));
deskMatFace.rotation.x = -Math.PI / 2; deskMatFace.position.y = 0.031; deskMatFace.receiveShadow = true;
deskMat.add(deskMatFace);
scene.add(deskMat);
new THREE.TextureLoader().load(asset(TOUCH ? "assets/deskmat-phone.webp" : "assets/deskmat.webp"), (t) => {
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = renderer.capabilities.getMaxAnisotropy();   // stays crisp at the low, grazing camera angle
  deskMatFace.material.map = t; deskMatFace.material.needsUpdate = true;
  deskMatTex.tex.dispose();
});

/* ───────────────────────── Wall + poster ───────────────────────── */
const WALL_Z = TABLE.z - TABLE.d / 2 - 0.35;
const ROOM_HALF = 26.4;   // half the room's width (≈2.6 m wide: a snug bedroom, the side walls close to the desk)
const wall = new THREE.Mesh(new THREE.PlaneGeometry(400, 220), new THREE.MeshStandardMaterial({ color: WALL_PAINT, roughness: 0.94 }));   // Oat backing (hidden behind the painted panels)
wall.position.set(TABLE.x, 60, WALL_Z);   // reaches well above and below anything the camera can see
wall.receiveShadow = true;
scene.add(wall);
for (const side of [-1, 1]) {   // side walls (plain backing behind the panelling)
  const sideWall = new THREE.Mesh(new THREE.PlaneGeometry(400, 220), wall.material);
  sideWall.rotation.y = -side * Math.PI / 2;
  sideWall.position.set(TABLE.x + side * ROOM_HALF, 60, WALL_Z + 200);
  sideWall.receiveShadow = true;
  scene.add(sideWall);
}
// Painted walls: flat matte Oat (#CDBEA5), no texture. Skirting in Mulberry to match the floor tiles.
const FLOOR_Y = -14.8, DADO_Y = FLOOR_Y + 18, CEIL_Y = FLOOR_Y + 55;   // 2.75 m ceiling (DADO_Y = window-sill height)
const OAT = 0xcdbea5, MULBERRY = 0x664139;
// A real painted wall, not a flat colour: roller stipple (orange-peel emulsion) as relief, broad soft unevenness in
// the plaster and paint, faint roller laps, and ambient shadow where the walls meet the floor, ceiling and corners.
function paintTextures() {
  let seed = 23; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  const mk = (c, srgb, rep) => { const t = new THREE.CanvasTexture(c); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = renderer.capabilities.getMaxAnisotropy(); t.userData.unit = rep; return t; };
  // colour: broad, gentle tonal drift (≈ ±3%), covering 2.4 m before it repeats
  const CS = 512, col = document.createElement("canvas"); col.width = col.height = CS;
  const cg = col.getContext("2d"), cd = cg.createImageData(CS, CS);
  const n1 = tileNoise(CS, 3, rnd), n2 = tileNoise(CS, 7, rnd), n3 = tileNoise(CS, 17, rnd);
  for (let i = 0; i < CS * CS; i++) {
    const x = i % CS, v = (n1[i] - 0.5) * 0.07 + (n2[i] - 0.5) * 0.04 + (n3[i] - 0.5) * 0.016 + Math.sin((x / CS) * Math.PI * 2 * 9) * 0.004;   // + roller laps
    const k = 244 * (1 + v);
    cd.data[i * 4] = k + 1.5; cd.data[i * 4 + 1] = k; cd.data[i * 4 + 2] = k - 1.5 * (n2[i] - 0.5); cd.data[i * 4 + 3] = 255;
  }
  cg.putImageData(cd, 0, 0);
  for (let i = 0; i < 7; i++) {   // the faint marks a lived-in wall picks up (very soft, low on the wall)
    const x = rnd() * CS, y = CS * (0.62 + rnd() * 0.33), r = 30 + rnd() * 70, sg = cg.createRadialGradient(x, y, 0, x, y, r);
    sg.addColorStop(0, `rgba(90,70,50,${0.035 + rnd() * 0.035})`); sg.addColorStop(1, "rgba(90,70,50,0)"); cg.fillStyle = sg; cg.fillRect(x - r, y - r, r * 2, r * 2);
  }
  // relief: orange-peel stipple from the roller over a slightly wavy plaster, 80 cm per repeat
  const BS = 1024, bmp = document.createElement("canvas"); bmp.width = bmp.height = BS;
  const bg = bmp.getContext("2d"), bd = bg.createImageData(BS, BS);
  const w1 = tileNoise(BS, 5, rnd), w2 = tileNoise(BS, 64, rnd), w3 = tileNoise(BS, 160, rnd);
  for (let i = 0; i < BS * BS; i++) { const v = 128 + (w1[i] - 0.5) * 40 + (w2[i] - 0.5) * 70 + (w3[i] - 0.5) * 60; bd.data[i * 4] = bd.data[i * 4 + 1] = bd.data[i * 4 + 2] = v; bd.data[i * 4 + 3] = 255; }
  bg.putImageData(bd, 0, 0);
  for (let i = 0; i < 2600; i++) {   // the odd larger pit or ridge in the plaster, wrapped so the tile stays seamless
    const x = rnd() * BS, y = rnd() * BS, r = 1.5 + rnd() * 4, light = rnd() > 0.5;
    for (const [dx, dy] of [[0, 0], [-BS, 0], [BS, 0], [0, -BS], [0, BS]]) {
      const gr = bg.createRadialGradient(x + dx, y + dy, 0, x + dx, y + dy, r);
      gr.addColorStop(0, light ? "rgba(255,255,255,.35)" : "rgba(0,0,0,.35)"); gr.addColorStop(1, "rgba(128,128,128,0)");
      bg.fillStyle = gr; bg.beginPath(); bg.arc(x + dx, y + dy, r, 0, 7); bg.fill();
    }
  }
  return { map: mk(col, true, 48), bump: mk(bmp, false, 16) };
}
const PAINT = paintTextures();
const wallPaintFor = (len, area) => {   // each wall gets its own repeat so the paint scale is the same everywhere
  const map = PAINT.map.clone(), bump = PAINT.bump.clone(), H = CEIL_Y - FLOOR_Y;
  map.repeat.set(len / 48, H / 48); bump.repeat.set(len / 16, H / 16); map.needsUpdate = bump.needsUpdate = true;
  return Look.baked(new THREE.MeshStandardMaterial({ color: WALL_PAINT, map, bumpMap: bump, bumpScale: 0.9, roughness: 0.88 }), area);
};
// soft ambient shadow strips (a gradient from the junction outwards), laid just in front of the paint
const aoTex = (dir) => canvasTex(4, 256, (g, w, h) => { const lg = g.createLinearGradient(0, 0, 0, h); lg.addColorStop(0, "#fff"); lg.addColorStop(0.35, "#777"); lg.addColorStop(1, "#000"); g.fillStyle = lg; g.fillRect(0, 0, w, h); }).tex;
const AO_TEX = aoTex();
function aoStrip(w, h, strength) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: 0x2b1a12, alphaMap: AO_TEX, transparent: true, opacity: strength, depthWrite: false }));
  m.renderOrder = 1; return m;
}
{ // line the grout up with the back wall and centre a tile under the desk
  const r = 600 / (TILE * TILES_PER_TEX), frac = (v) => v - Math.floor(v);
  for (const t of [tileMap, tileBump]) { t.repeat.set(r, r); t.offset.set(frac(-((TABLE.x - TILE / 2 + 300) / 600) * r), frac(-((300 - WALL_Z) / 600) * r)); }
}
const TRIM = mat(0xc2b296, { roughness: 0.8 }), SKIRT = mat(MULBERRY, { roughness: 0.45, clearcoat: 0.3 });
const ceiling = new THREE.Mesh(new THREE.PlaneGeometry(400, 500), mat(0xe3d8c6, { roughness: 0.95 }));
Look.baked(ceiling.material, "ceil"); ceiling.rotation.x = Math.PI / 2; ceiling.position.set(TABLE.x, CEIL_Y, WALL_Z + 200); scene.add(ceiling);
const oldShade = [];   // painted corner shadows and floor patches: used only until the baked light has arrived
function trimWall(len, x, z, rotY, corners = [], area = "back") {   // local x runs along the wall, local +z points into the room; corners: ends (-1/+1) that meet another wall
  const grp = new THREE.Group(); grp.position.set(x, 0, z); grp.rotation.y = rotY;
  const panels = new THREE.Mesh(new THREE.PlaneGeometry(len, CEIL_Y - FLOOR_Y), wallPaintFor(len, area));
  panels.position.set(0, (FLOOR_Y + CEIL_Y) / 2, 0.02); panels.receiveShadow = true;
  const H = CEIL_Y - FLOOR_Y, skirtMat = Look.baked(SKIRT.clone(), area), trimMat = Look.baked(TRIM.clone(), area);
  const low = aoStrip(len, 11, 0.42); low.position.set(0, FLOOR_Y + 1.4 + 4.5, 0.04); low.rotation.z = Math.PI; grp.add(low); oldShade.push(low);   // above the skirting
  const high = aoStrip(len, 9, 0.38); high.position.set(0, CEIL_Y - 2.6 - 3.5, 0.04); grp.add(high); oldShade.push(high);                        // under the cornice
  for (const end of corners) {   // vertical shadow in each inside corner
    const c = aoStrip(H, 12, 0.34); c.rotation.z = end > 0 ? -Math.PI / 2 : Math.PI / 2; c.position.set(end * (len / 2 - 5), (FLOOR_Y + CEIL_Y) / 2, 0.045); grp.add(c); oldShade.push(c);
  }
  const skirt = rbox(len, 1.4, 0.35, 0.08, skirtMat, 2); skirt.position.set(0, FLOOR_Y + 0.7, 0.18);
  const crown = rbox(len, 2.2, 1.1, 0.25, trimMat, 2); crown.position.set(0, CEIL_Y - 1.1, 0.55);
  const crownLip = rbox(len, 0.5, 1.6, 0.1, trimMat, 1); crownLip.position.set(0, CEIL_Y - 2.4, 0.8);
  grp.add(panels, skirt, crown, crownLip);
  scene.add(grp);
  return grp;
}
trimWall(ROOM_HALF * 2 + 0.4, TABLE.x, WALL_Z, 0, [-1, 1]);
const leftWall = trimWall(400, TABLE.x - ROOM_HALF, WALL_Z + 200, Math.PI / 2, [1], "left");
const onLeft = (z) => (WALL_Z + 200) - z;     // world z → local x on the left wall
const rightWall = trimWall(400, TABLE.x + ROOM_HALF, WALL_Z + 200, -Math.PI / 2, [-1], "right");   // window, curtain and the corner things live here
const onRight = (z) => z - (WALL_Z + 200);   // world z → local x on the right wall

// Sijo's own typographic poster ("To create a solution for something…"), taped to the wall, no frame
const POSTER_PX = 2048;   // full resolution on phones too (half-size looked soft on high-density phone screens)
const poster = canvasTex(POSTER_PX, Math.round(POSTER_PX * 1754 / 1240), (g, w, h) => {
  g.scale(w / 1240, h / 1754); w = 1240; h = 1754;   // draw on the 1240-wide layout, rendered at up to 2× sharpness
  g.fillStyle = "#f6f4ef"; g.fillRect(0, 0, w, h);
  const red = "#c7262e";
  const big = (ch, x, y, size, rot = 0) => {
    g.save(); g.translate(x, y); g.rotate(rot);
    g.fillStyle = red; g.font = `800 ${size}px ${UI}`; g.textAlign = "center"; g.textBaseline = "middle";
    if ("letterSpacing" in g) g.letterSpacing = "0px";
    g.fillText(ch, 0, 0); g.restore();
  };
  // the red SOMETHING letters, scattered and rotated
  big("S", 250, 230, 470); big("T", 1010, 200, 470); big("O", 560, 560, 470);
  big("H", 1060, 820, 470); big("I", 760, 860, 470, -0.62); big("M", 270, 1000, 470, -Math.PI / 2);
  big("N", 680, 1350, 470); big("E", 230, 1560, 430, Math.PI / 2); big("G", 1060, 1630, 470, Math.PI);
  // black statement text, tight and heavy
  const line = (t, y, align = "left") => {
    g.fillStyle = "#0a0a0a"; g.font = `900 84px ${UI}`; g.textBaseline = "alphabetic";
    if ("letterSpacing" in g) g.letterSpacing = "-5px";
    g.textAlign = align; g.fillText(t, align === "left" ? 46 : w - 40, y);
  };
  line("TO CREATE A SOLUTION", 150); line("FOR SOMETHING", 252);
  line("SOMETHING THAT HAS", 560, "right"); line("EVEN BIGGER CAUSE", 662, "right"); line("THAN ME", 764, "right");
  line("SOMETHING THAT I AM", 1080); line("SUPPOSED TO MAKE", 1182);
  line("TO BEGIN AN ERA", 1500, "right");
  // small vertical credits
  const vert = (t, x, y, rot) => { g.save(); g.translate(x, y); g.rotate(rot); g.fillStyle = "#111"; g.font = `700 22px ${UI}`; if ("letterSpacing" in g) g.letterSpacing = "1px"; g.textAlign = "center"; g.fillText(t, 0, 0); g.restore(); };
  vert("SIJO JOSEPH", 40, 620, Math.PI / 2);
  vert("GIVE ME THE WISDOM THAT SITS BY YOUR THRONE", w - 32, 1180, Math.PI / 2);
  for (let i = 0; i < 9000; i++) { g.fillStyle = `rgba(0,0,0,${Math.random() * 0.03})`; g.fillRect(Math.random() * w, Math.random() * h, 1.5, 1.5); } // paper grain
});
const posterGroup = new THREE.Group();
const POSTER = { w: 11.88, h: 16.82 };   // A1: 594 × 841 mm (1 unit ≈ 5 cm)
const paperGeo = new THREE.PlaneGeometry(POSTER.w, POSTER.h, 12, 16);
{ const p = paperGeo.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i); p.setZ(i, 0.04 * Math.pow(Math.abs(x) / (POSTER.w / 2), 3) + 0.03 * Math.pow(Math.max(0, -y) / (POSTER.h / 2), 4)); } paperGeo.computeVertexNormals(); }
const paper = new THREE.Mesh(paperGeo, Look.baked(new THREE.MeshStandardMaterial({ map: poster.tex, roughness: 0.8 }), "back"));
paper.castShadow = paper.receiveShadow = true;
posterGroup.add(paper);
for (const [tx, ty] of [[-1, 1], [1, 1], [-1, -1], [1, -1]]) {   // bits of clear tape at the corners
  const tape = new THREE.Mesh(new THREE.PlaneGeometry(0.55, 0.22), new THREE.MeshStandardMaterial({ color: 0xffffff, transparent: true, opacity: 0.35, roughness: 0.3 }));
  tape.position.set(tx * (POSTER.w / 2 - 0.1), ty * (POSTER.h / 2 - 0.08), 0.06); tape.rotation.z = tx * ty * 0.6;
  posterGroup.add(tape);
}
posterGroup.position.set(-7.8, 13.1, WALL_Z + 0.03);   // bottom edge sits just above the MacBook screen line
scene.add(posterGroup);
// (the poster is decoration only — not clickable)

// Woven wire-cage pendant lamp (like the one in Sijo's room), warm bulb inside
const lamp = new THREE.Group();
const CAGE_H = 4.2;
const cageR = (t) => 0.7 + Math.sin(Math.min(1, t * 1.12) * Math.PI) * 0.95 - t * 0.25;   // urn-shaped profile
const strands = [];
for (let k = 0; k < 38; k++) {
  const a0 = (k / 38) * Math.PI * 2, turns = (Math.random() - 0.5) * 3.2, pts = [];
  for (let j = 0; j <= 26; j++) {
    const t = j / 26, a = a0 + turns * t + Math.sin(t * 8 + k) * 0.18, r = cageR(t) * (0.97 + Math.random() * 0.06);
    pts.push(new THREE.Vector3(Math.cos(a) * r, -t * CAGE_H, Math.sin(a) * r));
  }
  strands.push(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 52, 0.024, 4, false));
}
for (const t of [0, 1]) { const ring = new THREE.TorusGeometry(cageR(t), 0.035, 6, 48); ring.rotateX(Math.PI / 2); ring.translate(0, -t * CAGE_H, 0); strands.push(ring); }
const cage = new THREE.Mesh(mergeGeometries(strands), mat(0x2b2522, { metalness: 0.55, roughness: 0.45 }));
cage.castShadow = true;
const capTop = mesh(new THREE.CylinderGeometry(0.45, 0.75, 0.3, 24), mat(0x1c1a19, { roughness: 0.5 }));
capTop.position.y = 0.1;
const cord = mesh(new THREE.CylinderGeometry(0.035, 0.035, 30, 6), mat(0x1c1a19));
cord.position.y = 15;
const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.34, 20, 14), new THREE.MeshBasicMaterial({ color: 0xffd39a }));
bulb.position.y = -1.5;
const glowTex = canvasTex(128, 128, (g) => { const rg = g.createRadialGradient(64, 64, 0, 64, 64, 64); rg.addColorStop(0, "rgba(255,200,130,.9)"); rg.addColorStop(1, "rgba(255,170,90,0)"); g.fillStyle = rg; g.fillRect(0, 0, 128, 128); }).tex;
const glowSprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
glowSprite.scale.setScalar(3.4); glowSprite.position.y = -1.5;
const lampLight = new THREE.PointLight(0xffb468, 55, 34, 2);
lampLight.position.y = -1.5;
if (innerWidth > 760) { lampLight.castShadow = true; lampLight.shadow.mapSize.set(1024, 1024); lampLight.shadow.bias = -0.002; lampLight.shadow.radius = 4; }
const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: canvasTex(256, 256, (g) => { const rg = g.createRadialGradient(128, 128, 0, 128, 128, 128); for (let i = 0; i <= 10; i++) rg.addColorStop(i / 10, `rgba(255,184,110,${Math.pow(1 - i / 10, 2.6)})`); g.fillStyle = rg; g.fillRect(0, 0, 256, 256); }).tex, transparent: true, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending }));
halo.scale.setScalar(19); halo.position.y = -1.5; halo.renderOrder = 7;   // the warm air around the lamp
lamp.add(cage, capTop, cord, bulb, glowSprite, halo, lampLight);
lamp.position.set(0.4, 15.4, -0.8);   // cage centred at about half the poster's height
scene.add(lamp);



/* ───────────────────────── The laptop (MacBook Pro 14", M5, Space Black) ───────────────────────── */
// Built at 13" proportions, then scaled by LAP_SCALE to the real MacBook Pro 14" (M5): 31.26 × 22.12 cm
// (1 unit ≈ 5 cm). Everything else on the desk is sized against it.
const SILVER = mat(0xd6d8db, { metalness: 0.75, roughness: 0.32 });
const KEY_BLACK = mat(0x161618, { roughness: 0.55 });
const LAP_W = 6.0, LAP_D = 4.25, BASE_T = 0.2, LID_T = 0.11, LID_H = 4.15;

const LAP_SCALE = 31.26 / 30;   // → 6.25 × 4.43 units
const laptop = new THREE.Group();
laptop.position.set(-1.0, 0, -0.25);
laptop.rotation.y = -0.08;
laptop.scale.setScalar(LAP_SCALE);
scene.add(laptop);

// Base (bottom case) + rubber feet
const MIDNIGHT = mat(0x2e2d30, { metalness: 0.85, roughness: 0.8, roughnessMap: Look.smudges(17, 116, 16) }), MIDNIGHT_DARK = mat(0x252427, { metalness: 0.65, roughness: 0.42 });   // Space Black
const lapBase = rbox(LAP_W, BASE_T, LAP_D, 0.09, MIDNIGHT, 5);
lapBase.position.y = BASE_T / 2 + 0.04;
laptop.add(lapBase);
[[-2.6, -1.8], [2.6, -1.8], [-2.6, 1.8], [2.6, 1.8]].forEach(([x, z]) => {
  const f = mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.05, 16), DARK);
  f.position.set(x, 0.025, z);
  laptop.add(f);
});
const TOP = BASE_T + 0.04; // top surface of the deck

// Front thumb scoop
const scoop = rbox(1.3, 0.04, 0.14, 0.02, MIDNIGHT_DARK);
scoop.position.set(0, TOP - 0.03, LAP_D / 2 - 0.02);
laptop.add(scoop);

// Keyboard well
const well = rbox(5.2, 0.02, 2.05, 0.06, mat(0x2a2b2e, { roughness: 0.7 }));
well.position.set(0, TOP, -0.72);
laptop.add(well);

// Keys: function row (short) + 5 rows; touch-ID / power key at top-right
const lapKeys = new THREE.Group();
const fnKeyGeo = new RoundedBoxGeometry(0.34, 0.04, 0.18, 2, 0.015);
const keyGeoL = new RoundedBoxGeometry(0.34, 0.04, 0.33, 2, 0.02);
const fnKeys = new THREE.InstancedMesh(fnKeyGeo, KEY_BLACK, 13);
for (let c = 0; c < 13; c++) { dummy.position.set(-2.4 + c * 0.384, TOP + 0.03, -1.6); dummy.updateMatrix(); fnKeys.setMatrixAt(c, dummy.matrix); }
const mainSlots = [];
for (let r = 0; r < 5; r++) for (let c = 0; c < 13; c++) {
  if (r === 4 && c >= 4 && c <= 8) continue; // spacebar area
  mainSlots.push([c, r]);
}
const mainKeys = new THREE.InstancedMesh(keyGeoL, KEY_BLACK, mainSlots.length);
mainSlots.forEach(([c, r], i) => {
  dummy.position.set(-2.4 + c * 0.384 + (r % 2) * 0.06, TOP + 0.03, -1.27 + r * 0.37);
  dummy.updateMatrix(); mainKeys.setMatrixAt(i, dummy.matrix);
});
fnKeys.receiveShadow = mainKeys.receiveShadow = true;
const spacebar = rbox(1.86, 0.04, 0.33, 0.02, KEY_BLACK, 2);
spacebar.position.set(-2.4 + 6 * 0.384, TOP + 0.03, -1.27 + 4 * 0.37);
lapKeys.add(fnKeys, mainKeys, spacebar);
laptop.add(lapKeys);

// Power key with a glowing accent ring (the main "boot" interaction)
const powerKey = new THREE.Group();
const pkCap = rbox(0.34, 0.05, 0.18, 0.015, KEY_BLACK, 2);
const pkRing = mesh(new THREE.TorusGeometry(0.075, 0.016, 8, 24), mat(0xff6a2b, { emissive: 0xff4a10, emissiveIntensity: 0.6, roughness: 0.3 }));
pkRing.rotation.x = Math.PI / 2; pkRing.position.y = 0.03;
powerKey.add(pkCap, pkRing);
powerKey.position.set(-2.4 + 13 * 0.384, TOP + 0.03, -1.6);
laptop.add(powerKey);
interactive(powerKey, "⏻ Power on", () => boot("about"));
const btnCap = pkRing; // pulses in the render loop

// Speaker grilles either side of the keyboard
for (const side of [-1, 1]) {
  const holes = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.018, 0.018, 0.01, 6), DARK, 60);
  let n = 0;
  for (let r = 0; r < 30; r++) for (let c = 0; c < 2; c++) {
    dummy.position.set(side * (2.78 + c * 0.06), TOP + 0.002, -1.7 + r * 0.068);
    dummy.updateMatrix(); holes.setMatrixAt(n++, dummy.matrix);
  }
  laptop.add(holes);
}

// Trackpad (types a hello on screen)
const trackpad = rbox(2.9, 0.012, 1.75, 0.08, mat(0x343b48, { metalness: 0.45, roughness: 0.22 }));
trackpad.position.set(0, TOP + 0.002, 1.05);
laptop.add(trackpad);
interactive(trackpad, "Type hello", () => { Sound.click(); typeOnScreen(); });
interactive(lapKeys, "Type hello", () => { Sound.click(); typeOnScreen(); });

// Hinge
const hinge = mesh(new THREE.CylinderGeometry(0.1, 0.1, LAP_W - 1.4, 20), mat(0x3a3b3e, { metalness: 0.6, roughness: 0.4 }));
hinge.rotation.z = Math.PI / 2;
hinge.position.set(0, TOP + 0.04, -LAP_D / 2 + 0.06);
laptop.add(hinge);

// Lid — pivots at the hinge, opened ~105°
const lid = new THREE.Group();
lid.position.set(0, TOP + 0.04, -LAP_D / 2 + 0.06);
lid.rotation.x = -0.26;
laptop.add(lid);
const lidShell = rbox(LAP_W, LID_H, LID_T, 0.09, MIDNIGHT, 5);
lidShell.position.set(0, LID_H / 2, 0);
lid.add(lidShell);
// Glass bezel + display
const glassBezel = rbox(LAP_W - 0.1, LID_H - 0.1, 0.015, 0.07, mat(0x0b0b0c, { roughness: 0.15, metalness: 0.2 }), 2);
glassBezel.position.set(0, LID_H / 2, LID_T / 2 + 0.002);
lid.add(glassBezel);
// MacBook Air 13" display: 2560 × 1664 (≈1.538 : 1), thin even bezels, a slightly deeper chin, notch drawn on the screen
const SCREEN_W = 5.8, SCREEN_H = 3.77;
// one notch definition shared with the Mac desktop (styles.css .notch): fraction of display width / height
const NOTCH = { w: 0.074, h: 0.0395, r: 0.38 };   // r = bottom corner radius as a fraction of the notch height
const SCREEN_PX = 2;   // the laptop screen is laid out at 800×512 and rendered at 2× (1600×1024) so it stays sharp up close
const SCREEN_CW = 800, SCREEN_CH = Math.round(800 * SCREEN_H / SCREEN_W);   // canvas layout size, same aspect as the display
const screenCanvas = canvasTex(SCREEN_CW * SCREEN_PX, SCREEN_CH * SCREEN_PX, () => {});
const screen = new THREE.Mesh(new THREE.PlaneGeometry(SCREEN_W, SCREEN_H), new THREE.MeshBasicMaterial({ map: screenCanvas.tex, toneMapped: false }));
screen.position.set(0, LID_H - 0.1 - SCREEN_H / 2, LID_T / 2 + 0.012);   // 0.1 top bezel; the rest is the chin
lid.add(screen);
interactive(screen, "Open my portfolio", () => boot("about"));
// Camera notch
// (the camera notch is part of the screen image — drawn in drawScreen, identical to the Mac desktop's notch)

// Screen glow onto the desk
const glow = new THREE.PointLight(0xdcd6ff, 1.2, 9, 2);   // the screen lights the desk (much more noticeable at night)
glow.position.set(0, 2.2, 1.8);
scene.add(glow);

const screenLogo = new Image(); screenLogo.src = asset("assets/brand/sj-mark-white.svg");   // drawn in the laptop screen's menu bar
// Back of the lid: sj logo + a few original stickers (visible when you orbit around)
function lidSticker(draw, size, x, y, rotZ = 0, glossy = false) {
  const ct = canvasTex(256, 256, draw), { tex } = ct;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(size, size), new THREE.MeshStandardMaterial({ map: tex, transparent: true, roughness: glossy ? 0.15 : 0.45, metalness: glossy ? 0.6 : 0, polygonOffset: true, polygonOffsetFactor: -2 }));
  m.position.set(x, y, -LID_T / 2 - 0.003);
  m.rotation.set(0, Math.PI, rotZ);
  lid.add(m);
  return ct;
}
// the sj logo (assets/brand/sj-mark-white.svg), etched in the lid's light grey like an engraved logo
const lidLogo = lidSticker(() => {}, 1.15, 0, LID_H / 2, 0, true);
new THREE.ImageLoader().load(asset("assets/brand/sj-mark-white.svg"), (img) => {
  const { g, tex } = lidLogo, k = 196 / Math.max(img.width, img.height), w = img.width * k, h = img.height * k;
  g.clearRect(0, 0, 256, 256); g.drawImage(img, (256 - w) / 2, (256 - h) / 2, w, h);
  g.globalCompositeOperation = "source-in"; g.fillStyle = "#9da1a7"; g.fillRect(0, 0, 256, 256); g.globalCompositeOperation = "source-over";
  tex.needsUpdate = true;
});
lidSticker((g) => {
  const px = ["01100110", "11111111", "11111111", "11111111", "01111110", "00111100", "00011000"];
  g.fillStyle = "#fff"; g.fillRect(14, 30, 228, 196);
  px.forEach((row, y) => [...row].forEach((c, x) => { if (c === "1") { g.fillStyle = "#ff4d6d"; g.fillRect(32 + x * 24, 46 + y * 24, 24, 24); } }));
}, 0.7, -1.9, 3.0, 0.15);
lidSticker((g) => {
  g.translate(128, 128); g.fillStyle = "#5b7cfa"; g.beginPath();
  for (let i = 0; i < 16; i++) { const r = i % 2 ? 60 : 118, a = (i / 16) * Math.PI * 2; g.lineTo(Math.cos(a) * r, Math.sin(a) * r); }
  g.fill(); g.fillStyle = "#fff"; g.font = `800 48px ${UI}`; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText("3D", 0, 4);
}, 0.75, 1.9, 1.1, 0.3);

// Sticky note on the palm rest
const note = canvasTex(256, 256, (g) => {
  g.fillStyle = "#ffe066"; g.fillRect(10, 10, 236, 236);
  g.fillStyle = "#00000014"; g.fillRect(10, 10, 236, 30);
  g.fillStyle = "#3b3b3b"; g.font = '600 40px "Caveat"';
  ["make it", "simple,", "then make", "it fun ✶"].forEach((t, i) => g.fillText(t, 26, 82 + i * 46));
});
// sits in the free palm rest right of the trackpad (trackpad edge x 1.45, deck edge x 3.0 / z 2.125), clear of both edges
const noteMesh = new THREE.Mesh(new THREE.PlaneGeometry(1.15, 1.15), new THREE.MeshStandardMaterial({ map: note.tex, roughness: 0.8, polygonOffset: true, polygonOffsetFactor: -1 }));
noteMesh.rotation.set(-Math.PI / 2, 0, -0.05);
noteMesh.position.set(2.24, TOP + 0.004, 1.16);
noteMesh.receiveShadow = true;
laptop.add(noteMesh);

/* ───────────────────────── Desk objects (original set) ───────────────────────── */
// 1. Ginger cat (the downloaded model, loaded below) — petting makes it purr and float hearts
const heartTex = canvasTex(128, 128, (g) => { g.fillStyle = "#ff5c8a"; g.font = "100px serif"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText("♥", 64, 70); }).tex;
const hearts = [];
let cat = null, catPetUntil = 0;
function petCat() {
  catPetUntil = performance.now() + 2600;
  shea?.pet(2.6); shea?.meow();
  Sound.purr();
  for (let i = 0; i < 5; i++) {
    const h = new THREE.Sprite(new THREE.SpriteMaterial({ map: heartTex, transparent: true, depthWrite: false }));
    h.scale.setScalar(0.45);
    h.position.copy(cat.position).add(new THREE.Vector3((Math.random() - 0.5) * 1.6, CAT_HEIGHT + 0.4, (Math.random() - 0.5) * 0.6));
    h.userData = { life: 0, delay: i * 0.12, vx: (Math.random() - 0.5) * 0.01 };
    scene.add(h); hearts.push(h);
  }
}

// 2b. Project files — real A4 document folders (31 × 24 cm) in a loose stack at the front-right of the desk.
// Each has a coloured index tab sticking out of the front edge at a different place, with the project's name on it,
// so every project can be read and clicked; the top folder also carries a cover label.
const FOLDER = { w: 6.2, d: 4.7, t: 0.06 };
const folderColors = [0x9fb3a0, 0xd8c3a0, 0x8e9db3, 0xc9a28c, 0xb7b0c9];   // sage, kraft, slate, clay, lilac card
const tabColors = ["#ffb21a", "#5ac8fa", "#ff6b5a", "#a3d977", "#c9a7ff"];
const projectFiles = new THREE.Group();
const NF = S.projects.length;
S.projects.forEach((p, i) => {
  const f = new THREE.Group(), c = folderColors[i % folderColors.length], card = mat(c, { roughness: 0.82 });
  const back = rbox(FOLDER.w, 0.035, FOLDER.d, 0.06, card, 2);
  const papers = rbox(FOLDER.w - 0.25, 0.05, FOLDER.d - 0.3, 0.02, mat(0xf7f3ea, { roughness: 0.95 }), 1);
  papers.position.set(0.12, 0.045, -0.05); papers.rotation.y = 0.02;
  const front = rbox(FOLDER.w, 0.035, FOLDER.d - 0.15, 0.06, card, 2);
  front.position.set(0, 0.09, 0.07);
  // index tab on the front edge
  const TAB_W = Math.min(1.9, (FOLDER.w - 0.5) / NF - 0.06);   // tabs share the edge without overlapping (4 projects since v88)
  const tabX = -FOLDER.w / 2 + 0.25 + TAB_W / 2 + i * ((FOLDER.w - 0.5 - TAB_W) / Math.max(1, NF - 1));
  const tabTex = canvasTex(512, 160, (g, w, h) => {
    g.fillStyle = tabColors[i % tabColors.length]; g.beginPath(); g.roundRect(0, 0, w, h, 26); g.fill();
    g.fillStyle = "#1b1a17"; g.font = `700 64px ${UI}`; g.textBaseline = "middle"; g.textAlign = "center";
    const t = p.title.length > 14 ? p.title.slice(0, 13) + "…" : p.title;
    let fs = 64; g.font = `700 ${fs}px ${UI}`; while (g.measureText(t).width > w - 40 && fs > 30) { fs -= 2; g.font = `700 ${fs}px ${UI}`; }
    g.fillText(t, w / 2, h / 2 + 4);
  });
  const tab = new THREE.Mesh(new THREE.PlaneGeometry(TAB_W, TAB_W * 160 / 512), new THREE.MeshStandardMaterial({ map: tabTex.tex, roughness: 0.7 }));
  tab.rotation.x = -Math.PI / 2; tab.position.set(tabX, 0.11, FOLDER.d / 2 + 0.22);
  // cover label (shows on the top folder)
  const label = canvasTex(1024, 512, (g, w, h) => {
    g.fillStyle = "#fbf8f2"; g.fillRect(40, 60, 760, 330);
    g.fillStyle = "#1b1a17"; g.font = `800 104px ${UI}`; g.textBaseline = "top"; g.fillText("My Projects", 80, 110);
    g.font = `500 44px ${UI}`; g.fillStyle = "#6b665d"; g.fillText(S.projects.map((x) => x.title).join(" · ").slice(0, 34), 80, 250);
  });
  const lab = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 1.7), new THREE.MeshStandardMaterial({ map: label.tex, transparent: true, roughness: 0.9 }));
  lab.rotation.x = -Math.PI / 2; lab.position.set(-0.9, 0.111, -0.4);
  f.add(back, papers, front, tab, lab);
  f.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
  const layer = NF - 1 - i;   // first project on top
  f.position.set(4.6 + Math.sin(i * 2.1) * 0.25, layer * 0.13, 4.55 - layer * 0.05);
  f.rotation.y = -0.1 + Math.sin(i * 1.7) * 0.06;
  projectFiles.add(f);
  interactive(f, `My Projects · ${p.title}`, () => { Sound.click(); boot(p.case ? "case:" + p.case.slug : "work"); }, 0.12);
  if (p.case) f.userData.caseSlug = p.case.slug;   // hovering it starts downloading that case study
});
projectFiles.scale.setScalar(0.576);   // ≈18 × 13.5 cm "My Projects" folders
projectFiles.position.set(2.2, 0.02, 2.0);
scene.add(projectFiles);

// 2c. Smartphone face-up on the desk — real iPhone 15 size: 147.6 × 71.6 × 7.8 mm ≈ 2.95 × 1.43 × 0.16 units
const PH = { w: 1.43, l: 2.95, t: 0.16 };
const phone = new THREE.Group();
const phoneBody = rbox(PH.w, PH.t, PH.l, 0.2, SILVER, 6);
phoneBody.position.y = PH.t / 2;
const phoneGlass = rbox(PH.w - 0.05, 0.012, PH.l - 0.05, 0.19, mat(0x0b0b0c, { roughness: 0.08, clearcoat: 1 }), 4);
phoneGlass.position.y = PH.t + 0.002;
// The lock screen keeps Sijo's own clock: Bangalore time (IST), a line for what he is probably doing at that hour,
// and what the soundbar is playing. Redrawn every 20 s and whenever the music changes.
const IST = (o) => new Intl.DateTimeFormat("en-IN", { timeZone: "Asia/Kolkata", ...o }).format(new Date());
const HOUR_LINES = [[0, "Past midnight here. Probably still pushing pixels."], [5, "Early in Bangalore. Chai first, then design."],
  [8, "Morning here. Deep-work hours."], [12, "Lunch, then back at the desk."], [15, "Afternoon. Sketching, testing, fixing."],
  [18, "Evening. Might be out on a ride."], [21, "Night in Bangalore. The good ideas show up now."]];
function drawPhone(g, w, h) {
  g.setTransform(1, 0, 0, 1, 0, 0); g.scale(2, 2); w = 256; h = 540;   // laid out at 256×540, rendered at 2× for sharpness
  const lg = g.createLinearGradient(0, 0, w, h);
  lg.addColorStop(0, "#5e5ce6"); lg.addColorStop(0.55, "#bf5af2"); lg.addColorStop(1, "#ff9f0a");
  g.fillStyle = lg; g.fillRect(0, 0, w, h);
  g.fillStyle = "#fff"; g.textAlign = "center";
  g.font = `600 20px ${UI}`; g.fillText(IST({ weekday: "long", day: "numeric", month: "long" }), w / 2, 86);
  g.font = `700 88px ${UI}`; g.fillText(IST({ hour: "numeric", minute: "2-digit", hour12: true }).replace(/\s?[ap]\.?m\.?/i, ""), w / 2, 180);
  g.font = `600 13px ${UI}`; g.fillStyle = "rgba(255,255,255,.8)"; g.fillText("BANGALORE · IST", w / 2, 206);
  const hr = +IST({ hour: "numeric", hourCycle: "h23" });
  const line = HOUR_LINES.filter(([hh]) => hr >= hh).pop()[1];
  const card = (y, hh, title, body) => {
    g.fillStyle = "rgba(255,255,255,.26)"; g.beginPath(); g.roundRect(18, y, w - 36, hh, 18); g.fill();
    g.fillStyle = "#fff"; g.textAlign = "left"; g.font = `600 16px ${UI}`; g.fillText(title, 34, y + 26);
    g.font = `400 15px ${UI}`; wrapText(g, body, 34, y + 48, w - 68, 19);
  };
  card(236, 92, "Sijo, right now", line);
  card(340, 74, "Now playing", window.Music && window.Music.playing ? `♪ ${window.Music.mood}` : "Music off · tap the soundbar");
  card(426, 66, "New message", "Let's work together →");
  g.fillStyle = "#000"; g.beginPath(); g.roundRect(w / 2 - 42, 14, 84, 24, 12); g.fill();
}
const phoneScreenTex = canvasTex(512, 1080, drawPhone);
function redrawPhone() { drawPhone(phoneScreenTex.g, 512, 1080); phoneScreenTex.tex.needsUpdate = true; }
setInterval(redrawPhone, 20000);
const phoneScreen = new THREE.Mesh(new THREE.PlaneGeometry(PH.w - 0.1, PH.l - 0.1), new THREE.MeshBasicMaterial({ map: phoneScreenTex.tex, toneMapped: false }));
phoneScreen.rotation.x = -Math.PI / 2; phoneScreen.position.y = PH.t + 0.01;
phone.add(phoneBody, phoneGlass, phoneScreen);
phone.position.set(-4.3, 0.06, 4.5);
phone.rotation.y = -0.5;
scene.add(phone);
interactive(phone, "New message · say hello", () => { Sound.click(); boot("contact"); }, 0.1);

// 2d. Things from Sijo's real desk: plant in a mango-yellow pot, green water bottle
const plant = new THREE.Group();
const pot2 = mesh(new THREE.CylinderGeometry(0.95, 0.75, 2.0, 32), mat(0xffb21a, { roughness: 0.45, clearcoat: 0.4 }));   // mango yellow, ≈11 cm
pot2.position.y = 1.0;
const soil2 = mesh(new THREE.CylinderGeometry(0.89, 0.89, 0.05, 24), mat(0x3b2a20, { roughness: 1 }));
soil2.position.y = 1.9;
plant.add(pot2, soil2);
const leafGeo = (() => {   // pointed oval leaf with a curved midrib and a slight V fold, ≈1 unit long
  const sh = new THREE.Shape(); sh.moveTo(0, 0); sh.bezierCurveTo(0.34, 0.12, 0.36, 0.72, 0, 1); sh.bezierCurveTo(-0.36, 0.72, -0.34, 0.12, 0, 0);
  const g = new THREE.ShapeGeometry(sh, 14), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i); p.setXYZ(i, x, y, Math.abs(x) * 0.28 - 0.18 * y * y); }
  g.computeVertexNormals(); return g;
})();
const leafMat = new THREE.MeshPhysicalMaterial({ color: 0x2f6b34, roughness: 0.35, clearcoat: 0.6, clearcoatRoughness: 0.3, side: THREE.DoubleSide }), stemMat = mat(0x5b6b3a, { roughness: 0.7 });
const leafNew = new THREE.MeshPhysicalMaterial({ color: 0x5a9a48, roughness: 0.4, clearcoat: 0.4, side: THREE.DoubleSide });
for (let k = 0; k < 3; k++) {   // three stems, leaves alternating up each stem, newest (lighter, smaller) at the top
  const stemH = 2.6 + k * 0.7, lean = 0.12 + k * 0.05, a0 = [0.5, 1.6, 2.7][k];   // all lean towards the room
  const stem = mesh(new THREE.CylinderGeometry(0.045, 0.06, stemH, 6), stemMat);
  stem.position.set(Math.cos(a0) * 0.25, 1.9 + stemH / 2, Math.sin(a0) * 0.25); stem.rotation.set(Math.sin(a0) * lean, 0, -Math.cos(a0) * lean);
  plant.add(stem);
  const n = 4 + k;
  for (let i = 0; i < n; i++) {
    const t = (i + 1) / (n + 0.5), a = Math.PI / 2 - a0 + Math.PI + (i % 2 ? 0.9 : -0.9) + Math.sin(i * 2.3) * 0.35, top = i === n - 1;
    const leaf = mesh(leafGeo, top ? leafNew : leafMat);
    const sc = (top ? 0.8 : 1.15 + 0.35 * Math.sin(i * 1.7)) * (1.1 - t * 0.25);
    leaf.scale.set(sc * 1.25, sc * 1.6, sc);
    leaf.position.set(Math.cos(a0) * (0.25 + lean * stemH * t) , 1.9 + stemH * t, Math.sin(a0) * (0.25 + lean * stemH * t));
    leaf.rotation.set(-(top ? 0.35 : 0.9 + 0.25 * Math.sin(i)), a, 0, "YXZ");
    plant.add(leaf);
  }
}
plant.position.set(-4.95, 0, -1.95); plant.scale.setScalar(0.9);
scene.add(plant);
interactive(plant, "My desk plant 🌱", () => { Sound.click(); wiggle(plant); });

const bottle = new THREE.Group();
// plain transparency instead of `transmission`: transmission re-renders the whole scene every frame, which made laptops crawl
const bottleMat = new THREE.MeshPhysicalMaterial({ color: 0x3e9a62, roughness: 0.15, clearcoat: 1, clearcoatRoughness: 0.1, transparent: true, opacity: 0.72, depthWrite: false });
const bBody = mesh(new THREE.CylinderGeometry(0.52, 0.52, 4.0, 32), bottleMat);   // ≈10.4 cm × 26 cm with the cap (1 L)
bBody.position.y = 2.0;
for (let i = 0; i < 8; i++) { const ring = mesh(new THREE.TorusGeometry(0.53, 0.028, 6, 32), bottleMat); ring.rotation.x = Math.PI / 2; ring.position.y = 0.35 + i * 0.2; bottle.add(ring); }
const bShoulder = mesh(new THREE.CylinderGeometry(0.34, 0.52, 0.45, 32), bottleMat);
bShoulder.position.y = 4.2;
const bCap = mesh(new THREE.CylinderGeometry(0.36, 0.36, 0.55, 24), mat(0x2f7a4c, { roughness: 0.4 }));
bCap.position.y = 4.67;
const bLoop = mesh(new THREE.TorusGeometry(0.2, 0.05, 6, 16), mat(0x2f7a4c, { roughness: 0.4 })); bLoop.position.set(0, 5.0, 0); bottle.add(bLoop);
bottle.add(bBody, bShoulder, bCap);
bottle.position.set(-8.4, 0, 5.2);   // front-left corner (where the pencil stand was)
scene.add(bottle);



// 4. Hobby book — a sketchbook with an elastic band, a pencil, and a book underneath
const books = new THREE.Group();
const under = rbox(1.9, 0.3, 1.4, 0.04, mat(0x3a3a3c, { roughness: 0.7 }));
under.position.y = 0.15; under.rotation.y = 0.06;
const underPages = rbox(1.82, 0.24, 1.3, 0.02, mat(0xfaf7f0, { roughness: 0.9 }));
underPages.position.set(0.05, 0.15, 0); underPages.rotation.y = 0.06;
const hobbyCover = canvasTex(512, 384, (g, w, h) => {   // v153: the sketchbook is the AI Lab (it opens that section)
  g.fillStyle = "#ece5d6"; g.fillRect(0, 0, w, h);
  // the AI Lab app icon: a coral squircle with a white flask, and two sparkles beside it
  const bx = 40, by = 34, bs = 150, gr = g.createLinearGradient(0, by, 0, by + bs); gr.addColorStop(0, "#ff8a5c"); gr.addColorStop(1, "#ff3d7f");
  g.fillStyle = gr; rr(g, bx, by, bs, bs, 38); g.fill();
  g.save(); g.translate(bx + bs / 2, by + bs / 2); g.scale(5.2, 5.2); g.translate(-12, -12);
  g.fillStyle = "#fff"; g.fill(new Path2D("M9.6 3.2h4.8v1.5h-.9v4.2l4.8 8.3c.9 1.6-.2 3.6-2 3.6H7.7c-1.8 0-2.9-2-2-3.6l4.8-8.3V4.7h-.9z"));
  g.fillStyle = "rgba(255,61,127,.55)"; g.beginPath(); g.arc(10.4, 17.7, 1.05, 0, 7); g.fill(); g.beginPath(); g.arc(13.7, 16.9, 0.75, 0, 7); g.fill();
  g.restore();
  const spark = (x, y, r) => { g.beginPath(); g.moveTo(x, y - r); g.quadraticCurveTo(x, y, x + r, y); g.quadraticCurveTo(x, y, x, y + r); g.quadraticCurveTo(x, y, x - r, y); g.quadraticCurveTo(x, y, x, y - r); g.fill(); };
  g.fillStyle = "#ff5a6e"; spark(236, 70, 26); g.fillStyle = "#f2a33a"; spark(282, 128, 14);
  g.fillStyle = "#1d1d1f"; g.font = `800 76px ${UI}`; g.fillText("AI Lab", 40, h * 0.8);
  g.fillStyle = "#5d5a55"; g.font = `500 25px ${UI}`; g.fillText("VR worlds · AR keepsake · a game", 40, h * 0.93);
});
const hobby = new THREE.Group();
const hobbyBoard = rbox(1.75, 0.08, 1.3, 0.03, new THREE.MeshStandardMaterial({ color: 0xe9e2d2, roughness: 0.85 }));
const hobbyPages = rbox(1.68, 0.14, 1.24, 0.02, mat(0xfbf8f2, { roughness: 0.95 }));
hobbyPages.position.y = -0.1;
const hobbyFace = new THREE.Mesh(new THREE.PlaneGeometry(1.7, 1.25), new THREE.MeshStandardMaterial({ map: hobbyCover.tex, roughness: 0.85 }));
hobbyFace.rotation.x = -Math.PI / 2; hobbyFace.position.y = 0.045;
const elastic = rbox(0.06, 0.26, 1.34, 0.02, mat(0x1d1d1f, { roughness: 0.6 }));
elastic.position.set(0.68, -0.06, 0);
const sketchPencil = new THREE.Group();
const sp1 = mesh(new THREE.CylinderGeometry(0.04, 0.04, 1.2, 6), mat(0xffd60a));
const sp2 = mesh(new THREE.ConeGeometry(0.04, 0.13, 6), mat(0xf1d3a8));
sp2.position.y = 0.66;
sketchPencil.add(sp1, sp2);
sketchPencil.rotation.set(0, 0, Math.PI / 2); sketchPencil.rotation.y = 0.06;
sketchPencil.position.set(0.55, 0.1, -0.5);   // v153: along the top edge, so the AI Lab title stays readable
hobby.add(hobbyBoard, hobbyPages, hobbyFace, elastic, sketchPencil);
hobby.position.y = 0.48; hobby.rotation.y = -0.12;
books.add(under, underPages, hobby);
books.scale.setScalar(1.3);
books.position.set(-6.9, 0.01, 2.1);
books.rotation.y = 0.25;
scene.add(books);
interactive(books, "AI Lab: VR, AR and a game", () => { Sound.click(); boot("ai"); }, 0.1);   // v153: opens the AI Lab


// 6. Soundbar behind Shea (Sijo's black bar speaker, ≈40 × 7 × 7 cm): mesh front, four buttons on top, curved feet.
//    Click it to turn the music on or off.
const speaker = new THREE.Group();
const spkBlack = mat(0x1a1a1b, { roughness: 0.55 });
const spkBody = rbox(6.8, 1.25, 1.35, 0.32, spkBlack, 4); spkBody.position.y = 0.95; speaker.add(spkBody);
const grilleTex = canvasTex(1024, 160, (g, w, h) => {
  g.fillStyle = "#151516"; g.fillRect(0, 0, w, h);
  for (let y = 4; y < h; y += 7) for (let x = (y / 7) % 2 ? 4 : 7.5; x < w; x += 7) { g.fillStyle = "#050505"; g.beginPath(); g.arc(x, y, 2.1, 0, 7); g.fill(); }
  g.fillStyle = "rgba(255,255,255,.05)"; g.fillRect(0, 0, w, 18);
});
const grille = new THREE.Mesh(new THREE.PlaneGeometry(6.4, 1.0), new THREE.MeshStandardMaterial({ map: grilleTex.tex, roughness: 0.75 }));
grille.position.set(0, 0.95, 0.68); speaker.add(grille);
const badge = rbox(0.5, 0.12, 0.01, 0.02, mat(0x9a9a9e, { metalness: 0.8, roughness: 0.3 }), 1); badge.position.set(0, 0.97, 0.69); speaker.add(badge);   // (a plain badge, no brand)
for (let k = 0; k < 4; k++) { const b = mesh(new THREE.CylinderGeometry(0.13, 0.13, 0.04, 16), mat(0x2a2a2c, { roughness: 0.4 })); b.position.set(-0.6 + k * 0.4, 1.58, 0); speaker.add(b); }
for (const sx of [-1, 1]) { const foot = rbox(1.3, 0.32, 1.1, 0.15, spkBlack, 2); foot.position.set(sx * 2.6, 0.16, 0); speaker.add(foot); }
speaker.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
speaker.position.set(6.15, 0, -2.75); speaker.rotation.y = 0;
scene.add(speaker);
// a small status light on the soundbar takes the colour of the mood
const MOOD_LED = { "Desk lo-fi": 0xffb468, "Night-drive phonk": 0xb06cff, "Kerala evening": 0xffc94a, "Monsoon chai": 0x5fd3c4 };
const spkLed = mesh(new THREE.CircleGeometry(0.07, 16), new THREE.MeshBasicMaterial({ color: 0xffb468, toneMapped: false }));
spkLed.position.set(2.7, 0.97, 0.69); speaker.add(spkLed);
function syncMusicUI() {
  const on = window.Music && window.Music.playing;
  spkLed.material.color.setHex(on ? MOOD_LED[window.Music.mood] || 0xffb468 : 0x2a2a2c);
  redrawPhone();
}
window.Music && window.Music.onChange && window.Music.onChange(syncMusicUI);
// Click the soundbar: music on (if it was off), otherwise the next mood. The mute button (top right) still silences everything.
interactive(speaker, "Change the music ♪", () => {
  if (Sound.muted) { Sound.setMuted(false); toastNP(window.Music.mood); return; }
  if (!window.Music.playing) { Sound.setMuted(false); }
  const m = window.Music.next(); setTimeout(() => Sound.click(), 40); toastNP(m);
});
let npTimer = 0;
function toastNP(name) {
  const el = $("#nowPlaying"); if (!el) return;
  el.querySelector("b").textContent = name; el.classList.add("on");
  clearTimeout(npTimer); npTimer = setTimeout(() => el.classList.remove("on"), 2600);
}

// 7. Astronaut galaxy projector by the water bottle (≈26 cm tall on its moon-rock base). At night it throws a
//    nebula and stars onto the ceiling and the back wall; click it to switch the projection on or off.
const astro = new THREE.Group();
const suit = mat(0xf2efe6, { roughness: 0.42, clearcoat: 0.3 }), suitShade = mat(0xe3ddd0, { roughness: 0.5 }), patch = mat(0xd9814a, { roughness: 0.5 });
const moonGeo = new THREE.CylinderGeometry(1.15, 1.3, 0.55, 28, 2);
{ const p = moonGeo.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), a = Math.atan2(z, x); const k = 1 + 0.07 * Math.sin(a * 5) + 0.04 * Math.sin(a * 11); p.setX(i, x * k); p.setZ(i, z * k); } moonGeo.computeVertexNormals(); }
const moon = mesh(moonGeo, mat(0x8f8f8c, { roughness: 0.95 })); moon.position.y = 0.27; astro.add(moon);
for (let k = 0; k < 6; k++) { const cr = mesh(new THREE.TorusGeometry(0.12 + (k % 3) * 0.05, 0.03, 6, 14), mat(0x7a7a77, { roughness: 1 })); cr.rotation.x = Math.PI / 2; cr.position.set(Math.cos(k * 1.9) * 0.75, 0.56, Math.sin(k * 1.9) * 0.6); astro.add(cr); }
for (const sx of [-1, 1]) {
  const leg = rbox(0.42, 1.1, 0.48, 0.18, suit, 3); leg.position.set(sx * 0.26, 1.15, 0); astro.add(leg);
  const boot = rbox(0.48, 0.32, 0.62, 0.14, suit, 3); boot.position.set(sx * 0.27, 0.72, 0.06); astro.add(boot);
  const knee = rbox(0.3, 0.22, 0.05, 0.05, patch, 2); knee.position.set(sx * 0.26, 1.2, 0.25); astro.add(knee);
  const arm = rbox(0.34, 1.0, 0.38, 0.16, suit, 3); arm.position.set(sx * 0.72, 2.15, 0.02); arm.rotation.z = sx * 0.12; astro.add(arm);
  const glove = mesh(new THREE.SphereGeometry(0.2, 14, 10), suit); glove.position.set(sx * 0.8, 1.6, 0.04); astro.add(glove);
  const sh = rbox(0.18, 0.22, 0.05, 0.04, patch, 2); sh.position.set(sx * 0.78, 2.45, 0.2); astro.add(sh);
}
const torso = rbox(1.15, 1.25, 0.8, 0.3, suit, 4); torso.position.y = 2.25; astro.add(torso);
const chest = rbox(0.6, 0.45, 0.06, 0.06, suitShade, 2); chest.position.set(0, 2.35, 0.42); astro.add(chest);
const pack = rbox(0.95, 1.0, 0.45, 0.12, suit, 3); pack.position.set(0, 2.3, -0.58); astro.add(pack);
const astroHead = new THREE.Group(); astroHead.position.set(0, 2.85, 0); astro.add(astroHead);   // pivot at the neck
const helmet = mesh(new THREE.SphereGeometry(1.08, 40, 28), suit); helmet.position.y = 0.9; helmet.scale.set(1, 0.95, 0.98); astroHead.add(helmet);
const visor = mesh(new THREE.SphereGeometry(1, 40, 28), new THREE.MeshPhysicalMaterial({ color: 0x08080b, roughness: 0.05, clearcoat: 1, clearcoatRoughness: 0.05, metalness: 0.25 }));
visor.scale.set(0.8, 0.68, 0.5); visor.position.set(0, 0.88, 0.62); astroHead.add(visor);   // a full oval face-plate, bulging out of the helmet
const rimV = mesh(new THREE.TorusGeometry(1, 0.05, 8, 48), suitShade); rimV.scale.set(0.8, 0.68, 1); rimV.position.set(0, 0.88, 0.66); astroHead.add(rimV);
const lens = mesh(new THREE.CircleGeometry(0.17, 24), new THREE.MeshBasicMaterial({ color: 0x9ec9ff })); lens.position.set(0.1, 0.84, 1.13); astroHead.add(lens);
for (const sx of [-1, 1]) { const ear = rbox(0.45, 0.62, 0.62, 0.1, suit, 2); ear.position.set(sx * 1.05, 1.3, -0.05); ear.rotation.z = sx * 0.25; astroHead.add(ear);
  const vent = rbox(0.05, 0.3, 0.35, 0.02, suitShade, 1); vent.position.set(sx * 1.29, 1.25, -0.05); astroHead.add(vent); }
const cablePts = [new THREE.Vector3(0, 2.4, -0.82), new THREE.Vector3(0.1, 1.6, -1.3), new THREE.Vector3(0.6, 0.08, -1.7), new THREE.Vector3(2.4, 0.06, -1.9), new THREE.Vector3(3.6, 0.06, -1.2)];
const cable = mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(cablePts), 40, 0.06, 6), mat(0xeeeae4, { roughness: 0.8 })); astro.add(cable);
astro.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
astro.position.set(-7.4, 0, -2.2); astro.rotation.y = 0.3;
scene.add(astro);
// the projection: soft nebula clouds + stars, cast onto the ceiling and the upper back wall
const nebulaTex = canvasTex(1024, 1024, (g, w, h) => {
  g.fillStyle = "#000"; g.fillRect(0, 0, w, h);
  let sd = 5; const r = () => ((sd = (sd * 16807) % 2147483647) / 2147483647);
  for (const [col, n] of [["40,80,255", 26], ["170,60,255", 22], ["20,200,190", 14], ["255,60,150", 10]]) for (let i = 0; i < n; i++) {
    const x = w * (0.15 + r() * 0.7), y = h * (0.15 + r() * 0.7), rad = 60 + r() * 180, rg = g.createRadialGradient(x, y, 0, x, y, rad);
    rg.addColorStop(0, `rgba(${col},${0.12 + r() * 0.12})`); rg.addColorStop(1, `rgba(${col},0)`); g.fillStyle = rg; g.fillRect(0, 0, w, h); }
  for (let i = 0; i < 900; i++) { const x = r() * w, y = r() * h, d = Math.hypot(x - w / 2, y - h / 2) / (w / 2); if (d > 0.95) continue; g.fillStyle = `rgba(255,255,255,${(0.4 + r() * 0.6) * (1 - d * 0.7)})`; g.fillRect(x, y, r() > 0.92 ? 3 : 1.6, r() > 0.92 ? 3 : 1.6); }
  const v = g.createRadialGradient(w / 2, h / 2, w * 0.25, w / 2, h / 2, w / 2); v.addColorStop(0, "rgba(0,0,0,0)"); v.addColorStop(1, "rgba(0,0,0,1)"); g.fillStyle = v; g.fillRect(0, 0, w, h);
}).tex;
const projMat = new THREE.MeshBasicMaterial({ map: nebulaTex, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false });
const projCeil = new THREE.Mesh(new THREE.PlaneGeometry(52, 52), projMat); projCeil.rotation.x = Math.PI / 2; projCeil.position.set(-4, CEIL_Y - 0.06, 8); projCeil.renderOrder = 3; scene.add(projCeil);
const projWall = new THREE.Mesh(new THREE.PlaneGeometry(ROOM_HALF * 2, 30), projMat); projWall.position.set(TABLE.x, CEIL_Y - 13, WALL_Z + 0.08); projWall.renderOrder = 3; scene.add(projWall);
projWall.material = projMat.clone(); projWall.material.map = nebulaTex.clone(); projWall.material.map.needsUpdate = true; projWall.material.map.repeat.set(1.6, 0.9); projWall.material.map.offset.set(-0.3, 0.05);
let astroOn = true, astroTilt = 0;
function stepAstro(dt) {   // while it projects, the head tips back to aim at the ceiling (like the real one)
  const want = astroOn && dayMix > 0.5 ? -0.62 : 0;
  astroTilt += (want - astroTilt) * Math.min(1, dt * 2.5); astroHead.rotation.x = astroTilt;
}
interactive(astro, "Galaxy light ✦", () => { Sound.click(); astroOn = !astroOn; applyDay(dayMix); });

/* ───────────────────────── Window corner on the right wall (from Sijo's photo) ─────────────────────────
   A window with the curtain drawn half open (sun by day, moon by night — click it), plants in the back-right corner;
   the keyboard leans on the opposite (left) wall. */
const WIN_Z0 = 9, WIN_Z1 = 31, ROD_Y = CEIL_Y - 5, ROD_OUT = 4.6;   // window span (world z), rod height, rod distance from the wall
const corner = new THREE.Group(); rightWall.add(corner);
// window frame + daylight glass behind the curtain
const winW = WIN_Z1 - WIN_Z0, winC = onRight((WIN_Z0 + WIN_Z1) / 2);
const WIN_Y0 = DADO_Y + 1, WIN_Y1 = ROD_Y - 1.5, winH = WIN_Y1 - WIN_Y0, winY = (WIN_Y0 + WIN_Y1) / 2;
const frameMat = mat(0xe9e3d6, { roughness: 0.6 });
for (const [w, h, x, y] of [[winW + 1.2, 0.7, winC, WIN_Y1], [winW + 1.2, 0.9, winC, WIN_Y0], [0.7, winH, winC - winW / 2, winY], [0.7, winH, winC + winW / 2, winY],
  [0.35, winH, winC, winY], [winW, 0.35, winC, WIN_Y0 + winH * 0.62]]) { const b = rbox(w, h, 0.6, 0.06, frameMat, 1); b.position.set(x, y, 0.3); corner.add(b); }   // frame + mullions
// v157: the view outside is one real photo for day and night: Poly Haven's "Residential Garden" by Greg Zaal and Rico
// Cilliers (CC0), apartment blocks around a lawn and a gazebo, chosen by Sijo. assets/window/gated-community.webp is a
// 150° × 90° slice of the 360° photo. The glass looks it up by the direction from your eye through each point of the
// window, so the view shifts with true depth as you look around; at night the same photo is graded to moonlight (uMix).
const glassGeo = new THREE.PlaneGeometry(winW - 0.6, winH - 0.6);
const blank = new THREE.DataTexture(new Uint8Array([90, 100, 120, 255]), 1, 1); blank.needsUpdate = true;
const winViewMat = new THREE.ShaderMaterial({
  uniforms: { uView: { value: blank }, uMix: { value: 0 }, uReady: { value: 0 }, uRot: { value: new THREE.Matrix3() }, uBoost: { value: 1 } },
  vertexShader: "varying vec3 vW; void main() { vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }",
  fragmentShader: `
    uniform sampler2D uView; uniform float uMix, uReady, uBoost; uniform mat3 uRot; varying vec3 vW;
    const float PI = 3.14159265, PW = 2.61799388, TH0 = 0.52359878, TH = 1.57079633;   // slice: 150° wide, 30°–120° from straight up
    void main() {
      vec3 d = normalize(uRot * normalize(vW - cameraPosition));                       // view direction in the window's space (outside is -z)
      float u = 1.0 - (atan(d.z, -d.x) + PI * 0.5 + PW * 0.5) / PW;
      float v = 1.0 - (acos(clamp(d.y, -1.0, 1.0)) - TH0) / TH;
      vec2 uv = clamp(vec2(u, v), 0.002, 0.998);
      vec3 day = texture2D(uView, uv).rgb;
      // night: the same photo graded to moonlight (in display space, as previewed): desaturated, cooler and darker, the sky deep navy
      vec3 s = pow(day, vec3(1.0 / 2.2)); float l = dot(s, vec3(.299, .587, .114));
      vec3 n = pow(mix(vec3(l), s, .55), vec3(1.25)) * vec3(.46, .52, .78);
      float sky = smoothstep(.55, .85, l) * (1.0 - smoothstep(.3, .52, 1.0 - v));
      n = mix(n, mix(vec3(.035, .05, .13), vec3(.11, .14, .27), smoothstep(.0, .5, 1.0 - v)), sky);
      vec3 c = mix(day, pow(n, vec3(2.2)), uMix);
      c = mix(mix(vec3(0.62, 0.7, 0.78), vec3(0.06, 0.07, 0.13), uMix), c, uReady);     // a plain sky tone until the photos arrive
      c *= 1.0 - 0.18 * pow(abs(v - 0.5) * 2.0, 3.0);                                    // a touch darker towards the frame
      gl_FragColor = vec4(c * uBoost, 1.0);
      #include <colorspace_fragment>
    }`
});
const windowView = new THREE.Mesh(glassGeo, winViewMat);
windowView.position.set(winC, winY, 0.2);
windowView.onBeforeRender = () => {   // the window's orientation, once (the room never moves)
  if (windowView.userData.rot) return;
  corner.updateWorldMatrix(true, false);
  winViewMat.uniforms.uRot.value.setFromMatrix4(new THREE.Matrix4().extractRotation(corner.matrixWorld).invert());
  windowView.userData.rot = true;
};
corner.add(windowView);
new THREE.TextureLoader().load(asset("assets/window/gated-community.webp"), (t) => {
  t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  winViewMat.uniforms.uView.value = t; winViewMat.uniforms.uReady.value = 1;
});
// curtain: cream linen with maroon ogee medallions and roses, gathered in grommet pleats
const curtainTex = canvasTex(512, 832, (g, w, h) => {
  g.fillStyle = "#ebe2cf"; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 7000; i++) { g.fillStyle = `rgba(150,120,80,${Math.random() * 0.06})`; g.fillRect(Math.random() * w, Math.random() * h, 1.5, 3); }   // linen weave
  const medallion = (cx, cy, mw, mh) => {
    const top = cy - mh / 2, bot = cy + mh / 2;
    const shape = (k) => { g.beginPath(); g.moveTo(cx, top + mh * (1 - k) / 2);
      for (const sx of [1, -1]) { g.bezierCurveTo(cx + sx * mw * 0.06 * k, top + mh * 0.16, cx + sx * mw * 0.5 * k, cy - mh * 0.28 * k, cx + sx * mw * 0.5 * k, cy);
        g.bezierCurveTo(cx + sx * mw * 0.5 * k, cy + mh * 0.3 * k, cx + sx * mw * 0.1 * k, bot - mh * 0.12, cx, bot - mh * (1 - k) / 2);
        if (sx === 1) g.moveTo(cx, top + mh * (1 - k) / 2); } };
    g.fillStyle = "#7a1c22"; shape(1); g.fill();
    g.strokeStyle = "#d9b77a"; g.lineWidth = 3; g.setLineDash([3, 6]); shape(0.88); g.stroke(); g.setLineDash([]);
    // one big rose with leaves and a bud, like the print in the photo
    const leaf = (x, y, rot, len) => { g.save(); g.translate(x, y); g.rotate(rot); g.fillStyle = "#8a6239"; g.beginPath(); g.moveTo(0, 0);
      g.quadraticCurveTo(len * 0.5, -len * 0.32, len, 0); g.quadraticCurveTo(len * 0.5, len * 0.32, 0, 0); g.fill();
      g.strokeStyle = "#5e3f22"; g.lineWidth = 1.2; g.beginPath(); g.moveTo(0, 0); g.lineTo(len * 0.9, 0); g.stroke(); g.restore(); };
    const R = mw * 0.17, rx = cx, ry = cy - mh * 0.05;
    leaf(rx - R * 0.6, ry + R * 0.9, Math.PI * 0.82, R * 1.5); leaf(rx + R * 0.6, ry + R * 0.9, Math.PI * 0.18, R * 1.5);
    leaf(rx - R * 0.8, ry - R * 0.2, Math.PI * 1.05, R * 1.2); leaf(rx + R * 0.8, ry - R * 0.2, -Math.PI * 0.05, R * 1.2);
    g.strokeStyle = "#7a5634"; g.lineWidth = 2; g.beginPath(); g.moveTo(rx, ry + R); g.quadraticCurveTo(rx + R * 0.2, ry + R * 2, rx, ry + R * 2.6); g.stroke();
    g.fillStyle = "#efe6d2"; g.beginPath(); g.ellipse(rx, ry + R * 2.7, R * 0.32, R * 0.42, 0, 0, 7); g.fill();   // bud
    for (let k = 0; k < 7; k++) { const a = k / 7 * Math.PI * 2; g.fillStyle = k % 2 ? "#f3ebd9" : "#e6d9bd";
      g.beginPath(); g.ellipse(rx + Math.cos(a) * R * 0.45, ry + Math.sin(a) * R * 0.45, R * 0.55, R * 0.4, a, 0, 7); g.fill(); }
    g.fillStyle = "#f6efe0"; g.beginPath(); g.arc(rx, ry, R * 0.55, 0, 7); g.fill();
    g.strokeStyle = "#b89d74"; g.lineWidth = 1.6;
    for (let k = 1; k <= 4; k++) { g.beginPath(); g.arc(rx, ry, R * 0.13 * k, k * 1.3, k * 1.3 + 4); g.stroke(); }   // petal swirl
  };
  medallion(w / 2, h / 2, w * 0.74, h * 0.9);
  for (const [x, y] of [[0, 0], [w, 0], [0, h], [w, h]]) medallion(x, y, w * 0.74, h * 0.9);   // staggered neighbours
});
curtainTex.tex.wrapS = curtainTex.tex.wrapT = THREE.RepeatWrapping;
const CUR_H = ROD_Y - (DADO_Y + 2.5), CUR_W = winW + 2;
// Half open: two panels gathered to the sides (deeper pleats), the middle of the window clear
const PANEL_W = CUR_W * 0.3;
const curtainPanel = (cx) => {
  const geo = new THREE.PlaneGeometry(PANEL_W, CUR_H, 80, 10), p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), down = (CUR_H / 2 - y) / CUR_H;
    const amp = 0.5 + 0.22 * Math.sin(x * 0.37 + cx) + 0.12 * Math.sin(x * 1.13);   // pleats are never all the same depth
    p.setZ(i, Math.sin(x * Math.PI / 0.75 + 0.3 * Math.sin(x * 0.5 + cx)) * amp * (1 - 0.18 * down) + Math.sin(x * 0.9 + cx) * 0.22 + down * down * 0.25 * Math.sin(x * 0.6));
    if (down > 0.985) p.setY(i, y - Math.abs(Math.sin(x * 1.7)) * 0.25); }
  geo.computeVertexNormals();
  const tex = curtainTex.tex.clone(); tex.needsUpdate = true; tex.repeat.set(PANEL_W * 1.6 / 5.6, CUR_H / 9.1);   // gathered fabric: pattern compressed
  const m = new THREE.Mesh(geo, new THREE.MeshPhysicalMaterial({ map: tex, roughness: 0.92, sheen: 0.5, sheenRoughness: 0.7, sheenColor: new THREE.Color(0xfff1dc), emissive: 0xffe6c4, emissiveMap: tex, emissiveIntensity: 0, side: THREE.DoubleSide }));
  m.castShadow = true;
  m.position.set(cx, ROD_Y - CUR_H / 2 - 0.3, ROD_OUT); m.receiveShadow = true; corner.add(m); return m;
};
const curtainL = curtainPanel(winC - CUR_W / 2 + PANEL_W / 2), curtainR = curtainPanel(winC + CUR_W / 2 - PANEL_W / 2);
// black curtain rod with grommets and end caps
const RAIL_Z0 = WIN_Z0 - 1.5, railL = WIN_Z1 + 1 - RAIL_Z0;
const rod = mesh(new THREE.CylinderGeometry(0.16, 0.16, railL, 12), mat(0x161616, { metalness: 0.6, roughness: 0.35 }));
rod.rotation.z = Math.PI / 2; rod.position.set(onRight(RAIL_Z0 + railL / 2), ROD_Y, ROD_OUT); corner.add(rod);
for (const z of [RAIL_Z0, WIN_Z1 + 1]) { const cap = mesh(new THREE.SphereGeometry(0.32, 12, 8), mat(0xe9e3d6)); cap.position.set(onRight(z), ROD_Y, ROD_OUT); corner.add(cap); }
const grommetMat = mat(0x1a1a1a, { metalness: 0.7, roughness: 0.3 });
for (const c of [curtainL, curtainR]) for (let x = -PANEL_W / 2 + 0.4; x < PANEL_W / 2; x += 1.5) { const gr = mesh(new THREE.TorusGeometry(0.34, 0.07, 6, 16), grommetMat); gr.position.set(c.position.x + x, ROD_Y, ROD_OUT); corner.add(gr); }
// keyboard leaning against the wall under the curtain (silver-blue body, speakers, keys)
const kbTex = canvasTex(256, 760, (g, w, h) => {
  g.fillStyle = "#1d2a52"; g.fillRect(0, 0, w, h);
  const kx = w * 0.56;
  g.fillStyle = "#c9ced8"; g.fillRect(w * 0.16, h * 0.2, w * 0.3, h * 0.6);   // silver control panel
  for (const y of [0.1, 0.9]) { const rg = g.createRadialGradient(w * 0.3, h * y, 4, w * 0.3, h * y, w * 0.22); rg.addColorStop(0, "#3b5aa8"); rg.addColorStop(1, "#14203f"); g.fillStyle = rg; g.beginPath(); g.arc(w * 0.3, h * y, w * 0.22, 0, 7); g.fill(); }
  g.fillStyle = "#9fb9a6"; g.fillRect(w * 0.2, h * 0.42, w * 0.2, h * 0.08);   // LCD
  g.fillStyle = "#2f3f7a"; for (let i = 0; i < 18; i++) g.fillRect(w * (0.19 + (i % 3) * 0.08), h * (0.25 + Math.floor(i / 3) * 0.025), w * 0.05, h * 0.012);
  g.fillStyle = "#f4f2ec"; g.fillRect(kx, h * 0.04, w - kx - 8, h * 0.92);
  const n = 36, kh = h * 0.92 / n;
  g.strokeStyle = "#9a9a9a"; g.lineWidth = 1; for (let i = 0; i <= n; i++) { g.beginPath(); g.moveTo(kx, h * 0.04 + i * kh); g.lineTo(w - 8, h * 0.04 + i * kh); g.stroke(); }
  g.fillStyle = "#111"; for (let i = 0; i < n; i++) if ([0, 1, 3, 4, 5].includes(i % 7)) g.fillRect(kx, h * 0.04 + (i + 0.65) * kh, (w - kx - 8) * 0.6, kh * 0.7);
});
// a 61-key keyboard (≈94 × 32 × 9 cm) leaning on the wall, keys as real geometry
const keyboard = rbox(6.6, 19, 1.8, 0.5, mat(0x1d2a52, { roughness: 0.45, clearcoat: 0.3 }), 3);
const kbFace = new THREE.Mesh(new THREE.PlaneGeometry(6.4, 18.8), new THREE.MeshStandardMaterial({ map: kbTex.tex, roughness: 0.4 }));
kbFace.position.z = 0.91; keyboard.add(kbFace);
{ const N = 36, span = 18.8 * 0.92, kw = span / N, y0 = -span / 2 + kw / 2, wGeo = new RoundedBoxGeometry(2.72, kw * 0.94, 0.42, 1, 0.05), bGeo = new RoundedBoxGeometry(1.62, kw * 0.58, 0.34, 1, 0.04);
  const whites = new THREE.InstancedMesh(wGeo, mat(0xf6f4ee, { roughness: 0.3, clearcoat: 0.4 }), N), blacks = new THREE.InstancedMesh(bGeo, mat(0x111113, { roughness: 0.25, clearcoat: 0.5 }), 25);
  let nb = 0;
  for (let i = 0; i < N; i++) { dummy.position.set(1.77, y0 + i * kw, 0.98); dummy.rotation.set(0, 0, 0); dummy.updateMatrix(); whites.setMatrixAt(i, dummy.matrix);
    if ([0, 1, 3, 4, 5].includes(i % 7) && i < N - 1 && nb < 25) { dummy.position.set(1.22, y0 + (i + 0.5) * kw, 1.32); dummy.updateMatrix(); blacks.setMatrixAt(nb++, dummy.matrix); } }
  blacks.count = nb; keyboard.add(whites, blacks); }
keyboard.position.set(onLeft(9), FLOOR_Y + 9.35, 2.45); keyboard.rotation.x = -0.16;   // leaning ≈9° on the opposite (left) wall
keyboard.traverse((o) => { if (o.isMesh) o.castShadow = false; });
leftWall.add(keyboard);
// fluted white pedestal with a peace lily
const pedGeo = new THREE.CylinderGeometry(2.2, 2.3, 9, 64, 1);
{ const p = pedGeo.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), a = Math.atan2(z, x), r = Math.hypot(x, z); if (r > 1) { const k = 1 + 0.035 * Math.cos(a * 28); p.setX(i, x * k); p.setZ(i, z * k); } } pedGeo.computeVertexNormals(); }
const pedestal = mesh(pedGeo, mat(0xf3f1ec, { roughness: 0.75 }));
pedestal.position.set(onRight(WALL_Z + 3.2), FLOOR_Y + 4.5, 3.4); corner.add(pedestal);   // plants gather in the back-right corner
const lilyMat = mat(0x2f5a2c, { roughness: 0.5 }), potWhite = mat(0xf5f5f2, { roughness: 0.4, clearcoat: 0.4 });
const lily = new THREE.Group();
const lPot = mesh(new THREE.CylinderGeometry(1.3, 1.0, 1.9, 24), potWhite); lPot.position.y = 0.95; lily.add(lPot);
const lilyLeaf = new THREE.SphereGeometry(0.5, 12, 8); lilyLeaf.scale(0.75, 0.08, 2.4);
for (let i = 0; i < 11; i++) { const a = (i / 11) * Math.PI * 2, h = 2.6 + (i % 3) * 0.9, lf = mesh(lilyLeaf, lilyMat);
  lf.position.set(Math.cos(a) * 1.2, h, Math.sin(a) * 1.2); lf.rotation.set(0.9 * Math.sin(a), -a + Math.PI / 2, 0.9 * Math.cos(a) - 0.3); lily.add(lf);
  const st = mesh(new THREE.CylinderGeometry(0.04, 0.05, h - 1.6, 5), lilyMat); st.position.set(Math.cos(a) * 0.5, 1.8 + (h - 1.6) / 2, Math.sin(a) * 0.5); st.rotation.set(0.25 * Math.sin(a), 0, -0.25 * Math.cos(a)); lily.add(st); }
lily.position.set(pedestal.position.x, FLOOR_Y + 9, pedestal.position.z); corner.add(lily);
const spiky = (n, len, col, spread) => { const grp = new THREE.Group(), m = mat(col, { roughness: 0.6 });
  for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2 + i, cone = mesh(new THREE.ConeGeometry(0.12, len * (0.7 + (i % 4) * 0.12), 5), m);
    cone.position.set(Math.cos(a) * 0.3, len * 0.35, Math.sin(a) * 0.3); cone.rotation.set(Math.sin(a) * spread, 0, -Math.cos(a) * spread); grp.add(cone); } return grp; };
corner.traverse((o) => { if (o.isMesh) { o.castShadow = false; o.receiveShadow = true; } });   // far from the lamp — skip shadow cost

/* ───────────────────────── Left wall: pop-art prints + camera and cap on a hook ───────────────────────── */
// Sijo's One Piece prints: his own photo of the ten prints on his wall, the wall keyed out (assets/wall-prints.webp).
// Note: third-party character art, shown at Sijo's request.
const popArt = new THREE.Group();
const PRINTS_W = 16, PRINTS_H = PRINTS_W * 1160 / 2048;   // ≈80 × 45 cm, ten ≈15 × 21 cm prints
{ const geo = new THREE.PlaneGeometry(PRINTS_W, PRINTS_H, 24, 12), pp = geo.attributes.position;
  for (let k = 0; k < pp.count; k++) { const x = pp.getX(k), y = pp.getY(k); const cx = ((x / PRINTS_W + 0.5) * 5) % 1, cy = ((y / PRINTS_H + 0.5) * 2) % 1;
    pp.setZ(k, 0.05 * (Math.pow(Math.abs(cx - 0.5) * 2, 4) + Math.pow(Math.abs(cy - 0.5) * 2, 6))); }   // each print lifts a little at its edges
  geo.computeVertexNormals();
  const mat_ = new THREE.MeshStandardMaterial({ color: 0xd8d8d8, transparent: true, alphaTest: 0.5, roughness: 0.6 }); Look.baked(mat_, "left");
  const prints = new THREE.Mesh(geo, mat_); prints.receiveShadow = true; prints.position.z = 0.05; popArt.add(prints);
  new THREE.TextureLoader().load(asset("assets/wall-prints.webp"), (t) => { t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = renderer.capabilities.getMaxAnisotropy(); mat_.map = t; mat_.color.set(0xffffff); mat_.needsUpdate = true; }); }
popArt.position.set(onLeft(13), FLOOR_Y + 34, 0.02);
leftWall.add(popArt);
interactive(popArt, "One Piece prints on my wall", () => { Sound.click(); wiggle(popArt); });



/* ───────────────────────── The MacBook's charging cable: charger straight in the socket, cable straight down, loose on the floor ───────────────────────── */
{
  const SW = TABLE.x + 19, SY = FLOOR_Y + 25, PX = SW + 1.14, PY = SY - 0.05, WZ = WALL_Z + 0.2;   // socket centre on the switch board
  const brick = rbox(1.0, 1.15, 0.7, 0.16, mat(0xf4f4f2, { roughness: 0.4 }), 3); brick.position.set(PX, PY, WALL_Z + 0.5); scene.add(brick);   // USB-C charger, upright in the socket
  const boot_ = mesh(new THREE.CylinderGeometry(0.11, 0.13, 0.35, 12), mat(0xf2f1ee, { roughness: 0.5 })); boot_.position.set(PX, PY - 0.75, WALL_Z + 0.5); scene.add(boot_);   // strain relief
  const F = FLOOR_Y + 0.07, cz = WALL_Z + 0.5;
  const pts = [[PX, PY - 0.9, cz], [PX, PY - 4, cz + 0.05], [PX, F + 2.2, cz + 0.1], [PX - 0.15, F + 0.4, cz + 0.4], [PX - 1.0, F, cz + 1.2],   // straight down the wall, a soft bend onto the floor
    [PX - 3.2, F, cz + 2.6], [PX - 5.6, F, cz + 2.0], [PX - 6.8, F, cz + 3.6], [PX - 5.4, F, cz + 5.0], [PX - 3.4, F, cz + 4.4], [PX - 2.6, F, cz + 5.9]]   // loose coils, plug end free
    .map((v) => new THREE.Vector3(...v));
  const cableC = mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, false, "centripetal"), 180, 0.07, 6), mat(0xf2f1ee, { roughness: 0.55 }));
  scene.add(cableC);
  const plug = rbox(0.42, 0.2, 0.75, 0.08, mat(0xf2f1ee, { roughness: 0.5 }), 2); plug.position.set(PX - 2.45, F + 0.1, cz + 6.35); plug.rotation.y = 0.25; scene.add(plug);   // USB-C plug end lying on the floor
}

/* ───────────────────────── Contact shadows: the soft dark rim real objects leave where they touch a surface ───────────────────────── */
const contactTex = canvasTex(128, 128, (g, w, h) => { const rg = g.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2); rg.addColorStop(0, "rgba(0,0,0,1)"); rg.addColorStop(0.55, "rgba(0,0,0,.6)"); rg.addColorStop(1, "rgba(0,0,0,0)"); g.fillStyle = rg; g.fillRect(0, 0, w, h); }).tex;
function contact(x, y, z, w, d, opacity, rot = 0) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), new THREE.MeshBasicMaterial({ map: contactTex, color: 0x000000, transparent: true, opacity, depthWrite: false }));
  m.rotation.set(-Math.PI / 2, 0, rot); m.position.set(x, y, z); m.renderOrder = 1; scene.add(m); return m;
}
const DESK_Y = 0.015;
contact(-1.0, DESK_Y, -0.25, 7.6, 5.6, 0.42, 0.08);      // laptop
contact(6.15, DESK_Y, -2.75, 7.8, 2.5, 0.5);             // speaker
contact(-7.4, DESK_Y, -2.2, 3.2, 3.0, 0.45);             // galaxy light
contact(-8.4, DESK_Y, 5.2, 1.8, 1.8, 0.45);             // bottle
contact(-4.95, DESK_Y, -1.95, 2.4, 2.4, 0.4);             // plant
contact(-6.9, DESK_Y, 2.1, 3.2, 2.4, 0.35, -0.25);       // sketchbook
contact(4.85, DESK_Y, 4.6, 4.4, 3.4, 0.28, 0.1);         // folders
const catShadow = contact(6.4, DESK_Y, 0.0, 5.0, 3.0, 0.3, 1.15);   // Shea (follows her around: stepCat)
oldShade.push(contact(TABLE.x, FLOOR_Y + 0.03, TABLE.z, TABLE.w + 3, TABLE.d + 3, 0.5));   // the desk on the floor
oldShade.push(contact(TABLE.x + ROOM_HALF - 3.4, FLOOR_Y + 0.03, WALL_Z + 3.2, 6.5, 6.5, 0.5));   // pedestal
oldShade.push(contact(TABLE.x - ROOM_HALF + 3.4, FLOOR_Y + 0.03, 9, 4.5, 21, 0.4));              // keyboard foot against the left wall

/* ───────────────────────── Back wall: a modular switch board, like every Indian home ───────────────────────── */
const switchTex = canvasTex(512, 256, (g, w, h) => {
  g.fillStyle = "#f7f6f2"; g.fillRect(0, 0, w, h);
  for (let k = 0; k < 4; k++) { g.fillStyle = "#ecebe6"; g.fillRect(36 + k * 68, 48, 52, 150); g.fillStyle = "#e2e1dc"; g.fillRect(36 + k * 68, 48, 52, 75); g.fillStyle = k === 1 ? "#ff5a3c" : "#c9c8c2"; g.fillRect(56 + k * 68, 60, 12, 6); }
  g.fillStyle = "#ecebe6"; g.beginPath(); g.arc(395, 123, 66, 0, 7); g.fill();
  g.fillStyle = "#333"; for (const [x, y] of [[372, 141], [418, 141], [395, 96]]) { g.beginPath(); g.arc(x, y, 9, 0, 7); g.fill(); }
});
const switchPlate = rbox(4.2, 2.1, 0.18, 0.08, Look.baked(new THREE.MeshStandardMaterial({ map: switchTex.tex, roughness: 0.45 }), "back"), 2);
switchPlate.position.set(TABLE.x + 19, FLOOR_Y + 25, WALL_Z + 0.12); switchPlate.castShadow = true; scene.add(switchPlate);

/* ───────────────────────── Day ↔ night through the window ─────────────────────────
   Sunlight streams in through the gap between the curtains (a soft light shaft + a warm patch on the floor, and the
   main light comes from the window side). Click the window to switch; it starts at the visitor's local time of day. */
const WX = TABLE.x + ROOM_HALF - 0.6;                                         // just inside the right wall
const GAP_Z0 = (WIN_Z0 + WIN_Z1) / 2 - CUR_W / 2 + PANEL_W, GAP_Z1 = (WIN_Z0 + WIN_Z1) / 2 + CUR_W / 2 - PANEL_W;
const SUN_DIR = new THREE.Vector3(-1, -2.2, -0.3).normalize();   // steep enough to land between the window and the desk
const toFloor = (y, z) => { const t = (y - (FLOOR_Y + 0.04)) / -SUN_DIR.y; return new THREE.Vector3(WX + SUN_DIR.x * t, FLOOR_Y + 0.04, z + SUN_DIR.z * t); };
const WQ = [[WIN_Y1, GAP_Z0], [WIN_Y1, GAP_Z1], [WIN_Y0, GAP_Z1], [WIN_Y0, GAP_Z0]].map(([y, z]) => new THREE.Vector3(WX, y, z));
const FQ = WQ.map((v) => toFloor(v.y, v.z));
// light shaft: thin sheets of lit air across the window, each fading at its edges and towards the floor, so the beam has no hard side
const SHEETS = 18, sp = [], su = [];
for (let i = 0; i < SHEETS; i++) { const z = GAP_Z0 + (GAP_Z1 - GAP_Z0) * (i + 0.5) / SHEETS, a = new THREE.Vector3(WX, WIN_Y1, z), b = new THREE.Vector3(WX, WIN_Y0, z), c = toFloor(WIN_Y0, z), d = toFloor(WIN_Y1, z), e = Math.sin((i + 0.5) / SHEETS * Math.PI);
  for (const [v, x, y] of [[a, 0, 1], [b, 0, 0], [c, 1, 0], [a, 0, 1], [c, 1, 0], [d, 1, 1]]) { sp.push(v.x, v.y, v.z); su.push(x, y, e); } }
const shaftGeo = new THREE.BufferGeometry(); shaftGeo.setAttribute("position", new THREE.Float32BufferAttribute(sp, 3)); shaftGeo.setAttribute("aE", new THREE.Float32BufferAttribute(su, 3));
const shaftMat = new THREE.ShaderMaterial({ transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, uniforms: { uC: { value: new THREE.Color() }, uA: { value: 0 } },
  vertexShader: "attribute vec3 aE; varying vec3 vE; void main() { vE = aE; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
  fragmentShader: "varying vec3 vE; uniform vec3 uC; uniform float uA; void main() { float e = smoothstep(0.0, 0.32, vE.y) * smoothstep(1.0, 0.68, vE.y) * vE.z; gl_FragColor = vec4(uC, uA * e * pow(1.0 - vE.x, 1.3)); }" });
const shaft = new THREE.Mesh(shaftGeo, shaftMat); shaft.renderOrder = 5; shaft.frustumCulled = false; scene.add(shaft);
// the patch of sun on the floor (soft-edged)
const patchTex = canvasTex(256, 256, (g, w, h) => { g.filter = "blur(13px)"; g.fillStyle = "#fff"; g.fillRect(26, 26, w - 52, h - 52); }).tex;
const patchGeo = new THREE.BufferGeometry();
patchGeo.setAttribute("position", new THREE.Float32BufferAttribute([FQ[0], FQ[1], FQ[2], FQ[0], FQ[2], FQ[3]].flatMap((v) => [v.x, v.y, v.z]), 3));
patchGeo.setAttribute("uv", new THREE.Float32BufferAttribute([0, 1, 1, 1, 1, 0, 0, 1, 1, 0, 0, 0], 2));
const patchMat = new THREE.MeshBasicMaterial({ map: patchTex, color: 0xffd9a0, transparent: true, opacity: 0.5, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, side: THREE.DoubleSide });
const sunPatch = new THREE.Mesh(patchGeo, patchMat); sunPatch.renderOrder = 4; scene.add(sunPatch);
// the look of each time of day
const LOOK = {
  day:   { sun: 1.5, sunC: 0xfff0d6, hemi: 0.62, hemiG: 0x4a3a33, rim: 0.3, lamp: 28, glow: 0.55, exp: 1.02, shaft: 0.14, shaftC: 0xfff4e0, patch: 0.2, patchC: 0xffe2b8 },
  night: { sun: 0.16, sunC: 0x7f96ff, hemi: 0.07, hemiG: 0x120f14, rim: 0.05, lamp: 105, glow: 1, exp: 0.98, shaft: 0.05, shaftC: 0x8fa8ff, patch: 0.1, patchC: 0x9db3ff }   // a real night: the warm pendant does the work, corners fall into shadow
};
sun.position.copy(SUN_DIR).multiplyScalar(-45);                           // the key light now comes from the window
const _c1 = new THREE.Color(), _c2 = new THREE.Color();
const mixC = (out, a, b, k) => out.copy(_c1.setHex(a)).lerp(_c2.setHex(b), k);
let roomEnv = null; const ENV_GAIN = { day: 1.15, night: 1.1 };   // reflections of this room (Look.photographRoom), day and night
const dustPts = Look.dust(TOUCH ? 90 : 200); scene.add(dustPts); if (reduced) dustPts.visible = false;
// a plant leaning into the picture from close to the camera, out of focus; it gives the desk something to sit behind
const nearMat = new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false, depthTest: false }), nearLeaf = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), nearMat);
nearLeaf.renderOrder = 20; nearLeaf.visible = false; scene.add(nearLeaf);
new THREE.TextureLoader().load(asset("assets/room/leaf.webp"), (t) => { t.colorSpace = THREE.SRGBColorSpace; nearMat.map = t; nearMat.needsUpdate = true; nearLeaf.userData.ready = true; });
const _lr = new THREE.Vector3(), _lu = new THREE.Vector3(), _ld = new THREE.Vector3();
function placeLeaf() {   // bottom left of the opening view, 5 units in front of the lens
  _ld.subVectors(HOME.target, HOME.pos).normalize(); _lr.crossVectors(_ld, camera.up).normalize(); _lu.crossVectors(_lr, _ld);
  const h = 5 * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)), w = h * camera.aspect, S = 1.25 * h;
  nearLeaf.scale.set(S, S * 0.392, 1); nearLeaf.position.copy(HOME.pos).addScaledVector(_ld, 5).addScaledVector(_lr, -w + S * 0.2).addScaledVector(_lu, -h + S * 0.16);
  nearLeaf.lookAt(HOME.pos); nearLeaf.userData.fits = camera.aspect > 1.15;
}
let dayMix = 0, dayTarget = 0;   // 0 = day, 1 = night
function applyDay(k) {
  const D = LOOK.day, N = LOOK.night, f = (a, b) => a + (b - a) * k;
  sun.intensity = f(D.sun, N.sun); mixC(sun.color, D.sunC, N.sunC, k);
  hemi.intensity = f(D.hemi, N.hemi); mixC(hemi.groundColor, D.hemiG, N.hemiG, k);
  rim.intensity = f(D.rim, N.rim); fill.intensity = f(0, 34);
  lampLight.intensity = f(D.lamp, N.lamp); glowSprite.material.opacity = f(D.glow, N.glow);
  renderer.toneMappingExposure = f(D.exp, N.exp);
  if (roomEnv) { scene.environment = k > 0.5 ? roomEnv.night : roomEnv.day; scene.environmentIntensity = f(ENV_GAIN.day, ENV_GAIN.night); } else scene.environmentIntensity = f(1, 0.32);
  Look.light.uK.value = k; dustPts.material.uniforms.uK.value = k; halo.material.opacity = f(0.04, 0.2); nearMat.color.setRGB(f(0.95, 0.5), f(0.95, 0.42), f(0.9, 0.36));
  glow.intensity = f(1.2, 3.2);   // the ambient light from the room itself dims at night too
  shaftMat.uniforms.uA.value = f(0.05, 0.012); mixC(shaftMat.uniforms.uC.value, D.shaftC, N.shaftC, k);
  patchMat.opacity = f(D.patch, N.patch); mixC(patchMat.color, D.patchC, N.patchC, k);
  winViewMat.uniforms.uMix.value = k;   // v157: the window photo grades from day to moonlit night
  for (const c of [curtainL, curtainR]) c.material.emissiveIntensity = (1 - k) * 0.22;   // sunlight glowing through the linen
  projMat.opacity = astroOn ? Math.max(0, k - 0.25) * 1.1 : 0; projWall.material.opacity = projMat.opacity * 0.8;
}
let dayAnim = null;
const smoothK = (k) => k * k * (3 - 2 * k);
function setNight(night, instant) {
  dayTarget = night ? 1 : 0;
  windowHit.userData.hover.label = night ? "Let the sun in ☀" : "Let the night in ☾";
  if (instant || reduced) { dayMix = dayTarget; applyDay(dayMix); dayAnim = null; return; }
  dayAnim = { from: dayMix, start: performance.now() };
}
function stepDay(now) {
  if (!dayAnim) return;
  const k = Math.min(1, (now - dayAnim.start) / 1800);
  dayMix = dayAnim.from + (dayTarget - dayAnim.from) * smoothK(k); applyDay(dayMix);
  if (k === 1) dayAnim = null;
}
// click target: the whole window and curtains
const windowHit = new THREE.Mesh(new THREE.BoxGeometry(CUR_W + 1, ROD_Y - WIN_Y0 + 1, ROD_OUT + 0.6), new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false }));
windowHit.position.set(winC, (ROD_Y + WIN_Y0) / 2, (ROD_OUT + 0.6) / 2); corner.add(windowHit);
interactive(windowHit, "Let the night in ☾", () => { Sound.click(); setNight(dayTarget === 0); });
setNight(true, true);   // every visit starts at night (Sijo's favourite look); click the curtains for morning



/* ───────────────────────── Wall lettering ───────────────────────── */
// Profile card: a floating UI card in the "frosted photo" style, hovering a few cm off the back wall right of the poster:
// full-bleed photo (assets/card-photo.webp, v155), progressive blur + dark glass at the bottom, white name with a verified seal,
// a short line about Sijo, two stats and a white pill button. Rounded corners, lit from within like a screen, a thin
// glass rim, a soft drop shadow on the wall behind it, and a slow drift so it reads as UI, not a print.
const CARD = { w: 6.27, h: 10.34, px: 1400, lift: 1.2 };   // lift = distance off the wall (≈6 cm)
const cardCanvas = document.createElement("canvas"); cardCanvas.width = CARD.px; cardCanvas.height = Math.round(CARD.px * CARD.h / CARD.w);
const cardTex = new THREE.CanvasTexture(cardCanvas); cardTex.colorSpace = THREE.SRGBColorSpace; cardTex.anisotropy = renderer.capabilities.getMaxAnisotropy();
function drawCard(photo) {
  const g = cardCanvas.getContext("2d"), W = cardCanvas.width, H = cardCanvas.height, u = W / 1000, R = 96 * u;
  g.clearRect(0, 0, W, H);
  const x0 = 0, y0 = 0, iw = W, ih = H;
  g.save(); g.beginPath(); g.roundRect(x0, y0, iw, ih, R); g.clip();
  g.fillStyle = "#1f2124"; g.fillRect(x0, y0, iw, ih);
  const place = () => { const s = Math.max(iw / photo.width, (ih * 0.86) / photo.height), pw = photo.width * s, ph = photo.height * s; return [x0 + (iw - pw) / 2, y0 - ih * 0.02, pw, ph]; };
  const drawPhoto = (ctx, blur) => { if (!photo) return; const [px, py, pw, ph] = place();
    ctx.filter = blur ? `blur(${blur}px)` : "none"; ctx.drawImage(photo, px, py, pw, ph);
    // below the photo, extend its bottom row so the card is filled (the blur hides the seam)
    ctx.filter = `blur(${Math.max(blur, 24 * u)}px)`; ctx.drawImage(photo, 0, photo.height - 4, photo.width, 4, px, py + ph - 2, pw, ih); ctx.filter = "none"; };
  drawPhoto(g, 0);
  // progressive blur: a blurred copy faded in from 50% down
  const bc = document.createElement("canvas"); bc.width = W; bc.height = H; const bg = bc.getContext("2d");
  drawPhoto(bg, 26 * u);
  bg.globalCompositeOperation = "destination-in"; const m = bg.createLinearGradient(0, H * 0.5, 0, H * 0.72); m.addColorStop(0, "rgba(0,0,0,0)"); m.addColorStop(1, "rgba(0,0,0,1)"); bg.fillStyle = m; bg.fillRect(0, 0, W, H);
  g.drawImage(bc, 0, 0);
  const shade = g.createLinearGradient(0, H * 0.5, 0, H); shade.addColorStop(0, "rgba(20,20,22,0)"); shade.addColorStop(0.45, "rgba(30,31,34,.42)"); shade.addColorStop(1, "rgba(38,39,42,.72)");
  g.fillStyle = shade; g.fillRect(x0, y0, iw, ih);
  // glass rim: a bright hairline catching the light at the top, fading down the sides
  const rim = g.createLinearGradient(0, 0, 0, H); rim.addColorStop(0, "rgba(255,255,255,.75)"); rim.addColorStop(0.35, "rgba(255,255,255,.22)"); rim.addColorStop(1, "rgba(255,255,255,.32)");
  g.strokeStyle = rim; g.lineWidth = 5 * u; g.beginPath(); g.roundRect(x0 + 2.5 * u, y0 + 2.5 * u, iw - 5 * u, ih - 5 * u, R - 2 * u); g.stroke();
  // text
  const L = x0 + 64 * u, F = '-apple-system, "SF Pro Display", "Inter", system-ui, sans-serif';
  g.fillStyle = "#fff"; g.textBaseline = "alphabetic"; g.font = `600 ${78 * u}px ${F}`; if ("letterSpacing" in g) g.letterSpacing = `${-1 * u}px`;
  const nameY = H * 0.705; g.fillText(S.name, L, nameY); const nw = g.measureText(S.name).width;
  // verified seal (white scalloped badge, dark check)
  { const cx = L + nw + 50 * u, cy = nameY - 27 * u, r = 30 * u; g.fillStyle = "#fff"; g.beginPath();
    for (let k = 0; k <= 48; k++) { const a = k / 48 * Math.PI * 2, rr = r * (k % 2 ? 0.86 : 1); g.lineTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr); } g.fill();
    g.strokeStyle = "#1d1d1f"; g.lineWidth = 6 * u; g.lineCap = "round"; g.lineJoin = "round"; g.beginPath(); g.moveTo(cx - 11 * u, cy + 1 * u); g.lineTo(cx - 3 * u, cy + 9 * u); g.lineTo(cx + 12 * u, cy - 8 * u); g.stroke(); }
  if ("letterSpacing" in g) g.letterSpacing = "0px";
  g.fillStyle = "rgba(255,255,255,.92)"; g.font = `400 ${44 * u}px ${F}`;
  ["Product, UI/UX &", "Agentic AI designer."].forEach((t, i) => g.fillText(t, L, nameY + (78 + i * 58) * u));
  // stats: disciplines + case studies, with outline icons
  const sy = H * 0.915; g.strokeStyle = "rgba(255,255,255,.85)"; g.lineWidth = 3.5 * u; g.lineCap = "round";
  g.beginPath(); g.arc(L + 14 * u, sy - 26 * u, 9 * u, 0, 7); g.stroke(); g.beginPath(); g.arc(L + 14 * u, sy + 6 * u, 17 * u, Math.PI * 1.05, Math.PI * 1.95); g.stroke();   // person
  g.fillStyle = "#fff"; g.font = `600 ${44 * u}px ${F}`; g.fillText(String(S.roles.length), L + 46 * u, sy);
  const s2 = L + 44 * u + g.measureText(String(S.roles.length)).width + 50 * u;
  g.strokeRect(s2 + 6 * u, sy - 34 * u, 22 * u, 22 * u); g.beginPath(); g.moveTo(s2, sy - 20 * u); g.lineTo(s2, sy - 4 * u); g.lineTo(s2 + 16 * u, sy - 4 * u); g.stroke();   // stacked squares
  g.fillText(String(S.projects.length), s2 + 42 * u, sy);
  // white pill button
  const bw = 300 * u, bh = 116 * u, bx = x0 + iw - 48 * u - bw, by = sy - 70 * u;
  g.save(); g.shadowColor = "rgba(0,0,0,.28)"; g.shadowBlur = 24 * u; g.shadowOffsetY = 6 * u;
  const pill = g.createLinearGradient(0, by, 0, by + bh); pill.addColorStop(0, "#ffffff"); pill.addColorStop(1, "#ececec"); g.fillStyle = pill; g.beginPath(); g.roundRect(bx, by, bw, bh, bh / 2); g.fill(); g.restore();
  g.fillStyle = "#1d1d1f"; g.font = `500 ${44 * u}px ${F}`; g.textAlign = "center"; g.fillText("Say hi", bx + bw / 2 - 22 * u, by + bh / 2 + 13 * u);
  g.strokeStyle = "#1d1d1f"; g.lineWidth = 3.5 * u; const px = bx + bw / 2 + 62 * u, py = by + bh / 2; g.beginPath(); g.moveTo(px - 13 * u, py); g.lineTo(px + 13 * u, py); g.moveTo(px, py - 13 * u); g.lineTo(px, py + 13 * u); g.stroke();
  g.textAlign = "left";
  g.restore();
  cardTex.needsUpdate = true;
}
drawCard(null);
new THREE.ImageLoader().load(asset("assets/card-photo.webp"), (img) => drawCard(sharpen(img)));   // v155: Sijo at the NID amphitheatre (IMG_7101)
const profileCard = new THREE.Group(), cardFloat = new THREE.Group();
{ // the card glows a little like a screen, so it stays crisp and readable at night instead of looking like printed paper
  const face = new THREE.Mesh(new THREE.PlaneGeometry(CARD.w, CARD.h), new THREE.MeshPhysicalMaterial({ map: cardTex, emissiveMap: cardTex, emissive: 0xffffff, emissiveIntensity: 0.42,
    transparent: true, roughness: 0.45, clearcoat: 0.45, clearcoatRoughness: 0.25 }));
  face.receiveShadow = false; cardFloat.add(face);
  // soft drop shadow on the wall, offset down and right of the card (the lamp is up and to the left)
  const sh = new THREE.Mesh(new THREE.PlaneGeometry(CARD.w + 1.2, CARD.h + 1.2), new THREE.MeshBasicMaterial({ map: cardShadowTex(), color: 0x000000, transparent: true, opacity: 0.28, depthWrite: false }));
  // v105: a faint halo right behind the card, it no longer slides about below it
  sh.position.set(0.12, -0.18, -CARD.lift + 0.01); cardFloat.add(sh); profileCard.userData.shadow = sh; }
cardFloat.position.z = CARD.lift;
profileCard.add(cardFloat);
profileCard.position.set(7.4, 11.05, WALL_Z + 0.02);
scene.add(profileCard);
interactive(profileCard, "About me", () => boot("about"));
function stepCard(t) {   // a slow drift, as if it hangs in the air (the shadow stays on the wall and softens as the card moves out)
  if (reduced) return;
  const bob = Math.sin(t * 0.8) * 0.07, out = Math.sin(t * 0.55 + 1) * 0.12;
  cardFloat.position.y = bob; cardFloat.position.z = CARD.lift + out;
  cardFloat.rotation.y = Math.sin(t * 0.45) * 0.025; cardFloat.rotation.x = Math.sin(t * 0.6 + 2) * 0.012;
  profileCard.userData.shadow.position.z = -CARD.lift - out + 0.01;   // stays flat on the wall; moves with the card, so no sliding patch
}
function cardShadowTex() { return canvasTex(256, 384, (g, w, h) => { g.filter = "blur(18px)"; g.fillStyle = "#000"; g.beginPath(); g.roundRect(44, 44, w - 88, h - 88, 26); g.fill(); }).tex; }

window.OS.setDark(true);   // v208: the desktop uses the dark Liquid Glass look (Sijo's choice)


// (the desk-mat text links and the "Let's connect" tiles were removed — the top menu and the Mac's dock cover them)

/* ───────────────────────── Live screen (macOS-style desktop) ───────────────────────── */
let screenMode = "idle", typed = "", typeTimer = 0;
// laptop wallpaper: Sijo's photo. WALL_FOCUS = which part of the photo to keep when cropping (0–1 across, 0–1 down)
const WALL_FOCUS = [1, 0.3];   // v155: the amphitheatre photo, Sijo just left of centre; keep the right edge so he sits left of the window
const wallImg = new Image();
wallImg.src = asset("assets/wallpaper-sm.jpg");   // v164: the laptop screen needs only 1400 px; the Mac desktop uses the 3840 px original
// v145: the pulsing "Click to open" button is a small plane over the screen whose opacity pulses (nearly free), so the
// 1600×1024 screen canvas is redrawn and re-uploaded only when something on it changes — re-uploading it 30×/s made the
// desk stutter on Windows, where canvas→WebGL uploads are slow
const screenBtnTex = canvasTex(560, 136, () => {});
function drawScreenBtn() {
  const g = screenBtnTex.g; g.setTransform(4, 0, 0, 4, 0, 0); g.clearRect(0, 0, 140, 34);
  g.fillStyle = "#0a84ff"; rr(g, 0, 0, 140, 34, 17); g.fill();
  g.fillStyle = "#fff"; g.font = `600 14px ${UI}`; g.textAlign = "center"; g.textBaseline = "alphabetic"; g.fillText(TOUCH ? "Tap to open" : "Click to open", 70, 18);
  screenBtnTex.tex.needsUpdate = true;
}
drawScreenBtn();
const screenBtn = new THREE.Mesh(new THREE.PlaneGeometry(140 / SCREEN_CW * SCREEN_W, 34 / SCREEN_CH * SCREEN_H),
  new THREE.MeshBasicMaterial({ map: screenBtnTex.tex, transparent: true, toneMapped: false, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }));
screenBtn.visible = false; screen.add(screenBtn);
function placeScreenBtn(x, y) { screenBtn.position.set((x / SCREEN_CW - 0.5) * SCREEN_W, (0.5 - (y + 17) / SCREEN_CH) * SCREEN_H, 0.002); screenBtn.visible = true; }
let screenSig = "";
document.fonts?.ready.then(() => { screenSig = ""; drawScreenBtn(); });
const DOCK_COLORS = [["#64d2ff", "#0a84ff"], ["#ffd60a", "#ff9f0a"], ["#bf5af2", "#5e5ce6"], ["#8e8e93", "#48484a"], ["#30d158", "#00a86b"]];
function drawScreen(t) {
  const g = screenCanvas.g, W = SCREEN_CW, H = SCREEN_CH;
  screenBtn.visible = false;
  g.setTransform(SCREEN_PX, 0, 0, SCREEN_PX, 0, 0);
  // Wallpaper: Sijo's photo (cover-cropped, keeping him in frame); the original colour blobs until it has loaded
  if (wallImg.complete && wallImg.naturalWidth) {
    const iw = wallImg.naturalWidth, ih = wallImg.naturalHeight, k = Math.max(W / iw, H / ih);
    const sw = W / k, sh = H / k, sx = (iw - sw) * WALL_FOCUS[0], sy = (ih - sh) * WALL_FOCUS[1];
    g.drawImage(wallImg, sx, sy, sw, sh, 0, 0, W, H);
  } else {
    g.fillStyle = "#4b3fd1"; g.fillRect(0, 0, W, H);
    const blobs = [[0.15, 0.25, "#7d6cff"], [0.85, 0.15, "#ff8fb1"], [0.8, 0.9, "#ffb36b"], [0.2, 0.95, "#3fc6ff"], [0.5, 0.5, "#e46aa0"]];
    blobs.forEach(([bx, by, c], i) => {
      const x = (bx + Math.sin(t * 0.25 + i) * 0.04) * W, y = (by + Math.cos(t * 0.2 + i * 2) * 0.04) * H;
      const rg = g.createRadialGradient(x, y, 0, x, y, W * 0.55);
      rg.addColorStop(0, c); rg.addColorStop(1, c + "00");
      g.fillStyle = rg; g.fillRect(0, 0, W, H);
    });
  }
  const dark = false;   // the screen uses the light glass look
  if (dark) { g.fillStyle = "rgba(0,0,0,0.28)"; g.fillRect(0, 0, W, H); }
  // Menu bar — transparent, text straight on the wallpaper; same proportions as the Mac desktop (menu bar = notch height)
  const mbH = H * NOTCH.h, mbY = mbH / 2, k = H / 760;   // k: the desktop's 760 px-tall screen → this canvas
  g.save(); g.shadowColor = "rgba(0,0,0,0.35)"; g.shadowBlur = 4;
  g.fillStyle = "#fff"; g.textBaseline = "middle"; g.textAlign = "left";
  if (screenLogo.complete && screenLogo.naturalWidth) { const lh = 15 * k, lw = lh * screenLogo.naturalWidth / screenLogo.naturalHeight; g.drawImage(screenLogo, 22 * k, mbY - lh / 2, lw, lh); }
  else { g.font = `800 ${13 * k}px ${UI}`; g.fillText("SJ", 22 * k, mbY); }
  g.font = `700 ${13 * k}px ${UI}`; g.fillText("Portfolio", 74 * k, mbY);
  g.font = `400 ${13 * k}px ${UI}`;
  ["File", "Edit", "View", "Go", "Window", "Help"].forEach((m, i) => g.fillText(m, (172 + [0, 50, 102, 158, 202, 262][i]) * k, mbY));
  g.textAlign = "right";
  g.fillText(new Date().toLocaleTimeString([], { hour: "numeric", minute: "2-digit" }), W - 22 * k, mbY);
  g.restore();
  // glass helper: tinted fill + bright top highlight + darker edge
  const glass = (x, y, w, h, r, fill) => {
    g.save(); g.shadowColor = "rgba(0,0,0,0.32)"; g.shadowBlur = 34; g.shadowOffsetY = 12;
    g.fillStyle = fill; rr(g, x, y, w, h, r); g.fill(); g.restore();
    g.strokeStyle = dark ? "rgba(0,0,0,0.5)" : "rgba(0,0,0,0.12)"; g.lineWidth = 1; rr(g, x + 0.5, y + 0.5, w - 1, h - 1, r); g.stroke();
    const hl = g.createLinearGradient(0, y, 0, y + 14); hl.addColorStop(0, dark ? "rgba(255,255,255,0.28)" : "rgba(255,255,255,0.95)"); hl.addColorStop(1, "rgba(255,255,255,0)");
    g.strokeStyle = hl; g.lineWidth = 1.5; rr(g, x + 1, y + 1, w - 2, h - 2, r - 1); g.stroke();
  };
  // Dock — glass shelf, layered glass icons
  const n = DOCK_COLORS.length, ds = 38, dg = 8, dw = n * ds + (n - 1) * dg + 22, dx = (W - dw) / 2, dy = H - 58;
  glass(dx, dy, dw, 52, 18, dark ? "rgba(40,40,46,0.55)" : "rgba(255,255,255,0.32)");
  DOCK_COLORS.forEach(([a, b], i) => {
    const x = dx + 11 + i * (ds + dg), y = dy + 7;
    const lg = g.createLinearGradient(x, y, x, y + ds); lg.addColorStop(0, a); lg.addColorStop(1, b);
    g.fillStyle = lg; rr(g, x, y, ds, ds, 10); g.fill();
    const sh = g.createLinearGradient(x, y, x + ds, y + ds); sh.addColorStop(0, "rgba(255,255,255,0.45)"); sh.addColorStop(0.45, "rgba(255,255,255,0)");
    g.fillStyle = sh; rr(g, x, y, ds, ds, 10); g.fill();
  });
  const ink = dark ? "#f5f5f7" : "#1d1d1f", ink2 = dark ? "#aeaeb2" : "#6e6e73";
  // Centre window — glass, larger corners, sidebar to the edge, controls on the sidebar
  if (screenMode === "idle") {
    const bw = 360, bh = 210, bx = W - bw - 24, by = 116;   // v155: narrower and further right, so Sijo in the wallpaper stays clear of it
    glass(bx, by, bw, bh, 22, dark ? "rgba(34,34,38,0.88)" : "rgba(250,250,252,0.9)");
    g.fillStyle = dark ? "rgba(70,70,78,0.55)" : "rgba(228,228,236,0.75)"; rr(g, bx + 6, by + 6, 92, bh - 12, 16); g.fill();
    ["#ff5f57", "#febc2e", "#28c840"].forEach((c, i) => { g.fillStyle = c; g.beginPath(); g.arc(bx + 22 + i * 17, by + 24, 5.5, 0, 7); g.fill(); });
    g.fillStyle = ink2; [52, 76, 100, 124].forEach((yy) => { rr(g, bx + 18, by + yy, 60, 9, 4.5); g.fill(); });
    const cx = bx + 98 + (bw - 98) / 2;
    g.textAlign = "center"; g.fillStyle = ink;
    g.font = `700 32px ${UI}`; g.fillText(`Hi, I'm ${S.name.split(" ")[0]}.`, cx, by + 84);
    g.font = `400 14px ${UI}`; g.fillStyle = ink2; g.fillText(S.title, cx, by + 114);
    placeScreenBtn(cx, by + 138);   // v145: the pulsing button is the screenBtn overlay
  } else if (screenMode === "typing") {
    const bw = 440, bh = 170, bx = W - bw - 44, by = 130;
    glass(bx, by, bw, bh, 22, "rgba(28,28,30,0.92)");
    ["#ff5f57", "#febc2e", "#28c840"].forEach((c, i) => { g.fillStyle = c; g.beginPath(); g.arc(bx + 22 + i * 17, by + 22, 5.5, 0, 7); g.fill(); });
    g.fillStyle = "#a1a1a6"; g.textAlign = "center"; g.font = `600 12px ${UI}`; g.fillText("Terminal", bx + bw / 2, by + 22);
    g.fillStyle = "#f5f5f7"; g.textAlign = "left"; g.font = `500 20px "SF Mono", Menlo, monospace`;
    g.fillText("sijo@desk ~ % " + typed + (Math.floor(t * 3) % 2 ? "▍" : ""), bx + 24, by + 74);
  }
  // Notch (MacBook Air): flared top corners, rounded bottom, camera — the same shape as the Mac desktop's
  const nw = W * NOTCH.w, nh = mbH, nr = nh * NOTCH.r, fl = nh * 0.28, nx = (W - nw) / 2;
  g.fillStyle = "#050506"; g.beginPath();
  g.moveTo(nx - fl, 0); g.quadraticCurveTo(nx, 0, nx, fl);
  g.lineTo(nx, nh - nr); g.quadraticCurveTo(nx, nh, nx + nr, nh);
  g.lineTo(nx + nw - nr, nh); g.quadraticCurveTo(nx + nw, nh, nx + nw, nh - nr);
  g.lineTo(nx + nw, fl); g.quadraticCurveTo(nx + nw, 0, nx + nw + fl, 0); g.closePath(); g.fill();
  const cam = g.createRadialGradient(W / 2 - nh * 0.06, nh * 0.44, 0, W / 2, nh * 0.5, nh * 0.18);
  cam.addColorStop(0, "#2a3a5c"); cam.addColorStop(1, "#0b0f18"); g.fillStyle = cam;
  g.beginPath(); g.arc(W / 2, nh * 0.5, nh * 0.17, 0, 7); g.fill();
  // rounded top display corners (the glass bezel shows through)
  const cr = 18 * k; g.fillStyle = "#0b0b0c";
  for (const sx of [0, 1]) { g.beginPath(); const x0 = sx ? W : 0, dir = sx ? -1 : 1;
    g.moveTo(x0, 0); g.lineTo(x0 + dir * cr, 0); g.quadraticCurveTo(x0, 0, x0, cr); g.closePath(); g.fill(); }
  screenCanvas.tex.needsUpdate = true;
}
function typeOnScreen() {
  const msg = "hello, world! I'm " + S.name.split(" ")[0] + " :)";
  screenMode = "typing"; typed = "";
  clearInterval(typeTimer);
  typeTimer = setInterval(() => {
    typed = msg.slice(0, typed.length + 1);
    if (typed.length % 2) Sound.hover();
    if (typed === msg) { clearInterval(typeTimer); setTimeout(() => (screenMode = "idle"), 1800); }
  }, 70);
}

/* ───────────────────────── Camera moves ───────────────────────── */
let tween = null;
// cubic-bezier easing (same curves CSS uses) — Apple-style motion
const EASE_IN_OUT = bezier(0.45, 0, 0.15, 1);  // gentle start, long soft landing (camera fly-ins)
const EASE_APPLE = bezier(0.32, 0.72, 0, 1);    // Apple's standard "out" curve
// Camera moves glide like a real camera: the look-at point slides, the viewing direction swings along an arc
// (spherical interpolation) and the distance changes logarithmically, so a dolly-in feels even all the way.
const _qa = new THREE.Quaternion(), _qb = new THREE.Quaternion(), _ofs = new THREE.Vector3(), _z = new THREE.Vector3(0, 0, 1);
function moveCamera(toPos, toTarget, toZoom, dur = 1100, done, ease = EASE_IN_OUT) {
  const from = { pos: camera.position.clone(), target: controls.target.clone(), zoom: camera.zoom };
  const offA = from.pos.clone().sub(from.target), offB = toPos.clone().sub(toTarget);
  const lenA = Math.max(offA.length(), 1e-3), lenB = Math.max(offB.length(), 1e-3);
  _qa.setFromUnitVectors(_z, offA.clone().normalize()); _qb.setFromUnitVectors(_z, offB.clone().normalize());
  const qa = _qa.clone(), qb = _qb.clone();
  const start = performance.now();
  controls.enabled = false;
  tween = (now) => {
    let k = Math.min(1, (now - start) / (reduced ? 1 : dur));
    const e = ease(k);
    controls.target.lerpVectors(from.target, toTarget, e);
    _ofs.copy(_z).applyQuaternion(new THREE.Quaternion().slerpQuaternions(qa, qb, e)).multiplyScalar(Math.exp(Math.log(lenA) + (Math.log(lenB) - Math.log(lenA)) * e));
    camera.position.copy(controls.target).add(_ofs);
    if (k === 1) camera.position.copy(toPos);
    camera.zoom = THREE.MathUtils.lerp(from.zoom, toZoom, e);
    camera.updateProjectionMatrix();
    if (k === 1) { tween = null; controls.enabled = true; done && done(); }
  };
}
let booting = false;
// the laptop screen's rectangle on the page, in CSS pixels
function screenRect() {
  const xs = [], ys = [];
  for (const [sx, sy] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
    const p = new THREE.Vector3(sx * SCREEN_W / 2, sy * SCREEN_H / 2, 0).applyMatrix4(screen.matrixWorld).project(camera);
    xs.push((p.x + 1) / 2 * innerWidth); ys.push((1 - p.y) / 2 * innerHeight);
  }
  const l = Math.min(...xs), t = Math.min(...ys);
  return { left: l, top: t, width: Math.max(...xs) - l, height: Math.max(...ys) - t };
}
let returning = false, pendingBoot = null;   // v158: a nav click while the camera flies back from the Mac waits for it, instead of being dropped
function boot(app) {
  if (booting) { if (returning || window.OS.isClosing?.()) pendingBoot = app || "about"; return; }   // ?. : a stale cached os.js may lack it
  booting = true;
  Sound.boot();
  hideTooltip();
  $("#hint").style.opacity = 0;
  coachDone(); guideDone();
  if (STILL) { window.OS.open(app, () => { booting = false; $("#hint").style.opacity = ""; }, screenRect()); return; }   // v146: no flight on the still desk
  const screenWorld = new THREE.Vector3();
  screen.getWorldPosition(screenWorld);
  const v = THREE.MathUtils.degToRad(camera.fov), hf = 2 * Math.atan(Math.tan(v / 2) * camera.aspect);
  const d = Math.max((SCREEN_H * 1.15) / 2 / Math.tan(v / 2), (SCREEN_W * 1.15) / 2 / Math.tan(hf / 2));
  const normal = new THREE.Vector3();
  screen.getWorldDirection(normal);
  controls.minDistance = 0;   // let the camera fly right up to the screen (zoom limits would stop it short)
  moveCamera(screenWorld.clone().addScaledVector(normal, d), screenWorld, 1, 1250, () => {
    // hand-off: the desktop grows out of exactly where the laptop screen is on your display
    window.OS.open(app, () => {
      setRoomView(false); returning = true;
      moveCamera(HOME.pos, HOME.target, HOME.zoom, 1150, () => {
        booting = false; returning = false; setZoomLimits(); $("#hint").style.opacity = "";
        if (pendingBoot) { const a = pendingBoot; pendingBoot = null; boot(a); }
      }, EASE_APPLE);
    }, screenRect());
  });
}

/* ───────────────────────── Hover + click ───────────────────────── */
const ray = new THREE.Raycaster();
const ptr = new THREE.Vector2();
let hovered = null, downAt = null;
const tip = $("#tooltip");
function hideTooltip() { tip.classList.remove("show"); $("#stage").classList.remove("pointer"); }
function pick(e) {
  ptr.set((e.clientX / innerWidth) * 2 - 1, -(e.clientY / innerHeight) * 2 + 1);
  ray.setFromCamera(ptr, camera);
  const hits = ray.intersectObjects(hoverables, true);
  for (const h of hits) {
    let o = h.object;
    while (o && !o.userData.hover) o = o.parent;
    if (o) return o;
  }
  return null;
}
// v144: hover hit-testing runs at most once per frame (Windows mice send up to 1000 moves a second, and testing the
// animated cat moves every vertex of her body), and never while a button is held (that's a drag, not a hover)
let moveEvt = null, moveQueued = false;
renderer.domElement.addEventListener("pointermove", (e) => {
  if (booting || tween || e.pointerType === "touch") return;   // a moving finger is a drag — no hover states on touch
  if (e.buttons) { if (hovered) { hovered = null; hideTooltip(); } return; }
  moveEvt = e;
  if (!moveQueued) { moveQueued = true; requestAnimationFrame(() => { moveQueued = false; if (moveEvt && !booting && !tween) hoverAt(moveEvt); }); }
});
function hoverAt(e) {
  const o = pick(e);
  if (o !== hovered) {
    hovered = o;
    if (o) Sound.hover();
    if (o && o.userData.caseSlug) window.OS.warmCase?.(o.userData.caseSlug);
  }
  if (o) {
    tip.textContent = o.userData.hover.label;
    tip.style.left = e.clientX + "px"; tip.style.top = e.clientY + "px";
    tip.classList.add("show");
    $("#stage").classList.add("pointer");
  } else hideTooltip();
}
renderer.domElement.addEventListener("pointerdown", (e) => (downAt = [e.clientX, e.clientY]));
renderer.domElement.addEventListener("pointerup", (e) => {
  if (!downAt || booting) return;
  const moved = Math.hypot(e.clientX - downAt[0], e.clientY - downAt[1]);
  downAt = null;
  if (moved > (e.pointerType === "touch" ? 12 : 6)) return; // that was a drag, not a click
  const o = pick(e);
  if (!o) return;
  if (e.pointerType === "touch") {   // touch has no hover: show the label and lift briefly, then let them go
    hovered = o;
    tip.textContent = o.userData.hover.label;
    tip.style.left = e.clientX + "px"; tip.style.top = e.clientY + "px";
    tip.classList.add("show");
    clearTimeout(tapTimer);
    tapTimer = setTimeout(() => { hovered = null; hideTooltip(); }, 1200);
  }
  if (STILL) stillUntil = performance.now() + 2500;   // v146: let a reaction (cat, ball, curtains) play on the still desk
  if (window.SJT) SJT.event("desk-" + String(o.userData.hover.label || "item").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 40));
  o.userData.hover.onClick();
});
let tapTimer = 0;
renderer.domElement.addEventListener("pointerleave", (e) => { if (e.pointerType !== "touch") { hovered = null; hideTooltip(); } });   // a lifted finger "leaves" too — tap labels clear on their own timer

// Zoom button
// Zoom button: step back to see the whole room (and play with the ball) / come back to the desk close-up
let roomView = false;
function setRoomView(on) {
  roomView = on;
  $("#zoomIcon").setAttribute("d", on ? "M20 20l-3.5-3.5M8 11h6M11 8v6" : "M20 20l-3.5-3.5M8 11h6");
  $("#zoomBtn").setAttribute("aria-label", on ? "Back to the desk close-up" : "Step back to see the room");
}
// Zooming OUT always ends centred: pulling back past the start view glides into the centred room view
// (the start view looks from the right, so a plain dolly-out drifted left). Zoom-to-cursor only applies when
// zooming in — zooming out toward/away from the cursor also pushed the view sideways.
// Zooming IN — from anywhere on the screen — always heads for the laptop: the orbit centre glides onto the
// laptop screen while the camera dollies in (instead of zooming toward the cursor).
controls.zoomToCursor = false;
const laptopFocus = new THREE.Vector3();
let focusUntil = 0;
function focusLaptop() { screen.getWorldPosition(laptopFocus); focusUntil = performance.now() + 900; }
let zoomOutUntil = 0;   // set only by a real zoom-out gesture (scroll down / pinch together)
renderer.domElement.addEventListener("wheel", (e) => { if (e.deltaY < 0) focusLaptop(); else if (e.deltaY > 0) zoomOutUntil = performance.now() + 600; }, { capture: true, passive: true });
let pinchStart = 0;
renderer.domElement.addEventListener("touchstart", (e) => { if (e.touches.length === 2) pinchStart = Math.hypot(e.touches[0].clientX - e.touches[1].clientX, e.touches[0].clientY - e.touches[1].clientY); }, { capture: true, passive: true });
renderer.domElement.addEventListener("touchmove", (e) => {
  if (e.touches.length !== 2 || !pinchStart) return;
  const d = Math.hypot(e.touches[0].clientX - e.touches[1].clientX, e.touches[0].clientY - e.touches[1].clientY);
  if (d > pinchStart + 4) focusLaptop(); else if (d < pinchStart - 4) zoomOutUntil = performance.now() + 600;
}, { capture: true, passive: true });
controls.addEventListener("change", () => {
  if (tween || booting || roomView || performance.now() > zoomOutUntil) return;   // only a real zoom-out gesture switches views
  if (camera.position.distanceTo(controls.target) > HOME.dist * 1.12) { setRoomView(true); moveCamera(ROOM.pos, ROOM.target, 1, 900); }
});
$("#zoomBtn").addEventListener("click", () => {
  if (booting) return;
  setRoomView(!roomView);
  Sound.click();
  const v = roomView ? ROOM : HOME;
  moveCamera(v.pos, v.target, 1, 900);
});

let wiggleT = -1, wiggleObj = null;
function wiggle(o) { wiggleObj = o; wiggleT = 0; }

/* ───────────────────────── "Click the laptop" pointer (until it's opened this visit) ───────────────────────── */
const coach = $("#coach"), coachAnchor = new THREE.Vector3();
let coachOn = true;   // shown on every visit/refresh until the laptop is opened in this visit
function coachShow() { if (coachOn) coach.hidden = false; }
function coachDone() { coachOn = false; coach.hidden = true; }
// While the view is being dragged/rotated (or easing to a stop) the pointer fades out instead of sliding
// around with the laptop; it fades back in once the camera has been still for a moment.
const lastCamPos = new THREE.Vector3(), lastCamQ = new THREE.Quaternion();
let camStillSince = 0;
function placeCoach() {
  if (coach.hidden) return;
  const now = performance.now();
  if (camera.position.distanceToSquared(lastCamPos) > 1e-6 || 1 - Math.abs(camera.quaternion.dot(lastCamQ)) > 1e-7) camStillSince = now;
  lastCamPos.copy(camera.position); lastCamQ.copy(camera.quaternion);
  const settling = now - camStillSince < 350;
  // Pin the arrow tip to the middle of the lid's top edge (centred on the laptop, pointing down at the screen);
  // if that would sit under the top menu pill, drop it onto the upper part of the screen instead.
  const at = (ly) => { screen.localToWorld(coachAnchor.set(0, ly, 0)).project(camera); return [(coachAnchor.x + 1) / 2 * innerWidth, (1 - coachAnchor.y) / 2 * innerHeight - 4]; };
  let [x, y] = at(SCREEN_H / 2 + 0.3);
  if (y < 120) [x, y] = at(SCREEN_H * 0.3);
  coach.style.opacity = booting || tween || settling || coachAnchor.z > 1 || y < 110 ? 0 : 1;   // never while moving, never under the top menu pill
  if (settling) return;   // keep it parked where it was while it fades out
  coach.style.transform = `translate(${x}px, ${y}px) translate(-50%, -100%)`;
}

/* ───────────────────────── Loop ───────────────────────── */
// Weak GPUs (budget phones, old laptops): if the desk renders below ~35 fps, step quality down —
// first render at 1× pixel density, then drop the lamp's shadows and halve the sun's shadow map.
// Only judged once things have settled (≥4 s after the desk appears, not while the camera is flying or models are
// fading in) — the first seconds include shader compiles and made phones look slow, dropping them to 1× (blurry).
const perf = { dts: [], step: 0, from: 0, fast: 0, need: 3, upAt: -1e9 };
if (LIGHT_GPU) { perf.step = 2; lampLight.castShadow = false; sun.shadow.mapSize.set(1024, 1024); }
let softwareApplied = false;
function adaptQuality(dt) {
  if (SOFTWARE_GL && !softwareApplied) { softwareApplied = true; perf.step = 3; lampLight.castShadow = false; renderer.shadowMap.enabled = false; scene.traverse((o) => { if (o.material) [].concat(o.material).forEach((x) => (x.needsUpdate = true)); }); console.info("Software 3D detected (" + GPU_NAME + (CPU_3D ? ", browser reports CPU drawing" : "") + "): lightest quality"); return; }
  if (STILL || document.hidden || dt > 2500 || tween || fading.length) return;   // ignore pauses + busy moments
  const now = performance.now();
  if (!perf.from) perf.from = now + 1200;
  if (now < perf.from) return;
  perf.dts.push(dt);
  if (perf.dts.length < 40) return;
  const median = perf.dts.sort((a, b) => a - b)[20];
  perf.dts = []; perf.last = median;
  // v159: during use only the resolution moves, in small steps, and it comes back. A heavier moment (the room view, a busy
  // tab) used to lower it for good, which is why the desk looked soft after zooming out and in. Shadows are settled once,
  // at load (GPU test). Never below 1.25× on Retina screens and phones, so the desk stays crisp.
  const cur = renderer.getPixelRatio(), top = perf.top || (perf.top = cur);
  const floor = devicePixelRatio >= 2 ? 1.25 : 0.85;
  const levels = [...new Set([top, 1.75, 1.5, 1.25, 1, 0.85].filter((p) => p <= top + 1e-3 && p >= Math.min(floor, top) - 1e-3))].sort((a, b) => b - a);
  const k = levels.findIndex((p) => Math.abs(p - cur) < 0.01);
  const set = (p, why) => { renderer.setPixelRatio(p); renderer.setSize(innerWidth, innerHeight); shadowDirty = true; perf.fast = 0; console.info(why + " (" + p + "×)"); };
  if (median >= 19) {   // under ~50 fps: one step sharper→smoother
    if (k >= 0 && k < levels.length - 1) {
      if (now - perf.upAt < 10000) perf.need = Math.min(48, perf.need * 2);   // the last step up was too much: wait longer before the next try
      set(levels[k + 1], "Lowered 3D resolution for smoother motion"); perf.step = Math.max(perf.step, 1);
    }
    return;
  }
  // running at full frame rate (~55 fps or better; frames can't come faster than the screen refreshes, so this is the
  // headroom signal): after a run of fast windows, one step sharper again. A step that proves too heavy doubles the wait.
  if (k > 0 && median < 18) { if (++perf.fast >= perf.need) { set(levels[k - 1], "Raised 3D resolution again"); perf.upAt = now; } }
  else perf.fast = 0;
}

const clock = new THREE.Clock();
let lastScreen = 0, lastNow = 0;
let debugCam = null;   // test hook: a fixed camera for screenshots (Desk.debugView)
let STILL = SOFTWARE_GL, stillUntil = 0;   // v146: the still desk — 3D drawn on the CPU (acceleration off / GPU blocked) is never smooth, so the desk is drawn only when something changes
let welcomeHold = false;   // v141: the 3D room is paused while the welcome card shows a still of it
function loop(now) {
  requestAnimationFrame(loop);
  if (welcomeHold) { lastNow = now; return; }
  if (STILL && !tween && !booting && now > stillUntil) { lastNow = now; return; }   // v146: still desk — draw only around a change
  // the Mac desktop covers the scene: skip rendering it (saves battery; the last frame stays on screen)
  if (window.OS.isCovering?.()) { lastNow = now; return; }   // ?. — a stale cached os.js may not have it
  const t = clock.getElapsedTime();
  const dt = lastNow ? now - lastNow : 1000 / 60;
  const f = Math.min(3, dt / (1000 / 60)) || 1;   // frame-rate independence: 1 at 60 fps
  lastNow = now;
  if (now < focusUntil && !tween && !booting) controls.target.lerp(laptopFocus, Math.min(1, 0.12 * f));   // zoom-in heads for the laptop
  adaptQuality(dt);
  if (fading.length) stepFades(now);
  stepDay(now);
  stepAstro(1 / 60);
  stepCard(t);
  stepCat(now, dt);
  stepSijo(now, dt, t);
  dustPts.material.uniforms.uT.value = t; dustPts.material.uniforms.uPx.value = renderer.domElement.height * 0.9;
  if (tween) tween(now);
  controls.dampingFactor = 1 - Math.pow(1 - 0.08, f);   // v144: the same glide at 30, 60 or 144 fps (fixed 0.08 felt sluggish at low frame rates)
  if (!debugCam) { controls.update(); keepInsideRoom(); }

  // hover lift / scale
  for (const o of hoverables) {
    const h = o.userData.hover;
    const target = o === hovered && !booting ? 1 : 0;
    h.lift += (target - h.lift) * (1 - Math.pow(0.82, f));   // same feel at 60 or 120 fps
    if (o === cat) continue;   // Shea reacts with her head and tail instead (scaling her would stretch her IK-pinned legs)
    if (h.raise) o.position.y = h.baseY + h.lift * h.raise;
  }
  btnCap.material.emissiveIntensity = 0.25 + (Math.sin(t * 3) * 0.5 + 0.5) * 0.6;

  for (let i = hearts.length - 1; i >= 0; i--) {
    const h = hearts[i], d = h.userData;
    if ((d.delay -= f / 60) > 0) { h.material.opacity = 0; continue; }
    d.life += f / 60;
    h.position.y += 0.025 * f; h.position.x += (d.vx + Math.sin(d.life * 6) * 0.006) * f;
    h.material.opacity = Math.max(0, 1 - d.life / 1.4);
    if (d.life > 1.4) { scene.remove(h); h.material.dispose(); hearts.splice(i, 1); }
  }
  if (ball && (airborne || bouncing)) {   // v149: floaty arcade gravity while in play; a couple of small bounces when it lands
    ballVY -= (airborne ? ballG : 0.03) * f;
    ball.position.y += ballVY * f;
    ball.position.z += (ballZ - ball.position.z) * Math.min(1, 0.12 * f);
    ball.children[0].rotation.x += (airborne ? 0.08 : 0.04) * f;
    if (STILL) stillUntil = performance.now() + 300;     // the still desk keeps drawing while the ball is moving
    if (ball.position.y <= ballY0 && airborne && !landAt) landAt = performance.now();
    if (ball.position.y <= ballY0 && airborne && performance.now() - landAt < 150) { ball.position.y = ballY0; ballVY = Math.min(ballVY, 0); }   // a moment's grace: a scoop off the floor still saves it
    else if (ball.position.y <= ballY0) {
      ball.position.y = ballY0;
      if (airborne) {                                     // it touched the floor: the round ends
        airborne = false;
        const best = keepy > keepyBest; if (best) { keepyBest = keepy; try { localStorage.setItem("keepy", keepyBest); } catch (_) {} }
        gamePill(`${keepy} keepy-up${keepy === 1 ? "" : "s"}`, best && keepy > 1 ? "New best!" : `Best ${keepyBest} · tap the ball to go again`);
        clearTimeout(gamePillT); gamePillT = setTimeout(() => $("#gamePill") && $("#gamePill").classList.remove("on"), 3600);
        ballZ = 6.2; ballVX *= 0.5; Sound.land();
      }
      landAt = 0;
      if (ballVY < -0.09) { ballVY = -ballVY * 0.38; bouncing = true; } else { ballVY = 0; bouncing = false; }
    }
  } else if (ball && Math.abs(ball.position.z - ballZ) > 0.01) ball.position.z += (ballZ - ball.position.z) * Math.min(1, 0.05 * f);
  if (ball && Math.abs(ballVX) > 0.001) {
    ball.position.x += ballVX * f;
    ball.children[0].rotation.z -= ballVX * f / BALL_R;
    ballVX *= Math.pow(airborne ? 0.995 : 0.985, f);
    const BX0 = X0 + 0.8 + BALL_R + 0.05, BX1 = CX0 - BALL_R - 0.05;   // rolls under the desk front, between the left panel and the cubby
    if (ball.position.x < BX0) { ball.position.x = BX0; ballVX = Math.abs(ballVX) * 0.75; }
    if (ball.position.x > BX1) { ball.position.x = BX1; ballVX = -Math.abs(ballVX) * 0.75; }
  }
  if (wiggleT >= 0) {
    wiggleT += 0.06 * f;
    wiggleObj.rotation.z = Math.sin(wiggleT * 9) * 0.08 * Math.max(0, 1 - wiggleT);
    if (wiggleT > 1) { wiggleObj.rotation.z = 0; wiggleT = -1; }
  }
  // v145: redraw the laptop screen only when what it shows changes (mode, typed text, caret, the minute, images loaded)
  const sig = screenMode + typed + (screenMode === "typing" ? Math.floor(t * 3) % 2 : "") + "|" + Math.floor(Date.now() / 60000) + "|" + (wallImg.complete ? "w" : Math.floor(t * 4)) + (screenLogo.complete ? "l" : "");
  if (sig !== screenSig && now - lastScreen > 33) { drawScreen(t); lastScreen = now; screenSig = sig; }
  if (screenBtn.visible) screenBtn.material.opacity = 0.85 + Math.sin(t * 3) * 0.15;
  placeCoach();
  if (shadowDirty || ++shadowTick % (dragging ? 6 : 2) === 0) { renderer.shadowMap.needsUpdate = true; shadowDirty = false; }
  draw(f);
}
controls.addEventListener("start", () => { dragging = true; });
controls.addEventListener("end", () => { dragging = false; shadowDirty = true; });

addEventListener("resize", () => {
  renderer.setSize(innerWidth, innerHeight);
  fitCamera();
  setZoomLimits(); placeLeaf();
  if (!booting && !tween) { const v = roomView ? ROOM : HOME; camera.position.copy(v.pos); controls.target.copy(v.target); camera.zoom = 1; camera.updateProjectionMatrix(); }
  if (started) renderer.render(scene, camera);   // setSize clears the canvas; repaint even if the loop is paused behind the desktop
});

/* ───────────────────────── Downloaded models (cat, football) ─────────────────────────
   All three are small meshopt-compressed GLBs (see HANDOVER §14). Their downloads were started at
   the top of this file (fetchAsset); here they're parsed and placed.                            */
const gltfLoader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
const loadGLB = async (url) => gltfLoader.parseAsync(await fetchAsset(url), "");
// Models that arrive after the desk is already showing fade in instead of popping
function reveal(obj) {
  scene.add(obj);
  if (!started || reduced) return;
  const mats = new Set();
  obj.traverse((m) => { if (m.isMesh) mats.add(m.material); });
  const list = [...mats].map((m) => ({ m, transparent: m.transparent, opacity: m.opacity }));
  list.forEach(({ m }) => { m.transparent = true; m.opacity = 0; m.needsUpdate = true; });
  fading.push({ list, start: performance.now() });
}
function stepFades(now) {
  for (let i = fading.length - 1; i >= 0; i--) {
    const k = Math.min(1, (now - fading[i].start) / 600);
    fading[i].list.forEach((x) => { x.m.opacity = x.opacity * k; });
    if (k === 1) { fading[i].list.forEach((x) => { x.m.transparent = x.transparent; x.m.needsUpdate = true; }); fading.splice(i, 1); }
  }
}
const shadowsOn = (o) => o.traverse((m) => { if (m.isMesh) { m.castShadow = m.receiveShadow = true; } });
// glTF UVs are top-down, so textures loaded separately must not be flipped
const loadTex = (url, srgb = false) => fetchAsset(url).then((img) => {
  const t = new THREE.Texture(img);
  t.flipY = false; t.needsUpdate = true;
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = renderer.capabilities.getMaxAnisotropy();
  return t;
});

// Fur texture recoloured to ginger: keep the light/dark detail, remap it onto a ginger ramp
function gingerize(img) { return recolor(img, [96, 44, 14], [210, 122, 56], [250, 222, 184]); }
function recolor(img, dark, mid, light) {
  const c = document.createElement("canvas"); c.width = img.width; c.height = img.height;
  const g = c.getContext("2d", { willReadFrequently: true }); g.drawImage(img, 0, 0);
  const d = g.getImageData(0, 0, c.width, c.height), px = d.data;
  for (let i = 0; i < px.length; i += 4) {
    let l = (0.299 * px[i] + 0.587 * px[i + 1] + 0.114 * px[i + 2]) / 255;
    l = Math.min(1, Math.max(0, (l - 0.06) * 1.4));
    const [a, b, k] = l < 0.6 ? [dark, mid, l / 0.6] : [mid, light, (l - 0.6) / 0.4];
    px[i] = a[0] + (b[0] - a[0]) * k; px[i + 1] = a[1] + (b[1] - a[1]) * k; px[i + 2] = a[2] + (b[2] - a[2]) * k;
  }
  g.putImageData(d, 0, 0);
  const t = new THREE.CanvasTexture(c);
  t.flipY = false;
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = renderer.capabilities.getMaxAnisotropy();
  return t;
}
const CAT_HEIGHT = 5.8; // ≈29 cm to the top of the head — a real adult female cat next to the 14" MacBook Pro
const CAT_FACING = -1.15; // her spot: side-on in front of the speaker, looking towards the laptop
/* Shea, kept deliberately simple (Sijo, v84): a rigged model (models/cat/shea.glb) that stands still at her spot by the
   laptop; only her head and neck (looking around, looking at you when you hover over her), her tail (a gentle sway) and
   her breathing move. Petting her = purr + meow (chin lifts) + hearts. No walking, sitting or leg animation, so her
   legs can never glitch. (cat.js still has the walk/sit/jump code; it is not used.) Reduced motion: only petting reacts. */
const CAT_SPOT = { desk: new THREE.Vector3(6.4, 0, 0) };
const levelAt = (x, z) => (x > X0 + 0.2 && x < X1 - 0.2 && z > Z0 + 0.2 && z < Z1 - 0.2 ? 0 : FLOOR_Y);   // desk top or floor
const groundAt = levelAt;
let shea = null, catGaze = null, catGazeUntil = 0;
async function loadCat() {
  const [gltf, diffuse, bump] = await Promise.all([loadGLB(MODEL.shea), loadTex(MODEL.catDiffuse), loadTex(MODEL.catBump)]);
  const fur = new THREE.MeshStandardMaterial({ map: gingerize(diffuse.image), bumpMap: bump, bumpScale: 2, roughness: 0.9 });
  diffuse.dispose();
  gltf.scene.traverse((m) => { if (m.isMesh) m.material = fur; });
  const { createCat } = await import(`./cat.js?v=${BUILD}`);
  shea = createCat({ gltf, height: CAT_HEIGHT, groundAt, levelAt });
  shea.place(CAT_SPOT.desk, CAT_FACING);
  shea.idleLook = catIdleLook; shea.onMeow = () => Sound.meow();
  shea.update(1 / 60);
  reveal(shea.holder);
  cat = interactive(shea.holder, "Shea says: pet me?", petCat);
  // v144: hit-test Shea with her bounding box, not her skinned mesh (that moves every vertex on each test and stalled weak CPUs)
  { const box = new THREE.Box3(), at = new THREE.Vector3();
    shea.holder.traverse((m) => { if (m.isMesh) m.raycast = function (rc, out) {
      if (!m.geometry.boundingBox) m.geometry.computeBoundingBox();
      box.copy(m.geometry.boundingBox).applyMatrix4(m.matrixWorld);
      if (rc.ray.intersectBox(box, at)) out.push({ distance: rc.ray.origin.distanceTo(at), point: at.clone(), object: m });
    }; }); }
}
// where she looks while resting: mostly the laptop, sometimes the visitor, now and then the phone or the window
function catIdleLook(t, attention) {
  if (attention) return camera.position;
  const now = performance.now();
  if (!catGaze || now > catGazeUntil) {
    const r = Math.random(), sp = new THREE.Vector3(); screen.getWorldPosition(sp);
    catGaze = r < 0.5 ? sp : r < 0.75 ? camera.position.clone() : r < 0.88 ? new THREE.Vector3(-4.3, 0, 4.5) : new THREE.Vector3(WX, 6, 18);
    catGazeUntil = now + 2500 + Math.random() * 4000;
  }
  return catGaze;
}
let catManual = false;   // test hook: Desk.catStep() advances her in fixed steps for frame-exact captures
function stepCat(now, dt) {
  if (!shea || catManual) return;
  if (reduced && now > catPetUntil) return;   // reduced motion: she only reacts when petted
  shea.update(dt / 1000, { hover: hovered === cat && !booting });
  catShadowFollow();
}
function catShadowFollow() {
  // the contact shadow follows her, on the desk or the floor, fading as she leaves the surface
  const p = shea.holder.position, surf = (levelAt(p.x, p.z) === 0 && p.y > -1 ? DESK_Y : FLOOR_Y + 0.03);
  catShadow.position.set(p.x, surf, p.z); catShadow.rotation.z = -shea.holder.rotation.y; catShadow.material.opacity = 0.3 * Math.max(0, 1 - (p.y - surf) / 6);
}

// Ball on the marble floor — click to kick it
let gamePillT = 0;
let ball = null, ballVX = 0, ballVY = 0, ballY0 = 0, ballZ = 6.2, keepy = 0, keepyBest = 0, airborne = false, bouncing = false, lastKickAt = 0, landAt = 0;
try { keepyBest = +localStorage.getItem("keepy") || 0; } catch (_) {}
// Keepy-ups (v149): press on the ball to kick it up; kick it again as it comes down, before it touches the floor. It rises to
// about the same height every time (so it stays in view) but gravity grows a little with each touch, so it gets quicker.
// Where you strike it steers it: hit its left side and it drifts right. Each touch counts; the best is kept on this device.
const G0 = 0.0105, RISE = 8.5;   // ≈ 85 cm up and ≈ 1.4 s in the air at the start
let ballG = G0;
const MILESTONE = { 5: "Nice!", 10: "On fire", 25: "Freestyler", 50: "Unreal", 100: "Legend" };
function kickUp(hit) {
  if (!ball) return;
  const now = performance.now();
  if ((airborne && ballVY > 0.06) || now - lastKickAt < 160) return;   // still rising: wait for it to come down
  lastKickAt = now;
  if (!airborne) { keepy = 0; airborne = true; ballZ = 8.9; ballG = G0; }   // first touch: it comes out from under the desk edge
  bouncing = false; landAt = 0; keepy++;
  ballG = Math.min(G0 * 1.6, G0 * Math.pow(1.025, keepy - 1));
  ballVY = Math.sqrt(2 * ballG * RISE * Math.max(0.72, 1 - Math.max(0, keepy - 20) * 0.01) * (0.93 + Math.random() * 0.1));   // past 20 touches it rises a little less
  const off = hit && isFinite(hit.dx) ? Math.max(-1.2, Math.min(1.2, hit.dx)) : 0;
  ballVX = -off * 0.07 + (Math.random() - 0.5) * Math.min(0.05, 0.008 + keepy * 0.002);
  Sound.kick(keepy); if (MILESTONE[keepy]) Sound.ding();
  if (STILL) stillUntil = now + 2000;
  gamePill(`Keepy-ups <b>${keepy}</b>`, MILESTONE[keepy] || (keepy === 1 ? "Kick it again as it comes down" : keepyBest ? `Best ${keepyBest}` : "Keep it up"));
}
// the ball is hit if the press lands on or near it on screen (a generous circle: it's moving), and the press then kicks
// instead of starting a drag, so the camera doesn't swing away mid-game
const _bw = new THREE.Vector3(), _bs = new THREE.Vector3(), _br = new THREE.Vector3();
function ballHit(e) {
  if (!ball) return null;
  const r = renderer.domElement.getBoundingClientRect();
  ball.getWorldPosition(_bw); _bs.copy(_bw).project(camera); if (Math.abs(_bs.z) > 1) return null;
  _br.setFromMatrixColumn(camera.matrixWorld, 0).multiplyScalar(BALL_R).add(_bw).project(camera);
  const sx = r.left + (_bs.x + 1) / 2 * r.width, sy = r.top + (1 - _bs.y) / 2 * r.height, pr = Math.abs(_br.x - _bs.x) / 2 * r.width;
  const dx = e.clientX - sx, dy = e.clientY - sy;
  return Math.hypot(dx, dy) <= Math.max(pr * 1.7, 30) ? { dx: dx / Math.max(pr, 8), sx, sy, pr } : null;
}
renderer.domElement.addEventListener("pointerdown", (e) => {
  if (booting || e.button > 0) return;
  const h = ballHit(e); if (!h) return;
  e.stopImmediatePropagation();   // a kick, not the start of a camera drag or a click on something behind it
  downAt = null; hideTooltip();
  kickUp(h);
}, { capture: true });
function gamePill(main, sub) {
  const el = $("#gamePill"); if (!el) return;
  el.innerHTML = `<span>${main}</span><small>${sub}</small>`; el.classList.add("on");
}
const BALL_R = 1.7; // ≈17 cm across (a size-3 kickabout ball)
async function loadBall() {
  const [gltf, base, normal, rough] = await Promise.all([
    loadGLB(MODEL.ball), loadTex(MODEL.ballColor, true), loadTex(MODEL.ballNormal), loadTex(MODEL.ballARM)
  ]);
  // Poly Haven "Football" by Amal Kumar, CC0. arm.jpg packs ambient occlusion (R) and roughness (G)
  const leather = new THREE.MeshStandardMaterial({ map: base, normalMap: normal, roughnessMap: rough, aoMap: rough, roughness: 1, metalness: 0 });
  gltf.scene.traverse((m) => { if (m.isMesh) m.material = leather; });
  const inner = new THREE.Group();
  inner.add(gltf.scene);
  shadowsOn(inner);
  const r = new THREE.Box3().setFromObject(inner).getSize(new THREE.Vector3()).y / 2;
  inner.scale.setScalar(BALL_R / r);
  const c = new THREE.Box3().setFromObject(inner).getCenter(new THREE.Vector3());
  inner.position.sub(c);
  const spin = new THREE.Group();   // rolling rotation lives here
  spin.add(inner);
  ball = new THREE.Group();
  ball.add(spin);
  ball.position.set(-4.5, floor.position.y + BALL_R, 6.2); // on the floor at the front of the desk (under the desk front), in view
  reveal(ball);
  ballY0 = ball.position.y;
  interactive(ball, "Keepy-ups: tap the ball", () => kickUp());
}


deskBuilt = true;
setProgress(50 + modelFrac * 45, "loading models…");
// Each model retries once (flaky networks), then is simply left out — never a broken stand-in.
const attempt = (load) => load().catch((err) => { console.warn("Model failed, retrying:", err); return load(); });
let sijo = null, guideOff = false; const guide = $("#guide");
async function loadSijo() {   // Sijo's mascot, a small vinyl figure at the front right corner of the desk
  const o = Look.mascot(await loadGLB(MODEL.sijo)), S = 0.72; o.scale.setScalar(S); o.userData.y0 = 3.185 * S; const x = camera.aspect < 0.9 ? 1.5 : 8.1, z = x < 5 ? 5.9 : 4.7; o.position.set(x, o.userData.y0, z); o.rotation.y = x > 5 ? -0.38 : -0.2;   // on a tall phone screen the corner is out of view, so he stands on the mat
  contact(x, DESK_Y + 0.07, z + 0.1, 2.2, 2, 0.55); sijo = o; reveal(o);
  const box = new THREE.Mesh(new THREE.BoxGeometry(3.2, 5.3, 2.6), new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false })); box.position.y = -0.55; o.add(box);
  interactive(o, "Me, in vinyl. Shall I show you my work?", () => { o.userData.hop(); Sound.click(); guideDone(); setTimeout(() => boot("work"), 380); });
}
function guideDone() { guideOff = true; guide.hidden = true; }
guide.addEventListener("click", () => { guideDone(); if (sijo) sijo.userData.hop(); setTimeout(() => boot("work"), 380); });
const _gaze = new THREE.Vector3(), _lk2 = new THREE.Vector3(), mouse = { x: 0, y: 0, ex: 0, ey: 0, at: 0 }; let arrivedAt = 0;
if (!TOUCH) addEventListener("pointermove", (e) => { mouse.x = e.clientX / innerWidth * 2 - 1; mouse.y = 1 - e.clientY / innerHeight * 2; mouse.at = performance.now(); }, { passive: true });
function stepSijo(now, dt, t) {
  if (!sijo) return; const u = sijo.userData, since = arrivedAt ? (now - arrivedAt) / 1000 : 0;
  if (u.asleep() && since > 1.7) u.wake();
  if (since > 4.6 && since < 6.2) screen.getWorldPosition(_gaze);                                       // a glance at the laptop: that is where the work is
  else if (now - mouse.at < 6000 && since > 6.2) { _gaze.set(mouse.x, mouse.y, 0.5).unproject(camera).sub(camera.position).normalize(); sijo.getWorldPosition(_lk2); _gaze.multiplyScalar(camera.position.distanceTo(_lk2) * 0.6).add(camera.position); }
  else _gaze.copy(camera.position);
  u.update(reduced ? 1 : dt / 1000, reduced ? 0 : t, sijo.worldToLocal(_gaze));
  const show = !guideOff && camera.aspect > 1 && since > 3.2 && since < 16 && !booting && !tween && !roomView && !dragging && !debugCam; if (guide.hidden === show) guide.hidden = !show;
  if (show) { _lk2.set(0, 2.15, 0); sijo.localToWorld(_lk2).project(camera); const x = Math.min(innerWidth - guide.offsetWidth / 2 - 10, (_lk2.x + 1) / 2 * innerWidth); guide.style.transform = `translate(${x}px, ${(1 - _lk2.y) / 2 * innerHeight - 10}px) translate(-50%, -100%)`; }
}
const loadLight = () => Look.loadLight(asset).then(() => { Look.light.uOn.value = 1; Look.light.uGain.value.set(1.45, 0.36); oldShade.forEach((o) => (o.visible = false)); sunPatch.visible = false; shadowDirty = true; });
// the football keeps a soft shadow under it as it rolls and jumps
const ballShadow = contact(-4.5, FLOOR_Y + 0.04, 6.2, 4.4, 4.4, 0);
// the view leans a little with the mouse: added just for the drawing, so dragging, zooming and clicking are not affected
const _par = new THREE.Vector3(), _pq = new THREE.Quaternion(), _pp = new THREE.Vector3();
function draw(f) {
  if (ball) { const h = Math.max(0, ball.position.y - ballY0); ballShadow.position.x = ball.position.x; ballShadow.position.z = ball.position.z; ballShadow.material.opacity = 0.5 / (1 + h * 0.5); }
  const free = !TOUCH && !reduced && !STILL && !debugCam && entered && !booting && !dragging;
  mouse.ex += ((free ? mouse.x : 0) - mouse.ex) * Math.min(1, 0.035 * f); mouse.ey += ((free ? mouse.y : 0) - mouse.ey) * Math.min(1, 0.035 * f);
  const d = camera.position.distanceTo(HOME.pos), op = nearLeaf.userData.ready && nearLeaf.userData.fits && entered && !debugCam ? Math.max(0, 1 - d / 7) : 0; nearMat.opacity += (op * 0.96 - nearMat.opacity) * Math.min(1, 0.08 * f); nearLeaf.visible = nearMat.opacity > 0.01;
  if (Math.abs(mouse.ex) + Math.abs(mouse.ey) < 1e-3) { renderer.render(scene, camera); return; }
  _pp.copy(camera.position); _pq.copy(camera.quaternion);
  const k = camera.position.distanceTo(controls.target); _par.set(mouse.ex * 0.045 * k, mouse.ey * 0.022 * k, 0).applyQuaternion(camera.quaternion); camera.position.add(_par); camera.lookAt(controls.target);
  renderer.render(scene, camera);
  camera.position.copy(_pp); camera.quaternion.copy(_pq); camera.updateMatrixWorld();
}
const models = Promise.allSettled([attempt(loadCat), attempt(loadBall), attempt(loadSijo), attempt(loadLight)])
  .then((r) => r.forEach((x) => x.status === "rejected" && console.warn("Model could not be loaded:", x.reason)));
// Don't hold the page hostage on a slow connection: after a few seconds the desk opens anyway
// and any model still downloading appears as soon as it arrives.
// (counted from when this script started, so a slow font download doesn't add to it)
await Promise.race([models, new Promise((r) => setTimeout(r, Math.max(0, 5000 - (performance.now() - T0))))]);

/* ───────────────────────── Start ───────────────────────── */
drawScreen(0); placeLeaf();
function photograph() {   // reflections of this room instead of a studio
  try { roomEnv = Look.photographRoom(renderer, scene, { hide: [nearLeaf, dustPts, shaft, halo, glowSprite, windowHit], setMix: (k) => applyDay(k), boost: (on, k) => { bulb.material.color.setHex(0xffd39a).multiplyScalar(on ? 14 : 1); winViewMat.uniforms.uBoost.value = on ? (k ? 1.5 : 3.2) : 1; } }); } catch (e) { console.warn("Room reflections skipped:", e); }
  applyDay(dayMix); shadowDirty = true;
}
if (!SOFTWARE_GL) photograph();
setProgress(98, "warming up…");
// compile shaders without freezing the page (uses parallel compilation where the GPU driver supports it)
// v160: shader warm-up capped at 1.5 s (was 4 s), and skipped where 3D is drawn on the CPU: there it took 4.5 s+ on a fast Mac
// and 15-20 s on an ordinary laptop, all before the welcome card appeared; that desk only ever draws still frames anyway
if (!SOFTWARE_GL) try { await Promise.race([renderer.compileAsync(scene, camera), new Promise((r) => setTimeout(r, 1500))]); } catch (_) {}
// v145: upload every texture now, behind the loading screen, instead of the first time it comes into view (that stalled drags on Windows)
if (!SOFTWARE_GL) try { const seen = new Set(); scene.traverse((o) => { if (o.material) for (const m of [].concat(o.material)) for (const k in m) { const v = m[k]; if (v && v.isTexture && !seen.has(v)) { seen.add(v); renderer.initTexture(v); } } }); } catch (_) {}
// v145: off Apple, time a few real frames (each waited for on the GPU) and pick the quality once, here — not by stuttering at the desk
let benchMs = null;
function applyTier(t) {
  perf.step = t;
  const hi = devicePixelRatio >= 2;   // v159: Retina screens and phones keep at least 1.25×
  if (t >= 1) lampLight.castShadow = false;
  if (t >= 2) { sun.shadow.mapSize.set(1024, 1024); sun.shadow.map?.dispose(); sun.shadow.map = null; renderer.setPixelRatio(Math.min(renderer.getPixelRatio(), hi ? 1.5 : 1.25)); }
  if (t >= 3) { renderer.shadowMap.enabled = false; renderer.setPixelRatio(Math.min(renderer.getPixelRatio(), hi ? 1.25 : 1)); }
  if (t >= 4) renderer.setPixelRatio(Math.min(renderer.getPixelRatio(), hi ? 1.25 : 0.85));
  renderer.setSize(innerWidth, innerHeight);
  scene.traverse((o) => { if (o.material) [].concat(o.material).forEach((x) => (x.needsUpdate = true)); });
  shadowDirty = true;
}
if (SOFTWARE_GL) applyTier(3);   // v146: software 3D named as such: lightest settings (v160: no warm-up wait)
if (!SOFTWARE_GL) {   // v159: every GPU (Apple too) gets the one-time test, so shadows are settled at load, not mid-use
  try {
    const gl = renderer.getContext(), px = new Uint8Array(4), sync = () => gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px);
    renderer.shadowMap.needsUpdate = true; renderer.render(scene, camera); sync();   // warm-up
    const t0 = performance.now();
    let n = 0;
    while (n < 6 && (n < 2 || performance.now() - t0 < 300)) { renderer.shadowMap.needsUpdate = n % 2 === 0; renderer.render(scene, camera); sync(); n++; }   // v146: stop early on a slow device
    benchMs = (performance.now() - t0) / n;
    const tier = benchMs < 11 ? 0 : benchMs < 16 ? 1 : benchMs < 24 ? 2 : benchMs < 34 ? 3 : 4;   // v159: 1 = lamp shadow off only
    console.info("3D test frame: " + benchMs.toFixed(1) + " ms → quality " + Math.max(tier, perf.step));
    if (tier > perf.step) {
      applyTier(tier);
      setProgress(99, "tuning for this device…");
      try { await Promise.race([renderer.compileAsync(scene, camera), new Promise((r) => setTimeout(r, 1500))]); } catch (_) {}
    }
    // v146: at the lightest settings, test again; still slower than ~20 fps means the 3D is drawn on the CPU (browser graphics
    // acceleration off or the GPU blocked — Brave hides the GPU name, so this can't be told from it) → the still desk
    if (perf.step >= 3) {
      renderer.render(scene, camera); sync();
      const t1 = performance.now();
      for (let i = 0; i < 2; i++) { renderer.render(scene, camera); sync(); }
      const ms2 = (performance.now() - t1) / 2;
      console.info("3D test at the lightest quality: " + ms2.toFixed(1) + " ms");
      if (ms2 > 50) STILL = true;
    }
  } catch (_) {}
}
if (STILL) {   // v146: the still desk: a sharper single frame, no dragging (it would crawl), the room-view button hidden
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1)); renderer.setSize(innerWidth, innerHeight);
  controls.enabled = false; perf.step = 4;
  $("#zoomBtn").style.display = "none";
  console.info("3D is drawn without the graphics card here: showing the still desk");
}
// ?perf: a small live readout (fps, slowest frame, GPU, quality) for checking a device that feels slow
if (new URLSearchParams(location.search).has("perf")) {
  const el = document.createElement("div");
  el.style.cssText = "position:fixed;left:8px;bottom:8px;z-index:99999;font:12px/1.45 ui-monospace,Menlo,Consolas,monospace;color:#7CFC8A;background:rgba(0,0,0,.78);padding:6px 9px;border-radius:7px;pointer-events:none;white-space:pre";
  document.body.appendChild(el);
  let n = 0, worst = 0, last = performance.now(), prev = last;
  const tick = (now) => { n++; worst = Math.max(worst, now - prev); prev = now;
    if (now - last > 1000) { el.textContent = `${Math.round(n * 1000 / (now - last))} fps · slowest ${worst.toFixed(0)} ms\nGPU: ${GPU_NAME}\nquality ${perf.step}${STILL ? " (still desk)" : ""} · ${renderer.getPixelRatio()}× · shadows ${renderer.shadowMap.enabled ? "on" : "off"}${benchMs ? " · test " + benchMs.toFixed(1) + " ms" : ""}`; n = 0; worst = 0; last = now; }
    requestAnimationFrame(tick); };
  requestAnimationFrame(tick);
}
setProgress(100, "ready");
started = true;
requestAnimationFrame(loop);
// read-only status for automated checks (.claude/skills/site-qa) and debugging in the console: Desk.state()
window.Desk = { get scene() { return scene; }, look: { light: Look.light, env: ENV_GAIN, apply: () => applyDay(dayMix), LOOK }, get sijo() { return sijo; }, astro: () => [astroHead.rotation.x, astroTilt, astroOn, dayMix], debugView: (pos, target) => { debugCam = true; camera.position.set(...pos); camera.lookAt(...target); camera.zoom = 1; camera.updateProjectionMatrix(); },
  boxes: () => Object.fromEntries([["cat", cat], ["folders", projectFiles], ["speaker", speaker], ["laptop", laptop], ["astro", astro], ["bottle", bottle], ["books", books], ["plant", plant], ["phone", phone]].filter(([, o]) => o).map(([k, o]) => { const b = new THREE.Box3().setFromObject(o); return [k, [b.min.x, b.min.z, b.max.x, b.max.z, b.max.y].map((v) => +v.toFixed(2))]; })),
  game: () => { if (!ball) return null; ball.getWorldPosition(_bw); _bs.copy(_bw).project(camera);
    const r = renderer.domElement.getBoundingClientRect(); _br.setFromMatrixColumn(camera.matrixWorld, 0).multiplyScalar(BALL_R).add(_bw).project(camera);
    return { airborne, keepy, best: keepyBest, h: +(ball.position.y - ballY0).toFixed(2), vy: +ballVY.toFixed(3), x: r.left + (_bs.x + 1) / 2 * r.width, y: r.top + (1 - _bs.y) / 2 * r.height, r: Math.abs(_br.x - _bs.x) / 2 * r.width, onScreen: Math.abs(_bs.x) < 1 && Math.abs(_bs.y) < 1 }; },
  // debug: every texture in the scene with its pixel size and the memory its CPU-side copy holds (v166)
  textures: () => { const seen = new Map(); scene.traverse((o) => { if (o.material) for (const m of [].concat(o.material)) for (const k in m) { const t = m[k]; if (t && t.isTexture && !seen.has(t)) seen.set(t, k); } });
    if (scene.background && scene.background.isTexture) seen.set(scene.background, "background");
    return [...seen].map(([t, k]) => { const im = t.image || {}, w = im.width || im.videoWidth || 0, h = im.height || 0; return { slot: k, type: im.constructor ? im.constructor.name : "?", w, h, mb: +(w * h * 4 / 1048576).toFixed(1), name: t.name || "" }; }).sort((a, b) => b.mb - a.mb); },
  state: () => ({ started, cat: !!cat, ball: !!ball, catBusy: !!shea && shea.busy, cam: camera.position.toArray().map((v) => +v.toFixed(2)),
  covering: !!window.OS.isCovering?.(), quality: perf.step, perf: { fast: perf.fast, need: perf.need, top: perf.top, n: perf.dts.length, median: perf.last }, still: STILL, frames: renderer.info.render.frame, bench: benchMs, programs: renderer.info.programs?.length, screenUploads: screenCanvas.tex.version, shadows: renderer.shadowMap.enabled, gpu: GPU_NAME, pixelRatio: renderer.getPixelRatio(), fading: fading.length,
  booting,
  ballX: ball ? ball.position.x : null, audio: Sound.state, music: window.Music.playing, room: roomView, homeDist: HOME.dist, roomDist: ROOM.dist, night: dayTarget === 1, dayMix }),
  toggleDay: () => setNight(dayTarget === 0), get cat() { return shea; }, catStep: (sec) => { catManual = true; for (let i = 0; i < Math.round(sec * 60); i++) shea.update(1 / 60); catShadowFollow(); renderer.render(scene, camera); return shea.busy; },
  // clickable things whose centre is outside the current view (should be none at home and when leaned in)
  // where a clickable thing (by its label) is on screen, in CSS pixels — lets tests tap it wherever the camera puts it
  screenPos: (label) => { const o = hoverables.find((h) => h.userData.hover.label.includes(label)); if (!o) return null;
    const c = new THREE.Box3().setFromObject(o).getCenter(new THREE.Vector3()).project(camera); return { x: (c.x + 1) / 2 * innerWidth, y: (1 - c.y) / 2 * innerHeight }; },
  offscreen: () => hoverables.filter((o) => { const c = new THREE.Box3().setFromObject(o).getCenter(new THREE.Vector3()).project(camera); return Math.abs(c.x) > 0.98 || Math.abs(c.y) > 0.98 || c.z > 1; }).map((o) => o.userData.hover.label) };
const setHint = () => { $("#hint").textContent = STILL ? (TOUCH || innerWidth < 700 ? "Tap the laptop to open my portfolio" : "Click the laptop to open my portfolio · turn on graphics acceleration in your browser for the 3D desk") : TOUCH ? "Drag to look around · Tap the laptop to open" : innerWidth < 700 ? "Drag to look around · Click the laptop to open" : "Drag to look around · Click the laptop to open my portfolio"; };
setHint(); addEventListener("resize", setHint);
$("#coachText").textContent = TOUCH ? "Tap the laptop" : "Click the laptop";
const deep = new URLSearchParams(location.search).get("open");
let entered = false;
// v166: once a texture is on the GPU its page copy (a decoded image or a full-size canvas) is no longer needed. Static ones
// are released a few seconds after the desk appears: about 130 MB less memory. Live textures that are redrawn stay.
function releaseTextureCopies() {
  const live = new Set([screenCanvas.tex, phoneScreenTex.tex, cardTex, screenBtnTex.tex]);
  let freed = 0;
  scene.traverse((o) => { if (!o.material) return; for (const m of [].concat(o.material)) for (const k in m) { const t = m[k];
    if (!t || !t.isTexture || live.has(t) || t.userData.released) continue;
    const im = t.image, p = renderer.properties.get(t);
    if (!im || !p.__webglTexture || p.__version !== t.version) continue;   // only what is already uploaded, unchanged
    const w = im.width || 0, h = im.height || 0;
    if (im instanceof HTMLCanvasElement) { if (im.width > 1) { im.width = 1; im.height = 1; } }
    else if (im instanceof HTMLImageElement || (typeof ImageBitmap !== "undefined" && im instanceof ImageBitmap)) { if (im.close) im.close(); t.source.data = { width: w, height: h }; }
    else continue;
    t.userData.released = true; freed += w * h * 4; } });
  if (freed) console.info("Released " + Math.round(freed / 1048576) + " MB of texture copies");
}
function enter(withSound, app) {
  if (entered) return;
  entered = true; arrivedAt = performance.now();
  welcomeHold = false;
  Sound.setMuted(!withSound);          // this click is the gesture that lets the browser start the music
  $("#loader").classList.add("done");
  document.activeElement?.blur?.();
  if (STILL) { camera.position.copy(HOME.pos); controls.target.copy(HOME.target); controls.update(); stillUntil = performance.now() + 400; }   // v146: no fly-in on the still desk
  else moveCamera(HOME.pos, HOME.target, 1, 2200);   // v140
  setTimeout(releaseTextureCopies, 4000); setTimeout(releaseTextureCopies, 15000);   // v166: after the fly-in, and again once late models are in: from the blurred room view, glide in to the desk as the blur clears
  coachShow();
}
if (window.__skippedDesk) { camera.position.copy(ROOM.pos); controls.target.copy(ROOM.target); controls.update(); enter(false); }   // v160: "Skip the desk" was used before the desk was ready: the Mac is already open
else if (deep) { enter(!Sound.muted); setTimeout(() => boot(deep), 900); }   // a shared link straight to a section
else {
  document.querySelectorAll("#intro [data-touch]").forEach((b) => (b.textContent = TOUCH ? b.dataset.touch : b.dataset.mouse));
  camera.position.copy(ROOM.pos); controls.target.copy(ROOM.target); controls.update();   // v140: the blurred room behind the welcome card
  // one frame of the room is drawn now (so the shaders are ready), then the 3D rests until Enter
  if (!STILL) try { renderer.shadowMap.needsUpdate = true; renderer.render(scene, camera); welcomeHold = true; } catch (_) {}
  $("#loader").classList.add("ready");
  $("#intro").hidden = false;
  window.__deskReady = true;   // v166: the early welcome (os.js) hands over: its own clicks stop here
  setProgress(100); setTimeout(() => $("#loader").classList.add("awake"), Math.max(0, 1100 - performance.now()));   // the mascot wakes up and Enter takes the place of the bar
  $("#introGo").addEventListener("click", () => enter(false));       // v159: Enter is quiet again (visitors found the music distracting)
  $("#introSound").addEventListener("click", () => enter(true));     // "Enter with sound"
  $("#introWork").addEventListener("click", () => { enter(false, "work"); setTimeout(() => boot("work"), 900); });   // straight to the projects
  $("#introGo").focus({ preventScroll: true });
  if (window.__pendingEnter) { const pe = window.__pendingEnter; window.__pendingEnter = null; enter(pe.sound); }   // v166: clicked Enter while the desk was loading
}

// Coming back to the site later (reopened tab, back/forward cache, or after 10+ min away) starts at the desk,
// not inside the Mac
let hiddenAt = 0;
const backToDesk = () => { if (window.OS.isOpen()) window.OS.close(); };
addEventListener("pageshow", (e) => { if (e.persisted) backToDesk(); });
document.addEventListener("visibilitychange", () => {
  if (document.hidden) hiddenAt = Date.now();
  else if (hiddenAt && Date.now() - hiddenAt > 10 * 60 * 1000) backToDesk();
});
// Enter / Space boots the laptop (when nothing else on the page has focus)
addEventListener("keydown", (e) => {
  if (entered && (e.key === "Enter" || e.key === " ") && !window.OS.isOpen() && (document.activeElement === document.body || !document.activeElement)) {
    e.preventDefault(); boot("about");
  }
});
