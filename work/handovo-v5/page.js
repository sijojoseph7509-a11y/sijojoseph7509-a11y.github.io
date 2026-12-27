// Everything here follows the scroll; only the stars move by themselves.
(() => {
  const d = document, root = d.documentElement, $ = (s, e = d) => [...e.querySelectorAll(s)], main = d.querySelector("main"), sun = d.querySelector(".sun"), nav = d.querySelector("nav");
  const lerp = (a, b, t) => a + (b - a) * t, clamp = (x) => Math.max(0, Math.min(1, x)), topOf = (e) => e.getBoundingClientRect().top + scrollY;
  main.prepend(sun); root.classList.add("js");
  let still = matchMedia("(prefers-reduced-motion: reduce)").matches, pending = 0, visible = false;
  const btn = d.getElementById("still"), here = d.getElementById("here"), src = d.getElementById("sources"); $(".ref").forEach((a) => (a.onclick = () => (src.open = true)));
  // things arrive once, a beat after each other when they share a row
  const io = new IntersectionObserver((l) => l.forEach((e) => { if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); } }), { rootMargin: "0px 0px -12% 0px" });
  $(".up").forEach((e) => { const same = [...e.parentElement.children].filter((x) => x.classList.contains("up")).indexOf(e); e.style.setProperty("--d", Math.min(same, 4) * .09 + "s"); io.observe(e); }); $(".call").forEach((e) => io.observe(e));
  // the sky: one gradient the height of the page, a blue per section
  const sky = $("[data-sky]"), paintSky = () => { const T = topOf(main), stops = sky.map((s) => `${s.dataset.sky} ${Math.round(topOf(s) - T + s.offsetHeight * .5)}px`); main.style.background = `linear-gradient(${stops.join(",")})`; };
  // the board draws itself in the order I'd draw it: top to bottom
  const box = d.querySelector(".boardbox"), bits = $(".bfit path").map((p) => { p.setAttribute("pathLength", 1); return [p.getBBox().y, p]; }).concat($(".bfit .board>div").map((t) => { t.classList.add("tx"); return [parseFloat(t.style.top), t]; }));
  const splits = $(".split"), NS = "http://www.w3.org/2000/svg";
  const lay = () => {
    box.style.setProperty("--k2", box.clientWidth / 1200);
    for (const s of splits) { const wires = s.querySelector(".wires"), W = wires.getBoundingClientRect(); wires.setAttribute("viewBox", `0 0 ${W.width} ${W.height}`); wires.replaceChildren(...$("li", s).slice(0, innerWidth > 800 ? 4 : 2).map((li) => { const x = li.offsetLeft + li.offsetWidth / 2, p = d.createElementNS(NS, "path"); p.setAttribute("pathLength", 1); p.setAttribute("d", `M${W.width / 2} -4 C ${W.width / 2} ${W.height * .6}, ${x} ${W.height * .3}, ${x} ${W.height + 4}`); return p; })); }
    paintSky(); stars(); far(); draw();
  };
  // a few quiet stars behind the whole page; they drift slower than the page does
  const fc = d.getElementById("far"), fx = fc.getContext("2d"); main.prepend(fc); let pts = null;
  const far = () => { const k = Math.min(devicePixelRatio, 2); fc.width = innerWidth * k; fc.height = innerHeight * k; fx.setTransform(k, 0, 0, k, 0, 0); if (!pts) { let s = 11; const r = () => (s = (s * 16807) % 2147483647) / 2147483647; pts = Array.from({ length: 260 }, () => [r(), r(), .7 + r() * r() * 1.8, r() * 6.28, .02 + r() * .07]); } paintFar(0); };
  const paintFar = (t) => { const w = innerWidth, h = innerHeight; fx.clearRect(0, 0, w, h); fx.fillStyle = "#dfe3ff"; for (const [x, y, r, f, v] of pts) { fx.globalAlpha = (.2 + r * .2) * (still ? 1 : .65 + .35 * Math.sin(t / 1100 + f)); const yy = (((y * h - (still ? 0 : scrollY * v)) % h) + h) % h; fx.beginPath(); fx.arc(x * w, yy, r * .75, 0, 6.3); fx.fill(); } };
  let lf = 0; const tick = (t) => { if (!still && !d.hidden) { if (t - lf > 40) { lf = t; paintFar(t); } } requestAnimationFrame(tick); }; requestAnimationFrame(tick);
  // 8,019 dots, one for each safety run
  const cv = d.getElementById("stars"), cx = cv.getContext("2d"), N = 8019; let dots = null, seen = 0;
  const stars = () => { const k = Math.min(devicePixelRatio, 2), w = cv.clientWidth, h = cv.clientHeight; cv.width = w * k; cv.height = h * k; cx.setTransform(k, 0, 0, k, 0, 0); if (!dots) { let s = 7; const r = () => (s = (s * 16807) % 2147483647) / 2147483647; dots = Array.from({ length: N }, () => [r(), r(), .9 + r() * r() * 2, r() * 6.28, r()]); } };
  const paint = (t) => { const w = cv.clientWidth, h = cv.clientHeight, n = still ? N : Math.floor(N * seen); cx.clearRect(0, 0, w, h); cx.fillStyle = "#dfe2ff"; for (let i = 0; i < n; i++) { const [x, y, r, f, o] = dots[i]; cx.globalAlpha = (.3 + o * .7) * (still ? 1 : .72 + .28 * Math.sin(t / 900 + f)) * (Math.abs(x - .5) < .3 && Math.abs(y - .55) < .3 ? .55 : 1); cx.fillRect(x * w, y * h, r, r); } };
  let last = 0; const loop = (t) => { if (!visible || still) return; if (t - last > 45) { last = t; paint(t); } requestAnimationFrame(loop); };
  new IntersectionObserver((l) => { visible = l[0].isIntersecting; if (visible) still ? paint(0) : requestAnimationFrame(loop); }).observe(cv);
  // scroll
  const scrub = $(".photo,[data-scrub]"), rail = d.querySelector("[data-rail]"), marks = $("section[data-name]"), links = $(".menu div a"); let prev = 0;
  const draw = () => {
    pending = 0; const H = innerHeight, P = clamp(scrollY / (d.body.scrollHeight - H));
    if (Math.abs(scrollY - prev) > 6) { nav.classList.toggle("away", scrollY > prev && scrollY > 200); prev = scrollY; }
    for (const e of scrub) { const r = e.getBoundingClientRect(); if (r.bottom < -200 || r.top > H + 200) continue; const s = e.hasAttribute("data-scrub"); e.style.setProperty("--p", still ? (s ? 1 : .5) : clamp(s ? (H * .98 - r.top) / (H * .85) : (H - r.top) / (H + r.height)).toFixed(4)); }
    const q = rail.getBoundingClientRect(); rail.style.setProperty("--p", still ? 1 : clamp((H * .55 - q.top) / q.height).toFixed(4));
    const b = box.getBoundingClientRect(), line = still ? 9999 : (H * .82 - b.top) / b.height * 1600; bits.forEach(([y, e]) => y < line && e.classList.add("on"));
    const c = cv.getBoundingClientRect(); seen = clamp((H * .8 - c.top) / (H * 1.1));
    if (!still) { const a = P * 26; sun.style.transform = `translate(${(50 + 38 * Math.sin(a * .8)).toFixed(2)}vw,${(46 + 30 * Math.cos(a * .55)).toFixed(2)}vh)`; }
    const m = marks.filter((s) => s.getBoundingClientRect().top < H * .4).pop(); if (m && here.textContent !== m.dataset.name) { here.textContent = m.id === "top" ? "Chapters" : m.dataset.name; links.forEach((a) => (a.hash === "#" + m.id ? a.setAttribute("aria-current", "true") : a.removeAttribute("aria-current"))); }
  };
  addEventListener("scroll", () => { pending ||= requestAnimationFrame(draw); }, { passive: true });
  const label = () => { root.classList.toggle("still", still); btn.textContent = still ? "Play motion" : "Pause motion"; btn.setAttribute("aria-pressed", still); paintFar(0); draw(); if (visible) still ? paint(0) : requestAnimationFrame(loop); };
  btn.onclick = () => { still = !still; label(); };
  const menu = d.querySelector(".menu"); links.forEach((a) => (a.onclick = () => (menu.open = false))); addEventListener("click", (e) => { if (!menu.contains(e.target)) menu.open = false; }); addEventListener("keydown", (e) => { if (e.key === "Escape" && menu.open) { menu.open = false; menu.firstElementChild.focus(); } });
  stars(); lay(); label(); let w = 0; new ResizeObserver(() => { clearTimeout(w); w = setTimeout(lay, 120); }).observe(main); d.fonts?.ready.then(lay);
})();
