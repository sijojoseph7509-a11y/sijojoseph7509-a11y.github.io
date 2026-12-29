// The desk's music: one real recording, played softly (v256; before that, music made by code, which Sijo and visitors found irritating).
// Erik Satie, Gymnopédie No. 1, arranged and played on classical guitar by Michael Laucke. He released the recording to the
// public domain on Wikimedia Commons (File:Satie Gymnopedie No 1 performed by Michael Laucke.flac).
// It sounds like it comes out of the soundbar: it sits on that side of the picture, a little of it bounces off the walls, it grows as you
// move closer (place), and it turns softer and muffled once the laptop is open (duck), as if you had stopped listening to it.
// It is only downloaded when someone turns the sound on, streams while it plays, rests a few seconds before it repeats,
// gets softer while a case study is open, and goes silent when the visitor looks at another tab.
(() => {
  const SRC = "assets/sound/gymnopedie-guitar.m4a?v=1", VOL = 0.34, REST = 7;   // VOL: about -30 LUFS at the desk; REST: seconds of quiet between plays
  let ctx = null, el = null, gain = null, muffle = null, side = null, near = 1, on = false, off = false, duck = 1, restT = 0, pauseT = 0;
  const listeners = new Set();
  const notify = () => listeners.forEach((f) => { try { f(); } catch (_) {} });
  const level = (v, slow) => { if (!gain) return; const g = gain.gain, t = ctx.currentTime; g.cancelScheduledValues(t); g.setValueAtTime(g.value, t); g.setTargetAtTime(v, t, slow); };
  const wanted = () => on && !document.hidden;
  const tone = () => (duck >= 1 ? 9000 : duck > 0.4 ? 1500 : 900);   // Hz: open at the desk, muffled in the Mac, more so in a case study
  function play() {
    if (!wanted()) return;
    clearTimeout(pauseT); const p = el.play();
    if (p) p.catch(() => { if (wanted()) addEventListener("pointerup", play, { once: true }); });   // a strict phone: the next tap starts it
    level(VOL * duck * near, 0.9);
  }
  function hush(slow = 0.25) { clearTimeout(restT); level(0, slow); clearTimeout(pauseT); pauseT = setTimeout(() => { if (!wanted()) el.pause(); }, slow * 5000); }
  function build(audioCtx) {
    ctx = audioCtx; el = new Audio(SRC); el.preload = "auto";
    gain = ctx.createGain(); gain.gain.value = 0; 
    muffle = ctx.createBiquadFilter(); muffle.type = "lowpass"; muffle.Q.value = 0.4; muffle.frequency.value = tone();
    const box = ctx.createBiquadFilter(); box.type = "highpass"; box.frequency.value = 95; box.Q.value = 0.5;   // a small speaker has no deep bass
    side = ctx.createStereoPanner ? ctx.createStereoPanner() : ctx.createGain();
    const room = ctx.createConvolver(), wet = ctx.createGain(), len = Math.floor(ctx.sampleRate * 0.55), ir = ctx.createBuffer(2, len, ctx.sampleRate); wet.gain.value = 0.22;
    for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); let lp = 0; for (let i = 0; i < len; i++) { const k = i / len; lp += ((Math.random() * 2 - 1) - lp) * (0.4 - 0.3 * k); d[i] = i < 300 ? 0 : lp * Math.pow(1 - k, 3); } }   // plaster walls, a rug
    room.buffer = ir;
    ctx.createMediaElementSource(el).connect(box).connect(muffle); muffle.connect(side).connect(gain); muffle.connect(room).connect(wet).connect(gain); gain.connect(ctx.destination);
    el.addEventListener("ended", () => { clearTimeout(restT); restT = setTimeout(() => { el.currentTime = 0; play(); }, REST * 1000); });
  }
  document.addEventListener("visibilitychange", () => { if (!el || !on) return; if (document.hidden) hush(); else if (ctx.state === "running") play(); else ctx.resume().then(play).catch(() => {}); });
  window.Music = {
    start(audioCtx) { if (on || off) return; if (!el) build(audioCtx); on = true; play(); notify(); },
    stop() { if (!on) return; on = false; hush(); notify(); },
    toggle() { off = on; if (on) this.stop(); return !off; },   // the soundbar: music off, or allowed again (the caller starts it)
    allow() { off = false; },
    get mood() { return "Satie, on guitar"; },
    get title() { return "Gymnopédie No. 1, Michael Laucke"; },
    get playing() { return on; },
    onChange(f) { listeners.add(f); return () => listeners.delete(f); },
    // a fraction of the normal level (1 = full), e.g. while a case study is open
    duck(v) { duck = Math.max(0, Math.min(1, v)); if (muffle) muffle.frequency.setTargetAtTime(tone(), ctx.currentTime, 0.35); if (wanted()) level(VOL * duck * near, 0.5); },
    get ducked() { return duck; },
    // where the soundbar is, seen from the camera: pan -1 (left) to 1 (right), loud 1 = the usual view, more when closer
    place(pan, loud) {
      if (side && side.pan) side.pan.setTargetAtTime(Math.max(-0.7, Math.min(0.7, pan)), ctx.currentTime, 0.15);
      loud = Math.max(0.45, Math.min(1.6, loud)); if (Math.abs(loud - near) < 0.02) return; near = loud; if (wanted() && gain) level(VOL * duck * near, 0.3);
    },
    get _el() { return el; }, get _gain() { return gain; }, get _pan() { return side && side.pan ? side.pan.value : 0; }, get _tone() { return muffle ? muffle.frequency.value : 0; }
  };
})();
