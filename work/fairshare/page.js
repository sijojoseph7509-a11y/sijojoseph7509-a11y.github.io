// The parts of the page that aren't painted: steps that change while the page is held still, the sketch strip, words settling in, the top bar.
import { spray } from './spray.js?v=255';
const $ = (s, r = document) => [...r.querySelectorAll(s)], clamp = t => Math.min(1, Math.max(0, t)), calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const nav = document.querySelector('nav'), here = document.getElementById('here'), chs = $('[data-ch]');
const held = $('[data-steps]').map(el => ({ el, steps: $('.step', el), shots: $('.screen img', el), no: el.querySelector('.dots'), at: -1 }));
const strip = document.querySelector('.strip'), track = strip.querySelector('.track'); let was = 0, slid = 0;
function tick() {
  const h = innerHeight, y = scrollY;
  held.forEach(s => {
    const r = s.el.getBoundingClientRect(), n = s.steps.length, pitch = +s.el.dataset.pitch;
    if (r.top > h || r.bottom < 0) return;
    const i = Math.min(n - 1, Math.max(0, Math.floor(-r.top / h / pitch + .5)));
    if (i === s.at) return; s.at = i;
    s.steps.forEach((e, k) => { e.classList.toggle('on', k === i); e.classList.toggle('past', k < i); e.inert = k !== i; });
    s.shots.forEach((e, k) => { e.classList.toggle('on', k === i); e.classList.toggle('was', k < i); });
    if (s.no) s.no.textContent = i + 1;
  });
  if (Math.abs(y - was) > 6) { nav.classList.toggle('solid', y > h * .5); nav.classList.toggle('away', y > was && y > h * .5 && !nav.querySelector('[open]')); was = y; }
  const c = chs.filter(s => s.getBoundingClientRect().top < h * .5).pop(); here.textContent = c ? c.dataset.ch : 'Chapters';
}
let due = 0; const ask = () => { due ||= requestAnimationFrame(() => { due = 0; tick(); }); };
addEventListener('scroll', ask, { passive: true }); addEventListener('resize', ask); tick();

/* the sketches slide, a little behind your hand */
(function slide() {
  requestAnimationFrame(slide);
  if (innerWidth <= 860) return;
  const h = innerHeight, r = strip.getBoundingClientRect(); if (r.top > h || r.bottom < 0) return;
  const to = clamp((-r.top - h * .12) / (r.height - h * 1.3)) * (track.scrollWidth - innerWidth); slid = calm ? to : slid + (to - slid) * .12;
  track.style.transform = `translate3d(${-slid}px,0,0)`;
})();

/* words and pictures settle in, once */
const show = $('.body .in>*, .rules li, .dead li, .guesses article,.today article,.choices article,.ticks li, .trio article, .four article, .people>div, .rounds article, .goals>div, .chips>div, .ch h2, .ch p');
if (!calm) {
  root(); function root() { document.documentElement.classList.add('moves'); }
  const inner = new Set(show.filter(e => show.some(o => o !== e && e.contains(o))));   // a box whose parts arrive one by one doesn't move itself
  show.filter(e => !inner.has(e)).forEach(e => { e.classList.add('rise'); const k = [...e.parentElement.children].indexOf(e); if (e.matches('article,.people>div,.goals>div,.chips>div')) e.style.setProperty('--d', k * 90 + 'ms'); });
}
$('.guesses .nine-dots canvas').forEach(e => e.style.setProperty('--n', 250 + [...e.parentElement.children].indexOf(e) * 85 + 'ms'));
const seen = new IntersectionObserver(l => l.forEach(e => { if (e.isIntersecting) { e.target.classList.add('seen'); seen.unobserve(e.target); } }), { rootMargin: '0px 0px -12% 0px' });
$('.rise,.dead li').forEach(e => seen.observe(e));

const paintAll = () => $('canvas[data-spray]').forEach(spray); paintAll(); document.fonts.ready.then(paintAll); addEventListener('load', paintAll); addEventListener('resize', paintAll);
$('nav ol a').forEach(a => a.addEventListener('click', () => a.closest('details').open = false));
