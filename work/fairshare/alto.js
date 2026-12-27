// Everything sprayed on this page: the chapter colours, the light, and Alto in his nine pieces.
// One picture is painted behind the words. Elements with data-pose say where Alto should be when they are on screen.
const canvas = document.getElementById('alto'), root = document.documentElement;
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const gl = canvas.getContext('webgl', { antialias: false, alpha: false, powerPreference: 'high-performance' });
if (!gl) { root.classList.add('nogl'); throw new Error('No WebGL here, so the still picture is used.'); }

/* ---------- the painter ---------- */
const FRAG = `precision highp float;
uniform vec2 res;uniform float px,time,scroll,whole,eyes,open,smile,blink,narrow;
uniform vec4 P[9],Q[9],G,shadow;uniform vec2 look;uniform vec3 a,b,c;
uniform float edge[4];uniform vec3 base[4],t1[4],t2[4];uniform float night[4];
float h(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float n2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y);}
vec2 turn(vec2 p,float r){float s=sin(r),k=cos(r);return vec2(k*p.x+s*p.y,-s*p.x+k*p.y);}
float box(vec2 p,vec2 s,float r){vec2 q=abs(p)-s+r;return length(max(q,0.))+min(max(q.x,q.y),0.)-r;}
float sx(float x,float y){return max(x,y)+.03*exp(-abs(x-y)*14.);}
vec2 home(int i){
  if(i==0)return vec2(-1.075,-1.415);if(i==1)return vec2(1.075,-1.415);if(i==2)return vec2(-1.075,-.355);if(i==3)return vec2(1.075,-.355);
  if(i==4)return vec2(0.,-.355);if(i==5)return vec2(-.825,1.015);if(i==6)return vec2(.825,1.015);if(i==7)return vec2(-.485,.675);return vec2(.485,.675);}
float part(int i,vec2 q){                       // the nine shapes, each around its own middle
  if(i<2)return box(q,vec2(.575,.515),.2);
  if(i<4)return box(q,vec2(.575,.545),.12);
  if(i==4)return sx(box(q,vec2(.5,.545),.1),.5-length(q-vec2(0.,-.545)));
  vec2 o=q+home(i)-vec2(0.,.19);if(i==5||i==7)o.x=-o.x;
  float e=sx(-o.x,-o.y);
  if(i<7)return sx(abs(length(o)-1.31)-.34,e);
  return sx(length(o)-.97,e);}
float arch(vec2 p){                             // the whole of him
  if(p.y<-.9)return box(vec2(abs(p.x)-1.075,p.y+1.),vec2(.575,.93),.28)*(p.y<-1.3?1.:0.)+(p.y<-1.3?0.:abs(abs(p.x)-1.075)-.575);
  float o=p.y>.19?length(p-vec2(0.,.19))-1.65:abs(p.x)-1.65;
  return max(o,.5-length(p-vec2(0.,-.9)));}
vec3 paint(vec2 p){                             // the same three-colour spray as in the app
  float x=p.x*100.+240.,y=262.-p.y*100.,w=12.*sin(x/41.+y/67.)+9.*sin(y/29.-x/83.);
  float r=smoothstep(-60.,75.,(x-268.)+(y-190.)*.55+w),l=smoothstep(-40.,45.,(y-268.)-(x-120.)*.18+w)*(1.-smoothstep(-30.,40.,x-232.));
  vec3 g=vec3(2.2);return pow(mix(mix(pow(a,g),pow(b,g),r),pow(c,g),l),1./g);}
void main(){
  vec2 f=vec2(gl_FragCoord.x,res.y-gl_FragCoord.y)/px,R=res/px,u=f/R;       // css pixels, y down
  vec2 p=vec2(f.x-R.x*.5,R.y*.5-f.y)/R.y*10.;                               // ten units tall
  vec2 cell=floor(vec2(f.x,f.y+scroll)/1.15);float g=h(cell),g2=h(cell+71.3),big=n2(vec2(f.x,f.y+scroll)/3.1);
  vec3 col=vec3(.043,.043,.063);
  vec3 mood=(a+b)*.5;
  for(int i=0;i<4;i++){
    float e=edge[i];if(e>R.y+90.)continue;
    float rise=clamp(e/R.y,0.,1.),x=u.x*2.-1.;
    float top=e+R.y*.15*rise*(1.-sqrt(max(0.,1.-x*x*.94)))*1.25+sin(u.x*5.+time*.5)*R.y*.006*rise;
    float d=(f.y-top)/(R.y*.034);                                          // a sprayed edge, not a cut one
    float cover=clamp((smoothstep(-1.,1.,d)-mix(g,big,.35)*.92)*4.+.12,0.,1.);cover=d>1.2?1.:d<-1.2?0.:cover;
    vec2 s=vec2(sin(time*.13+float(i)),cos(time*.11))*.05;
    float l1=smoothstep(narrow>.5?.75:.72,0.,length((u-vec2(.93,.14)-s)*vec2(.95,.8))),l2=smoothstep(.72,0.,length((u-vec2(.78,1.02)+s)*vec2(.85,.9)));
    vec3 k=mix(mix(base[i],t1[i],l1*.85),t2[i],l2*.8);
    if(night[i]>.5){                                                        // on dark parts the light has the colour of the moment
      float g1=smoothstep(.95,0.,length((u-vec2(.8,-.12)-s)*vec2(.95,.95))),g3=smoothstep(.75,0.,length((u-vec2(.08,1.12)+s)*vec2(.8,1.1)));
      k=base[i]+mix(mood,b,.35)*g1*.34+c*g3*.17;}
    k+=(g-.5)*(night[i]>.5?.03+.05*dot(k,vec3(.33)):.062);
    k*=1.-.10*step(.988,g2)*(1.-night[i]);
    col=mix(col,k,cover);
  }
  // the soft pool under him, so he hovers
  if(shadow.w>.01){vec2 q=(p-shadow.xy)/vec2(shadow.z,shadow.z*.17);float s=exp(-dot(q,q)*1.7)*shadow.w;
    float dark=1.-smoothstep(.02,.16,dot(col,vec3(.33)));col=mix(col*(1.-.42*s),col+b*.42*s,dark);col+=(g-.5)*.09*s;}
  // the pieces
  float sum=0.,lit=0.,fade=0.,soft=0.,near=9.;vec3 k=vec3(0.);vec2 at=p*60.;
  for(int i=0;i<9;i++){
    vec4 m=P[i],o=Q[i];if(o.y<.004)continue;vec2 v=p-m.xy;if(dot(v,v)>m.w*m.w*2.6)continue;
    vec2 q=turn(v,m.z)/m.w;q.x/=o.w;
    float d=part(i,q);if(d<near){near=d;at=(q+home(i))*m.w*R.y*.1;}
    float w=exp(-min(d,3.)*15.);sum+=w;k+=w*mix(vec3(.25,.245,.3),paint(q+home(i)),o.x);fade+=w*o.y;soft+=w*o.z;
  }
  if(sum>0.){
    k/=sum;fade/=sum;soft/=sum;float d=-log(sum)/15.;
    if(whole>.001){vec2 q=turn(p-G.xy,G.z)/G.w;d=mix(d,arch(q),whole);k=mix(k,paint(q),whole);at=mix(at,q*G.w*R.y*.1,step(.5,whole));}
    vec2 z=floor(at/1.15);float s=h(z+400.),s2=h(z+911.),s3=n2(at/2.7+50.);
    float body=smoothstep(soft,-soft*.75,d);
    float cover=clamp((body*(.12+.98*fade)-mix(s,s3,.45)*.96)*3.6+.1,0.,1.)*smoothstep(0.,.12,body)*smoothstep(0.,.05,fade);
    if(d<-soft&&fade>.98)cover=1.;
    k*=.95+.13*s;k*=1.-.32*step(.975,s2);k+=.05*smoothstep(.2,1.4,p.y-G.y);
    col=mix(col,k,cover);
    if(eyes>.01)for(int i=7;i<9;i++){
      vec4 m=P[i];vec2 q=turn(p-m.xy,m.z)/m.w+home(i)-vec2(i==7?-.555:.555,.55);q/=eyes;float aa=12./(R.y*m.w*px);
      if(open>.5){vec2 w=q/vec2(.285,.32*max(.06,1.-blink));float e=(length(w)-1.)*.285*max(.1,1.-blink);
        col=mix(col,vec3(1.,.988,.969),smoothstep(aa,-aa,e));
        float r=length(q-look)-.145;col=mix(col,vec3(.067,.067,.086),smoothstep(aa,-aa,max(r,e+.01)));
      }else{vec2 w=vec2(q.x,(q.y+.03)*smile);float r=w.y>-.04?abs(length(w-vec2(0.,-.04))-.2)-.047:length(vec2(abs(w.x)-.2,w.y+.04))-.047;
        col=mix(col,vec3(.067,.067,.086),smoothstep(aa,-aa,r));}
    }
  }
  gl_FragColor=vec4(col,1.);
}`;
const make = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); return s; };
const prog = gl.createProgram();
try {
  gl.attachShader(prog, make(gl.VERTEX_SHADER, 'attribute vec2 v;void main(){gl_Position=vec4(v,0.,1.);}')); gl.attachShader(prog, make(gl.FRAGMENT_SHADER, FRAG));
  gl.linkProgram(prog); if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(prog));
} catch (e) { root.classList.add('nogl'); throw e; }
gl.useProgram(prog); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
const v = gl.getAttribLocation(prog, 'v'); gl.enableVertexAttribArray(v); gl.vertexAttribPointer(v, 2, gl.FLOAT, false, 0, 0);
const U = new Proxy({}, { get: (o, k) => (o[k] ??= gl.getUniformLocation(prog, k)) });
root.classList.add('sprayed');
canvas.addEventListener('webglcontextlost', () => { root.classList.remove('sprayed'); root.classList.add('nogl'); });

/* ---------- colours ---------- */
const rgb = s => [1, 3, 5].map(i => parseInt(s.slice(i, i + 2), 16) / 255);
const MOOD = Object.fromEntries(Object.entries({
  Owe: ['#f2ab27', '#f2601d', '#a63fd0'], Glad: ['#dfc022', '#1fae83', '#6cc81f'], Ask: ['#4a92e6', '#a86fd8', '#e765a8'],
  Care: ['#eda63a', '#e0719c', '#9d74dc'], Rest: ['#cfc4ee', '#9fb4e6', '#d9c3e6'],
}).map(([k, c]) => [k, c.map(rgb)]));
const FIELD = Object.fromEntries(Object.entries({   // the colour, and two lighter sprays on top of it
  night: ['#0b0b10', '#0b0b10', '#0b0b10'], ember: ['#f2601d', '#f7a02c', '#ff8f57'], marigold: ['#f2ab27', '#ffd772', '#f58b2c'], leaf: ['#1fae83', '#a5d64a', '#39c3a6'],
  violet: ['#5e58ae', '#8a57bd', '#3f5c96'], blue: ['#3f5c96', '#5e58ae', '#2c7a93'], paper: ['#fffcf7', '#fdecd3', '#eee8fb'],
}).map(([k, c]) => [k, c.map(rgb)]));

/* ---------- poses, in Alto's own units ---------- */
const HOME = [[-1.075, -1.415], [1.075, -1.415], [-1.075, -.355], [1.075, -.355], [0, -.355], [-.825, 1.015], [.825, 1.015], [-.485, .675], [.485, .675]];
const seed = i => { const v = Math.sin(i * 91.7 + 13.1) * 43758.5; return v - Math.floor(v); };
const SPOT = [[-2.9, -1.4], [2.1, -1.6], [-2.5, 2.7], [2.2, .6], [.2, -1.6], [-3, .6], [2.1, 2.7], [.1, 3], [.3, .7]], TALL = [[-1.3, -1.35], [1.4, -1.4], [-1.4, 1.5], [1.4, 1.45], [0, 0], [-1.45, .05], [.1, 1.6], [0, -1.6], [1.5, .05]];
const P = (x, y, r = 0, s = 1) => ({ x, y, r, s });
const POSE = {
  alto: i => P(...HOME[i]),
  loose: (i, tall, wide) => (tall ? P(TALL[i][0], TALL[i][1], seed(i) * 5, .5) : P(SPOT[i][0] * Math.min(1, wide), SPOT[i][1], seed(i) * 5, .82)),
  split: i => {                                     // two halves that have stopped talking
    if (i === 4) return P(.05, -2.15, .5);
    const side = HOME[i][0] < 0 ? -1 : 1, a = side * -.1, [x, y] = HOME[i];
    return P(side * .95 + x * Math.cos(a) - y * Math.sin(a), y * Math.cos(a) + x * Math.sin(a) + side * .12, a);
  },
  nine: i => P((i % 3 - 1) * 1.75, (1 - Math.floor(i / 3)) * 1.75, 0, [1.05, 1.05, 1.05, 1.05, 1.1, .8, .8, 1.15, 1.15][i]),
  stack: i => {                                     // four rows, for the four rules
    const [row, c] = [[0, -1], [0, 1], [1, -1], [1, 1], [2, 0], [3, -1], [3, 1], [2, -1], [2, 1]][i];
    return P([c * .78, c * .78, c * 1.2, c * .98][row], -2.05 + row * 1.42);
  },
  wrong: i => { const q = HOME[[6, 2, 0, 5, 4, 1, 3, 8, 7][i]]; return P(q[0] * 1.3, q[1] * 1.22, (seed(i + 5) - .5) * 2.4); },
};
const away = (a, i) => P(a.x * 1.55 + (seed(i + 3) - .5) * 1.2, a.y * 1.35 + .5 + seed(i + 8) * .8, a.r + (seed(i + 6) - .5) * 1.8, a.s * .82);

/* ---------- where everything is along the page ---------- */
let stops = [], fields = [], W = 1, H = 1, tall = false;
function measure() {
  W = innerWidth; H = canvas.clientHeight || innerHeight; tall = W / H < .85;
  const d = Math.min(devicePixelRatio || 1, tall ? 1.5 : 1.35);
  canvas.width = Math.round(W * d); canvas.height = Math.round(H * d); gl.viewport(0, 0, canvas.width, canvas.height);
  const y0 = scrollY, wide = Math.min(1.2, W / H / 1.67), aspect = W / H;
  fields = [];
  document.querySelectorAll('section').forEach(s => {
    const name = ['ember', 'marigold', 'leaf', 'violet', 'blue', 'paper'].find(n => s.classList.contains(n)) || 'night';
    if (fields.at(-1)?.name !== name) fields.push({ name, c: FIELD[name], top: fields.length ? s.getBoundingClientRect().top + y0 - H * .14 : -1e6 });
  });
  stops = [...document.querySelectorAll('[data-pose]')].filter(e => tall || !e.matches('.phone-only')).map(el => {
    const g = el.dataset, r = el.getBoundingClientRect(), top = r.top + y0, num = (k, f) => (g[k] === undefined ? f : +g[k]);
    const x = tall ? num('mx', .5) : num('x', .5), sy = tall ? num('my', .32) : num('y', .5), free = g.pose === 'loose';
    const size = free ? 1 : Math.min((tall ? num('ms', .3) : num('s', .55)) * 10 / 3.77, aspect * 10 * (tall ? .84 : .42) / { split: 5, nine: 4.7, wrong: 4.6 }[g.pose] || 9, g.pose === 'alto' ? 9 : aspect * 10 * (tall ? .84 : .42) / 4.7);
    return { gone: g.pose === 'gone', top, from: top - H * num('in', .2), to: top + r.height - H * num('out', .85), leave: tall && el.matches('.ch') ? top : null, mood: MOOD[g.mood || 'Owe'], lit: num('lit', 9), eye: g.eye || 'open',
      built: ['alto', 'split', 'wrong'].includes(g.pose) ? 1 : 0, whole: g.pose === 'alto' ? 1 : 0, pool: ({ alto: 2.5, stack: 3.15, wrong: 3.05, split: 3.25 })[g.pose] || 0,
      x: (x - .5) * 10 * aspect, y: (.5 - sy) * 10, s: size, at: g.pose === 'gone' ? null : HOME.map((_, i) => POSE[g.pose](i, tall, wide)) };
  });
  stops.forEach((s, i) => { s.to = Math.max(s.to, s.from); const n = stops[i + 1]; if (!n) return; if (s.gone) s.to = Math.max(s.to, n.from - H * .75); else if (n.gone) n.from = Math.min(n.from, s.to + H * .6); });
  stops.forEach((s, i) => { const n = stops[i + 1]; if (n && n.from < s.to) { const m = (n.from + s.to) / 2; s.to = m - 1; n.from = m; } });
}

/* ---------- every frame ---------- */
const clamp = (t, a = 0, b = 1) => Math.min(b, Math.max(a, t)), mix = (a, b, t) => a + (b - a) * t, ease = t => t * t * t * (t * (t * 6 - 15) + 10);
const body = HOME.map((_, i) => ({ x: 0, y: 0, r: 0, s: 1, vx: 0, vy: 0, vr: 0, z: seed(i + 21) * 2 - 1 }));
let y = scrollY, speed = 0, mx = 0, my = 0, ex = 0, ey = 0, last = 0, first = true, sway = 0;
addEventListener('pointermove', e => { mx = e.clientX / innerWidth * 2 - 1; my = e.clientY / innerHeight * 2 - 1; }, { passive: true });
/* tap him and he comes apart, then pulls himself together */
let tapped = -9, him = null;
const onHim = e => him && !calm && !e.target.closest('a,button,summary,img') && Math.hypot((e.clientX / W - .5) * 10 * W / H - him.x, (.5 - e.clientY / H) * 10 - him.y) < him.s * 1.75;
addEventListener('click', e => { if (onHim(e)) tapped = performance.now() / 1000; });
addEventListener('pointermove', e => { document.body.style.cursor = onHim(e) ? 'pointer' : ''; }, { passive: true });
const burst = i => { const q = HOME[i], l = Math.hypot(q[0], q[1] + .1) || 1, f = 1.5 + seed(i + 50) * .7; return [q[0] / l * f, (q[1] + .1) / l * f * .85, (seed(i + 60) - .5) * 3.4]; }, BURST = HOME.map((_, i) => burst(i));
const pa = new Float32Array(36), qa = new Float32Array(36);
function draw(now) {
  requestAnimationFrame(draw);
  const dt = Math.min(.04, (now - last) / 1000 || .016), t = calm ? 0 : now / 1000, Y = scrollY; last = now;
  const was = y; y = calm || first || Math.abs(Y - y) > H * 3 ? Y : mix(y, Y, 1 - Math.exp(-dt * 8));
  speed = mix(speed, clamp((y - was) / dt / H, -3, 3), .12); sway = calm ? 0 : mix(sway, speed, .07);
  ex = mix(ex, mx, .05); ey = mix(ey, my, .05);

  let i = stops.findIndex(s => y < s.from); i = i < 0 ? stops.length - 1 : Math.max(0, i - 1);
  const A = stops[i], B = stops[i + 1] || A, k = A === B ? 0 : clamp((y - A.to) / (B.from - A.to || 1)), K = ease(k);
  const a = A.gone ? B : A, b = B.gone ? A : B, hidden = A.gone && B.gone;
  // he belongs to his own part of the page: he arrives with it and leaves with it
  const drift = s => { const n = s === A ? B : stops[i + 2], leaving = s.leave ?? (s === A && n.gone ? s.to : Infinity); return y > leaving ? (Y - leaving) / H * 10 : s === B && A.gone && y < s.from ? -(s.from - Y) / H * 10 : 0; };
  const bob = Math.sin(t * 1.05) * .13 + Math.sin(t * .47) * .06, lean = Math.sin(t * .62) * .03 + clamp(sway * .05, -.12, .12) + ex * .03;
  if (!hidden) {
    const A0 = drift(a), B0 = drift(b), gx = mix(a.x, b.x, K) + ex * .12, base = mix(a.y + A0, b.y + B0, K), gs = mix(a.s, b.s, K), gy = base + bob * gs * .75 - clamp(sway * .16, -.5, .5) - ey * .08;
    const since = t - tapped, tap = calm || since > 2.3 ? 0 : since < .12 ? since / .12 : 1 - ease(clamp((since - .5) / 1.7));
    const turn = A.whole && B.whole && A.mood !== B.mood && !calm ? Math.sin(clamp((k - .04) / .92) * Math.PI) : 0, boom = Math.max(tap * (A.whole || B.whole ? 1 : .6), turn);   // a new mood: apart, then together in the new colour
    const built = mix(A.built || 0, B.built || 0, K) * (1 - boom), whole = clamp((mix(A.whole, B.whole, K) - .8) / .2) * (1 - clamp(boom * 14)), loose = 1 - built, sn = Math.sin(lean), cs = Math.cos(lean);
    body.forEach((o, n) => {
      const pa0 = A.gone ? away(B.at[n], n) : A.at[n], pb0 = B.gone ? away(A.at[n], n) : B.at[n];
      const same = A.whole && B.whole, d = same ? 0 : n / 9 * .3, e = same ? K : ease(clamp((k - d) / .7)), swing = same ? 0 : Math.sin(e * Math.PI), arc = swing * (seed(n + 2) - .5) * 1.1;
      let px = mix(pa0.x, pb0.x, e) + arc, py = mix(pa0.y, pb0.y, e) + Math.abs(arc) * .4;
      const far = boom * (turn > tap ? .85 : .55); px += BURST[n][0] * far; py += BURST[n][1] * far;
      const free = loose + swing * .6;
      px += Math.sin(t * .43 + n * 2.1) * .13 * free; py += Math.sin(t * .71 + n * 1.7) * .17 * free;
      const tx = gx + (px * cs - py * sn) * gs + ex * o.z * .28 * free, ty = gy + (py * cs + px * sn) * gs - sway * (.12 + .3 * Math.abs(o.z)) * free, tr = mix(pa0.r, pb0.r, e) + BURST[n][2] * boom + lean + Math.sin(t * .37 + n) * .13 * free, ts = mix(pa0.s, pb0.s, e) * gs;
      if (calm || first || whole > .999 || Math.hypot(tx - o.x, ty - o.y) > 7) { o.x = tx; o.y = ty; o.r = tr; o.vx = o.vy = o.vr = 0; }
      else {                                        // light things: they follow a little late and settle
        const stiff = 70 + 60 * seed(n + 40), damp = 2 * Math.sqrt(stiff) * .78, h = dt / 2;
        for (let j = 0; j < 2; j++) { o.vx += ((tx - o.x) * stiff - o.vx * damp) * h; o.x += o.vx * h; o.vy += ((ty - o.y) * stiff - o.vy * damp) * h; o.y += o.vy * h; o.vr += ((tr - o.r) * stiff - o.vr * damp) * h; o.r += o.vr * h; }
      }
      o.s = ts;
      const lit = mix(n < A.lit ? 1 : 0, n < B.lit ? 1 : 0, e), fade = A.gone ? e : B.gone ? 1 - e : 1;
      pa.set([o.x, o.y, o.r, o.s * (1 + (lit - 1) * .06)], n * 4); qa.set([lit, clamp(fade * 1.15), .095 + .05 * Math.abs(o.z) * free + .22 * (1 - fade), 1], n * 4);
    });
    const shown = A.gone ? K : B.gone ? 1 - K : 1, deep = mix(a.pool || b.pool, b.pool || a.pool, K), pool = mix(a.pool ? 1 : 0, b.pool ? 1 : 0, K) * shown;
    gl.uniform4f(U.G, gx, gy, lean, gs); gl.uniform1f(U.whole, whole); gl.uniform1f(U.eyes, ease(clamp((built * shown - .7) / .3)));
    gl.uniform4f(U.shadow, gx, base - deep * gs, gs * (1.25 - bob * .9), pool * (.8 - bob * 1.2));
  } else { qa.fill(0); gl.uniform1f(U.whole, 0); gl.uniform1f(U.eyes, 0); gl.uniform4f(U.shadow, 0, 0, 1, 0); }
  him = hidden || (A.gone ? K : B.gone ? 1 - K : 1) < .6 ? null : { x: mix(a.x, b.x, K), y: mix(a.y + drift(a), b.y + drift(b), K), s: mix(a.s, b.s, K) };
  first = false;
  const mood = [0, 1, 2].map(j => A.mood[j].map((v, c) => mix(v, B.mood[j][c], K)));
  ['a', 'b', 'c'].forEach((n, j) => gl.uniform3fv(U[n], mood[j]));
  const eye = (K < .5 ? A.gone ? B : A : B.gone ? A : B).eye;
  gl.uniform1f(U.open, eye === 'open' ? 1 : 0); gl.uniform1f(U.smile, eye === 'glad' ? 1 : -1);
  gl.uniform1f(U.blink, calm ? 0 : Math.max(0, 1 - Math.abs((t % 4.3) - 4.1) / .1)); gl.uniform2f(U.look, ex * .1, -ey * .1 + clamp(-sway * .05, -.07, .07));
  gl.uniform4fv(U.P, pa); gl.uniform4fv(U.Q, qa);

  let f = fields.findLastIndex(s => s.top <= Y - H * .2); const show = fields.slice(Math.max(0, f), Math.max(0, f) + 4), pad = j => show[j];
  const edges = [], cb = [], c1 = [], c2 = [], nt = [];
  for (let j = 0; j < 4; j++) { const s = pad(j); edges.push(s ? s.top - Y : 1e6); const c = s ? s.c : FIELD.night; cb.push(...c[0]); c1.push(...c[1]); c2.push(...c[2]); nt.push(s?.name === 'night' ? 1 : 0); }
  gl.uniform1fv(U['edge'], edges); gl.uniform3fv(U.base, cb); gl.uniform3fv(U.t1, c1); gl.uniform3fv(U.t2, c2); gl.uniform1fv(U.night, nt);
  gl.uniform2f(U.res, canvas.width, canvas.height); gl.uniform1f(U.px, canvas.width / W); gl.uniform1f(U.time, t); gl.uniform1f(U.scroll, Y); gl.uniform1f(U.narrow, tall ? 1 : 0);
  gl.drawArrays(gl.TRIANGLES, 0, 3);
}
measure();
addEventListener('resize', measure); addEventListener('load', measure); document.fonts?.ready.then(measure);
new ResizeObserver(measure).observe(document.body);
requestAnimationFrame(draw);
