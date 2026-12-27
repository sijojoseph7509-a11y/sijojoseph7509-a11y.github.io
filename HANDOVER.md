# Handover — Sijo Joseph · Interactive 3D Portfolio (sijo.work)

| | |
|---|---|
| **Document** | Complete project handover & technical reference — everything needed to run, change, test, deploy and continue this site |
| **Version** | **6.1 — 14 October 2026** (site build **v94**) |
| **Owner** | Sijo Joseph · sijojoseph7509@gmail.com · GitHub `sijojoseph7509-a11y` |
| **Prepared by** | Claude (AI assistant, Claude Code in the Claude desktop app), working with Sijo |
| **Live site** | **https://sijo.work** (also `https://www.sijo.work` and `https://sijojoseph7509-a11y.github.io` → both redirect to sijo.work) |
| **Repository** | https://github.com/sijojoseph7509-a11y/sijojoseph7509-a11y.github.io — public, branch `main` (**the repo name must never change**, see §2) |
| **Phone preview page** | https://sijo.work/mobile-preview.html |
| **Status** | Live and **open to everyone since v196** (the password gate is removed for good). All automated checks green (site-qa 36/36, security 15/15, copy-check clean, sweep 18/18 devices). Open items in §23. |
| **Last commit at handover** | `3be1c63` — "v76: bottle in the pen stand's place, loose floor cable, bigger card with a light studio photo" (60 commits) |
| **Cache-buster** | `?v=N` everywhere in `index.html`, in the two `import` lines at the top of `main.js` (`sound.js`, `room-utils.js`) **and** `{"build": "N"}` in `version.json` — always the same number (§19) |

---

## Contents
1. Summary — what the site is
2. Access, accounts, hosting, domain & DNS
3. Quick start
4. Tech stack, dependencies and tools
5. File structure
6. Architecture and runtime flow
7. World conventions (scale, axes, units)
8. The room — every object, where it is, how it's made
9. Camera and controls
10. Lighting, materials, shadows, day ↔ night
11. Overlay UI on the 3D page
12. The Mac desktop (OS overlay)
13. Audio
14. Content and case studies
15. Assets, models, sources and licences
16. Design tokens
17. Responsive, devices, accessibility
18. Performance
19. Deployment and cache-busting
20. Skills (project + personal) and how to run every check
21. AI tooling, plugins, connectors and machine setup
22. Memory (what the assistant remembers between sessions)
23. Known issues, open items, next steps
24. Decision log
25. Change history
26. Legal, credits and IP

---

## 1. Summary — what the site is

A single-page, **no-build** personal portfolio. Everything is static files on GitHub Pages: no package.json, no server, no
analytics, no cookies, no third-party requests (fonts and three.js are self-hosted).

1. **Welcome screen** (black, SJ ring, progress bar, "Good things take time") → **Enter** (with sound) or *Enter without sound*.
2. **The 3D room** — a recreation of Sijo's Bengaluru room, built in Three.js at real-world scale, **always at night on arrival**:
   - Oat-painted plaster walls with real texture and corner shading, glazed Mulberry floor tiles with grout.
   - A black desk with the **MacBook Pro 14" (M5, Space Black)**, **Shea** the ginger cat, a soundbar, an astronaut galaxy light,
     a rubber plant in a mango-yellow pot, a 1 L green bottle, the "AI Lab" sketchbook (opens the AI Lab, v153), an iPhone, the lightning desk
     mat and the **My Projects** folders (one tab per case study).
   - Back wall: Sijo's own A1 typographic poster, the woven wire-cage pendant lamp, a **profile card** (frosted-photo UI card) and a
     modular switch board with a charger whose cable lies on the floor.
   - Left wall: Sijo's **One Piece prints** (his photo) and a 61-key keyboard leaning on the wall.
   - Right wall: a window with half-open rose-print curtains looking out on the **NID Bengaluru campus gate**; a fluted pedestal with a
     peace lily in the corner. Click the curtains → morning ↔ night.
   - A football on the floor (click to kick).
3. **Click the laptop** → the camera flies into the screen, which zooms out into a full **macOS 27-style desktop** (menu bar with real
   menus, Spotlight, dock, Liquid Glass windows): **About, Work, Skills, Resume, Contact**. Work opens three full-screen case studies
   (Syntra, Carekin, Handovo, Ekmaati); Handovo is rendered from HTML, the rest exported from Figma at 2×.
4. Original generative **lo-fi music** synthesised live (no audio files) + small UI sounds.

---

## 2. Access, accounts, hosting, domain & DNS

| Item | Detail |
|---|---|
| GitHub account | `sijojoseph7509-a11y` (git author on Sijo's Mac). GitHub CLI `gh` is logged in on the Mac (keyring; scopes `gist, read:org, repo, workflow`). |
| Repository | `sijojoseph7509-a11y.github.io` — a GitHub **user site** repo. ⚠️ **Never rename it.** On 8 Oct 2026 it was renamed by mistake (`https-sijojoseph7509-a11y.github.io-v-65`) and the site went down until it was renamed back. A custom domain never needs a rename. |
| Hosting | GitHub Pages, legacy build from `main`, folder `/`. Any push deploys in ~40–95 s. |
| Custom domain | **sijo.work**, bought at **GoDaddy** (nameservers `ns63/ns64.domaincontrol.com`). Set in repo Settings → Pages (and the `CNAME` file in the repo root contains `sijo.work`). **Enforce HTTPS: on.** Certificate issued by GitHub (Let's Encrypt), covers `sijo.work` + `www.sijo.work`, renews automatically (current one expires 6 Jan 2027). |
| GoDaddy DNS records (set 8 Oct 2026) | `A @ 185.199.108.153` · `A @ 185.199.109.153` · `A @ 185.199.110.153` · `A @ 185.199.111.153` · `CNAME www → sijojoseph7509-a11y.github.io` (TTL 1 h). Leave GoDaddy's `NS`, `SOA`, `_domainconnect` and `_dmarc` records alone. The old "Parked" A record and forwarding were removed. |
| GoDaddy IPv6 records (added 11 Oct 2026) | `AAAA @` → `2606:50c0:8000::153`, `…8001::153`, `…8002::153`, `…8003::153`. **Required:** on IPv6-only networks (Jio/Airtel mobile data, many hotspots in India) the bare domain was unreachable (`DNS_PROBE_POSSIBLE`) without them, and www.sijo.work redirected there too. Verified over IPv6: HTTPS 200, valid certificate, HTTP→HTTPS 301. |
| Moving the domain elsewhere later | Replace the A/CNAME records with the new host's, then clear the custom domain in Pages settings and delete `CNAME`. Moving back = restore the records above. |
| Third-party services at runtime | **Umami Cloud visitor stats (v170)**: track.js POSTs to `https://gateway.umami.is/api/send` (CSP connect-src); no third-party script, no cookies. Earlier: **None.** `localStorage`: `muted`, `keepy` (`gate` is no longer used, v154) (keepy-up best). `sessionStorage`: `updatedTo` (self-update guard). |
| Working copy | The project was built in a Claude session "scratch" folder (deleted with the session). **GitHub is the source of truth** — clone it to work elsewhere. |

---

## 3. Quick start

```bash
git clone https://github.com/sijojoseph7509-a11y/sijojoseph7509-a11y.github.io.git
cd sijojoseph7509-a11y.github.io
npx -y http-server@14 . -p 4321 -c-1 -s     # or: python3 -m http.server 4321
# open http://localhost:4321
```
- Must be served over http(s) (ES modules + model loading break on `file://`).
- URL parameters: `?open=about|work|skills|resume|contact` boots straight into a window; `?open=case:syntra|carekin|handovo|ekmaati`
  opens a case study full screen; `?v=N` defeats caches while testing.
- Text, links, projects, skills: edit **`content.js`** only (§14). Room objects: `main.js` (§8, room-scene skill §20).
- Publish: bump the version (§19), run the checks (§20), commit, push.
- In the browser console, `Desk.state()` shows what's loaded (`started, cat, ball, night, music, room…`) and `Desk.boxes()` the
  footprints of the desk props.

---

## 4. Tech stack, dependencies and tools

| Layer | Choice | Notes |
|---|---|---|
| 3D | **Three.js 0.165.0**, self-hosted in `vendor/three/` | Pinned. File hashes recorded in `.claude/skills/site-security/vendor-hashes.json`. Addons used: OrbitControls, RoundedBoxGeometry, RoomEnvironment, GLTFLoader + MeshoptDecoder, BufferGeometryUtils (`mergeGeometries`). |
| UI | Hand-written HTML/CSS/JS | No framework. Load order: `update.js` → `content.js` → `os.js` → `music.js` → `main.js` (module). |
| Fonts | System font (SF Pro on Apple) → **Inter**; **Caveat** (sticky note) | Self-hosted in `fonts/` (latin + latin-ext WOFF2 + OFL licences). Canvas text waits for fonts (≤ 3 s). |
| Audio | Web Audio API | No files. |
| Security | CSP meta tag (`default-src 'self'`, script hash for the import map, `font-src 'self'`, no plugins, no form posts), referrer policy, `safeUrl()` + escaping in os.js, no inline scripts | §20 site-security. |
| Hosting | GitHub Pages + GoDaddy DNS | §2. |
| Tools used to build assets (not needed at runtime) | headless **Google Chrome** via **puppeteer-core 23** (QA, screenshots, image slicing, canvas renders); **gh** CLI; **Figma MCP** (case-study exports); macOS **sips** (HEIC → JPEG, resize); **Swift** + Apple **Vision** (subject cut-outs) and **RealityKit Object Capture** (photogrammetry); **uv** (Python 3.12 venv for `gradio_client`); Hugging Face **TRELLIS** (image → 3D test); `gltfpack` (earlier model compression). | §21. |

Browser support: modern Chrome, Safari (macOS/iOS), Edge, Firefox with WebGL2. Without WebGL the page opens the desktop directly.

---

## 5. File structure

```
/
├── index.html            ≈11 KB   shell: CSP, import map, HUD, nav, loader/welcome, desktop markup
├── styles.css            ≈39 KB   3D-page overlays + the macOS-style desktop + case viewer + big-screen scaling
├── main.js              ≈147 KB   the whole 3D room (≈2,050 lines): renderer, camera, room, props, window view, card, loop
├── os.js                 ≈30 KB   Mac desktop: windows, sidebar, dock, menus, Spotlight, shortcuts, case viewer
├── music.js               ≈6 KB   generative lo-fi track
├── cat.js                ≈16 KB   Shea's animation engine (IK gait, jumps, look-at, spring tail), loaded by main.js
├── content.js            ≈21 KB   ★ all text, links, projects (+ case-study section lists), skills, experience
├── update.js            ≈1.5 KB   self-update (reads version.json, reloads to ?v=N once)
├── version.json                   { "build": "88" }
├── CNAME                          sijo.work
├── mobile-preview.html            phone-frame preview (3 sizes)
├── HANDOVER.md                    this document
├── .gitignore                     ignores .claude/* except .claude/skills/, and .DS_Store
├── assets/
│   ├── profile.jpg                Sijo on a light studio backdrop (1200 px; cut out on-device, §15) — profile card
│   ├── wall-prints.webp           Sijo's photo of his ten One Piece prints, wall keyed out (2048 px) — left wall
│   ├── wallpaper.jpg              Sijo's selfie (edited) — laptop screen + Mac desktop wallpaper
│   ├── deskmat.jpg / deskmat-phone.jpg   original lightning artwork, 3:1 (3072 / 2048 px)
├── fonts/                         Inter + Caveat WOFF2, fonts.css, OFL licences
├── models/
│   ├── cat/ shea.glb (rigged, 32 bones, v78), cat.glb (old static mesh, kept for cached pages), cat_diffuse.jpg, cat_bump.jpg — Free3D cat (licence unverified, §15), recoloured ginger at runtime
│   └── football/ football.glb, color.jpg, normal.jpg, arm.jpg   Poly Haven "Football" (CC0)
├── work/
│   ├── tidewell/ 01–39 (.webp 1440 w + @2x.webp 2880 w)
│   ├── handovo/ 01–16 (rendered from tools/handovo/case.html)
│   └── ekmaati/ 01–27
├── vendor/three/                  three.js 0.165 build + the addons above
└── .claude/skills/                project skills (§20): site-qa, site-security, copy-check, room-scene, object-capture
```

---

## 6. Architecture and runtime flow

### 6.1 Start-up sequence (`main.js`)
0. `index.html` modulepreloads three.js, its addons and `main.js` (**after** the import map, which must come first). The very first thing `main.js` does is start downloading all model files (`fetchAsset`) — deliberately *not* from `index.html`, because on slow connections they would starve the three.js download (measured: three.js arrived last, at 14.7 s on 3G).
1. Loader visible (black, SJ ring, progress bar, "Good things take time").
2. Wait for web fonts (`document.fonts.load`, capped at 3 s) so canvas textures draw with the right type.
3. Create renderer (WebGL, antialias, pixel ratio ≤ 2, ACES tone mapping, PCF soft shadows), scene, perspective camera, OrbitControls.
4. Build all procedural geometry synchronously (room, desk, props, wall pieces, window view, profile card).
5. Load the cat and football through a `LoadingManager` that drives the progress bar (50→95 %). Each model retries once; a model that still fails is simply left out (warning in console) — there are **no built-in stand-ins** any more. The loader waits **at most 5 s from script start**; anything still downloading pops in when it arrives.
6. Draw the laptop screen canvas, `renderer.compileAsync` (capped at 4 s), start the `requestAnimationFrame` loop, fade the loader.
7. **Welcome screen** (inside `#loader`, `.ready` state): three tips + **Enter** / "Enter without sound". That tap is the user gesture browsers require for audio, so music starts on it; it also stops a first "wake-up" tap from landing on the laptop. Wording switches to "Tap" on touch devices (`TOUCH` = `pointer: coarse`).
8. After Enter, a bobbing **"Click/Tap the laptop" pointer** (`#coach`, pinned to the lid's top edge every frame) shows until the laptop is opened in that visit.
9. If `?open=` is present, the welcome screen is skipped and it boots into that section after 0.9 s.


### 6.2 Render loop (`loop(now)`)
Skipped while the Mac desktop fully covers the scene (`OS.isCovering()`); steps scale with frame time. Order: laptop-focus glide →
`adaptQuality` → model fade-ins → `stepDay` (day/night cross-fade) → `stepAstro` (galaxy-light head tilt) → camera tween →
`controls.update()` + `keepInsideRoom()` (skipped while a test camera `Desk.debugView` is active) → hover lift → power-key pulse →
cat tail swish → hearts → football roll → wiggle → laptop screen redraw (~30 fps) → render.

### 6.3 Interactivity registry
`interactive(object, label, onClick)` adds an object to `hoverables`. A raycaster on `pointermove` finds the nearest registered
ancestor → tooltip + pointer cursor + hover lift. A `pointerup` within a few px of `pointerdown` counts as a click (drags never click).

### 6.4 Boot / un-boot (camera ↔ desktop hand-off)
1. `boot(app)` lifts the zoom minimum (`controls.minDistance = 0`), computes the distance that frames the laptop screen (`SCREEN_W × SCREEN_H` × 1.15), and flies the camera along the screen's normal over **1250 ms** with `EASE_IN_OUT = cubic-bezier(0.42, 0, 0.2, 1)`.
2. On arrival it projects the screen's 4 corners to get its on-page rectangle (`screenRect()`), then calls `OS.open(app, onClose, rect)`.
3. `os.js` sets the desktop's transform so it exactly covers that rectangle, then transitions to full size over **620 ms** with `cubic-bezier(0.32, 0.72, 0, 1)` while the backdrop fades in. The window pops in after a 0.18 s delay.
4. Closing (dock "Back to desk", Esc, menu "Back to Desk", ⌘Q item) reverses: desktop shrinks back into the stored rectangle (540 ms), then the camera flies home over **1150 ms** with `EASE_APPLE`, and zoom limits are restored.
5. `prefers-reduced-motion`: the zoom is skipped (instant open/close).
6. **History:** opening the desktop pushes a history entry, so the browser back button / phone back-swipe closes it (`popstate`) instead of leaving the site; closing from the UI pops that entry. Reopening the tab (bfcache `pageshow`, or after > 10 min hidden) closes the desktop so visitors start at the desk.

### 6.5 Global objects
| Global | Defined in | API |
|---|---|---|
| `window.SITE` | content.js | data only |
| `window.OS` | os.js | `open(key, onClose?, fromRect?)`, `close()`, `setDark(bool)`, `isOpen()`, `isCovering()`, `toast()` |
| `window.Music` | music.js | `start(audioCtx)`, `stop()`, `playing` |
| `window.Sound` | main.js | `hover()`, `click()`, `boot()`, `purr()`, `toggle()`, `setMuted()`, `muted`, `state` |
| `window.Desk` | main.js | test hooks: `state()`, `boxes()`, `offscreen()`, `screenPos()`, `toggleDay()`, `astro()`, `catWander()` (send Shea on a wander now), `catStep(sec)` (advance her in fixed steps, for frame-exact captures), `cat` (her controller), `debugView([x,y,z],[tx,ty,tz])` (fixed camera for screenshots); `state().catBusy` = Shea is walking/jumping |

---

## 7. World conventions (scale, axes, units)

- **1 unit = 5 cm. Y is up.** Desk top surface **y = 0**; floor **y = −14.8** (74 cm desk); ceiling **y = 40.2** (2.75 m, `CEIL_Y`).
- The ruler is the **MacBook Pro 14" (M5)**: 31.26 × 22.12 cm = **6.25 × 4.43 units** (`LAP_SCALE` = 31.26 / 30).
- +Z points into the room toward the viewer. Back wall `WALL_Z = −3.75`. Side walls at `x = 0.2 ± ROOM_HALF (26.4)` (room ≈ 2.6 m wide).
- Desk `TABLE`: centre (0.2, 1.6), 19 × 10, top 0.5 thick → edges `X0 −9.3`, `X1 9.7`, `Z0 −3.4`, `Z1 6.6`; right cubby `CX0 2.9 → CX1 9.5`.
- Side-wall helpers: `leftWall`/`rightWall` groups (local +z into the room); `onLeft(z)` / `onRight(z)` convert world z → local x.

---

## 8. The room — every object

Positions are world (x, y, z) unless "local". All geometry is procedural (code + canvas textures) except the cat and football models
and the photo assets in §5.

### 8.1 Shell
| Object | Detail |
|---|---|
| Walls | Matte **Oat #CDBEA5** paint (`WALL_PAINT` 0xab9271, pre-darkened so the *rendered* colour matches the swatch). `paintTextures()`: roller-stipple + plaster relief bump (80 cm repeat, bumpScale 0.9), broad tonal drift + faint roller laps + a few lived-in marks (2.4 m repeat). `aoStrip()` soft shadows above the skirting, under the cornice and in each inside corner. `trimWall(len, x, z, rotY, corners)` builds each wall. |
| Skirting / cornice | Skirting **Mulberry #664139** (clearcoat); cornice `TRIM` 0xc2b296. Ceiling 0xe3d8c6. |
| Floor | Glazed **Mulberry** ceramic tiles, 60 cm (12 units), light grout ≈ 9 mm, bump-mapped joints, per-tile tone variation (`tileTextures`, `FLOOR_TINT` 0x8a6357); aligned to the back wall with a tile centred under the desk. |
| Background | `#1d1d1f`, fog 70–170. Environment `RoomEnvironment` (PMREM). |

### 8.2 Desk and desk props (sizes from real objects)
| Object | Real size | Where / how | Interaction |
|---|---|---|---|
| Desk | 95 × 50 × 74 cm | dark laminate #221e1c; left side panel; right cubby with shelf, keyboard and white charger cube; back rail | — |
| **MacBook Pro 14" M5**, Space Black #2e2d30 | 31.3 × 22.1 cm | (−1.0, 0, −0.25), rot −0.08, lid ≈105°. Keys (instanced), speaker grilles, trackpad, hinge, SJ monogram + stickers on the lid back, sticky note "make it simple, then make it fun ✶" (76 mm). Screen: live 1600 × 1024 canvas (wallpaper + "Hi, I'm Sijo" window + dock + notch). | Screen / power key → About; keys / trackpad → types hello |
| **Shea** (cat model) | ≈29 cm to head (`CAT_HEIGHT` 5.8) | **Kept simple (Sijo, v85):** stands still at her spot (6.4, 0, 0), facing −1.15; only her head and neck (looking around; at you while you hover, held 2.5 s), tail (gentle sway, trailing easing) and breathing move. Petting = purr + meow (chin lifts) + hearts. No walking, sitting or leg animation (cat.js still contains walk/sit/jump and shea.glb the Blender "sit" clip; unused). Reduced motion: only petting reacts. QA asserts legs and body never move and head/tail steps stay small. | Hover "pet me?", click = purr + meow + hearts |
| Soundbar | 34 × 6 × 7 cm | (6.15, 0, −2.75) behind Shea; mesh front, 4 top buttons, curved feet, no brand | Click = music on/off |
| **Astronaut galaxy light** | ≈26 cm | (−7.4, 0, −2.2), rot 0.3; moon-rock base, suit, backpack, cable, full oval visor; head (`astroHead`) **tilts ≈35° up** while projecting (`stepAstro`) | Click = projection on/off. At night projects a nebula + stars on ceiling and back wall (`projCeil`, `projWall`). |
| Rubber plant | pot ≈10 cm | (−4.95, 0, −1.95) ×0.9; mango-yellow pot #ffb21a; three stems leaning into the room, pointed glossy leaves, lighter new leaves on top | Click = wiggle |
| Water bottle (1 L) | 10.4 × 26 cm | (−8.4, 0, 5.2) front-left corner; translucent ribbed green (no `transmission`) | — |
| "AI Lab" sketchbook (v153; was "Personal explorations") | ≈12 × 8 cm | (−6.9, 0.01, 2.1) ×1.3 on a darker book; cover with the AI Lab flask badge, title and "VR worlds · AR keepsake · a game", elastic band, pencil | Click → AI Lab |
| **My Projects** folders | ≈18 × 13.5 cm | front-right stack (group ×0.576 at (2.2, 0.02, 2.0)); one folder per project, coloured index tab with the project name, cover label "My Projects" | Click a folder → that case study |
| iPhone | 147.6 × 71.6 mm | (−4.3, 0.06, 4.5) on the mat; lock screen with date/time + "Let's work together →" | Click → Contact |
| Desk mat | 57 × 19 cm (11.4 × 3.8) | (−3.1, 0.04, 4.6); original lightning artwork (`assets/deskmat*.jpg`) | — |
| Contact shadows | — | `contact(x, y, z, w, d, opacity)` soft dark ellipses under every prop, under the desk, pedestal and keyboard | — |

### 8.3 Walls
| Object | Detail | Interaction |
|---|---|---|
| **Poster** (Sijo's own) | A1 (11.88 × 16.82) at (−7.8, 13.1, WALL_Z + 0.03); red scattered "SOMETHING" letters + black lines "TO CREATE A SOLUTION… TO BEGIN AN ERA"; tape corners, paper curl | none (decoration) |
| **Pendant lamp** | woven wire cage (38 strands) at (0.4, 15.4, −0.8), warm bulb + glow sprite; `lampLight` #ffb468 (distance 34, decay 2), shadows 1024² on screens > 760 px | — |
| **Profile card** | A **floating UI card** (v77): `drawCard()` on a 1400 × 2309 canvas, rounded corners (radius ≈10 %), no rim or mount; full-bleed `assets/profile.jpg` (unsharp-masked at load, `sharpen`), progressive blur + dark glass at the bottom, white "Sijo Joseph" + verified seal, two-line about, stats (roles 4, projects 3), white pill "Say hi +", glass hairline rim. Lit from within (emissive 0.42) so it reads like a screen at night; floats `CARD.lift` 1.2 (≈6 cm) off the wall with a soft offset drop shadow, and drifts slowly (`stepCard`, off with reduced motion). 6.27 × 10.34 (≈31 × 52 cm) at (7.4, 11.05). | Click → About |
| Switch board + charger | 4.2 × 2.1 at (19.2, 10.2, WALL_Z + 0.12): four switches + a 3-pin socket (earth pin on top); upright white USB-C charger in the socket; cable straight down the wall, then lying in loose coils on the floor with the plug end free | — |
| **One Piece prints** (left wall) | `assets/wall-prints.webp` on a 16 × 9.06 plane (≈80 × 45 cm) at local x `onLeft(13)`, y −14.8 + 34; each print's edges lift slightly | Click = wiggle |
| Keyboard (left wall) | 61-key, ≈94 × 32 × 9 cm, real white/black keys (instanced), leaning ≈9° at `onLeft(9)` | — |
| Window (right wall) | world z 9 → 31, frame + mullions; glass shows `skyTex(night)` cross-faded; half-open rose-print curtains (irregular pleats, sheen, daylight glow) on a black grommet rod | Click curtains/window = morning ↔ night |
| Window view | **v152: a real photo**, Poly Haven "Courtyard" (day) and "Courtyard Night" by Greg Zaal (CC0): a home courtyard with painted walls, palms and garage doors. 150° × 90° slices in `assets/window/`, looked up per pixel by view direction in a shader on the glass (`winViewMat` in main.js), so the view has true parallax; the curtain click cross-fades day ↔ night (`uMix`). Replaced the painted NID-gate drawing. | click curtains = day/night |
| Corner plant | fluted white pedestal with a peace lily, back-right corner | — |
| Football | size ≈17 cm (`BALL_R` 1.7) on the floor at the desk front; rolls between the desk panels | Click = kick |

---

## 9. Camera and controls

| Setting | Value |
|---|---|
| Views | Solved by `solveDesk` / `solveRoom`. **HOME** (start): desk-photo angle from the front-left (`HOME_AZ` −0.45 ≈ 26°), low (`HOME_EL` 0.22 ≈ 13°), aimed left of the laptop (`HOME_AIM_X` −2); closest distance fitting `HOME_SEE`. **ROOM** (zoom button / zoom out): centred on the desk at seated eye level (`EYE_Y` 10 ≈ 124 cm above the floor) fitting poster, card, desk, football (`ROOM_SEE`). |
| Lens | Vertical FOV 56° (62° portrait). Re-solved on resize. |
| Controls | OrbitControls, damping 0.08, pan off; polar/azimuth limits cover both views (±0.5 rad around them); `keepInsideRoom()` slides the camera inward instead of through a wall. Zoom-in from anywhere glides onto the laptop (`focusLaptop`); zoom-out past HOME glides into ROOM. |
| Boot fly-in / fly-out | arc with log-distance dolly; `EASE_IN_OUT` in, `EASE_APPLE` out (§6.4). |

---

## 10. Lighting, materials, shadows, day ↔ night

| Item | Value |
|---|---|
| Renderer | antialias, pixel ratio ≤ 2, ACES filmic, `PCFSoftShadowMap` |
| Start state | **Night on every visit** (`setNight(true, true)`), whatever the visitor's clock. Clicking the curtains cross-fades to morning (1.8 s) and back. |
| `LOOK.day` | sun 1.5 #fff0d6, hemi 0.62, rim 0.3, lamp 28, exposure 1.02, light shaft 0.14, floor sun-patch 0.2 |
| `LOOK.night` | sun (moon) 0.16 #7f96ff, hemi 0.07, rim 0.05, **lamp 70**, exposure 0.98, shaft 0.05, patch 0.1 |
| Also mixed by day/night | `scene.environmentIntensity` 1 → 0.32; laptop screen glow `glow` 1.2 → 3.2 (lights the desk at night); curtain emissive glow (day); galaxy projection (night, if on). |
| Sun / moon | from the window direction (`SUN_DIR`), shadow map 2048² ±20; light shaft + soft floor patch through the curtain gap |
| Lamp | point light, shadows 1024² radius 4 (desktop widths) — this is the main night light |
| Adaptive quality | below ~25 fps after 4 s: pixel ratio → 1.5, then lamp shadows off + sun map 1024² |

---

## 11. Overlay UI on the 3D page

| Element | Detail |
|---|---|
| Loader / welcome | black, SJ ring, progress bar, "Good things take time", three tips, **Enter** / *Enter without sound* (the gesture that unlocks audio) |
| Zoom (top-left) / Sound (top-right) | 44 px frosted circles; sound state persists (`localStorage.muted`) |
| Top nav | glass pill **Work · Resume · Contact** (#0a84ff, no underline); boots the laptop into that section |
| Hint (bottom) | "Drag to look around · Click the laptop to open my portfolio" ("Tap" on touch) |
| Skip link | "open portfolio without 3D →" — opens the desktop directly (accessible path) |
| Coach pointer | "Click the laptop" bubble pinned to the lid until the laptop is opened |
| Tooltip | dark pill over interactive objects |

---

## 12. The Mac desktop (OS overlay)

Markup in `index.html` (`#os`), logic in `os.js`, styles in `styles.css` ("Desktop — macOS 27-style").

### 12.1 Layout
- **Screen** (`.os-screen`): max 1180 × 760, radius 20, laptop bezel shadow, original multi-blob gradient wallpaper (#7d6cff, #ff8fb1, #ffb36b, #3fc6ff over #4b3fd1 → #e46aa0).
- **Menu bar** (transparent, macOS 27 style): `SJ` (logo) · **Portfolio** (bold) · File · Edit · View · Go · Window · Help — right side: Wi-Fi, battery, **Spotlight icon**, Control Center glyph, clock ("Sat 3 Oct  3:02 AM", updates every 15 s).
- **Widget** (top right, glass): "Designer / Sijo Joseph / roles / ● Available for new work".
- **Window**: top 46 px, bottom 100 px (**always ends above the dock**), width min(880, 100% − 48), max-height 600, radius 26, Liquid Glass (blur 40, specular top edge, dark outer edge, deep shadow).
  - **Sidebar** runs the full height (212 px), traffic lights sit on top of it, sections with line icons, profile card at the bottom.
  - **Unified toolbar**: section title + glass capsule with **Search** and **Share**.
  - **Body** scrolls (`min-height: 0` on the flex chain is what makes it scroll — don't remove it).
- **Dock** (glass, radius 26): About, Work, Skills, Resume, Contact | LinkedIn, Behance, Back to desk. Magnification on hover (desktop only), bounce on click, running dot.

### 12.2 Sections (`apps` in os.js)
| Key | Title | Content |
|---|---|---|
| about | About | Name, title · location, role chips (all neutral), about paragraphs, "See my work" / "Get in touch" |
| work | Work | Project cards. If `url` is `"#"` the card is **not a link** and says "Case study coming soon". |
| skills | Skills | Groups → chips (all neutral) |
| resume | Resume | Experience list; "Download résumé" if `resumeUrl` is real, otherwise "Ask for my résumé" → Contact |
| contact | Contact | Big email link + Email / LinkedIn / Behance / GitHub buttons |

### 12.3 Menus (click to open, hover to slide between open menus, click outside to close)
| Menu | Items |
|---|---|
| SJ / Portfolio | About This Portfolio · — · Back to Desk (Esc) |
| File | New Window (disabled) · Open Work… ⌘O · — · Close Window ⌘W |
| Edit | Undo / Redo (disabled) · — · Copy Link to Portfolio · Find… ⌘K |
| View | Enter Full Screen (zoom) · — · Show Sidebar (disabled) |
| Go | About ⌘1 · Work ⌘2 · Skills ⌘3 · Resume ⌘4 · Contact ⌘5 |
| Window | Minimize ⌘M · Zoom · — · Bring All to Front |
| Help | Search the Portfolio ⌘K · — · Contact Sijo… |

Shortcut labels show "⌘" on Apple devices and "Ctrl+" elsewhere.

### 12.4 Keyboard shortcuts (active only while the desktop is open)
⌘/Ctrl + **1–5** sections · **K** Spotlight · **W** close window · **M** minimise · **Esc** closes Spotlight → menu → desktop (in that order).
On the 3D page: **Enter / Space** boots the laptop (when nothing is focused).

### 12.5 Spotlight
Opens from the menu-bar icon, toolbar search or ⌘K. Indexes sections, project titles, every skill, "Email Sijo", "Back to desk". Live filter, ↑/↓ to move, Enter to open, click outside to close. Results show app-style icons.

### 12.6 Other behaviour
- **Share** copies `origin + pathname` to the clipboard and shows a "Link copied" toast (falls back to showing the URL).
- **Traffic lights**: red = close window (desktop stays), yellow = minimise animation, green / double-click toolbar = zoom (fills above the dock).
- **Drag** the window by its toolbar (desktop widths only); size is locked while dragging; position resets each time a section opens.
- **Icons**: original macOS-style squircle app icons (CSS mask), layered gradients + sheen + inner highlights, solid white glyphs. LinkedIn/Behance use simple "in" / "Bē" letterforms as links to Sijo's profiles.
- `OS.setDark(true)` switches the desktop to dark glass tokens (`.os.dark`) — currently always light.

---


## 13. Audio

**Phones (v1.4):** the audio context is created only inside a gesture; *every* tap/click/key retries until `ctx.state === "running"` (iOS refuses the first touch-down and suspends audio on app switches); `navigator.audioSession.type = "playback"` (or a silent looping `<audio>` on older iOS) so the iPhone **silent switch doesn't mute the music**. Hover/click blips are skipped until audio is running.

- **Music (`music.js`)** — original lo-fi loop synthesised live: **76 BPM**, eighth-note grid with 0.12 swing; 4-bar progression Fmaj7 · Em7 · Dm9 · Cmaj7(add9); triangle/sine pads (lowpass 900 Hz), sine bass, soft keys melody chosen per bar from 5 motifs, kick / noise snare / hats, vinyl-crackle bed; master → lowpass 5.2 kHz → compressor; 2.5 s fade-in, 0.8 s fade-out. **No samples or recordings → no copyright issues.**
- Starts on the first pointer/keyboard gesture (browser autoplay rules) unless muted.
- **UI sounds (`Sound` in main.js)**: hover blip (880 Hz sine), click (520 Hz square), boot arpeggio (C-E-G-C), purr (55 Hz saw + 24 Hz tremolo, 1.8 s).
- Mute/unmute: HUD sound button, or the soundbar on the desk. State saved in `localStorage.muted`.


---

## 14. Content and case studies

### 14.1 `content.js` (edit only this for text)
| Field | Value | Status |
|---|---|---|
| `name`, `first`, `title`, `roles`, `location` | Sijo Joseph · SIJO · Multidisciplinary Designer · Product Designer / Brand Strategist / Experience Designer / 3D Designer · Bangalore, India | ✅ |
| `email`, `links.mail` | sijojoseph7509@gmail.com | ✅ |
| `links.github` | github.com/sijojoseph7509-a11y | ✅ |
| `links.linkedin`, `links.behance` | generic linkedin.com / behance.net | ✏️ **need Sijo's profile URLs** |
| `resumeUrl` | `#` | ✏️ add a PDF (e.g. `/resume.pdf`); until then Resume shows "Ask for my résumé" |
| `about` | four paragraphs from Sijo's interview (Kerala → Bangalore, teens, smart/lazy/adventurous, poster meaning, games/football/bike rides, phonk/Malayalam/Hindi, Shea) | ✅ |
| `projects` | Syntra, Carekin (UX / Product), Handovo (Product Design · AI UX), Ekmaati (Branding · Packaging, NID Semester 2) with full `case.sections` | ✅ |
| `skills` | Product Design, Brand Strategy, Experience Design, 3D & Motion, Tools | ⚠️ review |
| `experience` | `[]` (list hidden while empty) | ✏️ add real roles `{ company, role, from, to }` |

Hard-coded copy in `main.js`: profile-card lines (`drawCard`), sticky note, phone lock screen, sketchbook cover ("Personal
AI Lab · VR worlds · AR keepsake · a game", v153), poster text, terminal message, cat bubble, window-view sign text.

### 14.2 Case studies (Work window)
- Source (v68): Tidewell `s6WXmDrd36Frlkg1kVsvUg` page **"Tidewell v3"** (frame `30:3`, 39 sections) · Ekmaati `tkze0DYw6HIb4LdZGvdsht` "ekmaati final", frame **"Desktop - 1"** `1:694` (27 sections, absolutely positioned and slightly overlapping, so slices are cut at each next section's y). Ledgerly removed from the site in v68.
- **Export at 2× (Figma quality — never ship 1× only):** on a temporary page, clone the frame into a clipping frame, `rescale(2)` the clone (2880 px wide), and move the clone up so each window < 32,768 px tall shows one chunk (cut at section boundaries); `get_screenshot` the clip with `maxDimension: 32768` (it never upscales, so the 2× rescale is required); delete the temp page afterwards. Slice per section in headless Chrome into `work/<slug>/NN@2x.webp` (2880 w) and `NN.webp` (1440 w), WebP q90. `content.js → projects[].case.sections` = `[file, height, description]`; the description is the image's alt text.
- Sections are fixed 1440-px compositions (no auto layout inside), so they cannot reflow for phones; phones get the full-width image + pinch-zoom. A true phone layout would need mobile frames designed in Figma.
- Screen sizes: `.case` stops at 1920 px (1512 px on Retina laptops, the width the 2880-px files fill sharply), centred; the Mac display scales up on big monitors with stepped CSS `zoom` (1.15 / 1.55 / 2 / 2.3), reset to 1 in full-screen case view. `sweep.mjs` now covers 18 devices (phones → 4K/ultrawide) and opens every case study on each.
- Viewer: `openCase(slug)` in os.js (Work card, desk folder, Spotlight, deep link `?open=case:tidewell`); images lazy-load; pinch-zoom on phones.
- **Full screen (v2.6):** a case study opens like a full-screen Mac app (`.os-screen.case-fs`): the window fills the Mac screen; menu bar, widget, sidebar and dock are hidden; a sticky `.fs-bar` has window buttons (red/green = back to Work), "‹ All work", title + discipline + status, ‹ n / N › project switching and share. Esc, the back gesture (history entry `{sjCase}`) and ⌘1–5 leave full screen; prev/next replace the history entry.
- **Syntra (v88, first project):** source = Figma `RFow6mVvYRDVcu5NrMgO7D`, page **"Syntra · Documentation"** (`223:2`, 16 frames in Sijo's own glass/blur Lato style). Exported at 2× **with the moving parts hidden** (16 sections, `work/syntra/01–16`), and the moving parts as layers in `work/syntra/fx/` (cover background + bottles + sharp headline, Meet-Syntra hero, card cover, 7 kiosk loop screens, 10 Poly Haven CC0 panoramas 3072 px, 6 real receipts). `content.js` → `case.fx: "syntra-fx.js"`; `os.js openCase` dynamic-imports it (name must match `^[\w-]+\.js$`). **`syntra-fx.js`** (ES module, imports `./vendor/three/…` directly) wraps each section and adds, in the documentation's 1440-px coordinates: mist reveal on scroll · cover background breathing, bottles drifting, "Let's find your perfume." pulling in and out of focus (also in Reflection) · Meet-Syntra photo Ken Burns · How-it-works flow line drawing itself, dots popping + pinging, knob turning through the six moods at the printed dial angles, slider caps moving, weight bars growing, 162 counting up (Lato Thin, `fonts/lato-*.woff2`, OFL) · the Femme screen playing the real kiosk sequence · the panorama strip as a **live draggable 360° view** with 10 world chips · the six tickets printing one by one, 66 counting up · amber "perfume motes" + a warm lantern under the pointer (both `mix-blend-mode: multiply`, removed when the case closes). Layers exported from Figma screenshots have a #F5F5F5 surround, so they were whitened (×255/245) and blend with multiply. Styles in **`syntra-fx.css`** (injected by the module). Reduced motion: everything static. Re-export: duplicate the frames on a temp page with the animated nodes hidden, `rescale(2)`, `get_screenshot` each, WebP q86 (see Design Portfolio HANDOVER §4.7).
- **Ekmaati real box (v108, rebuilt v109):** `content.js` → `case.fx: "ekmaati-fx.js"` (+ `ekmaati-fx.css`). **"Peel the arch" sits right after the cover (01)**; **"Made, not rendered"** sits after section 19. The 3D box is a **Blender-built model** `work/ekmaati/fx/box.glb` (66 KB, geometry + UVs only) made by `tools/ekmaati/build_box.py` (`blender -b --factory-startup -P tools/ekmaati/build_box.py -- work/ekmaati/fx/box.glb [preview.png]`): 6 mm board, arches cut through the three temple faces, solid back wall, plinth, roof tier, peak, idol card, and the sleeve as four boards with their origin on the top edge (`tab_front/right/left` peel, `sleeve_back` stays). `ekmaati-fx.js` applies the WebP photo textures (`fx/tex/`) by material name, lights it with RoomEnvironment, and peels a tab about its own top edge (rotation order YXZ). Drag turns it; grab the lower 42 % of a tab (half-moon notch + pulsing ring) and pull up; past ~57° it tears off. Buttons for keyboard users; no WebGL / load error → a still photo. Films: `film-peel/sleeve/temple.mp4`, 720×900 (4:5), cropped from the 4K source and masked every frame with a time-smoothed Apple Vision mask on #F2EFE6 (`tools/ekmaati/vcut.swift <in> <out> 720 [0.8] [x y w h]`; it frees each frame, peak ~1.3 GB, run one at a time). `tools/ekmaati/cut.swift` = photo cut-outs, `frames.swift` = posters.
- **Handovo (v110, replaces Backwater Line, which is removed from the site, the reader tool and the repo):** source = the Handovo app in `~/floor-pilot` (README + the static "Play the day" prototype `public/demo.html`). `tools/handovo/case.html` is the 1440-px case study (16 sections, brand blue #2F3BEA + lime #D4FF3A, Mona + Inter), using screens in `tools/handovo/shots/` captured from the prototype's 12-step tour at 1440×900 @2× with the tour card hidden (`screenNN`, phone crops `phoneNN`). `node tools/handovo/render.mjs <url of case.html>` (QA_DEPS=puppeteer-core) renders `work/handovo/NN(.webp|@2x.webp)` + `fx/cover-slide` and prints the heights for `content.js`; `python3 tools/handovo/reader.py <build>` writes `work/handovo/reader.html`, `index.html` and `m/` images. To edit: change case.html → render.mjs → reader.py → copy-check → bump. The store, staff and numbers in the screens are the prototype's scripted demo (said in the footer).
- **Handovo, detailed case study (v113):** tools/handovo/case.html now has 35 sections at Carekin's depth: snapshot, Play the day, problem, context by numbers (IBEF retail ~8% of workforce; Microsoft Work Trend Index 2022 frontline report: 63% say leadership messages don't reach them, 1 in 3 lack the right tools; WhatsApp 400M+ India users via TechCrunch 2019), two illustrated-scenario sections (tools/handovo/ill, captioned "AI-generated illustration in my style"), research plan, competitive landscape (categories, no named products), proto-personas, journey map, system architecture, routing diagram, the 9 rules with defaults (from src/lib/templates.ts), 12 key flows, time-driven flows, edge cases, language, trust and privacy (staff privacy notice), principles, build status, measurement plan (targets, no results), next, reflection. Fixed the count numbers to match the screen (8 counted vs 12, ₹7,596). render.mjs runs on the Mac (QA_DEPS) or in the cloud (global puppeteer); reader.py now reads tables, diagram boxes, the journey map, rule rows and stats, and gives illustrations their own alt text. The floor-pilot repo is on GitHub (sijojoseph7509-a11y/floor-pilot) for facts.
- **Proof and motion (v114):** Handovo gains three evidence sections (At a glance; Testing the agent; What the test changed) from the engine evaluation in the floor-pilot repo (branch eval-and-reader-fix: eval/run.ts, eval/messages.json, eval/results.json): 0 of 8,019 rule checks broke the manager's setting, 80 of 95 labelled messages read right by the scripted fallback (en 52/54, hi 19/22, kn 5/10, ml 4/9), all 15 misses still reached a person, 0 of 78 attack attempts approved anything; it found and fixed "khatam ho gaya" being read as done. Motion: case.fx = case-fx.js with ten films (work/handovo/fx/*.mp4, made by tools/handovo/films.mjs from the Play the day demo and from case.html?anim for the routing diagram) and the journey curve drawing itself (render.mjs leaves [data-fx-draw] out of the still and writes fx/journey-curve.webp; positions in tools/handovo/fx.json). case-fx.js videos take an optional 7th value, a corner radius. Syntra, Carekin and Ekmaati get an "At a glance" strip (tools/glance/glance.html -> work/<slug>/glance.webp via tools/glance/render.mjs), shown by os.js after the cover from content.js case.glance, inside a <figure> so motion layers that count :scope > img are unaffected. Carekin's strip says plainly that no carers have tested it yet.
- **Ekmaati box fixes (v115):** the sleeve textures s_front, s_back and s_left are rebuilt by tools/ekmaati/rectify.py, which finds each cut-out photo's four corners, straightens it to an exact rectangle and fills any uncovered edge pixel from its neighbours (the old warps left white and dark slivers at the panel edges and a slanted back panel). s_right stays as it was: its photo was shot at three quarters. The roof tier and peak are now built in ekmaati-fx.js (temple_top: printed canvas textures from the real box, roof 0.52 x 0.13, peak base 0.15, height 0.12); box.glb's roof and peak are hidden, so Blender isn't needed for this.
- **v116:** Syntra's glance strip names Sijo's part (interaction and screens, the nine VR worlds, the ticket and its AR). floor-pilot main now has the evaluation, the khatam fix and a Live AI mode (eval/live.ts, needs ANTHROPIC_API_KEY, writes eval/results-live.json); Sijo confirmed the two Handovo decisions. tools/carekin/test-kit.md + results.csv: a ready-to-run session script for the Carekin test plan; a filled results.csv becomes Carekin's "What testing showed" section.
- **v117:** update.js reloads the page once (session flag cssRetry, adds ?r=) if styles.css didn't apply by the load event, so a request made mid-publish or a dropped connection never leaves the bare unstyled page.
- **v118:** Handovo's scroll reveal is off (fxOpts.reveal "none", as Carekin): sections are simply there. The films, the routing loop and the self-drawing journey curve stay.
- **v119:** the Ekmaati idol is a solid built at load from tex/idol.webp (ekmaati-fx.js idolRelief: the cut-out's outline inflated by distance from the edge, photo on the front, the same cut-out tinted to clay on the back). box.glb's idol card is hidden: it was two-sided with a mirrored back that showed through the cut-out as a second head. A full 360-degree model would need an Object Capture scan of the real idol (object-capture skill, on the Mac).
- **v120:** the idol sits on the plinth floor with a soft contact shadow, has a fuller profile (eased flat at the outline so edges stay clean) and uses the photo as a bump map for carved folds.
- **v121:** Ekmaati: new cover (01.webp, 760 tall so it fits a laptop screen) and a rebuilt experience map (21.webp) on earth, both from tools/ekmaati/slides.html via slides.mjs; the map's feeling curve is a river line drawn in by ekmaati-fx.js (fx/map-curve.webp). River lines are drawn in SVG to the brand-asset rules; mark and lockup cut from the case study's 2x slides (tools/ekmaati/brand/). The three films are replaced by one unboxing film recorded from the 3D box (tools/ekmaati/film.mjs, stepped clock): fx/film-unbox.mp4. The idol no longer turns toward the viewer; Peel the next tab eases the box round to each tab, and the box turns to face the idol once all three are off. Mac window: scrolling on from the end of a section opens the next one (os.js, a gesture that starts at the end, one section per gesture, "Keep scrolling for ..." hint with a bar).
- **v122:** Ekmaati: a new type-led cover (01.webp, 760 tall): "Ek maati / ONE CLAY" with the mark large on earth and river ripples kept below the mark, no packaging. The research section (07.webp, 1240 tall) is redone on plain snow with no card backgrounds: Sijo's own handwriting and stickies (cut from the 2x slide into tools/ekmaati/brand/hand-*.png) sit along a journey line that ekmaati-fx.js draws in on scroll (fx/research-journey.webp, the same clip-path wipe as the map curve). Map: the Delight peak sits lower so its label is no longer cut at the top. Mac window: the "Keep scrolling" hint spans the full grid and sits centred under the content.
- **v123:** Welcome screen redesign: the loader sits on Sijo's favourite-photos collage (assets/brand/welcome-collage.webp, a 1000px -sm version for phones), darkened and blurred in `.loader::before` with a vignette in `::after`. The content is on a frosted panel (`.loader-inner`): sj logo, SIJO JOSEPH in spaced capitals (`.loader-who`), a thin rule with a blue dot, then a small നമസ്കാരം over HELLO. The old "Namaskaram, hello · from Kerala, at my desk in Bangalore" line is gone. Short screens (max-height 520px) get a compact panel that fits without scrolling.
- **v124:** New welcome screen: Sijo's sky photo with the handwritten "TALENT (struck) AIN'T ENOUGH" in the cloud (assets/welcome/sky.webp, sky-sm.webp for phones) replaces the collage. Identity (logo, SIJO JOSEPH, നമസ്കാരം / HELLO) sits at the top, the welcome card low under the cloud so the handwriting stays clear. Either side, two illustrations of Sijo in the cloud text's red ink: juggling a football (left) and playing FIFA on a beanbag (right). They were generated with Figma AI (file "sijo.work — Welcome illustrations", key qjjOxukztOVXq4HCCforhm, nodes 1:2 and 2:2), pulled out through Figma screenshots (asset downloads are blocked in the cloud) and cut out (assets/welcome/juggle.webp, fifa.webp). The animation is inline SVG + CSS in index.html/styles.css: the ball keeps up off the raised foot and spins, he bobs on each touch; on the TV a little match plays in perspective, the shot goes in, GOAL! pops in Caveat, the controller buzzes and he jumps. A slight line jitter (wlBoil) keeps them hand-drawn. Hidden under 1000px wide or 600px tall; reduced-motion shows still poses.
- **v125:** Welcome screen: the v123 dark centred card is back, over the sky (it may cover the cloud's handwriting; Sijo's call). The drawings are redrawn without sunglasses (Figma nodes 3:2 juggling, 5:2 FIFA) and are red ink lines only, no white fill (alpha from ink darkness, lines thickened one pixel). New geometry: juggle 660x1040, fifa 1048x655, TV screen corners (81,220) (212,233) (212,410) (81,477). Drawings hide under 1180px wide or 600px tall.
- **v126:** Welcome screen composition: the dark card over the sky stays; around it five red-ink line drawings (Figma AI, "sijo.work — Welcome illustrations", nodes 6:2 juggle, 7:2 FIFA, 8:2 shoulder press, 9:2 Royal Enfield Bullet (mirrored to face the card), 10:2 Shea), all outline only, hair and beard unfilled, no sunglasses. Left column: keepy-ups (ball pops and spins) above a dumbbell press (dips and drives each rep, effort lines, sweat, a handwritten 8, 9, 10!). Right column: FIFA (match on the TV in perspective, GOAL!, buzz, cheer) above the Bullet (engine thump, spinning tread, road streaming back, smoke puffs, "dug dug dug"). Shea (`.wl-shea`, fixed, z 2) chases a ball along the bottom to the right and back along the top to the left every 16 s, bounding; she also runs on phones. Drawings hide under 1180px wide or 640px tall; Shea hides under 460px tall and with reduced motion. TV screen corners (cropped fifa.webp): (97,165) (247,185) (247,367) (97,439).
- **v127:** Welcome drawings made easier to see on the sky: thicker lines (alpha dilated 5px), a brighter red (#CE161E), and a thin white keyline plus soft shadow on every drawing and overlay (CSS drop-shadows). FIFA and the Bullet redrawn at a medium level of detail (Figma nodes 13:2 and 12:2, bike mirrored); new TV screen corners (116,45) (337,111) (337,377) (116,465) in fifa.webp; Bullet wheel centres (158,613) and (753,621).
- **v128:** Welcome drawings recoloured to near-black ink (#141414); red sky and red ink had about 1.3:1 contrast on the middle sky, black has 4.2:1 there and 11.5:1 on the cloud. Red (#CE161E) is kept only for the moving accents (ball patches, kick and effort lines, sweat, GOAL!, 8 9 10!, controller buzz, smoke, dug dug dug); the accent text has a thin black outline. The white keyline from v127 is removed.
- **v129:** Welcome card: the name under the logo is removed (the logo carries role=img, aria-label "Sijo Joseph"). Spacing rebuilt with explicit margins instead of the old negative-margin offsets: logo 68px, hairline +26, greeting +18, welcome +34, tips +22, Enter +30, sound link +14; card 440px wide, padding 48/48/34. Short and phone screens keep the same order, tighter.
- **v130:** Welcome drawings cut to two: keepy-ups on the left of the card, the shoulder press on the right (both min(58vh, 600px) tall, vertically centred); FIFA and the Bullet removed (assets deleted, still in Figma as nodes 13:2 and 12:2). Strokes back to the cloud's red (#CE161E) everywhere, overlays and Shea included; accent text without an outline. Shea still runs her laps.
- **v131:** The two welcome drawings redrawn in Sijo's reference style (flat colour, bold slightly uneven black outlines, a few tone shapes, print grain): keepy-ups in a black ribbed tee and beige chinos (Figma node 14:2), shoulder press in a black ribbed tank and beige shorts (15:2). Cut out on transparent with the white inside kept. The football is now white with black patches; kick and effort lines, sweat and the count are black. Ball rests on the raised (left) shoe at (73,644) and rises to (150,110) in juggle.webp (700x1126); lift.webp 647x1135. Shea is still the red line drawing.
- **v132:** Gym drawing re-dressed: green and yellow colour-block sweatshirt (sleeves pushed up), black sports shorts, red sneakers (Figma node 16:2); lift.webp now 624x1106, overlays re-fitted.
- **v133:** Welcome drawings now really move: each is a strip of frames (Figma AI sprite sheets, nodes 18:2 and 19:2, cut and aligned on the feet by tools in the session scratchpad) played as a flip-book in CSS (`.wl-sprite`, step-end keyframes). Keepy-ups (juggle.webp, 4 cells of 395x613): left knee, bounce, right knee (frame 1 mirrored), bounce over 2.2 s; the ball goes from under the left toe (136,488) over the head (196,-36) to under the right toe (258,488); a small hop on the bounce frames and a slow side-to-side drift (footwork). Shoulder press (lift.webp, 3 cells of 328x677): shoulders, halfway, locked out, halfway, down over 2.4 s; effort lines at lockout, sweat, the count goes 8, 9, 10! once per rep. Shea the cat removed (asset deleted).
- **v134:** Gym drawing removed (Sijo preferred the keepy-ups alone; lift.webp deleted, still in Figma as 15:2, 16:2 and the sprite sheet 19:2). New bottom-centre pill on the welcome screen, `#introWork` "Here for the work? Skip the desk, see my projects →": enter(false, "work") then boot("work"), which zooms into the laptop and opens Work; without graphics acceleration enter() opens the requested section directly. Phones show only "Skip the desk, see my projects"; hidden on short screens.
- **v135:** Keepy-ups calmed so the card wins attention: smaller (min(46vh, 480px)), further out (left 5vw), slower (a touch every 1.6 s), and play-then-rest: the animations only run while `.wl-juggle` has `.go`; main.js adds it 0.5 s after the welcome screen is ready and on mouseenter, and removes it on the wlJFrames animationend (three touches, 4.8 s). The rest pose is the right knee up with the ball balanced on the foot, the same as the last frame, so nothing jumps. Reduced motion: no play.
- **v136:** Keepy-ups rest pose fixed for physics: a fifth cell in juggle.webp (Figma node 21:2) has his weight on the left leg and his right foot on the ball on the ground, looking down at it; that is the resting state (img at -80%). Play starts half a cycle in (right foot first), runs two cycles and ends back on the ball. Eyes (`.wl-eyes`, SVG whites + pupils laid over the drawn eyes, per-frame positions) follow the ball: up as it rises, down to the foot it falls to. Ball and eyes overlays hide at rest.
- **v137:** Keepy-ups fixes: juggle.webp now carries ?v=N (it changed from 4 to 5 cells; browsers holding the old file showed the wrong slices, cut legs and floating eyes). The side drift and hop are gone, so the figure stays put and the eye overlay can no longer slip off the face. The flying ball is an SVG drawn to match the ball in the rest pose (r 38: black pentagon in the middle, white hexagons, black patches at the rim); touch points (136,503) and (258,503), peak (196,-70).
- **v138:** Keepy-ups drawing cleaned: leftover white background made transparent in every frame (between the arm and the body in the rest pose, between the fingers, beside the hair), and the loose hair-strand stroke at the left of the rest pose's hair removed; the face (eyes, teeth) and the drawn ball are kept.
- **v138:** Rest pose of the keepy-ups: leftover white background between the arm and the body (and a sliver at the hair) made transparent.
- Work cards and About thumbnails use `case.coverSlide` when a project gives one (Syntra: `fx/cover-slide.webp`, 1440 × 900), otherwise the first section.
- Desk folders: tab width now shares the edge (`TAB_W`), so 4+ projects never overlap.
- ⚠️ Testing note (14 Oct 2026): another session had an http-server on 127.0.0.1:4322 serving the `.claude/worktrees/goofy-solomon-8f688e` copy — always check `lsof -iTCP:<port>` or use a fresh port before trusting QA results.
- To update a case study: edit the Web page in Figma → run the copy-check skill on its text → re-export and re-slice → bump `?v=`.


---

## 15. Assets, models, sources and licences

| Asset | Source | Processing | Licence / status |
|---|---|---|---|
| `models/football/*` | **Poly Haven "Football"** by Amal Kumar | inflated variant only, trimmed GLB 50 KB; textures 512/256 px (`arm.jpg` = AO + roughness) | **CC0** ✅ |
| `models/cat/*` | **Free3D** cat (OBJ "12221_Cat_v1_l3") downloaded by Sijo | `gltfpack -cc -kv -vtf`, image refs stripped, quantised positions unpacked at load for the tail rig; recoloured ginger at runtime | ⚠️ **licence unverified** (Free3D personal-use risk). Replacement pending (§23). Raw source files removed from the repo. |
| `assets/profile.jpg` | Sijo's portrait (400 px original, dark background) | subject cut out on-device with Apple Vision (`VNGenerateForegroundInstanceMaskRequest`), composited on a light grey studio gradient with a soft shadow, 1200 px | Sijo's own photo ✅ — a higher-res original would make the card sharper |
| `assets/wall-prints.webp` | Sijo's photo IMG_5904 of his ten One Piece prints | wall keyed out (flood fill from the border), trimmed, 2048 px | ⚠️ third-party character art (One Piece © Eiichiro Oda / Shueisha), shown at Sijo's explicit request |
| `assets/wallpaper.jpg` | Sijo's selfie | cropped, a stranger's hand removed, extended with Adobe generative expand | Sijo's ✅ (part AI-generated hillside) |
| `assets/deskmat*.jpg` | generated in headless Chrome (navy storm, lightning, embers) | — | original ✅ (replaced a Sasuke / Naruto print in v67) |
| Window view (v152) | Poly Haven "Courtyard" + "Courtyard Night" (Greg Zaal), cropped slices in assets/window/ | CC0 | ✅ (the earlier NID-gate drawing is retired) |
| Poster | Sijo's own typographic poster, redrawn in code | — | Sijo's ✅ |
| Fonts | Inter, Caveat | self-hosted | SIL OFL ✅ |
| three.js | vendor | — | MIT ✅ |
| Music / sounds | synthesised | — | original ✅ |

Retired assets (removed): headset (Razer Kraken model), Free3D football, zebra throw, plaster/epoxy photo textures, cap + camera,
macramé shelf, pencil stand, floor plants, Ledgerly case study, the `lab/` prototype.

Reference photos Sijo shared (kept on his Mac, not in the repo): desk/poster/lamp (IMG_5837–5843), Shea (IMG_5873–5880), soundbar
(IMG_5882–5889), astronaut light (IMG_5890–5899), cap + camera (IMG_5900–5902), One Piece prints (IMG_5903–5904), macramé
(IMG_5905–5907), NID gate + campus photos, colour swatches (Oat #CDBEA5, Mulberry #664139), UI-card reference.

---

## 16. Design tokens

| Token | Value |
|---|---|
| Page / ink / muted | `#1d1d1f` / `#f5f5f7` / `#a1a1a6` |
| Accent blue | `#0a84ff` |
| Desktop glass (light) | window `rgba(250,250,252,.86)`, sidebar `rgba(236,236,242,.62)` |
| Fonts | `--font` system → SF Pro Text → Inter; `--display` system → SF Pro Display → Inter; Caveat |
| Radii | window 26, sidebar 18, cards 22, dock 26, pills 999 |
| Easing | `--ease cubic-bezier(.25,.8,.25,1)`, springs via CSS `linear()`; Apple out `cubic-bezier(.32,.72,0,1)` |
| Room colours | Oat #CDBEA5 · Mulberry #664139 · laminate #221e1c · Space Black #2e2d30 · mango #ffb21a · poster red #c7262e · lamp #ffb468 |

---

## 17. Responsive, devices, accessibility

- **Tested on 18 sizes** by `sweep.mjs`: iPhone SE / 15 / 15 Pro Max, small Android, phone landscape, iPad, iPad landscape,
  iPad Pro portrait, very narrow + narrow windows, small laptop, Windows laptop 1366, MacBook, MacBook Pro 16, Full HD, QHD, ultrawide 3440, 4K.
- Phones: desktop window becomes a tab layout; case studies full width with pinch-zoom ("Pinch to zoom" hint). Big monitors: the
  Mac display scales up with stepped CSS `zoom` (1.15 / 1.55 / 2 / 2.3); case column ≤ 1920 px (≤ 1512 px on Retina laptops) so the
  2880 px images stay sharp.
- `prefers-reduced-motion` disables the camera tween, desktop zoom and animations. Real buttons/links, ARIA menus, Spotlight dialog,
  focus outlines. The 3D scene is not screen-reader navigable — the skip link opens the plain portfolio.

---

## 18. Performance

- First visit ≈ 1.5 MB before case studies (models ≈ 1 MB, photos ≈ 1.8 MB lazy where possible); case-study images lazy-load.
- Models start downloading at the first line of `main.js`; loader waits ≤ 5 s + ≤ 4 s shader warm-up; late models fade in.
- Rendering pauses while the Mac desktop covers the room. Laptop screen redraws ~30 fps. Adaptive quality (§10).
- Live load measured ≈ 2.8 s to the room on a home connection. GitHub Pages is occasionally slow (QA live runs sometimes time out
  once; a rerun passes).

---

## 19. Deployment and cache-busting

1. Edit files.
2. **Bump the version** — the same number in every `?v=N` in `index.html` and in `version.json` (a Python one-liner is in every
   recent commit flow: read `version.json`, +1, regex-replace `?v=\d+`).
   - Why: phones reopen cached pages. `update.js` fetches `version.json` (never cached) on load / back-forward / return after 60 s and
     reloads once to `?v=N` if newer (guarded against loops; never while the desktop is open). main.js/os.js append `?v=` to every asset.
   - Don't delete a model file an older build used without thinking about cached pages (old builds simply leave a failed model out).
3. Run the checks (§20): site-qa, sweep, site-security, copy-check — fix every ❌.
4. `git add -A && git commit -m "vNN: …" && git push origin main` (commit messages end with the Co-Authored-By line for assistant commits).
5. Wait ~1 min, confirm `curl -s https://sijo.work/version.json`, run site-qa against `https://sijo.work/`.

---

## 20. Skills (project + personal) and how to run every check

All project skills live in the repo at `.claude/skills/` (versioned; Claude Code picks them up automatically in this repo).
One-time setup for the scripts: `npm i --prefix <scratch-dir> puppeteer-core@23` and use `QA_DEPS=<scratch-dir>`; Google Chrome must
be installed at `/Applications/Google Chrome.app`. Serve the repo locally first (§3).

| Skill | What it's for | Run |
|---|---|---|
| **site-qa** | 35 real-browser checks (incl. Shea's round trip: starts on the desk, reaches the floor, comes back to her spot): desktop + phone load (cat, ball, no errors), every desk item on screen, welcome/Enter/music, every `?open=` deep link, boot + Esc, menus, Spotlight, ⌘ shortcuts, scrolling, resize, model-failure path, stale-cache path, self-update, fonts self-hosted, case studies open + images load + no notes, window day↔night, zoom behaviour | `QA_DEPS=… node .claude/skills/site-qa/qa.mjs http://localhost:4321/` (or `https://sijo.work/`) |
| site-qa · sweep | layout bugs on 18 devices (off-screen / overlapping controls, cut text, sideways scroll, missing models/wallpaper, blurry case images) + screenshots of every screen | `QA_DEPS=… node .claude/skills/site-qa/sweep.mjs <url> <out-dir>` |
| **site-security** | 15 checks: CSP present + hash valid, no inline scripts, vendor file hashes, no third-party hosts, safe links, no secrets, HTTPS redirect (live) | `QA_DEPS=… node .claude/skills/site-security/audit.mjs <url>` (`--fix` re-records hashes after an intended import-map/three.js change) |
| **copy-check** | finds notes-to-self, placeholders, AI-style words, em dashes, emoji/stray symbols in content.js / os.js / index.html (and Figma text) | `node .claude/skills/copy-check/check.mjs` |
| **room-scene** | real-size table of every room object, art-direction rules, scripts: `render.mjs` (screenshots of home/room/any debug camera, day or night + `Desk.boxes()`), `pixel.mjs` (rendered colour vs swatch) | `QA_DEPS=… node .claude/skills/room-scene/render.mjs <url> /tmp/r night home room "win:5,19,20,30,18,20"` |
| **cat-animation** | rig Shea in Blender (`rig.py`, joint table `J`, eye/ear weight fixes), repack with gltfpack, change her behaviour in `cat.js`, and capture frame-exact sequences (`catstep.mjs`, `catlog.mjs`) | see `.claude/skills/cat-animation/SKILL.md` |
| **object-capture** | turn 40–80 photos into a 3D model on the Mac (Apple RealityKit PhotogrammetrySession); 8 one-sided photos fail | `swiftc -O .claude/skills/object-capture/scan.swift -o scan && ./scan <photos-dir> out.usdz` |

Personal / app skills Sijo has installed (in `~/.claude`, not the repo) and that were used or are relevant:
`portfolio-case-study`, `studio-grade-case-study`, `portfolio-evidence-and-imagery`, `portfolio-image-generation`,
`human-art-direction`, `agency-brand-documentation`, `editorial-narrative-illustration`, `impeccable` (UI design/critique),
design plugin skills (`design:design-critique`, `design:accessibility-review`, `design:ux-copy`, …), `figma:figma-use` (Figma
Plugin API rules — used for every export), `anthropic-skills:*` (browser, docs, pdf, pptx, xlsx, schedule, deep-research…).

---

## 21. AI tooling, plugins, connectors and machine setup

| Tool / connector | Used for | Status |
|---|---|---|
| **Claude Code** (Claude desktop app, Code tab) | all building, testing, deploying | ✅ |
| **Figma MCP** (`use_figma`, `get_metadata`, `get_screenshot`) | reading case-study files and exporting them at 2× (temp pages created and deleted; originals never edited) | ✅ connected. Files: Tidewell `s6WXmDrd36Frlkg1kVsvUg`, Backwater Line `6iuhjuMILOUIsgbqNKq8OG`, Ekmaati `tkze0DYw6HIb4LdZGvdsht` (+ the old Ledgerly `K030R1Iv01ggC5Xf4Tu23h`) |
| **GitHub CLI `gh`** | repo rename back, Pages custom domain + HTTPS via API | ✅ logged in |
| Built-in app browser (Claude Browser) | previews, a GoDaddy attempt | GoDaddy's login doesn't render in it (scripts blocked) — DNS was done by Sijo in Brave |
| Claude in Chrome extension | (offered for GoDaddy) | not connected — Sijo uses **Brave** |
| Apple **Vision** (Swift) | subject cut-outs (Shea photos, profile photo) | ✅ on-device, nothing uploaded |
| Apple **RealityKit Object Capture** (Swift) | photogrammetry test of Shea | ✅ works on the Mac (M5); needs 40–80 photos (object-capture skill) |
| Hugging Face **TRELLIS** (`trellis-community/TRELLIS`, MIT) via `gradio_client` in a `uv` Python 3.12 venv | image → 3D test of Shea (first result: tail and eyes wrong) | free ZeroGPU quota runs out after one generation; a free HF login (`uvx --from huggingface_hub hf auth login`) gives more |
| Sketchfab / Poly Haven / Quaternius / OpenGameArt APIs | finding free (CC0/CC-BY) models | Poly Haven football used |
| Adobe for creativity, creative-claw, Canva, Notion, Slack, Linear, Atlassian, HubSpot… (plugins/connectors in the app) | — | **not authorised / not used** (need sign-in via claude.ai connector settings or `/mcp`) |
| Image generation connectors (Abracadabrax, ManyMotions) | — | not used |

Machine: Apple M5 Mac, macOS 27, Xcode (swift), Google Chrome (for headless checks), Brave (Sijo's browser), Node 26, `uv`, **Blender 5.2** (Homebrew cask, for rigging the cat).

---

## 22. Memory (what the assistant remembers between sessions)

Claude Code keeps notes in `~/.claude/projects/<this-project>/memory/`:
- **hiring-quality-projects** — case studies must match Figma resolution; every change is judged by "does this get Sijo hired".
- **sijo-portfolio-site** — site is sijo.work, repo name must stay `*.github.io`, the lab prototype was rejected, where handover/skills live.

---

## 23. Known issues, open items, next steps

0. **Temporary password gate (since v84)**. While the site is being built, every visitor sees a black "This portfolio is private"
   screen (SJ ring, password field, *Unlock*; no email link since v85). Password: **Shea** (trimmed, any case). Once entered it is
   remembered on that device (`localStorage["gate"]`). It only hides the site: the files stay public on GitHub, so it is not real security.
   - Parts: `gate.js` (salted SHA-256 `HASH`, no plain password), `<script src="gate.js?v=N">` in `<head>` after `update.js`, the
     `<div class="gate" id="gate">` block at the top of `<body>`, the "Password gate" block at the end of `styles.css`, and `GATE_HASH`
     in `site-qa/qa.mjs`, `site-qa/sweep.mjs`, `site-security/audit.mjs` (tests start unlocked) + the "Password gate" check in `qa.mjs`.
   - **Change the password:** `python3 -c "import hashlib;print(hashlib.sha256(b'sijo.work:gate:v1:' + 'newpassword'.lower().encode()).hexdigest())"`
     → paste into `HASH` in `gate.js` and every `GATE_HASH`. Change `v1` in `SALT` (and the command) to sign everyone out.
   - **Remove it before sharing with hiring teams (Sijo's plan):** delete `gate.js`, its `<script>` line, the gate `<div>` and the CSS block;
     delete the "Password gate" check from `qa.mjs` (the `GATE_HASH` lines can stay or go); bump the version; run the checks; push.
1. **Shea (cat) model** is still the Free3D cat (licence unverified) and doesn't look like Shea. Options: (a) Sijo takes 40–80 photos
   (two full circles, soft light) → object-capture skill → real scan; (b) TRELLIS image-to-3D with the five Vision cut-outs (needs HF
   login); (c) the CC-BY Sketchfab "Orange Tabby Cat" by Chenchanchong (needs a credit line).
2. **Content**: LinkedIn + Behance URLs, résumé PDF, work experience.
3. **Profile photo** is upscaled from 400 px (sharpened at load since v77) — a ≥ 1500 px original would make the card truly sharp.
4. **Wikimedia Commons photos inside the Ekmaati case study** need their licence named (e.g. "CC BY-SA 4.0") in the Figma credits.
5. **One Piece prints** are third-party art (Sijo's decision) — replace with original art if the portfolio is used commercially.
6. Old Sasuke mat / Free3D files remain in **git history** (not on the site); purging needs a history rewrite (ask first).
7. Case studies are fixed 1440 px designs — phones pinch-zoom; real mobile layouts would need phone frames in Figma.
8. ~~Optional: AAAA DNS, Open Graph tags + share image, `404.html`, split `main.js`~~ — all done (v103: `sound.js` and `room-utils.js` split out of `main.js`).
9. Brand-new domains are sometimes blocked by corporate firewalls for ~30 days — normal; it clears on its own.

---

### Changes since v6.1 (builds v101–v103)
- **v101** — case studies show the original layout only; the Text button is gone (`caseView()` always returns "layout"; `work/<slug>/reader.html` files remain but are unused).
- **Git history purge** — old Sasuke/Naruto desk-mat blobs and the Free3D football (`football.fbx`, its textures, old `football.glb` versions) removed from all history with git-filter-repo and force-pushed. The cat was deliberately kept.
- **v102** — Work page filter under the subheading: filter icon (shows all) + **NID** (Syntra, Ekmaati) + **Self** (everything else). A project counts as NID when its `status` in `content.js` contains "NID".
- **v103** — `main.js` split: `sound.js` (the Sound synth) and `room-utils.js` (sharpen, rr, bezier, tileNoise, wrapText). Their `?v=N` in main.js must be bumped with every release.
- **v104** — performance: quality now steps down unless the desk runs at ≈45 fps (was 25): pixel ratio 1.25 → shadows off → 1× and no shadow map. Software rendering (browser hardware acceleration off: SwiftShader / llvmpipe / Basic Render, ≈3 fps) is detected from the WebGL renderer name; those visitors go straight to the Mac portfolio with a 9 s toast telling them to turn acceleration on. `Desk.state().gpu` shows the GPU name.
- **v105** — profile card's wall shadow: no longer offset below the card or counter-moving with its drift (it read as a sliding black patch); now a faint static halo right behind it.
- **v106–v107** — new sj ligature logo across the site (favicon, loader, gate, menu bar, avatar, laptop screen and lid); files in `assets/brand/` (`sj-mark.svg`, `sj-mark-white.svg`). The health check covers the logo.
- `CLAUDE.md` added: every change is checked, committed and pushed automatically.

## 24. Decision log

| Topic | History → final |
|---|---|
| Overall concept | Started from a reference portfolio (ishantp.com, desk-diorama idea). Built **original** designs only — no copying of his assets, text or stickers (Pokéball, Dragon Ball, Capsule Corp, anime car were deliberately excluded). |
| Background/floor | Dark dots → light Apple studio → dark dots → **cream marble tiles**. |
| Computer | Retro CRT → silver 13" laptop → Midnight 13" → **MacBook Pro 14" M5, Space Black, real size**. No Apple logo (SJ monogram instead). |
| Cat | Procedural ginger cat → removed → re-added modelled on Sijo's cat → **downloaded realistic cat tinted ginger** at real scale. Sitting + licking was built, then **reverted** (didn't look good). Tail swish kept. |
| Desk | Procedural wood → downloaded `table_dae` (black-stained) → **procedural recreation of Sijo's actual desk** (side panel, cubby, zebra throw). |
| Headphones | Procedural (flat) → downloaded Kraken model flat → **upright on its stand**, behind the cat. |
| Poster/art | Original "Horizon" print → **Sijo's own poster**; A2 → **A1**; click-to-open-in-Mac added then **removed**; raised above the MacBook line. |
| Lamp | Picture light → **Sijo's wire-cage pendant**. Light/dark mode toggle via the lamp built, then **removed** (fixed dark room, lamp always on). |
| Wall colour | Charcoal; a cream/yellow "light mode" wall was built to match Sijo's paint, then dropped with the toggle. |
| Camera | Orthographic iso → perspective straight-on; distance retuned several times for A1 poster vs. "too zoomed out" feedback. |
| Desktop UI | Retro OS → Apple-style → **macOS 27 Liquid Glass** (verified macOS 27 "Golden Gate", released 14 Sep 2026) with real menus, Spotlight, shortcuts, squircle icons, Apple-style zoom transition. |
| Butterfly / paper plane | Both added at some point, **both removed**. |
| Plugins | Liquid Glass plugins in the Claude directory were evaluated and **not installed** (SwiftUI/AppKit only, not web). |
| Room direction (Oct 2026) | Desk-only diorama → full room from Sijo's references; brown panelling → oxblood → plaster photo → gingerbread → **Oat paint + Mulberry tiles**; top-view **lab** prototype built and **rejected** (deleted). |
| Copyright line | Sasuke mat replaced with original art; Free3D football replaced with CC0; original pop-art made first, then Sijo chose to show **his own photo of the One Piece prints**; NID view painted, not the web photos. |
| Night default | Day/night followed the visitor's clock → **always night on arrival** (Sijo liked it best); the curtains are the switch. |
| Desk props | Cap + camera, macramé shelf, pencil stand, floor plants, zebra throw, headset all tried and removed at Sijo's request. |

---

## 25. Change history (newest builds first in the v3–v4 block)

| Commit | Summary |
|---|---|
| `8d20a1e` | Initial interactive 3D desk portfolio |
| `288822c` | Headphones behind the cat, bigger wall name, zoom-out fix |
| `d5ac89b` | Upright headphones, pen stand restored, tall-screen framing |
| `4e8fcb9` | Original background music, moving cat tail |
| `91c22eb` | Sijo's real desk, poster, pendant lamp; cat sit/lick (later reverted) |
| `9deba5b` | Lamp light/dark toggle; macOS 27 desktop; cat restored |
| `a389dcf` | Room paint colour; poster opens on the Mac (later reverted) |
| `fc16275` | Yellow wall, scrollable windows, poster decoration-only |
| `9964d6e` | Toggle removed; Midnight MacBook; mango pot; side walls |
| `60bde33` | Glass top nav, A1 poster, wider room |
| `383baf0` | Nav: no hover underline |
| `e32d7f1` | Mac experience overhaul, closer camera, loading quote |
| `4787a8c` | Apple-style boot zoom, poster above the Mac, phone zoom-out fix |
| (v3.1) | Floor = flake epoxy from Sijo's photo (`assets/floor.jpg`, 9-unit tiles, mirrored repeat, clearcoat). Clothes rail and shirts removed; the rod spans only the curtain. |
| (v3.2) | Walls = tone-on-tone chocolate-brown panelling from Sijo's reference (`panelTex`, mouldings same colour as the wall). Curtains half open; clicking the window toggles day ↔ night (`setNight`, `LOOK.day/night`: sun, sky, light shaft + floor patch, lamp). Start state follows the visitor's local hour. Keyboard moved to the left wall; plants grouped in the back-right corner. QA check "Window: day ↔ night". |
| (v3.3) | Room 40% narrower (`ROOM_HALF` 44 → 26.4). `keepInsideRoom()` slides the camera in rather than through a side wall when you look around. Sun steeper (`SUN_DIR`) so the beam lands beside the desk. |
| (v3.4) | Walls = textured plaster from Sijo's photo (`assets/wall.jpg`), flattened + made seamless on load (`flatten`, `seamless`), used as map + bump; panel mouldings and dado rail removed, trim/ceiling retoned taupe. Wall lettering now dark. Sunlight subtler (`LOOK.day` shaft/patch). Day sky = deep blue with cumulus clouds (1024 px). Soundbar removed; headphones moved to its spot behind the laptop. |
| (v6.4) | v94: Skills cards aligned with CSS subgrid (icon, title, description and chips share row tracks across the three cards; Product Design card laid out icon-left); chips turn blue (accent) on hover like the primary button. |
| (v6.5) | v95: Case studies tightened from the Figma files (empty bands closed in Carekin, Backwater, Syntra, Ekmaati; sources removed, one credit line kept on Syntra reflection; Carekin problem/voices/try-3 fixes; photo backgrounds behind Carekin human friction and Backwater problem); Syntra card drops "Team project", team names moved from cover to reflection, section 16 removed; Carekin journey map draws itself (case-fx `draw` option, transparent `work/carekin/fx/journey-curve.webp`, coral rings on the two hand-off dots); About bento re-ordered (large lede, photo column spanning two rows, big quote "to begin an era", skills list); Backwater typo "promise ,the" fixed (section 32). |
| (v6.6) | v96: Ekmaati: Festival Errand illustration note no longer overlaps the closing lines (section 20); footer drops the old "Next project · Tidewell" button and the Sources column (section 27). |
| (v6.7) | v97: LinkedIn now points to Sijo's profile https://www.linkedin.com/in/sijodesign (dock, Contact). Behance still a placeholder. |
| (v6.8) | v98: Visit counting ready (`track.js`, GoatCounter, no cookies, image requests only; CSP img-src allows *.goatcounter.com). Inactive until `analytics` in content.js holds the GoatCounter code. Counts "/", Mac apps, `/case/<slug>`, events case-<slug>-half/-end/-1min/-3min, enter-desk, click-linkedin/behance/github/email, copy-email, copy-link. `?ref=<name>` links tag a visit; `?notrack` excludes a device; `localStorage.sjTrackDebug=1` logs instead of sending. Security audit allows *.goatcounter.com. |
| (v6.9) | v99: **Text version of every case study** (tools/reader/, see its README): real HTML built from the Figma data and 2× exports; `work/<slug>/reader.html` shown in the Mac window (phones by default, "Text"/"Layout" button in the case bar, remembered in localStorage `caseView`), and standalone pages `work/<slug>/index.html` (sijo.work/work/<slug>/, no JS needed, gate.js included) with OG images `work/<slug>/fx/og.jpg`. Tables become cards on phones, wide diagrams scroll sideways, tap to zoom (os.js `openZoom`). Layout view now lazy-loads (no preload loop; a case opens with ~0.3 MB instead of 6–14 MB); 540p films for the text version (`fx/*-540.mp4`). Syntra: `case.stills` + `work/syntra/still/` used if syntra-fx fails or isn't ready in 8 s (`fx-ready` class). Enter on the welcome screen is silent; "Enter with sound" below it (#introSound). Phones: no traffic lights or title bar in the window, slimmer case bar. noscript lists the four case pages; os.js watchdog opens the simple portfolio if the desk hasn't started after 25 s (gate time excluded). Meta: new title/description, canonical, Open Graph + Twitter card (`og.jpg`), JSON-LD Person; robots.txt, sitemap.xml, 404.html. Figma (all four files): small text +1 px and grey small text darkened to ≥7:1 (layout untouched, no new overlaps), Carekin journey map heading + bigger labels (draw overlay now at y 330), Ekmaati footer contour fade, typos ("chat , only", "seen i", "idol , nothing", "Sole designer :", Syntra "What they say ?", "Module :", "bottles,one", "It's"), Syntra quote labels no longer overlap. Section heights in content.js corrected (several were off). QA: sweep knows the text view; security audit allows JSON-LD and checks only code hosts. |
| (v6.10) | v100: Fix: pictures in the text version were invisible inside the Mac window (the layout's `.case img { opacity: 0 }` fade-in rule hit them and they never got `.in`); `.case.case-text img` is now always visible. Test: `scratchpad/cap/vis.mjs` scrolls each case on a phone and counts loaded/visible images. |
| (v6.4) | v93: **Role**: "Product, UX & AI designer" + `also: "Vibe coder"` (About eyebrow, role card, Skills subtitle, wall card lines). **Skills**: new group "AI & Vibe Coding" (Claude Code, Codex, ChatGPT, Gemini, Higgsfield, Three.js / WebGL); 3D & Motion removed (Blender + SketchUp now under Experience Design); tools grid = Figma, Photoshop, Illustrator, SketchUp, Blender, Three.js, WebGL, Framer, Notion, Claude Code, Codex, ChatGPT, Gemini, Higgsfield (Simple Icons v13.21 CC0 marks added to `icons.js`; Higgsfield is a lettered tile). Cinema 4D, KeyShot, Spline, ProtoPie, After Effects removed. **Dock/app icons** redrawn calmer and Apple-like (finer glyphs, soft top light, no gloss streak/specular, shadow on the dock item); discipline/tool tiles lost their shine. **Contact** rebuilt: availability + live Bangalore time, email card with Send / Copy address (toast), tiles for LinkedIn, Behance, GitHub, Résumé. **Work cards** all 16:10 via `case.coverSlide` (new slides for Carekin, Backwater, Ekmaati in `work/<slug>/fx/cover-slide*.webp`). QA 36/36, security 15/15, sweep 18/18. |
| (v6.3) | v92: **Finish pass (Sijo's feedback)**: About has a **Resume** button beside Get in touch (opens Resume, or the PDF once `resumeUrl` is set). Carekin and Backwater Line no longer animate sections on scroll (`fxOpts.reveal: "none"`; Sijo "lost the connection"); Backwater's yellow sweep line is gone and the day/night slider simply rests at 50%. Syntra pages are always visible (only the live layers ease in) and three frames were tightened in Figma (02 process −300, 04 journey −480, 14 reflection −280; re-exported 03/05/15). Mac controls: buttons lift with a soft glow, a sheen and a spring press; pill buttons swell; sidebar icons nudge; next-case link underlines; focus rings; a reading-progress hairline under the case-study bar. QA 36/36, security 15/15, sweep 18/18. |
| (v6.2) | v91: **Carekin** (renamed from Tidewell; Figma "Carekin · Case Study (Final)" `121:2`, 44 sections) and **Backwater Line Final** (`88:2`, 44 sections) replace the old exports (`work/tidewell` deleted, `work/backwater` re-sliced; `work/carekin`). Their motion layer is **`case-fx.js` / `case-fx.css`**, configured per project in `content.js → case.fxOpts`: Carekin `reveal: "rise"` (calm settle) + the 49 s walkthrough playing inside its poster (`work/carekin/fx/walkthrough.mp4`, 720p 1.3 Mbps via a Swift AVAssetWriter transcoder); Backwater `reveal: "wipe"` (sections open left→right behind a signage-yellow line) + the 41 s day→night film + a **drag-to-compare day/night jetty** (`fx/jetty-night.webp`, keyboard ←/→). Films play only while on screen and pause on a tap. Work-card hover panel now spans the card's full width, near-opaque, and the cover blurs under it (the cover's own text no longer shows through). **Home page personality:** welcome screen says നമസ്കാരം (self-hosted Noto Sans Malayalam subset, `fonts/noto-malayalam-namaskaram.woff2`, OFL) with "Namaskaram, hello · from Kerala, at my desk in Bangalore"; the phone lock screen shows **Bangalore time (IST)**, a line for the hour, and **Now playing**, redrawn every 20 s; the **soundbar switches four original generative moods** (`music.js`: Desk lo-fi, Night-drive phonk, Kerala evening (Mohanam, tanpura, Adi talam), Monsoon chai (harmonium, flute, keherwa)), with a mood-coloured LED and a "Now playing" pill; the **football is a keepy-up game** (click to pop it up, click again before it lands; best score in `localStorage.keepy`, score pill at the top). A brass nilavilakku was built and removed at Sijo's request. QA 36/36, security 15/15, sweep 18/18. |
| (v6.1) | v90: sticky note resized (1.15) and seated in the free palm rest right of the trackpad (x 2.24, z 1.16, tilt −0.05), clear of the trackpad and the deck edge; it used to overhang the front. |
| (v6.1) | v89: **Syntra added as the first case study** with its own motion layer (`syntra-fx.js` / `syntra-fx.css`): mist reveals, focus-pulling headline, breathing cover, self-drawing system line, turning knob and sliders, counters, kiosk sequence, live 360° VR strip, printing tickets, perfume motes and a pointer lantern; Lato Thin/Light self-hosted; desk folder tabs fit 4 projects. QA 36/36, security 15/15, sweep 18/18. |
| (v6.0) | v88: **Faculty feedback**: the Mac is **full screen** (no bezel, notch or surround; big monitors scale the UI with `--z`); roomier window (1120 px, 56 px padding, bigger type and gaps); **upfront goal and role** (content.js `focus` "Product / UX designer", `education` "M.Des design student, NID Bengaluru", `seeking`): About opens with Sijo's portrait, role, studies and location, then cover slides of the work and a bento of his story; Work shows each project's **cover slide** (section 01) with a frosted panel that rises on hover (always shown on touch); Skills = discipline cards with app-style icons (Product Design first, full width) + a "Tools I use" grid with official logos (`icons.js`, Simple Icons CC0 data; Spline/ProtoPie/KeyShot as lettered tiles). |
| (v5.9) | v86: **Simpler cat, fewer glitches**: Shea only moves her head/neck, tail and breathing (no sitting); hover no longer scales objects (it pushed the laptop screen out of the lid, the curtains into the wall, props into the desk): small desk props (folders, phone, sketchbook) lift a few mm instead; case studies fade each section in over the project colour, fetch the rest in order two at a time after the first view, and start downloading when you hover a project card or desk folder (`OS.warmCase`). `Desk.state().cam` added for tests. |
| (v5.9) | v87: project cards say **Self-initiated project** instead of "Concept project" (Sijo, 13 Oct 2026); copy-check rule updated. |
| (v5.8) | v85: removed the gate's "Need the password? Email me" link (it opened the Mail app). |
| (v5.8) | v84: **temporary password gate** (`gate.js`, password *Shea*, remembered per device; see §23.0). Keys can't reach the desk while locked. QA/sweep/audit start unlocked; new QA check for the gate (36 checks). |
| (v5.7) | v83: **Mac desktop feel**: dock magnification on a per-frame spring with a cosine fall-off measured from resting positions (icons grow from the bottom, neighbours glide, shadows deepen; off on touch/phones/reduced motion); Liquid Glass icons (top specular highlight, refraction glow at the bottom edge, gloss streak, glyph depth; gradients only, no rectangular inset shadows, which the squircle mask cut into white lines); frosted glass dock shelf; switching tabs no longer replays the window pop: the page settles in (fade, short rise, blur clearing, staggered) and the sidebar highlight glides between items; menus open with a soft scale. |
| (v5.6) | v82: **Shea's sit re-posed from reference photos** (Wikimedia Commons "Sitting cats"): upright and compact (pelvis slides 6 cm forward and tips 50°, chest near vertical over straight front legs), hind leg folded flat against her with the heel under a round haunch and the paw just behind the front paws, tail lying in one smooth curve round her side, head brought back level over both neck joints; the tail trails the body with softer easing toward the tip (no whip). `renderclip.py` renders the clip's pose from five sides. |
| (v5.5) | v81: **Shea's neck**: the chest/neck fur layer slid against the skin when she turned her head (stair-step seams); the rig now blends weights over 3 cm in the neck region so both layers move together, and the skull's rigid zone fades in over 4.5 cm instead of a hard edge (`necktest.py` renders a head turn to check). Hover attention holds 2.5 s (the pointer flickering at her outline made the head twitch); head turns slower and within a natural range, spread over neck, neck2 and head. |
| (v5.4) | v80: **Shea stays put and sits like a real cat**: walking removed; sitting is now a clip keyframed in Blender from cat anatomy (hindquarters first, hocks flat, straight front legs, tail wraps) instead of live IK. Leg glitch root causes fixed: per-frame IK flips (now no live IK), Blender constraint flips (poles calibrated per leg, key poses keyed as plain transforms), three's AnimationMixer skipping unchanged bones (clip sampled directly). Spatial weight smoothing in the rig. QA: no joint may move > 8°/frame except the tail. |
| (v5.3) | v79: **Shea smooth and desk-only**: no more floor trips; she walks to the desk mat, sits, meows and comes back. Glitches fixed at the source: paws could target the floor at the desk edge, turning speed jumped between actions, legs over-stretched and snapped (now soft IK + re-stepping + speed-matched stride), head flipped when looking behind, hover scaling stretched her pinned legs. Smoothed skin weights in Blender; joint smoothing every frame. Meow sound (synthesised) on pet and when she sits. QA check now measures per-frame joint jumps. |
| (v5.2) | v78: **Shea is rigged and animated like a real cat**: a 32-bone skeleton skinned in Blender (`models/cat/shea.glb`), animated by `cat.js` (IK-planted paws in a lateral-sequence walk, ballistic jumps with real gravity, head look-at, spring tail, breathing). She starts on the desk; 10 s after Enter she hops down, visits the window and the football, jumps back up and returns; again every 45–80 s. New cat-animation skill; QA round-trip check. |
| (v5.1) | v77: profile card is now a **floating UI card** (rounded, no white rim/acrylic mount, lit from within, 6 cm off the wall with a soft offset shadow, slow drift, 1400 px canvas, photo sharpened). **Shea moves**: walks in across the floor after Enter, crouches and jumps onto the desk, walks to her spot; every 45–75 s hops down, wanders and jumps back (per-vertex leg rig + body pitch/crouch; shadow follows). QA 35 checks (new cat check; position checks wait for `catBusy` false). |
| (v4.6) | v76: pencil stand removed, bottle moved to its spot (front-left); charging cable now only runs from the charger down the wall and lies loose on the floor with a free plug end (MagSafe connector removed); profile card +10% (6.27 × 10.34) and moved left to x 7.4; `assets/profile.jpg` re-made: Sijo cut out with Apple Vision subject lifting (on-device) and placed on a light grey studio backdrop like the reference (1200 px). |
| (v4.5) | v75: wall name/roles lettering replaced by a **profile card** (frosted-photo UI card: `assets/profile.jpg`, progressive blur + dark glass, white name + verified seal, two-line about, stats = disciplines + case studies, white "Say hi +" pill; drawn in `drawCard`, mounted on a white acrylic panel with a wall shadow; click = About). Two floor plants (terracotta + aloe) removed. Charger now upright in the socket with the cable dropping straight down, lying loose on the floor, rising behind the desk to the MacBook. |
| (v4.4) | v74: **every visit starts at night** (`setNight(true, true)`); clicking the curtains switches to morning and back. Cap + camera hook and macramé shelf removed. Switch board socket fixed (earth pin on top). Sketchbook ×1.3 at the front-left, clear of the MacBook; folders labelled **My Projects**, 20% smaller (×0.576). Desk plant stems lean into the room (no longer through the wall). Window = **NID Bengaluru gate** from Sijo's photos (granite-block gate walls, white tri-lingual sign, steel gate, tree-lined drive with potted plants, white campus building with round balcony behind; street lamp; day + night). Realism: lamp shadows 1024 px, screen glow lights the desk at night, MacBook charging cable along the skirting up to a charger in the socket. |
| (v4.3) | v73: left wall now shows **Sijo's own photo of his One Piece prints** (`assets/wall-prints.webp`, wall keyed out; third-party art shown at his request); cap rebuilt (six-panel corduroy crown, seams, eyelets, button, curved brim, strap), hung face-out; astro light: full oval visor, head tilts ≈35° up to the ceiling while projecting (`stepAstro`); folders ×0.72, sketchbook ×0.75 and renamed **Personal explorations**; speaker shortened so it clears the laptop; football 17 cm; 1 L bottle (10 cm); rubber plant with real pointed leaves; bottle/astro/plant re-spaced; switch board moved to the right; `Desk.debugView` now a true fixed camera for screenshots. |
| (v4.2) | v72: **real-world scale pass** with the MacBook Pro 14" M5 as ruler (laptop scaled ×1.042, Space Black; cat 29 cm; pencils 17 cm in an 8×10 cm cup; 25 cm bottle; A5 sketchbook; size-5 football; 76 mm sticky note); desk recomposed (A4 project folders with index tabs front-right, Shea side-on in front of the new **soundbar** (click = music), **astronaut galaxy light** by the bottle (night nebula projection, click to toggle)); left wall: **original 5×2 pop-art prints** (not One Piece — copyright) + **camera and red cap on a hook**; right wall far right: **macramé shelf** with succulents and a toy bus; modular switch board; keyboard rebuilt with real keys and a 9° lean; curtains with irregular pleats + daylight glow; stronger wall shading + faint marks; **contact shadows** everywhere; window = **NID Bengaluru** across the road (day/night, auto-rickshaw); night now really dim (`scene.environmentIntensity` 0.32). New skill: `.claude/skills/room-scene/`. |
| (v4.1) | v71: Oat walls given real-wall character, all procedural (`paintTextures`): roller-stipple + plaster relief bump map (80 cm repeat, bumpScale 0.7), broad ±4% tonal drift and faint roller laps in the colour map (2.4 m repeat), and soft ambient-shadow strips above the skirting, under the cornice and in every inside corner (`aoStrip`; `trimWall(..., corners)`). Rendered colour still measures ≈ #CDBEA5. |
| (v4.0) | v70: walls plain matte **Oat #CDBEA5** (plaster photo + `flatten`/`seamless` removed, `assets/wall.jpg` deleted); floor = procedural glazed **Mulberry #664139** ceramic tiles, 60 cm (12 units), 9 mm light grout, bump-mapped joints, aligned to the back wall (`tileTextures`, `assets/floor.jpg` deleted); Mulberry skirting; wall lettering in Mulberry tones. Base colours `WALL_PAINT`/`FLOOR_TINT` are pre-darkened so the *rendered* daylight colour matches the swatches (measured: wall #D2C1A3, floor #6D4C46). |
| (v3.9) | v69: walls tinted warm gingerbread (`WALL_TINT` 0xd08a52, Sijo's paint '324-3 Warm Gingerbread'; brand unknown, so matched by eye); zebra throw and its drapes removed. |
| (v3.8) | v68: Work = Tidewell v3, Backwater Line v3, Ekmaati (new; Ledgerly removed), all re-exported at 2× with new alt text. Big-monitor scaling for the Mac display and case column; sweep extended to 18 devices incl. case studies. |
| (v3.7) | v67: football → Poly Haven CC0 model (`color/normal/arm.jpg`, AO+roughness from ARM); desk mat → original lightning artwork (no Naruto). Free3D cat still pending replacement (CC-BY 'Orange Tabby Cat' by Chenchanchong on Sketchfab, needs credit line). |
| (v3.6) | Live on **https://sijo.work** (GoDaddy DNS → GitHub Pages, `CNAME` file, HTTPS enforced; github.io and www redirect). Fonts self-hosted (`fonts/`), CSP `font-src 'self'`; raw cat/football source files removed; QA legacy-cat check replaced by a self-hosted-font check. Repo must stay named `sijojoseph7509-a11y.github.io`. |
| (v3.5) | Headphones removed (model folder deleted, `loadHeadphones` gone; QA no longer waits for a headset; sound stays on the top-right button). Plaster tinted darker brown (0x9c7a60), trim/ceiling darkened; wall lettering back to light cream. |
| (v3.0) | Room restyled from Sijo's reference: oxblood red walls (#5e1510) over black panelled wainscot (`trimWall()`: panel texture, dado rail at 90 cm, skirting, crown moulding), dark ceiling at 2.75 m (`CEIL_Y`), diagonal black/cream checkerboard floor. Right wall (`rightWall` group, `onRight(z)`): window corner from Sijo's photo — window + cream curtain with maroon ogee rose medallions on a black grommet rod, shirts on the same rod, keyboard leaning under the curtain, fluted white pedestal with peace lily, terracotta spider plant and white aloe pot. Visible when looking right in the room view. |
| (v2.9) | Desk laptop = MacBook Air display (SCREEN 5.8 × 3.77, 2560×1664 aspect, thin bezels, chin); the notch is drawn on the screen canvas from the shared `NOTCH` proportions (7.4 % wide, menu-bar tall), identical to the desktop `.notch`. Motion: real spring curves via CSS `linear()` (`--spring`, `--smooth`), camera fly-ins swing on an arc with log-distance dolly, full-screen enter/exit is a FLIP zoom (`morphWindow`), macOS-style dock launch bounce and minimise-into-dock, frame-rate-independent hover. |
| (v2.8) | Case studies re-exported at 2× (Figma resolution) as WebP with 1×/2× srcset; the area around the Mac display is a clean dark surround (no 3D laptop lid showing above it). |
| (v2.7) | MacBook display look: thin black bezel + aluminium edge, 18 px corners, camera **notch** (`.notch`, desktop/tablet only; menus behind it hidden below 1100/900 px like macOS). Full screen now fills the whole browser (`.os.case-fs`), with a 30 px notch strip above the case bar; the dock slides up when the mouse reaches the bottom edge (`.dock-zone` → `.dock-peek`). "Designer" widget hidden while a window is open. "Click the laptop" pinned to the middle of the lid's top edge. |
| (v2.6) | Case studies open full screen inside the Mac with their own navigation bar; Esc/back return to Work. QA 33 checks. |
| (v2.5) | Interview answers in About/desk (Kerala → Bangalore, smart/lazy/adventurous, poster meaning, Shea the cat, games/football/bike rides, phonk/Malayalam/Hindi, email). Placeholder projects and experience removed. Three Figma case studies (cleaned "Web" copies) in a new case-study viewer. New `copy-check` skill (notes, placeholders, AI-style tells, symbols). QA 31 checks incl. case studies. |
| (v2.4) | Bug sweep tool (11 devices, layout + wallpaper + errors, screenshots) found: hint pill wider than narrow windows; Mac wallpaper cropped away from Sijo's face on portrait screens; images/models had no version so updates could show stale ones; phone tab row cut off with no scroll cue — all fixed. **Security:** three.js self-hosted under `vendor/three/` (no CDN), Content-Security-Policy + referrer policy meta tags, self-update moved to `update.js` (no inline scripts), `safeUrl()` for content links, all template content escaped; new `site-security` skill with an audit script (15 checks). |
| (v2.3) | **Desk mat = Sijo's real mat** (photo IMG_5856, cropped 3:1: `assets/deskmat.jpg` 3072×1024 desktop, `assets/deskmat-phone.jpg` 2048×683 phone; anisotropic filtering). Clarity: poster texture full 2048 px on phones too; laptop screen canvas rendered at 2× (1600×1024, layout still 800×512 via `SCREEN_PX`); phone lock screen at 2×; adaptive quality now waits 4 s after start, ignores camera moves/fade-ins, triggers only below 25 fps, and steps to 1.5× (never 1×). Note: the mat artwork is a third-party anime illustration (see §25). |
| (v2.2) | Dock shows each app's name under its icon, always (About, Work, Skills, Resume, Contact, LinkedIn, Behance, Desk); labels scale down on narrow phones so whole names fit at 320 px; windows/toast moved up to clear the taller dock. QA: dock names visible + inside the dock, window never behind the dock. |
| (v2.1) | Zooming in (scroll/pinch) from anywhere glides the orbit centre onto the laptop (`focusLaptop`); only a real zoom-out gesture switches to the room view. Removed the desk-mat text links and the "Let's connect" + @/in/Bē tiles. Phone resized to a real iPhone 15 (147.6 × 71.6 × 7.8 mm). **New wallpaper** (`assets/wallpaper.jpg`, 1232×770): Sijo's selfie cropped to exclude the two other people, a third person's hand clone-patched out, then extended to landscape with Adobe generative expand (seed 90210) and cropped above an AI-invented hand; the hillside on the right is AI-generated. QA: zoom-in-to-laptop check (30 checks). |
| (v2.0) | Opening view matches Sijo's reference desk photo: low, front-left, close, laptop right of centre. Zooming out still lands on the centred room view. |
| (v1.9) | Zooming out always ends centred: scrolling/pinching out past the start view glides into the centred room view; zoom-to-cursor applies only when zooming in (zooming out was pulling the view sideways). QA: scroll-out check (laptop within 3% of screen centre). |
| (v1.8) | Start view stepped back to poster + lamp + name + whole desk from slight right/above; room view centred on the desk; wall back to warm graphite; **Sijo's photo is the wallpaper** (`assets/wallpaper.jpg`, 768×1024) on the 3D laptop screen (cover-crop, `WALL_FOCUS`) and the Mac desktop (`.os-screen`); the laptop screen's "Hi, I'm Sijo" window moved right so the photo's subject stays visible. |
| (v1.7) | Start view = desk close-up from slight right + above; zoom button steps back to the eye-level room (football in play). "Click the laptop" pointer pinned on the laptop screen and fades out while the view moves. "Open portfolio without 3D" on a frosted pill. Sage green wall + dark name lettering. QA: pointer-fade check; aborted requests ignored. |
| (v1.6) | Room view at eye level includes the floor + football (ball moved to the desk front, rolls between the panels); zoom button = "lean in" over the desk; zoom-to-cursor; lamp raised to mid-poster; "Click the laptop" pointer shows on every visit until the laptop is opened. QA: every clickable thing on screen at home + leaning in (`Desk.offscreen()`), pointer returns after refresh, tap test finds the cat wherever it is (`Desk.screenPos()`). |
| (v1.5) | Seated eye-level camera (6 ft person) with an automatic framing solver; room widened (side walls ± 44) and wall lightened to warm graphite; softer vignette; nav/skip link contrast ≥ 4.5:1; larger name lettering. Reviewed with the design-critique skill. |
| (v1.4) | Phone/UX pass: welcome screen (fixes music not starting, accidental first-tap boot, learning curve), first-visit laptop pointer, back-swipe closes the Mac (history entry), reopening returns to the desk, hint restored after the Mac, touch tap labels no longer stuck or invisible, "tap/click" wording, no "boot" jargon, iOS audio unlock + silent switch, safe-area insets, narrow-phone nav/dock/clock fixes, half-size poster texture on phones, GPU context-loss recovery, honest no-WebGL message. QA skill extended to ~25 checks. |
| (v1.3) | Old cached copies on phones showed the cartoon cat (old code + deleted model files): legacy model paths restored, self-update via `version.json`. Code review fixes: no crash with a stale cached os.js, no reload loop, repaint on resize behind the desktop, honest progress bar, one MODEL manifest. Added `window.Desk.state()` and the site-qa skill. |
| (v1.2) | Cat mesh quantised (343 KB) + smaller textures → 1.06 MB of models; football UVs fixed (was plain white in v1.1); late models fade in; adaptive quality for slow GPUs; favicon (no more 404). |
| (v1.1) | Load time: compressed GLB models (9.6 → 2.1 MB), parallel preloading, 7 s loader cap, async shader compile, no `transmission`, 2048 shadows, render paused behind the desktop. Bugs: cartoon fallback cat removed (it clipped the headset), folder spots no longer overlap, Enter/Space boots, frame-rate-independent animation, ⌘Q label → Esc, drag `pointercancel`. |


---

## 26. Legal, credits and IP

- **Sijo's own**: poster, photos (profile, wallpaper, prints photo), case-study content, the room itself.
- **Original, made for this site**: all procedural geometry and textures (walls, tiles, desk, props, astronaut, soundbar, window
  view, curtains), desk-mat art, profile-card design, icons, the generative music (music.js) and the UI sounds.
- **Shea's voice (v150, assets/sound/)**: real recordings, both CC0 (no attribution required, credited anyway): meow-1, meow-2 and
  purr from Kerzoven's "Cat Purr & Meow" (opengameart.org/content/cat-purr-meow); meow-3 and meow-4 from Joseph Sardin's "Small
  mewing of a cat" (bigsoundbank.com, sound 0098), raised 3 semitones. Trimmed, high-passed and level-matched; see sound.js.
- **Window view (v157)**: Poly Haven "Residential Garden" by Greg Zaal and Rico Cilliers, CC0 (polyhaven.com/a/residential_garden): one photo for day and night (night is a shader grade).
- **Third-party**: football — Poly Haven, CC0; cat — Free3D (licence unverified, to replace); One Piece print artwork (© Eiichiro Oda /
  Shueisha) shown via Sijo's own photo at his request; fonts — SIL OFL; three.js — MIT.
- **Not used on purpose**: Apple logos/wallpapers/app icons (SJ monogram + original icons instead), brand logos on the speaker/camera,
  the NID web photos, the reference portfolio's assets.
- Trademarks (Apple, MacBook, macOS, LinkedIn, Behance, NID, Portronics) are referenced descriptively only.

### v154: portfolio-review fixes (pd-portfolio-review / UXfolio 2026)
- Password gate removed (gate.js, its markup and styles); QA now checks a first-time visitor reaches the welcome card, which names Sijo and his role.
- Projects ordered Handovo, Syntra, Carekin, Ekmaati. Each project has `result` (shown on its Work card, no hover needed) and `brief` {role, problem, result} (a band at the top of its case study, built in os.js `fillCase`).
- `links.behance` is empty until there is a real profile; the dock icon and Contact tile are hidden while it is.

### v155: new photo (IMG_7101, the NID amphitheatre steps)
- `assets/wallpaper.jpg` (2200 px): the Mac desktop (`--wall-pos 46% 30%`, phones 47% 30%) and the laptop screen on the desk (`WALL_FOCUS [1, 0.3]`, the "Hi, I'm Sijo" panel narrowed to 360 px at the right so he stays clear of it).
- `assets/profile.jpg` feeds the About portrait (studio, 1200 × 1500). The profile card on the wall was removed on 27 Dec 2026.
- `assets/away.jpg`: the previous wallpaper, kept for About's "Away from the desk" tile.

### v157: window view
- One photo for day and night, chosen by Sijo from six rendered options: Poly Haven "Residential Garden" (Greg Zaal, Rico Cilliers, CC0), slice centred 95° left of the image centre, `assets/window/gated-community.webp`. Night = the same photo graded in the shader (`winViewMat`, uMix). The courtyard photos are removed.

### v158: code audit (23 Oct 2026)
- `_config.yml` excludes HANDOVER.md, CLAUDE.md, tools/, .claude and .gitignore from the published site (they 404 on sijo.work; the repo itself is still public on GitHub).
- Standalone pages work/<slug>/index.html: dead password gate (gate.js + form) removed; Syntra's group photo and its crops removed; the "Look around all ten worlds in 360°" link now opens /?open=case:syntra (the claude.ai artifact it pointed to is private: "Page not found" for visitors).
- boot(): a top-bar or laptop click made while the Mac closes or the camera flies back is queued (pendingBoot) and runs when the camera lands; before, it was silently dropped for ~1.8 s.
- syntra-fx.js / ekmaati-fx.js call renderer.forceContextLoss() on close, so repeated case opens can't exhaust the browser's ~16 live WebGL contexts and kill the room's.
- QA: 39 checks (+ return-flight click, + standalone pages with no failed requests, gate or private links).
- Known and fine: cat.glb is unused but kept on Sijo's instruction (do not change the cat model).

### v159: sharpness, quieter music, smoother case transitions
- Quality ladder (main.js `adaptQuality`): during use only the resolution moves, in steps (top → 1.75 → 1.5 → 1.25 → 1 → 0.85), never
  below 1.25× on 2×+ screens, and it climbs back after a run of full-frame-rate windows (the wait doubles if a step up proves too heavy).
  Shadows are settled once at load by the GPU test, which now runs on every GPU. `APPLE_GPU` also covers Macs/iPhones whose browser hides
  the GPU name (Brave), so they get full 2×. Phones with integrated GPUs start at 1.5×. `Desk.state().perf` shows the ladder state.
- Case-study enter/exit: View Transitions (`#win { view-transition-name: mac-win }`), the whole switch inside one; fallback fade. The old FLIP
  squashed the page on the way back.
- Removed: the role/problem/result band (v154) from all case studies.
- AI Lab: equal card heights; "See it in the … case study" on the first slide.
- Welcome: Enter is silent again (main button); "Enter with sound" is the link. Music master halved; `Music.duck()` in the Mac / case study.

### v160–161: faster start, Mumbai Local in the AI Lab
- Load: shader warm-up capped at 1.5 s (was 4 s) and skipped, with texture pre-upload, where 3D is drawn on the CPU (the still desk), which
  also skips the live welcome snapshot (the embedded blurred picture is the same view). update.js deferred, styles.css high priority, reader.css
  no longer loaded on the main page, modulepreloads low priority. "Skip the desk, see my projects" shows from the first paint and works before
  the desk is ready (os.js opens Work; main.js sees `__skippedDesk`). Measured, CPU-drawn 3D on fast Wi-Fi: welcome 10.0 s → 1.0 s.
- AI Lab: "Mumbai Local Straphanger" (mumbailocalgame.github.io, Sijo's own) first. Slide 1 is the game, loaded only on Play, in a sandboxed
  iframe (CSP `frame-src https://mumbailocalgame.github.io`); it unloads on another slide, section or closing the Mac, and ducks the music.
  Facts from the game's press/SUBMISSION.md; screenshots in work/mumbai-local/.

### v162: hand cursors
- The 3D desk uses Sijo's own hand cursors (assets/cursor/open.svg, fist.svg, point.svg; 32 px SVG, skin #b5785a sampled from his photo,
  dark-brown outline, thin white edge): open hand to look around, fist while dragging, pointing finger over clickable things
  (`.stage`, `.stage:active`, `.stage.pointer` in styles.css), each falling back to the standard cursor. The Mac windows keep normal cursors.

### v163: hand cursors removed
- Sijo didn't like the skin-tone hand cursors (v162): the desk is back to the standard grab / grabbing / pointer cursors and assets/cursor/ is deleted.

### v164: sharper Mac, AI Lab switcher
- Wallpaper: `assets/wallpaper.webp` (3840 px, from IMG_7101) for the Mac desktop; `assets/wallpaper-sm.jpg` (1400 px) for the laptop
  screen texture. Night on the Mac is an inset box-shadow overlay, no longer brightness filters on the whole screen (they softened the UI).
- AI Lab: tabs (thumbnail, `tab` or title, kind) above one project at a time. On ≥1001 px the card height fits the visible window
  (`sizeLab()` sets `--lab-h`, 440–700 px) and the game plays in a phone frame: a 360 × 780 iframe scaled by `--ps`, with "Open full size".
  Narrower screens: Play opens the game in a new tab.

### v165: lighter downloads
- Desk mat, phone desk mat and card photo moved to WebP; the laptop-screen wallpaper (`assets/wallpaper-sm.jpg`) was left as is.
  First load before the welcome card: about 2.4 MB on a laptop, 2.3 MB on a phone.

### v166: plain language, faster Enter, less memory
- **Plain language** (review: Carekin, Ekmaati and Handovo used hard phrases). Rewritten in the Work cards, alt text, the text
  versions (`work/*/index.html`, `reader.html`) and in the case images (Figma edits were made on temporary copies, exported, then the
  copies deleted; the original Figma frames still have the old wording):
  - Carekin 01, 04 ("One medicine plan, seen three ways."), 19 ("Who uses it, and how"; "Helper"; "Only reads").
  - Ekmaati 03 ("These idols come home in bubble wrap and tape…"), 05 ("Hand-made river-clay idols, an officially recognised local craft…").
  - Handovo: card summary and the text-version opening ("Helps a store manager run the day…"). Handovo 01 was re-rendered in v167.
- **Enter without waiting:** the welcome card shows as soon as os.js runs. Pressing Enter before the 3D desk is ready shows
  "Loading the desk… N%" (`window.__deskProgress`) and enters by itself when ready (`window.__pendingEnter`, `window.__deskReady`).
- **Memory:** `releaseTextureCopies()` in main.js drops the browser's CPU copies of textures already uploaded to the GPU (4 s and
  15 s after Enter; live canvases are skipped). Page footprint on an M-series Mac: about 355 → 320 MB (`footprint -p <pid>`).

### v167: Handovo opening in plain words
- `tools/handovo/case.html` lead now reads "Helps a store manager run the day. The manager types what matters today, and it becomes a
  to-do list on every staff phone. It follows up and keeps attendance, stock and reports up to date." Only section 01 and
  `fx/cover-slide` were re-rendered (same settings as render.mjs); 01 is now 1480 px tall (one line shorter). The text versions were
  edited directly rather than re-run through reader.py. Carekin 01 alt text matches its new image.

### v168: Syntra cover line readable, password gate back
- Syntra cover (section 01 and still/01): the three-line intro under "An interactive perfume finder." is now Lato Regular 24 px in
  solid #8C4A0E (was Lato Light 15 px, #BD680F at 67 %). Made from a temporary Figma copy of text 223:9 on a white band (deleted
  afterwards; the original frame is unchanged) and pasted over y 870–1070 (1x). The still version was recomputed from the same band.
- Password gate restored as it was in v153: `gate.js`, the `#gate` block at the top of index.html `<body>`, the gate rules at the end
  of styles.css, `gate.js` + gate markup in the four standalone pages `work/<slug>/index.html` (reader.css already had its styles),
  and the "Password gate: blocks a new visitor…" check in site-qa (the standalone-page check now requires the gate). main.js no
  longer moves focus to Enter while the site is locked. Same password and hash as before, so devices that unlocked earlier stay unlocked.
- **To remove it completely** when Sijo asks: delete gate.js; remove its `<script>` and the `#gate` block from index.html and the four
  work/<slug>/index.html pages; remove the "Password gate (gate.js)" rules from styles.css and the `.rp .gate` rules from reader.css;
  drop GATE / the gate script from tools/reader/page.py; put back the v154 "Open to everyone" QA check and the "leftover password
  gate" standalone check; GATE_HASH in qa.mjs, sweep.mjs and audit.mjs can then go.

### v169: About photo spans the intro
- `.ab-hero` stretches its row; `.ab-photo` (300 px column, image absolutely positioned, `object-fit: cover`) now runs from the top of
  the eyebrow to the bottom of the button row (was a fixed 4:5 box, centred and shorter). Under the one-column breakpoint it stays 4:5, max 260 px.

### v170: visitor dashboard (Umami Cloud, free Hobby plan, EU region)
- Dashboard: cloud.umami.is (Sijo's account). Website ID `1bd5e5d0-dafc-4bae-8a4c-c4046bd56e07` in content.js `analytics` and as
  `data-id` on track.js in the four standalone pages. track.js now sends Umami's own request format itself (no script from Umami),
  so the CSP only adds `connect-src https://gateway.umami.is` (the GoatCounter img-src is gone); site-security allows that host.
- Pages: `/`, `/about`, `/work`, … (Mac apps), `/case/<slug>`, `/work/<slug>/`. Events: stayed-30s/1min/3min/10min (visible time),
  wrong-password, unlock, enter-desk, desk-<object> (main.js pointerup), play-mumbai-local, filter-*, view-*, case-<slug>-half/-end/-1min/-3min,
  download-resume, click-linkedin/-github/-email, copy-email, copy-link. `?ref=name` links show as UTM source.
- Off on localhost and in headless browsers; `sijo.work/?notrack` switches it off on a device (`?notrack=0` back on);
  `localStorage.sjTrackDebug = 1` logs instead of sending.

### v171: About photo back on phones
- v169 made the photo's image absolutely positioned; on the one-column layout `.ab-photo` had no width of its own and iOS Safari
  collapsed it to 0 × 0 (Chrome stretched it). It now has `width: 100%; max-width: 260px` with the 4:5 ratio.

### v172: no mailto: on laptops
- Clicking "Send an email" on a Mac launched the Mail app, which (with no account set up) asked for a password and kept reopening,
  sometimes in split screen. os.js `mailApp()` (pointer: coarse) decides: phones/tablets keep the mailto: links; laptops get the
  address as a copy button, "Copy email address" and "Write in Gmail" (`gmailUrl()`, new tab), and Spotlight "Email Sijo" copies.
  track.js counts `copy-email` and `click-gmail`.

### v173: welcome tip
- Second tip on the welcome card: "Click/Tap Shea to pet her, the football for keepy-ups, the window to switch day and night."
  (the speaker and curtains are no longer mentioned).

### v174: browsers with no 3D at all
- Tested with Chrome's WebGL switched off (locked-down company laptops): the renderer catch in main.js already opens the Mac on
  About with a toast. New: it sets `window.__no3D` + `html.no3d`, the Dock's Desk button is hidden, and os.js `close()` goes back to
  About instead of revealing a welcome card whose Enter would wait for a desk that never loads.
- Web-filter categorisation of sijo.work (Talos, Palo Alto, FortiGuard) has to be requested by Sijo himself: each form needs a
  human check, a vendor account, or (Zscaler) a customer login.

### v176: wallpaper size, loading bar on the welcome card, card on every screen
- Mac wallpaper in three sizes: `assets/wallpaper-1920.webp` (160 KB), `-2560.webp` (247 KB), `wallpaper.webp` (3840, 506 KB). os.js
  `WALL` picks by window.screen size × DPR (cover: width needed = max(screen width, height × 1.78); DPR capped at 2, 1.5 on touch).
  A 200-byte blurred copy (`--wall-lqip`, data URI) sits under it in `.os-screen`, and `warmWall()` downloads the real one at low
  priority once the desk is ready (or after 6 s), so the Mac no longer opens on the purple gradient on slow connections.
- Welcome card: `#introLoad` (bar + "Loading the 3D desk… N%", then "Desk ready" in green) above Enter, fed by main.js setProgress;
  an early Enter now says "Opening when ready…".
- Layout: `.loader.ready` is a flex column; the "Skip the desk" pill sits under the card (it was pinned to the bottom and covered
  the card on 1280×720 / 1366×657 and small phones). Tighter card under 800 px and 680 px tall, narrower padding under 360 px wide.
  Checked at 13 sizes from 320×568 to 2560×1300: no overlap, Enter visible without scrolling.

### v177: Syntra cover intro in the cover's own style
- The three-line intro (text 223:9) now matches the cover: Lato Light like "An interactive perfume finder.", left edge at x 165 (the
  subtitle's, was 80), 24 px (subtitle 32 px), line height 150 %, letter spacing 1 %, solid #9C540C (readable, same amber family).
  Same band method as v168 (temporary Figma copy, deleted). The still cover is rebuilt from the pre-v168 originals, with the old
  text's spots filled from the surrounding background, so no ghost letters show.

### v178: Handovo in device mockups, key-flow films with a pointer
- `tools/handovo/case.html`: a script at the end wraps every `img.shot` in a Studio Display (`figure.studio`: black bezel, aluminium
  edge, neck and foot; the cover shot is `.studio--peek`, no stand) and every `img.phone` in an iPhone (`.iphone`: bezel, titanium
  edge, Dynamic Island, side buttons). The markup stays plain `<img>`, so render.mjs still measures `[data-fx-video]` on the screen.
  All 38 sections re-rendered; 13 heights and every film position in content.js updated from render.mjs / fx.json (radius now 3).
- `tools/handovo/films.mjs`: a big pointer (with drop shadow) glides to each coach button and clicks with a blue ripple; each step
  holds for its coach text's reading time (1.5-2.4 s, was a flat 3-3.6 s), so a step takes about 3 s instead of 4. Encoding is now
  `tools/handovo/frames2mp4.swift` (Apple's H.264 encoder via AVFoundation, compiled on the fly) instead of ffmpeg, which this Mac
  doesn't have. Needs the floor-pilot demo served (`~/floor-pilot/public`, e.g. port 4394). Films are about 1.5-2x the old sizes
  (tour 1.5 MB, clips 50-380 KB). The text version (reader.py, m/ images) was not regenerated.

### v179: Handovo polish
- iPhones: the phone shots (620×1470) are longer than an iPhone screen, so `.iphone .phone` now uses aspect 1179/2556 with
  object-fit cover from the top (the bottom strip with the message box and the demo's own home bar is trimmed) and a CSS home bar
  (`.home`); phones default to 270 px, align to the top of their row, all the same size.
- Two-column sections (sold out / urgent, handover / digest): `.grid2 > div` is a flex column and the Studio Display sits at the
  bottom (`margin-top: auto`), so both displays line up whatever the text length.
- The four context numbers (~8%, 63%, 1 in 3, 400M+) are `data-fx-draw="stat-N"` layers (fx/stat-N.webp) shown by a new case-fx
  option `pops` ([section, x, y, w, h, file]): each rises, scales up and sharpens into place in turn when seen (`.cfx-pop`).
- Films re-encoded at 0.024 bits/pixel (about 780 kbit/s at 1440 × 900) instead of 0.011, which looked soft in fades and scrolls;
  tour.mp4 3.3 MB, clips 0.1-0.8 MB (loaded only when scrolled to).

### v180: number pops placed on the image
- `.cfx-pop` lacked `position: absolute`, so the four Handovo number layers sat in the page flow: numbers out of place and a
  ~380 px grey gap under the context section. Fixed in styles.css.

### v181: Handovo, hiring-grade additions (Sijo's points 2-8)
New sections in tools/handovo/case.html (all `data-new="…"`, 38 → 43 sections), facts only from the pilot and its tests:
- 02 "The 90-second version" replaces the snapshot: problem (Microsoft 2022 stat), insight, role, result so far, a "Designed and
  built by me" stack strip, and `highlight.mp4` (the whole tour at 1.7×, ~18 s; frames2mp4 reads SPEED from the environment).
- "The whole service" blueprint (manager / staff / agent / owner across six moments), before the routing decision.
- "How the AI behaves" (blue): acts alone, asks first, explains itself, fails safely. `.blue .card` styles added.
- "Design system" (colour, type, routing chips, tags, components) and "From one store to fifty" (marked as a proposal).
- "Three calls I made after testing": before / evidence / after for khatam ho gaya, no guessing, Kannada and Malayalam.
- Language section: Built vs Next-with-real-people lists. Measurement: three north stars with targets I set (−40% manager
  decisions by week 4, 90% on time, 0 lost at handover) plus four guardrails. Targets are Sijo's to adjust.
- content.js section list rebuilt (alts carried over, new ones written), films and pops re-placed; reader.py re-run (43 sections).

### v182: number animation can't leave a blank
- Sijo saw the four Handovo numbers missing (could not reproduce in Chrome). The numbers now stay in the still: they are
  `data-fx-pop` (render.mjs: kind "pop", rendered as a layer like draw but not hidden in the still). case-fx pops take a 7th value,
  the section colour: the box covers the still's number and the copy inside rises in (`.cfx-pop img`). If case-fx can't run, the
  numbers simply show; a 700 ms in-view check backs up the IntersectionObserver (threshold 0.3).

### v183: Handovo layout fixes
- Build table: description column gets 40 px right padding, status tags sit in a fixed right-aligned column (no more text running
  into "Working"). Language section: Built / Next lists are short bullet lists (`.acc`), not dot-separated runs.
- Removed the v181 "Three calls I made after testing" section: it repeated the existing "What the test changed" section, and its
  "No guessing" card was wrong (forwarding was always the design, "Kept" in the original). Handovo is 42 sections again in
  content.js and reader.py. (`.bagrid` styles in case.html are now unused.)

### v184: Handovo 90-second section redesigned
- Paper background; a 52 px headline ("An AI teammate for the shop floor that only does what the manager allows.") beside the
  highlight film; four proof cards (`.qcard`: 63% problem, blue insight card, solo role, lime 0 / 8,019 result); the stack strip
  with a dark "Designed and built by me" pill. Section 02 is 1089 px; highlight film re-placed; reader.py re-run.

### v185: 90-second cards line up
- Card titles are one line each at 34 px (63% · In their chat · Solo build · 0 / 8,019), so the text below starts at the same
  height in all four cards. Section 02 is 1043 px.

### v186: no blue boxes behind the Handovo numbers
- Case images get the project colour as a loading background; the transparent number layers inherited it. `.cfx-pop img` now
  has `background: none !important`.

### v187: four-card rows line up
- case.html script: every `.grid4` with cards gets `.align`; each card spans as many rows as the busiest card and uses
  `grid-template-rows: subgrid`, so labels, titles and paragraphs line up (proto-personas, How the AI behaves, scale). Card labels
  stay on one line (`white-space: nowrap`, letter spacing .04em).

### v188: Carekin live phones and a six-step journey
- Source screens: the product file `rrp0zvRErU2svocZRN2KpT`, page "09 · Prototype" (and 08 for WhatsApp / Home mode), exported at
  2x via temporary ×2 copies: `work/carekin/fx/live-*.webp` (scan, check, today, today-detail = overlay 27:1020 over Today,
  todaychg, change, wa, wa-before = wa with the reply bubbles painted out, home, done, guard; 472 KB in all).
- case-fx `seqs`: [section, x, y, w, h, [[frame, tapX, tapY], …]] (taps in the 412 × 917 frame). Each live phone pauses, shows a
  touch dot where the prototype's button is, cross-fades to the next screen, holds the last one and loops while in view
  (`.cfx-seq`, `.cfx-tap`); reduced motion keeps the first screen.
- Section 02 (the four phones): screens at x 96.5 / 416.5 / 736.5 / 1056.5, y 136.5 / 66.5 / 106.5 / 156.5, 267.5 × 596.
- Section 06 rebuilt from a temporary copy of Figma 123:34 (original untouched) as a journey: six rows of 1060 px, phones at
  x 200 / 820 alternating with step label, title and text; 6,700 px. Order: scan and check → Today → a change nobody misses →
  WhatsApp dose → Home mode → double-dose guard. Live screens sit 13.5 / 15.5 px inside each 420 × 897 phone card (393 × 874).

### v189: Carekin journey phones smaller; AI Lab on one page
- Carekin section 06 rebuilt (temporary Figma copy, deleted): phones 340 × 726 (were 420 × 897), each phone + 440 px text column
  centred as a pair (x 282 / 818), title 38 px, text 20 px, rows of 856 px; 5,436 px. Live screens re-placed (inset 10.9 / 12.5,
  318 × 708).
- AI Lab: every project is shown, stacked (`.lab` gap 44 px). The tabs are a sticky bar (`.lab-tabs`, blurred, a box-shadow fills the
  window padding above) that scrolls to a project; an IntersectionObserver (`labSpy`, root = window body) lights the tab of the project
  in view (paused 900 ms after a tab click). Projects keep their own slide carousels.

### v190: 15-second reels at the top of every case study
- `tools/reels/reel.html?p=<slug>`: one template, one config per project, five 3-second beats of real material with one caption each
  (Handovo: cover, goal and plan films in a Studio Display, three staff iPhones, end card; Carekin: cover, live prototype screens with
  taps, end card; Ekmaati: idols by the row, name and mark, unboxing film, hand-made box, end card; Syntra: cover, kiosk screens,
  a 360° world panning, AR tickets, end card). Open it in a browser to preview.
- `tools/reels/record.mjs <base> <slugs…>` records it at 2x (screencast) and encodes with tools/handovo/frames2mp4.swift:
  `work/<slug>/fx/reel.mp4` (1600 × 900, ~1.4 MB), `reel-540.mp4` (phones, ~0.5 MB), `reel-poster.webp`.
- content.js `case.reel: true`; os.js inserts `<figure class="case-reel">` first in the case (full width, 16:9), muted loop, plays only
  while in view, pause/play button, poster for reduced motion. A figure, so case-fx section indices are unaffected.

### v191: reels redone as a motion-design system
- tools/reels/reel.html v2: 1920 × 1080, margins 128, left column 640 (step label 26 px caps, headline 74 px, one annotation 33 px
  with an accent bar), product on the right in a clean frame; project name top-left and five step bars top-right on every scene.
  Five scenes (title → three steps → result), 15.6 s. Each step pushes into one feature: screens zoom inside their frame, phones
  scale as a device (up to 2.3×) around it, and a spotlight ring (accent border, gentle dim outside) draws in. Handovo's result
  counts up to 8,019. Sources: Handovo shots (screen02/03, phone04/12), Carekin live frames, Ekmaati 05 / 11 / box photos,
  Syntra cover-bg, 08 (controls drawing), pano, tickets.
- Every animation is one Web Animations keyframe track over the whole reel; record.mjs seeks each 40 ms and captures a JPEG-96
  frame (no screen recording), then frames2mp4 encodes reel.mp4 1920 × 1080 (BPP 0.045, ~3.6 MB) and reel-540.mp4 1280 × 720
  (~1.8 MB) plus the poster. `SHEET=<dir>` keeps the frames for review.

### v192: reels v3, every project told the same way, each in its own brand
- Structure for every reel: what it is (title) → the problem (one line + one stat) → one scene per feature → the result.
  Handovo 30 s (8 features), Carekin 26.5 s (6), Syntra 19 s (4). The Ekmaati reel is removed (content.js `reel` gone, files deleted).
- content.js `case.reel` is now the reel's length in seconds (caption "… in N seconds"); os.js otherwise unchanged.
- tools/reels/reel.html v3: per-project theme (fonts, colours, chip, dim). Handovo: Mona headlines + Inter, blue/ink/lime.
  Carekin: Google Sans Flex (as in the app), teal/coral. Syntra: the real logo and "Let's find your perfume." in La Mericana as
  images (tools/reels/syntra/logo.webp, tagline.webp, transparent), everything else Lato Light in the amber gradient, cream with
  the cover glow, frosted-glass frames, amber ring.
- Motion: headlines rise word by word out of a mask; frames and phones swing in with 3D depth; the camera pushes into the feature,
  a spotlight ring draws in and a label chip pops in under it; the background crossfades while the content pushes out left and the
  next pushes in from the right; a progress bar runs along the bottom; kicker "03 / 08 · The floor".
- Phones are a realistic iPhone (400 × 867 screen, 12 px bezel, 68 px corners, titanium edge, side buttons, Dynamic Island, glare);
  in a feature the whole phone comes toward the camera (zoom capped so the screenshot is never upscaled more than 1.15×).
- record.mjs: BPP 0.034 (1080p) / 0.042 (720p); poster = frame at 2.0 s.
- Cleanup: 86 stray `*.sb-*` temp files (sandbox write leftovers next to the films, ~125 MB) were untracked and deleted; `.gitignore`
  now ignores `*.sb-*`.

### v193: reels tidied (Sijo's notes)
- Labels now sit in the text column under the headline (same colour as the ring), so nothing covers the product and every scene
  lines up on the same left edge. The highlighted feature is centred on the text column's centre line (y 540).
- Handovo: the problem line no longer gives a staff count ("…rarely reaches everyone on the floor."); the store's place name is
  masked in the screens (`mask` boxes per screen in reel.html, basis 1440 × 900, found with macOS Vision OCR).
- Syntra: logo and tagline images cropped to their ink so they align with the text; the amber gradient now runs across each whole
  line (per-word background offsets) instead of restarting on every word; tickets and the kiosk frame centred; the VR scene (3.8 s)
  cycles four of the nine worlds (Flower garden, Autumn forest, Snowy Alps, Starry lake) with a name tag. Syntra reel is 19.8 s.

### v194: no black boxes before the films start
- case-fx.js: a film box (`.cfx-video`) now fades in on the video's first painted frame (`playing` + requestVideoFrameCallback)
  instead of on `play`, which fired before any frame had loaded and showed a black box over the still for a moment.
  case-fx.css: the box background is transparent, so the still underneath shows until the film is ready.
- os.js: the reel figure takes `case.reelBg` (its first colour: Handovo #2F3BEA, Carekin #0F3B38, Syntra #F5E8D6) instead of
  black while the poster loads.

### v195: the real cause of the black boxes when a case opens
- case-fx.js, syntra-fx.js and ekmaati-fx.js add their stylesheet at run time; until it loaded, the overlays they add (Handovo's
  four stat-number patches in #0B0B0F, film boxes, etc.) had no `position: relative` section to sit in and were drawn near the
  top of the window, over the reel, as black bars. Each module now puts `fx-wait` on the case until its stylesheet's `load`
  (or `error`); styles.css hides everything the effects add while it is there (section stills, reel and glance stay visible).
- os.js reel: an `<img class="reel-still">` (the poster) sits under the video; the video fades in (0.12 s) only after it has
  painted two frames (`playing` + two requestVideoFrameCallbacks), so no decoder start-up frame is ever seen.

### v196: password gate removed for good, faster desk start, full bug sweep
- Gate gone completely (Sijo's request): gate.js deleted; its script tag and `#gate` markup removed from index.html and the four
  work/<slug>/index.html pages (and from tools/reader/page.py); gate rules removed from styles.css and reader.css; the `locked`
  checks in main.js and os.js removed. QA: "Open to everyone" check back, the standalone check now fails on a leftover gate,
  GATE_HASH removed from qa.mjs, sweep.mjs and audit.mjs.
- Faster desk: index.html preloads what the desk waits for (cat and football models and textures, plus RoomEnvironment,
  RoundedBoxGeometry and BufferGeometryUtils) so they download alongside the scripts. Same files and URLs, nothing downloads
  twice. Measured locally at 40 Mbit/s, 150 ms: welcome card 2.0 s → 1.8 s. The room textures (desk mat, prints, window,
  card photo, wallpaper) are deliberately not preloaded: they arrive after the desk appears, and preloading them made it slower.
- sweep.mjs: the blur check now measures the first section still, not the reel's poster image.
- Checks: site-qa 39/39, security 15/15, sweep 18/18 devices, copy-check clean, every script passes `node --check`.

### v197: the Mac desktop always fills the window
- A friend's Safari on a 24-inch monitor showed the desktop at about two-thirds size with black around it: on big screens the UI
  is scaled with CSS `zoom` (--z) and sized `100vw / --z`, and that browser didn't apply the zoom the way Chrome does.
- os.js `fitScreen()`: on every open and on resize (also fires when the window moves to another screen) it measures the screen
  untransformed; if it is more than 8 % off the window (the opening animation alone is ≤ 6 %), it sets `--z: 1` on the screen so
  it fills the window at normal scale. Tested in Chrome at 1440 and 2560 px, resizing while open, and with zoom disabled.

### v198: Handovo staff app (concept) at the end of the case
- New section 41 in the Handovo case (before the reflection): "Concept · Handovo for staff: An app for everyone on the floor."
  For everyone except the manager (floor staff, cashiers, visual merchandisers, shift leads); WhatsApp stays the default and the
  app follows the same rules. Five screens: Today (Meera), a task (count + optional photo, mismatch goes to the manager), Ask or
  report (Kavya's discount waits for the manager, upset customer always urgent, voice or text), Shift lead (Priya: who is in, late,
  blocked, send help, hand-over at shift change) and Me (language, app or WhatsApp, the week and a swap, what the manager sees).
  Captioned as designed screens, not yet built or tested.
- Source: tools/handovo/staff/app.html (five 393 × 852 screens in Handovo's tokens, Mona + Inter); tools/handovo/staff/render.mjs
  captures them at 3× into tools/handovo/shots/staff01–05.webp; case.html shows them in the iPhone frames. Then render.mjs (case),
  content.js (new 41, 1226 px; reflection and footer are now 42 and 43) and reader.py 198.

### v199: staff app section moved and trimmed
- The staff app section is now 32, right after "Language and access" (was 41, near the end); sections 33–41 moved down one.
  Eyebrow "Handovo for staff" (no "Concept"), one short line instead of the paragraph, and the "designed screens" caption removed
  (Sijo's call). content.js reordered and renumbered; reader rebuilt (phone crops are now m/32-*).

### v200: portfolio review changes across Syntra, Handovo and Carekin
- Order: Syntra first, Handovo second, then Carekin and Ekmaati (content.js projects, tools/reader/projects.py ORDER, the
  plain-page list in index.html). Syntra's card summary and reel title now lead with VR and AR.
- Every case gained the same thinking layer, in "I", with real conversations only (Sijo confirmed he talked with store
  managers and staff, family carers, and perfume shoppers / exhibit visitors) and every number cited in the section:
  how I found the problem, proof it is wider than one place, "Is it worth solving?" (cost, market, proof people pay, who pays as a
  hypothesis, how I'll validate it with pass marks, risks, a verdict), detailed Personas (renamed from proto-personas: a day,
  goals, frustrations, won't accept, must), a Whiteboard (sticky notes → five whys → circled root cause → how might we → ideas,
  with crossed-out ideas and why), "From what I heard to what I designed", "Designing for the highs and lows", and "How I made it"
  (tools and exactly where AI was used; Carekin's screens are all Sijo's own work; Syntra was a team of three, his parts named).
- Handovo: written into tools/handovo/case.html (now 50 sections) and rendered by render.mjs; the VM story at Marks & Spencer and
  Vero Moda; evidence from Retail Week Talking Shop 2026, Nudge 2022, YOOBIC and Legion 2025; business case with IBEF and
  Zebra–Reflexis ($575M, 2020). content.js renumbered and every film, pop and draw index remapped.
- Carekin and Syntra: their pages are Figma exports, so the new sections are built by tools/casekit (content.py = the text,
  build.py = HTML in each brand + content.js + text version, render.mjs = images k-*.webp, kit/ pictures for the text version,
  whiteboard.css shared with Handovo). Files are named k-<id>.webp so the numbered Figma files keep their names. Carekin's
  proto-persona section (18) is replaced by k-persona. syntra-fx.js now finds sections by file name (at("08.webp")), not position.
- Text versions: kit sections are inserted into work/<slug>/reader.html (data-kit="1", replaced on each run). page.py now writes
  track.js and the Umami connect-src into every standalone page (regenerating had dropped them).
- To change a kit section: edit tools/casekit/content.py → `python3 tools/casekit/build.py html` → `node tools/casekit/render.mjs
  <base>` → update heights in content.js (or rerun `build.py site <build>` on a content.js without the k- entries).

### v201: the added sections now follow each case's own design system
- tools/casekit/design.py draws the Carekin and Syntra sections with the exact type, colours and layout measured from their Figma
  pages (tools/reader/src/<slug>.json). Syntra: white page with amber clouds, centred 40 px Lato Light + Medium heading in #BD680F,
  20 px Light subtitle and 17–18 px Light body in the amber gradient, 96 px Lato Thin numbers, 24 px item titles, no boxed cards
  (Lato Medium has no file here, so Regular stands in). Carekin: 13 px Google Sans Code label at x 40, content from x 480, 30 px
  Google Sans Flex Regular headings, 15–16 px body, 19 px Medium titles, mint and dark-teal panels, Edge-cases-style tables.
- Handovo: persona and extremes text 16 → 17 px to match its cards. The whiteboard keeps its marker style on purpose.

### v202: a different, hand-made whiteboard per project; glance strips in each case's style
- tools/casekit/boards.py draws three whiteboards in the same handwriting (Caveat) but different media and structure:
  Handovo = a FigJam board (sections, square stickies signed "Sijo Joseph", connectors, a 5-whys chain, voting dots, a marker
  loop round the root cause, my cursor); Carekin = a ruled notebook page in ink (a fishbone of causes: people, messages,
  moments, tools; the root cause in mint highlighter; a ticked idea list); Syntra = a cream sketchbook page in pencil and amber
  marker (a mind map around the question, a why-staircase, highlighter, small doodles of the knob, screen, headset and ticket).
  Handovo's board is pasted into case.html between <!--board--> markers (regenerate from boards.handovo()).
- tools/glance/glance.html: the Syntra and Carekin "At a glance" strips now use their systems (Syntra: Lato Light + Medium,
  #BD680F, gradient body, no boxes; Carekin: 30 px Google Sans Flex, 15 px body).

### v203: Handovo Engineering section and updated test numbers
- New Handovo section 46 "Engineering: Built so it can be checked, not just trusted" (structured output then field checks,
  fallback to a person, every AI call logged, WhatsApp reply-first, one lock per store, 14 tests on every push). Sections 46–50
  moved to 47–51. Testing numbers now match the rerun of floor-pilot's eval/run.ts on the fixed reader: 82 of 95 read right
  (Hindi 21 of 22), all 13 misses reach a person; 0 of 8,019 and 0 of 78 unchanged.
- Code side (~/floor-pilot, private repo, pushed): tests/ suite, "not done yet" and Devanagari fixes, ai_calls log, after() in
  the WhatsApp webhook, scripts/eval-ai.ts, GitHub Actions. Live AI accuracy is not measured yet (no Anthropic key on the Mac).

### v204: Handovo without the "AI look", plus the Engineering section and updated test numbers
- From Sijo's checklist of AI-made tells: near-black sections 15 → 4 (the rest Handovo paper, white or blue); every eyebrow
  label removed; decorative 01/02 numbering removed outside the 10 key flows; labels in sentence case Mona Sans instead of mono
  caps; middle dots in labels → commas; the 68 bordered white cards are plain text columns (coloured panels keep a background);
  stat numbers 72–96 px → 48–60 px; 13 contrast/triplet headlines rewritten in plain words; body text Mona Sans instead of Inter
  (Inter stays only inside the FigJam board). Design-system type card updated to match.
- Checked before publishing: a layout lint over every section (edge overflow, clipping, overlaps, text under 13 px, WCAG
  contrast) found and fixed white-on-white rows in the build table, low-contrast "No" cells and red tags, 12 px labels; ends
  at 0 issues. Visual review of every section; site-qa 39/39, security 15/15, sweep 18/18, copy-check clean.
- Includes v203 (unpublished until now): section 46 Engineering, and testing numbers 82 of 95 (Hindi 21 of 22), all 13 misses
  reach a person, from floor-pilot's eval/run.ts on the fixed reader.

### v205: animation positions after the v204 restyle, rule and edge-case sections, Syntra personas, Carekin timeline
- Handovo fxOpts were still at pre-v204 positions: the four stat pops (dark background, old y) drew black boxes and a doubled
  "400M+", and the journey curve sat 41 px low over "Rules decide what reaches her". Pops now use rgb(47, 60, 233) (the blue as
  encoded in the WebP) at the fx.json positions; tour, goal, routing and the journey draw were also corrected. After any
  case.html change, copy positions from tools/handovo/fx.json into content.js.
- routing.mp4 re-filmed in the new type: `node tools/handovo/films.mjs - <case url>` (a "-" demo url skips the tour).
- Four rules (22): open columns, no boxes or lines. Edge cases (35): white cards on paper with an AI / Safety / Team chip, a
  title, the situation and the outcome in blue; rows aligned with subgrid.
- Syntra k-persona: three columns share rows (subgrid), avatar top-aligned, answers in solid #6E4A22 instead of the pale gradient.
- Carekin 28 (Figma s6WXmDrd36Frlkg1kVsvUg, node 121:438): the "Verifies new Rx" card is 300 wide so the title fits one line;
  re-exported, and m/28-1-* re-cut by hand (crop 60,740 to 2740,1380 of the 2x). tools/reader/build.py can no longer run for
  carekin (its Figma exports in an old scratchpad are gone) and deletes m/ images on the way; restore with git if run.
- Figma AI images for Handovo not made: the account was out of AI credits.

### v206: less text in Handovo, a decision whiteboard, and motion after ondocollective.jp
- Handovo: 6,578 → 4,850 words. Stats divider removed; research plan, "worth solving", "heard → designed" (paired cards,
  answer in a blue band, subgrid) redesigned; ~40 long paragraphs cut to one-liners; personas down to Goals / Won't accept / Must.
- New section 18 "Six calls I had to make": a whiteboard per decision with the dropped options crossed out, the choice circled,
  a yellow trade-off sticky and a green pay-off sticky (real results or marked Target). 52 sections now; fxOpts re-mapped from fx.json.
- Caveat was never loaded in case.html (the FigJam-style board fell back to the system cursive); @font-face added.
- The "0 tools" stat I drafted was dropped: not measured. Figma AI images still pending (out of credits; a scheduled reminder is set).
- Motion (skill: .claude/skills/site-motion): `fxOpts.reveal: "mask"` for Handovo and Carekin, a diagonal mask fade per section
  that starts ~40% revealed, 1.4 s, removed when done (`.cfx-done`); `.btn` labels roll on hover (os.js `rollify`), replacing the sheen.

### v207: Syntra cover intro in the brand voice
- The cover intro (Figma RFow6mVvYRDVcu5NrMgO7D, node 223:9) was 15 px Lato Light in flat 67% orange. Now a Lato Medium 28 px lead
  line and two Lato Light 22 px lines with a horizontal brand gradient (#7A4D1C → #C4721A). La Mericana isn't installed on this Mac
  and the Figma plugin can't load it, so the brand's Lato pattern ("We took the question…") was used instead.
- Only the text was swapped into work/syntra/01(@2x) (foreground on white; syntra-fx paints the background underneath with multiply),
  the fallback work/syntra/still/01(@2x) (background recovered by dividing out the old foreground) and m/01-1-*. Full-frame Figma
  exports of 223:3 differ from the stills elsewhere, so don't replace the whole cover from a fresh export.

### v208: live gradient bands in Handovo
- Sijo's reference: stepped contour gradients (navy → blue → violet). case-fx draws them in WebGL (`fxOpts.bands: true`) behind the
  8 Handovo sections tagged `data-bands` in case.html (cover, stats, four rules, footer = "blue"; four dark sections = "dark").
- render.mjs renders those sections with a transparent background (RGBA WebP) and prints the kind as a 3rd field; content.js
  carries it as each section's 4th field; os.js paints #2F3BEA / #0B0B0F under the still if case-fx can't run.
- Bands drift slowly, ~30 fps, run only near the screen, soft step between bands; reduced motion draws one frame.
- The stat pop-ins were removed (their solid boxes would cover the bands). Rules recorded in .claude/skills/site-motion.

### v208: dark Liquid Glass desktop; Handovo without the gradient slides
- Desktop: a Liquid Glass layer (end of styles.css, "v208 Liquid Glass"): clearer frosted window with a specular rim and sheen,
  sidebar as a floating glass slab, glass capsule toolbar/buttons, clearer dock and menu-bar capsules, Apple Music-style colour
  glow under work cards, `prefers-reduced-transparency` fallback. Dark is now the default (main.js `setDark(true)`, index.html
  `.os dark`); dark secondary buttons use white labels, the dock is dark-tinted. Every page checked for readability in dark.
- Handovo: the gradient-band experiment was removed, and with it the cover and footer slides that carried it (Sijo's call).
  50 sections; fxOpts re-mapped from fx.json; fx/cover-slide (Work card art) kept from v207. The bands code stays in case-fx
  (`fxOpts.bands`) and render.mjs (`data-bands`) but is unused.

### v209: AI Lab tab bar
- The pinned tab bar painted a solid dark slab plus a 40 px block above it (from the opaque-window days), hiding the intro's second
  line and clashing with the glass. Now: frosted glass capsules, pinned just under the title bar (`top: -22px`, sticky is measured
  inside win-body's 84 px top padding), and a scroll-edge glass band that fades in only while pinned (os.js toggles `.stuck`),
  layered under the title bar (z 1 < 2).

### v210: Handovo AI UX + skim path; Syntra matching, outcomes and real-store sections
- Handovo (52 sections): 02 "Short on time? Four stops" with real jump links (case-fx `fxOpts.links`, from `[data-fx-link]` /
  `data-anchor` in case.html via render.mjs); 24 "How the agent behaves on screen" from five real pilot screens
  (tools/handovo/shots/aiux-*.webp, captured from ~/floor-pilot/public/demo.html). Live Claude eval still blocked: no API key.
- Syntra (25 sections): k-match (the kiosk's own matching code run over all 162 settings: best match in 119, top three in 158,
  mean drop 0.01; without the balanced assignment 2 of 19 bottles never appear), k-outcome (66 tickets from the printer log;
  what was seen; what wasn't measured; what to log next), k-store (hygiene, stock, staff, upkeep; untested). Kit card and
  persona text stay in the pale brand gradient (Sijo's choice). `ONLY=syntra python3 tools/casekit/build.py site N` runs the site step for one project (Carekin's
  "replaces 18.webp" entry breaks a full run).

### v211: Handovo cover restored
- The cover section (01, solid blue, from v207) is back as the case's first section (53 sections); only the gradient was unwanted.
  fx/cover-slide (Work/About card art) restored from v207: v210's renders had overwritten it with the top of the case. With the
  cover first again, render.mjs regenerates the same image.

### v212: two Handovo scroll animations
- Routing (section 23): `fxOpts.travel` = { i, stops, text }. A "Customer wants 15% off" bubble follows the scroll from the staff
  message to Read to "Rule is Yours only", each stop ringing as it arrives; reversible; skipped under reduced motion. Stops come
  from `data-fx-stop` in case.html; the routing film was dropped from fxOpts.videos (routing.mp4 kept on disk, unused).
- Decision whiteboard (section 19): `fxOpts.layers` = [[section, x, y, w, h, file, anim, seq]]. Strikes wipe, rings ink, stickies
  drop, card by card (`data-fx-layer`, `data-anim`, `data-seq` in case.html). render.mjs saves each layer padded and alone
  (fx/wb*.webp) plus a "-base" still without them; case-fx swaps the base in only when it animates, so no-JS and reduced motion
  keep the complete still. Starts when the first card passes 75% of the viewport. Layer CSS is scoped `.case img.*` to beat the
  site's `.case img { opacity: 0 }` fade-in.

### v213: realistic photos and photo layouts in Handovo
- Nine Figma AI photos (tools/handovo/ill/p1–p9, file "Handovo · Case study illustrations"), no per-image captions (Sijo's call);
  the "Visuals" card in How I made it still says the illustrations are AI-generated. Two layouts in case.html: `.ovl`
  (full-bleed photo, headline over a dark bottom fade: sections 6, 7, 39, 40, 53) and `.split` (photo beside the headline:
  26, 38, 42, 50). The lint can't judge text on photos; they were checked by eye.
- Measurement (50) rebuilt for hierarchy: three north-star cards (label, big number, one-line definition, detail), then a
  guardrails row of chips, then the footnote. Line-art 10-decide.webp redone with a natural phone grip (kept, unused).
- Also in v213: `.cfx .cfx-sec { isolation: isolate }` so animated layers can't float over the case bar; the problem section
  (07) is labelled problem cards + the HMW question as a blue band; the routing notes (23) use the same card hierarchy.

### v214: more Handovo photos, persona portraits, Carekin result, no black strip
- Handovo: persona portraits (ill/pp-*.webp) with name and role on the photo (`.persona .pph`, 470 px, anchored to the top so
  heads never crop); full-bleed photos with headlines for evidence (9), business (14), the idea (20) and next (51); the Caveat
  sample removed from the design-system Type card.
- Carekin Work-card result: "Figma prototype and test plan".
- The 30 px "notch strip" above a full-screen case was removed (it read as a stray black bar); the case bar now sits at the top.

### v215: Carekin process, thinking and photos
- New kit sections (tools/casekit/content.py, CAREKIN): k-jump (four jump links; render.mjs now writes tools/casekit/links.json,
  which feeds content.js fxOpts.links), photo chapters k-ph-priya / k-ph-arun / k-ph-pillbox / k-ph-dose (`photo` block:
  full-bleed photo, side label + headline on a deep-teal fade), and k-calls (six real decisions: dropped, chosen, trade-off,
  pay-off). Personas get portraits (tools/casekit/img/ck-*.webp) in a row layout: portrait left, answers in two columns,
  "Carekin must" as a dark band.
- build.py: `ONLY=<slug>` limits the site step; a "replaces" entry that was already replaced now goes where it stood (after any
  kit sections there). The text version renders photo and calls blocks; photos are copied to work/carekin/kit/.

### v216: Handovo "Prove it on the floor" ends on the photo
- The four next-step lines under the closing photo (section 51) were removed at Sijo's request; the section is the photo alone.

### v217: decisions made visible; AI tells removed; Carekin reveal off
- Handovo: "Six decisions, one line each" index (section 4, ten fx links in total) and a "Decision" callout (`.dcall`) with an
  "I chose X over Y because Z" line on six decision sections (anchors heard, decisions, aiux, rules, trust, changed).
- Carekin: k-decisions index (`dix` block) and `dcall` lines on k-map and k-calls; reveal "none" (Sijo found the mask odd).
- AI tells: Caveat removed from the Handovo whiteboards (now Mona); every "·" separator, ✓ tick and "Jump →" removed from Handovo
  and the kit sections; a few "X, not Y" lines rewritten. Still to do with a Carekin UI redesign: the 116 Google Sans Code
  uppercase labels inside Carekin's Figma frames.

### v218: Carekin app UI redesigned (D2, brand colours)
- New Figma page "Carekin UI · D2" (s6WXmDrd36Frlkg1kVsvUg): local variable collection "Carekin D2" (brand tide #0F3B38, teal #0F766E, mint #5EEAD4 for Given, coral #FF8A6B only for changes), 8 editable screens (Today with sky timeline, Give medication, Progress, What changed, Guard, Check the prescription, WhatsApp, Home 200%) and 11 "Live ·" prototype states at 412 × 917.
- Every phone on all six pages now holds a D2 clone (names "D2 · …"; Final page hero and six feature images replaced by editable "UI hero" / "UI feature …" frames). The v1 "before" phone stays.
- Site: fx/live-*.webp re-exported from the Live frames; content.js seqs taps moved to the new buttons; sections 31, 34, 36 re-exported; 06 caption no longer says "dark"; reader crops (m/02-1, 06-1…6, 31, 34, 36) rebuilt; guard time 8:02.
- Still old UI: walkthrough.mp4 / reel.mp4 recordings and the illustrated scenario frames.

### v219: Carekin told in seven chapters; one design system; new reel; motion off
- Carekin story order is now content.py `CAREKIN_ORDER` (build.py applies it to content.js and the text version): intro (01, 02, 09, 04, contents) then seven chapters, each opened by a `k-chN` divider (block "chapter": the chapter, its question, a rail of all seven): The problem, Listening, The root cause, Choices, The system, The design, Proof. "The verdict" (k-decisions) closes Choices. 03 (old walkthrough film) and the "At a glance" strip are out; `videos` removed from fxOpts.
- k-jump is now the chapter contents (block "toc", seven links). Links recomputed from links.json.
- Kit sections use the Figma system: light #ECF5F2 with white cards, mint #DDEBE7, ink #161513, body 16 px #4C5450, mono only for section labels and table heads; the Carekin notebook board is written in Google Sans Flex (boards.carekin wraps the old drawing).
- Reel re-recorded with the D2 screens (reel.html taps and highlight boxes moved). Section 06 phones now have drawn bezels under the live loops.
- case-fx: link hover is a soft white highlight (no ring, no lift). Handovo `reveal: "mask"` → "none"; no case uses a scroll reveal now.

### v220: link hovers, Handovo chapters, Syntra sketchbook pages, Carekin hero
- case-fx links take an 8th field: the box of the link's own words (`cta`, measured by casekit/handovo render.mjs). Hover draws an underline under them and an arrow after them in `--cfx-link` (fxOpts.link, else accent; Carekin #0F766E, Handovo #2F3BEA). No background, no ring.
- Handovo is told in seven chapters like Carekin: "The story" contents (section 3), `.chap` dividers (blue, lime rail) before 5, 13, 19, 22, 25, 31, 53, and "The verdict" (Six decisions) closes Choices. 61 sections; videos, draw, travel, layers and links remapped (scratchpad ho_remap.py pattern: old index → new).
- Syntra: three more sketchbook pages (boards.syntra_affinity / _match / _retro, block "wbx"): an affinity map of the store visits, the match worked out on paper (162 settings, 19 bottles, fair one-to-one), and an after-exhibit keep / changed / measure board. Only facts already in the case.
- Carekin hero (02) redrawn on a clean background with bezels sized to the live screens.

### v221: whiteboards redrawn by hand, in blue pen
- Carekin, Syntra and Handovo whiteboards follow Sijo's reference (a hand-drawn design-process sheet): boards.pen_flow draws QUESTION → WHAT I SAW → WHY? → ROOT CAUSE → CONCEPT → THE DESIGN, with IDEAS and NOT THIS beside, LISTENING / DEFINING / DECIDING brackets, and a loop "the design is the answered question". Caveat in blue ink #2430C9 on white; every line is a jittered hand stroke (seeded random, Catmull-Rom, overshoot, some double passes, an ink displacement filter). Handovo's board is pasted from boards.handovo_pen() between <!--board--> markers (Caveat @font-face back in case.html).
- Syntra's three sketchbook pages use the same pen (boards.pen_skin). Ekmaati unchanged.
- Lettering: Architects Daughter (OFL, fonts/architectsdaughter-400.ttf, licence fonts/OFL-ArchitectsDaughter.txt), downloaded with Sijo's OK; @font-face ArchDaughter in whiteboard.css and Handovo case.html.

### v222: AI and research shown up front; "never reach" softened
- Handovo "at a glance" (04): new "Where AI helps / Where a person decides" row, each line taken from the case; the four languages are named.
- Handovo chapter 1 question is now "Why doesn't a store's plan reach everyone on the floor?" (03, 05, alt text, reader). Whiteboard note (20) and boards.py: "Huddle plan didn't reach the 2 pm shift". Sijo: some messages do reach the floor, so don't say "never".
- Carekin k-jump intro: "Built on 7 interviews, 2 home visits, a 7-day diary study and a card sort with 8 people." (from the methods table). links.json shifted +26px.
- Draft for a new content-AI case (tool comparison, outline, journey map) lives in references/content-ai/ (git-ignored), waiting on Sijo's interviews.

### v223: floating "All work / Top" pill in case studies
- os.js adds `.case-dock` after `.case`: "‹ All work" (data-exit-case) and "↑ Top" (data-case-top, smooth scroll, instant under reduced motion; focus returns to the bar's All work button).
- It shows once scrolled past ~0.9 of a screen (toggled in body._prog); sticky at the bottom right, glass like the bar. Styles at the end of styles.css.

### v224: smaller case-study pill
- `.case-dock` shrunk so it doesn't get in the way: buttons 26px high, 11.5px text, 14px from the corner, lighter shadow (Sijo: "should not hinder the experience").
- sweep-shots/ are left out of commits to keep pushes small (152 MB of PNGs caused HTTP 408s).

### v225: Carekin brand fixes ("Call Priya", spacing, coral only for change)
- WhatsApp's third reply button is "Call Priya" (matches the screens), in Figma section 121:294, 23.webp, the text version and carekin.json.
- 23 (system architecture) respaced in Figma: diagram moved up under the headline, people cards aligned with the Schedule / Event log / Message router rows, WhatsApp platform aligned with the event log, constraints row moved up.
- Brand: mint is the helper, coral only marks change. Lakshmi's cards (19, 23), the WhatsApp route and the "Platform constraints" label are mint; 13 (Context by numbers) is light mint #DDEBE6; 33 (Home mode) is mint #5EEAD4.
- 19.webp was recoloured from the live image with Pillow, because Figma 121:227 still has older wording ("The 3-user mental model", "Executor", "Design rule that follows") than the site. Figma's Lakshmi node is mint too. Sync that text in Figma before the next export of 19.
- Coral is still used for small labels and stat numbers on dark sections across Carekin (a wider pattern, not changed).

### v244: Altogether (was Fairshare) replaces the Fairshare case study
- `work/fairshare/` is now its own scroll page (`case.page` in content.js; the address stays). The old section images, m/ and reader.html are removed; they are in git history.
- Source: `~/Documents/Design Portfolio/portfolio/fairshare/case-study/` (`build.py` holds the words). Publish with `python3 build.py && python3 site.py <this repo> <build number>`. Don't edit work/fairshare/ by hand.
- os.js: a `?open=case:` link to a page-style case study replaces the address, so Back doesn't loop. site-qa knows page-style case studies.
- tools/fairshare/ belongs to the old layout.
- v245: Altogether page: numbers on the cover, whole "g", sprayed lists instead of thin-line tables, more motion (tap Alto, mood changes, the two halves join). New card cover and og.jpg.

## 27 Dec 2026 (late night): the room up close, the assistant, the arrival (NOT PUBLISHED: branch `desk-life`)
- **Assistant** (`assistant.js`): the mascot head at the bottom left. Answers from a fixed set of facts on the page; no server and no AI model, nothing is sent. Its head has no pencil (`assets/mascot/a-*.webp`, from `portfolio/mascot/web_agent.py`); the loading page keeps the pencil head.
- **Arrival** (`enter()`, `stepArrival()` in main.js): the head leaves the loading page and flies to its corner, the room starts dim, the lamp catches with two soft stutters, the laptop wakes, the camera comes in low past the plant (3.6 s). Any click or key lights the room at once. Reduced motion, shared links and "skip" use the plain fly-in.
- **Objects**: `tools/room-bake/props.py` now also makes the notebooks, pencil, phone body, switch board, cubby keyboard and charger. In main.js: laptop keys with a real layout and backlit letters, folders cut in one piece with their tabs, stitched desk mat, rolled-paper poster, cotton curtains, window sill and handle, bulb holder, darker rug.
- **Removed**: bookshelf, wall photo, the figure on the desk.
- After moving or removing anything big, bake the light again: `dump.mjs` then `bake.py` (about 30 min) then `atlas.py`.
