// cast.js - Pousko, Coco, Sami, Lina. Original designs for Pousko Kids.
import { THREE, V, S, sdf, paint, mesh, Sweep, leafGeo, tubeGeo, round, leafW, col } from './painted.js?v=9';
const { sin, cos, PI, abs, max, min } = Math, cl = (x, a = 0, b = 1) => min(b, max(a, x)), TAU = PI * 2;
const ease = x => { x = cl(x); return x * x * (3 - 2 * x); };

/* ================= painted faces (2D canvas projected on the 3D head) ================= */
class Face {
  constructor(R, N = 640) { this.R = R; this.N = N; const c = this.c = document.createElement('canvas'); c.width = c.height = N; this.g = c.getContext('2d'); this.t = new THREE.CanvasTexture(c); this.t.premultiplyAlpha = true; this.t.generateMipmaps = true; this.t.minFilter = THREE.LinearMipmapLinearFilter; this.t.anisotropy = 4; this.key = ''; }
  draw(key, fn) { if (key === this.key) return; this.key = key; const g = this.g, k = this.N / 2 / this.R; g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, this.N, this.N); g.setTransform(k, 0, 0, -k, this.N / 2, this.N / 2); g.lineCap = g.lineJoin = 'round'; fn(g); this.t.needsUpdate = true; }
  matrix(c, yaw = 0, pitch = 0) { const M = new THREE.Matrix4(), k = 1 / (2 * this.R); return M.makeTranslation(.5, .5, 0).multiply(new THREE.Matrix4().makeScale(k, k, k)).multiply(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(pitch, yaw, 0, 'YXZ')).invert()).multiply(new THREE.Matrix4().makeTranslation(-c[0], -c[1], -c[2])); }
}
const E = (g, x, y, a, b, r = 0) => { g.beginPath(); g.ellipse(x, y, max(a, 1e-4), max(b, 1e-4), r, 0, TAU); };
const curve = (g, w, c, ...p) => { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.moveTo(p[0], p[1]); if (p.length === 6) g.quadraticCurveTo(p[2], p[3], p[4], p[5]); else g.bezierCurveTo(...p.slice(2)); g.stroke(); };
function eye(g, x, y, rx, ry, o) {
  const { open = 1, look = [0, 0], iris = '#4a2a1c', ink = '#33202c', smile = false, side = 1, lash = 0, ir = .74, white = '#fffaf0' } = o;
  if (open < .18) { const h = ry * (smile ? .75 : -.55), y0 = y - (smile ? ry * .25 : -ry * .05); curve(g, rx * .30, ink, x - rx * .95, y0, x, y0 + h * 1.5, x + rx * .95, y0); if (lash) for (const q of [.55, .95]) curve(g, rx * .17, ink, x + side * rx * q, y0 + (smile ? h * .35 : h * .4) * (1.2 - q), x + side * rx * (q + .15), y0 + ry * .05, x + side * rx * (q + .36), y0 + (smile ? ry * .22 : -ry * .28)); return; }
  g.save(); E(g, x, y, rx, ry); g.clip(); if (open < 1) { g.beginPath(); g.rect(x - rx * 2, y - ry * 1.2, rx * 4, ry * 2.2 * open + ry * .1); g.clip(); }
  g.fillStyle = white; g.fillRect(x - rx, y - ry, rx * 2, ry * 2);
  const ix = x + look[0] * rx * .42, iy = y + look[1] * ry * .34 - ry * .04, r = rx * ir, q = ry * ir * .98;
  g.fillStyle = ink; E(g, ix, iy, r, q); g.fill();
  g.save(); g.clip(); g.fillStyle = iris; E(g, ix, iy - q * .42, r * .84, q * .62); g.fill(); g.fillStyle = 'rgba(255,214,150,.34)'; E(g, ix + r * .06, iy - q * .66, r * .52, q * .26); g.fill(); g.fillStyle = ink; E(g, ix, iy + q * .06, r * .52, q * .52); g.fill(); g.restore();
  g.fillStyle = 'rgba(90,60,120,.20)'; g.beginPath(); g.ellipse(x, y + ry * 1.12, rx * 1.3, ry * .55, 0, 0, TAU); g.fill();
  g.fillStyle = '#fffdf6'; E(g, ix - r * .30, iy + q * .38, r * .32, q * .30, .4); g.fill(); E(g, ix + r * .36, iy - q * .40, r * .13, q * .13); g.fill();
  g.restore();
  const top = open < 1 ? y - ry * 1.1 + ry * 2.2 * open : y + ry * .98;
  if (open >= 1) { g.strokeStyle = ink; g.lineWidth = rx * .22; g.beginPath(); g.ellipse(x, y, rx, ry, 0, PI * .10, PI * .90); g.stroke(); if (o.rimLine) { g.lineWidth = rx * .10; g.strokeStyle = o.rimLine; g.beginPath(); g.ellipse(x, y, rx, ry, 0, PI * .9, PI * 2.1); g.stroke(); } }
  else curve(g, rx * .24, ink, x - rx * .98, top - ry * .1, x, top + ry * .12, x + rx * .98, top - ry * .1);
  if (lash) for (const a of [.13, .27]) { const X = x + side * rx * cos(a * PI), Y = y + ry * sin(a * PI) * (open < 1 ? open * .5 : 1); curve(g, rx * .17, ink, X, Y, X + side * rx * .2, Y + ry * .05, X + side * rx * .36, Y + ry * .24); }
}
function mouth(g, x, y, w, kind, a, o = {}) {
  const ink = o.ink || '#4a2030', lw = o.lw || w * .15;
  if (kind === 'sad') return curve(g, lw, ink, x - w * .6, y - w * .22, x, y + w * .38, x + w * .6, y - w * .22);
  if (kind === 'sleep') { g.fillStyle = ink; E(g, x, y, w * .20, w * .15); g.fill(); return; }
  if (a < .08) { curve(g, lw, ink, x - w, y + w * .16, x - w * .5, y - w * .5, x + w * .5, y - w * .5, x + w, y + w * .16); for (const s of [-1, 1]) curve(g, lw * .8, ink, x + s * w * 1.0, y + w * .22, x + s * w * 1.12, y + w * .16, x + s * w * 1.12, y + w * .06); return; }
  const W = kind === 'talk' ? w * (.92 - .22 * a) : w, h = w * (.28 + a * 1.05), t = y + w * .16; // open smile
  const shape = () => { g.beginPath(); g.moveTo(x - W, t); g.quadraticCurveTo(x, t - w * .22, x + W, t); g.bezierCurveTo(x + W * .92, t - h * 1.18, x - W * .92, t - h * 1.18, x - W, t); g.closePath(); };
  shape(); g.fillStyle = '#6d2438'; g.fill(); g.save(); g.clip(); g.fillStyle = '#ee8078'; E(g, x + w * .06, t - h * 1.02, W * .62, h * .46); g.fill(); if (o.teeth !== false && a > .3) { g.fillStyle = '#fff8ea'; E(g, x, t + w * .02, W * .66, h * .24); g.fill(); } g.restore(); shape(); g.strokeStyle = ink; g.lineWidth = lw * .72; g.stroke();
}
function cheek(g, x, y, r, c = '232,92,84', a = .5) { for (let i = 0; i < 5; i++) { g.fillStyle = `rgba(${c},${a * .36})`; E(g, x + sin(i * 2.4) * r * .13, y + cos(i * 2.4) * r * .08, r * (1.05 - i * .10), r * (.74 - i * .07), .12); g.fill(); } }

/* ================= shared pose helpers ================= */
const autoBlink = (t, k) => { const u = (t + k * 1.7) % 3.7; return u < .16 ? sin(u / .16 * PI) : 0; };
const talkAmt = (v, t) => v === true ? cl(.42 + .38 * sin(t * 17) + .24 * sin(t * 27 + 1), .1, 1) : (v || 0);
const mixP = (a, b, k) => { if (typeof a === 'number' && typeof b === 'number') return a + (b - a) * k; if (Array.isArray(a) && Array.isArray(b)) return a.map((v, i) => mixP(v, b[i], k)); return k < .5 ? a : b; };
function blend(poses, name, t, o) { const f = n => ({ ...poses.base(t), ...(poses[n] || poses.idle)(t) }); let P = f(name); if (o.from && o.mix < 1) { const A = f(o.from), k = ease(o.mix), Q = {}; for (const i in P) Q[i] = mixP(A[i], P[i], k); P = Q; } if (o.look) P.look = o.look; return P; }
/** jump timing: crouch, fly, land. returns [height 0..1, squash] */
const hop = (t, T = 1.1) => { const u = (t % T) / T; if (u < .18) return [0, -sin(u / .18 * PI / 2)]; if (u < .28) return [0, -1 + (u - .18) / .10 * 1.7]; if (u < .78) { const v = (u - .28) / .5; return [4 * v * (1 - v), .7 * (1 - v) * (1 - v)]; } const v = (u - .78) / .22; return [0, -sin(v * PI) * .8]; };

/* ================= POUSKO ================= */
const PK = { green: '#5fb83c', dark: '#2f7a35', light: '#a6dc4e' };
export function makePousko() {
  const g = new THREE.Group(); g.name = 'pousko'; const rig = new THREE.Group(), body = new THREE.Group(); body.name = 'body'; g.add(rig); rig.add(body);
  const face = new Face(.46), skin = { shade: '#3a9443', deep: '#226a48', light: '#a4d94f', outline: '#1f5233' };
  const bm = paint(PK.green, { ...skin, facet: .20, scale: .5, decal: face.t, decalM: face.matrix([0, .52, 0]), width: 1.15 });
  const egg = sdf(S.sm(.26, S.ell([0, .40, 0], [.405, .355, .36]), S.ell([0, .63, 0], [.345, .375, .32])), [-.5, 0, -.45], [.5, 1.1, .45], .032); body.add(mesh(egg, bm));
  const leafM = () => paint('#6cc23f', { shade: '#3f9a42', deep: '#26704a', light: '#b4e058', outline: '#1f5233', pattern: 'leaf', pcol: '#c3e87a', rest: true, facet: .22, bias: .06 });
  const stem = new Sweep(s => .036 - .008 * s, null, { len: .2, n: 8, m: 8 }), sm = mesh(stem.geo, paint('#58ad3e', { ...skin, rest: true })); body.add(sm);
  const L = [-1, 1].map(k => { const s = new Sweep(leafW(.135), leafW(.026), { len: .5, n: 20, m: 12, seed: k * .4 }); s.L = .5; const m = mesh(s.geo, leafM()); m.name = k < 0 ? 'leafL' : 'leafR'; body.add(m); return s; });
  const A = [-1, 1].map(k => { const s = new Sweep(q => leafW(.098)(cl(.06 + q * .94)), q => leafW(.036)(cl(.06 + q * .94)), { len: .45, n: 18, m: 12, seed: k * .7 }); s.L = .45; const m = mesh(s.geo, leafM()); m.name = k < 0 ? 'armL' : 'armR'; body.add(m); return s; });
  const fg = sdf(S.and(.03, S.sm(.05, S.ell([0, .055, .05], [.135, .085, .17]), S.ell([0, .07, -.02], [.11, .085, .11])), S.above(0)), [-.2, -.04, -.2], [.2, .2, .27], .03);
  const F = [-1, 1].map(k => { const m = mesh(fg, paint('#96603a', { facet: .25, light: '#c98a50' })); m.name = k < 0 ? 'footL' : 'footR'; rig.add(m); return m; });
  // P: y, sq (squash), rz/rx/ry lean, arms [x,y,z] hand tips, leaf droop, feet, eyes, mouth
  const poses = {
    base: t => ({ y: 0, sq: sin(t * 2.2) * .012, r: [0, 0, sin(t * 1.1) * .02], a: [[-.56, .22, .10], [.56, .22, .10]], pole: [[-.5, .2, .1], [.5, .2, .1]], leaf: sin(t * 2.2) * .04, sway: sin(t * 1.3) * .05, f: [[-.18, 0, .02, 0], [.18, 0, .02, 0]], open: 1, smile: false, mouth: 'smile', m: 0, look: [0, 0], brow: 0, by: 0 }),
    idle: t => ({ look: [sin(t * .7) * .35, 0] }),
    wave: t => ({ a: [[-.55, .24, .1], [.66 + sin(t * 8) * .09, .96 + cos(t * 8) * .03, .12]], pole: [[-.5, .2, .1], [.7, -.35, .1]], r: [0, 0, .05 + sin(t * 4) * .02], m: .5, brow: .03, leaf: .06 + sin(t * 8) * .03 }),
    point: t => ({ a: [[-.55, .24, .1], [.86, .66 + sin(t * 3) * .015, .16]], pole: [[-.5, .2, .1], [.2, .25, .1]], r: [0, .16, -.05], look: [.85, .15], brow: .03, sway: -.06 }),
    jump: t => { const [h, s] = hop(t); return { y: h * .42, sq: s * .14, a: [[-.60, .5 + h * .42, .08], [.60, .5 + h * .42, .08]], pole: [[-.6, -.2, .1], [.6, -.2, .1]], leaf: .1 - h * .35 + s * .1, f: [[-.18, -.0 + h * .03, .02, h * .5], [.18, h * .03, .02, h * .5]], m: .8, brow: .04 }; },
    stretch: t => { const k = .5 + .5 * sin(t * 1.6 - 1); return { sq: .06 + .08 * k, a: [[-.40 - .05 * k, 1.02 + .06 * k, .06], [.40 + .05 * k, 1.02 + .06 * k, .06]], pole: [[-.8, -.1, 0], [.8, -.1, 0]], leaf: .25 * k, m: .75, brow: .045 }; },
    sit: t => ({ by: -.085, sq: -.05 + sin(t * 2.2) * .01, f: [[-.24, .02, .34, -1.05], [.24, .02, .34, -1.05]], a: [[-.47, .13, .22], [.47, .13, .22]], look: [sin(t * .6) * .3, .1] }),
    sleep: t => ({ by: -.085, sq: -.06 + sin(t * 1.4) * .02, r: [.04, 0, .11], f: [[-.24, .02, .34, -1.05], [.24, .02, .34, -1.05]], a: [[-.42, .24, .28], [.40, .15, .28]], leaf: -.55 + sin(t * 1.4) * .04, open: 0, mouth: 'sleep', brow: -.01 }),
    happy: t => ({ y: abs(sin(t * 5)) * .06, sq: sin(t * 10) * .02, r: [0, 0, sin(t * 5) * .06], a: [[-.60, .82, .1], [.60, .82, .1]], pole: [[-.6, -.4, .1], [.6, -.4, .1]], leaf: .12, open: 0, smile: true, m: .8, brow: .04 }),
    sad: t => ({ sq: -.05, a: [[-.47, .13, .12], [.47, .13, .12]], leaf: -.5, look: [0, -.6], mouth: 'sad', brow: -.02, bsad: 1, r: [.05, 0, 0] }),
  };
  g.pose = (name, t = 0, o = {}) => {
    const P = blend(poses, name, t, o), T = talkAmt(o.talk, t), bl = o.blink ?? autoBlink(t, 1);
    rig.position.y = P.y; const s = 1 + P.sq; body.scale.set(1 / Math.sqrt(s), s, 1 / Math.sqrt(s)); body.position.y = P.by; body.rotation.set(...P.r);
    F.forEach((f, i) => { const q = P.f[i]; f.position.set(q[0], q[1] + (q[3] < 0 ? .10 * -q[3] : 0), q[2]); f.rotation.set(q[3], (i ? 1 : -1) * .22, 0); });
    const top = V(P.sway * .5, 1.15, 0), b0 = V(0, .985, 0); stem.update(x => b0.clone().lerp(top, x).add(V(sin(x * PI) * P.sway * .2, 0, 0)));
    L.forEach((w, i) => { const k = i ? 1 : -1, d = P.leaf, p1 = V(k * .20, .16 + d * .10, .02).add(top), p2 = V(k * .47, .12 + d * .34 + P.sway * k * .4, .06).add(top), a = top.clone().add(V(0, -.015, 0)); w.update(x => new THREE.QuadraticBezierCurve3(a, p1.clone().add(V(0, .05, 0)), p2).getPoint(x), V(0, k * 0 + .55, 1).normalize()); });
    A.forEach((w, i) => { const k = i ? 1 : -1, a = V(k * .325, .50, .06), e = V(...P.a[i]), c = a.clone().add(e).multiplyScalar(.5).addScaledVector(V(...P.pole[i]), .24); w.update(x => new THREE.QuadraticBezierCurve3(a, c, e).getPoint(x), V(k * -.25, .15, 1).normalize()); });
    const open = P.open * (1 - bl), m = T > .02 ? T : P.m, lk = P.look, key = [open, lk, m, T > .02, P.mouth, P.brow, P.bsad, P.smile].map(v => typeof v === 'number' ? v.toFixed(2) : Array.isArray(v) ? v.map(q => q.toFixed(2)) : v).join();
    face.draw(key, q => {
      for (let i = 0; i < 4; i++) { q.fillStyle = 'rgba(178,226,96,.34)'; E(q, sin(i * 2) * .012, -.225 + cos(i * 2) * .008, .235 - i * .016, .165 - i * .016, .05); q.fill(); }
      cheek(q, -.262, -.012, .066, '240,104,92', .82); cheek(q, .262, -.012, .066, '240,104,92', .82);
      for (const k of [-1, 1]) { eye(q, k * .122, .095, .098, .108, { open, look: lk, iris: '#5a3a8c', ink: '#2b1b3d', smile: P.smile, side: k, ir: .68, rimLine: 'rgba(32,84,48,.55)' }); const by = .245 + P.brow, bs = P.bsad ? 1 : 0; curve(q, .021, '#1f5a34', k * .085, by + bs * .035 + .006, k * .135, by + .034, k * .190, by - bs * .025 - .004); }
      mouth(q, 0, -.050, .084, T > .02 ? 'talk' : P.mouth, P.mouth === 'smile' || T > .02 ? m : 0, { ink: '#23323a', lw: .017, teeth: false });
    });
  };
  g.parts = { rig, body, arms: A, leaves: L, feet: F, face }; g.userData.height = 1.45; g.pose('idle', 0); return g;
}

/* ================= COCO ================= */
export function makeCoco() {
  const g = new THREE.Group(); g.name = 'coco'; const rig = new THREE.Group(); g.add(rig);
  const face = new Face(.30), fc = [-.50, .60, 0], yaw = -.30, sk = { shade: '#dba275', deep: '#a86a64', light: '#ffe6b2', outline: '#7a4a34' };
  const bm = paint('#f6d49c', { ...sk, facet: .12, scale: .5, rest: true, decal: face.t, decalM: face.matrix(fc, yaw), width: 1.1 });
  const f = S.and(.05, S.sm(.16, S.curve([[-.50, .60, 0], [-.51, .40, 0], [-.42, .20, 0], [-.18, .10, 0]], s => .225 - .02 * s, 6), S.sm(.1, S.ell([-.505, .62, .0], [.235, .235, .225]), S.ell([-.30, .07, 0], [.33, .13, .25])), S.cap([-.2, .08, 0], [.92, .035, 0], .18, .05), S.ell([.20, .12, 0], [.36, .13, .23])), S.above(0));
  const geo = sdf(f, [-.85, -.06, -.36], [1.15, .95, .36], .036), P0 = geo.attributes.position.array.slice(); geo.setAttribute('rest', new THREE.BufferAttribute(P0, 3));
  const bod = mesh(geo, bm); bod.name = 'body'; rig.add(bod);
  // shell: a real coil, each whorl touching the next
  const shell = new THREE.Group(); shell.name = 'shell'; const G = 1.86, R = .335, turns = 3.6, th = s => (s - 1) * turns * TAU - 1.30, rr = s => R * Math.pow(G, (s - 1) * turns);
  const sw = new Sweep(round(s => rr(s) * .405, .004, .02), round(s => .055 + rr(s) * .50, .004, .02), { n: 170, m: 16, len: 3 }); sw.s = sw.s.map((_, i) => Math.pow(i / 170, .8)); sw.update(s => V(-cos(th(s)) * rr(s), sin(th(s)) * rr(s), 0), V(0, 0, 1));
  shell.add(mesh(sw.geo, paint('#8d62c9', { rest: true, shade: '#6643a6', deep: '#432a80', light: '#c9a3f0', pattern: 'shell', pcol: '#54348f', facet: .13, scale: .7, outline: '#33205e', width: 1.2 })));
  shell.add(mesh(new THREE.SphereGeometry(.05, 16, 12), paint('#8d62c9', { shade: '#6643a6', light: '#c9a3f0' }), { outline: false, scale: [1, 1, 1.35] })); shell.position.set(.28, .52, 0); rig.add(shell);
  const ew = paint('#fffaf0', { shade: '#dccbe4', deep: '#b39cc9', light: '#ffffff', facet: .05, outline: '#7a4a34', rim: .3 }), ed = new Face(.128, 320); const eg = new THREE.SphereGeometry(.118, 28, 20);
  const wm = paint('#fffaf0', { shade: '#dccbe4', deep: '#b39cc9', light: '#ffffff', facet: .05, outline: '#7a4a34', rim: .3, decal: ed.t, decalM: ed.matrix([0, 0, 0], -.10) }), lm = paint('#f6d49c', { ...sk, facet: .1, decal: ed.t, decalM: ed.matrix([0, 0, 0], -.10) });
  const st = [-1, 1].map(k => { const s = new Sweep(q => .040 - .012 * q, null, { len: .34, n: 10, m: 10 }), m = mesh(s.geo, paint('#f0c68c', { ...sk, rest: true, facet: .15 })); m.name = k < 0 ? 'stalkL' : 'stalkR'; rig.add(m); const e = new THREE.Group(); e.name = k < 0 ? 'eyeL' : 'eyeR'; const w = mesh(eg, wm), l = mesh(eg, lm); e.add(w, l); rig.add(e); return { s, e, w, l, k }; });
  const bend = (p, B) => { const w = ease((p.y - .06) / .75) * ease((.12 - p.x) / .42); p.x += B[0] * w; p.y += B[1] * w * cl(p.y / .8, 0, 1.2); p.z += B[2] * w; const a = B[3] * w, cx = fc[0] + B[0], cy = .35, dx = p.x - cx, dy = p.y - cy; p.x = cx + dx * cos(a) - dy * sin(a); p.y = cy + dx * sin(a) + dy * cos(a); return p; };
  const poses = {
    base: t => ({ y: 0, b: [sin(t * 1.2) * .015, sin(t * 1.8) * .012, 0, sin(t * 1.1) * .02], tip: [[-.120, .34, .05], [.120, .34, .05]], sh: 0, open: 1, smile: false, mouth: 'smile', m: 0, look: [0, 0], roll: 0 }),
    idle: t => ({ look: [sin(t * .6) * .4 - .1, 0], tip: [[-.12 + sin(t * 1.4) * .012, .34, .05], [.12 + sin(t * 1.4 + .6) * .012, .34, .05]] }),
    wave: t => ({ b: [0, .03, 0, .06 + sin(t * 3) * .04], tip: [[-.15 + sin(t * 7) * .07, .35, .05], [.13 + sin(t * 7) * .07, .35, .05]], m: .6 }),
    point: t => ({ b: [-.12, -.01, .05, .16], tip: [[-.24, .31, .10], [.05, .33, .10]], look: [-.8, .05] }),
    jump: t => { const [h, s] = hop(t); return { y: h * .16, b: [0, .05 + s * .08, 0, 0], tip: [[-.120, .34 - s * .06, .05], [.120, .34 - s * .06, .05]], sh: h * .04, m: .8 }; },
    stretch: t => { const k = .5 + .5 * sin(t * 1.5 - 1); return { b: [.02, .10 + .08 * k, 0, 0], tip: [[-.12, .38 + .04 * k, .02], [.12, .38 + .04 * k, .02]], open: 0, smile: true }; },
    sit: t => ({ b: [.03, -.07 + sin(t * 1.8) * .01, 0, -.03], tip: [[-.15, .30, .05], [.15, .30, .05]], look: [sin(t * .6) * .3, .1] }),
    sleep: t => ({ b: [-.03, -.16 + sin(t * 1.3) * .015, .04, .08], tip: [[-.17, .20 + sin(t * 1.3) * .008, .10], [.13, .20 + sin(t * 1.3) * .008, .12]], open: 0, mouth: 'sleep' }),
    happy: t => ({ y: abs(sin(t * 5)) * .03, b: [sin(t * 5) * .04, .05, 0, sin(t * 5) * .08], tip: [[-.16, .35, .04], [.16, .35, .04]], open: 0, smile: true, m: .9 }),
    sad: t => ({ b: [-.02, -.09, .03, .06], tip: [[-.20, .23, .10], [.18, .23, .12]], look: [-.1, -.65], mouth: 'sad' }),
  };
  g.pose = (name, t = 0, o = {}) => {
    const P = blend(poses, name, t, o), T = talkAmt(o.talk, t), bl = o.blink ?? autoBlink(t, 2.3), B = P.b; rig.position.y = P.y; shell.position.y = .52 + P.sh; shell.rotation.z = B[3] * -.12;
    const a = geo.attributes.position, v = V(); for (let i = 0; i < a.count; i++) { v.fromArray(P0, i * 3); bend(v, B); a.setXYZ(i, v.x, v.y, v.z); } a.needsUpdate = true;
    for (const q of st) { const b = bend(V(fc[0] + q.k * .085, .79, .03), B), top = bend(V(fc[0] + q.k * .085, .80, .03), B).add(V(...P.tip[q.k < 0 ? 0 : 1])), c = b.clone().add(V(q.k * .005, .16, 0)); q.s.L = .34; q.s.update(x => new THREE.QuadraticBezierCurve3(b, c, top).getPoint(x)); q.e.position.copy(top).add(V(q.k * .015, .05, .015)); const shut = P.open * (1 - bl) < .18; q.w.visible = !shut; q.l.visible = shut; }
    const open = P.open * (1 - bl) * (P.lid ?? 1), m = T > .02 ? T : P.m;
    ed.draw([open.toFixed(2), P.look.map(x => x.toFixed(2)), P.smile].join(), q => { if (open < .18) eye(q, 0, 0, .075, .075, { open: 0, smile: P.smile, ink: '#4a2c30' }); else { q.save(); E(q, 0, 0, .1275, .1275); q.clip(); const l = P.look, ix = l[0] * .040, iy = l[1] * .040; q.fillStyle = '#2b1b3d'; E(q, ix, iy, .070, .074); q.fill(); q.fillStyle = '#5a3a8c'; E(q, ix, iy - .030, .052, .034); q.fill(); q.fillStyle = '#2b1b3d'; E(q, ix, iy + .004, .036, .038); q.fill(); q.fillStyle = '#fffdf6'; E(q, ix - .022, iy + .030, .024, .023, .4); q.fill(); E(q, ix + .026, iy - .030, .010, .010); q.fill(); if (open < .97) { q.fillStyle = '#e9b981'; q.fillRect(-.13, -.11 + .22 * open, .26, .3); curve(q, .015, '#7a4a34', -.13, -.11 + .22 * open, 0, -.098 + .22 * open, .13, -.11 + .22 * open); } q.restore(); } });
    face.draw([m.toFixed(2), P.mouth, T > .02].join(), q => { cheek(q, -.150, -.020, .055, '240,96,88', .8); cheek(q, .150, -.020, .055, '240,96,88', .8); mouth(q, 0, -.03, .080, T > .02 ? 'talk' : P.mouth, P.mouth === 'smile' || T > .02 ? m : 0, { ink: '#6a3038', lw: .015, teeth: false }); });
  };
  g.parts = { rig, body: bod, shell, eyes: st.map(q => q.e), stalks: st.map(q => q.s), face }; g.userData.height = 1.3; g.pose('idle', 0); return g;
}

/* ================= SAMI and LINA ================= */
const SK = { base: '#f0b985', o: { shade: '#d9946c', deep: '#aa665a', light: '#ffdcaa', outline: '#7a4236', facet: .10, scale: .6 } };
const HC = [0, .37, 0]; // head centre above the neck joint
const HR = [.355, .365, .335];
const onSkull = (az, el, lift = 0) => { const a = az * PI / 180, e = el * PI / 180; return [HC[0] + (HR[0] + lift) * cos(e) * sin(a), HC[1] + .03 + (HR[1] + lift) * sin(e), HC[2] - .01 + (HR[2] + lift) * cos(e) * cos(a)]; };
/** a lock of hair lying on the skull: list of [az, el, lift] */
const lock = (pts, r1, r2) => S.curve(pts.map(p => onSkull(...p)), s => (r1 + (r2 - r1) * s * s) * (s < .15 ? .75 + s * 1.7 : 1), 7);
const uni = (k, fs) => S.sm(k, ...fs);

function hairSami() {
  const H = HC, cap = S.cut(.04, S.cut(.04, S.ell([0, H[1] + .05, -.03], [.392, .385, .37]), S.sm(.08, S.ell([0, H[1] - .16, .34], [.315, .325, .34]), S.box([0, H[1] - .42, .10], [.6, .22, .6], .1))), S.sm(.02, S.ell([-.37, H[1] - .06, .03], [.10, .12, .10]), S.ell([.37, H[1] - .06, .03], [.10, .12, .10])));
  const L = [
    lock([[30, 72, .03], [8, 52, .055], [-14, 32, .045], [-30, 24, .035]], .075, .012), lock([[42, 70, .03], [26, 46, .055], [8, 28, .045], [-6, 20, .040]], .075, .012),
    lock([[52, 66, .03], [44, 44, .05], [30, 26, .045], [22, 19, .035]], .07, .012), lock([[62, 60, .03], [62, 38, .045], [52, 20, .035], [47, 6, .025]], .065, .012),
    lock([[-10, 76, .03], [-34, 52, .05], [-50, 30, .04], [-56, 10, .025]], .075, .012),
    lock([[80, 50, .02], [80, 26, .035], [74, 8, .02]], .06, .012), lock([[-80, 50, .02], [-82, 26, .035], [-76, 6, .02]], .06, .012),
    lock([[150, 76, .02], [80, 82, .065], [40, 70, .125]], .075, .010), lock([[-140, 74, .02], [-60, 80, .06], [-34, 64, .115]], .07, .010), lock([[130, 62, .02], [100, 58, .055], [84, 42, .105]], .07, .010),
    lock([[180, 60, .02], [178, 20, .035], [172, -16, .03]], .08, .015), lock([[140, 50, .02], [136, 14, .035], [130, -18, .03]], .07, .012), lock([[-140, 50, .02], [-136, 14, .035], [-130, -18, .03]], .07, .012), lock([[105, 40, .02], [108, 10, .03], [106, -14, .02]], .05, .012), lock([[-105, 40, .02], [-108, 10, .03], [-106, -14, .02]], .05, .012),
  ];
  return sdf(uni(.022, [cap, ...L]), [-.56, -.02, -.52], [.56, 1.08, .52], .031);
}
function hairLina() {
  const H = HC, cap = S.cut(.04, S.cut(.04, S.ell([0, H[1] + .045, -.03], [.38, .37, .365]), S.sm(.08, S.ell([0, H[1] - .15, .34], [.305, .325, .34]), S.box([0, H[1] - .44, .12], [.6, .22, .6], .1))), S.sm(.02, S.ell([-.37, H[1] - .08, .03], [.09, .10, .09]), S.ell([.37, H[1] - .08, .03], [.09, .10, .09]))), L = [];
  for (const k of [-1, 1]) L.push(
    lock([[k * 3, 86, .02], [k * 26, 58, .05], [k * 50, 36, .055], [k * 74, 10, .045], [k * 98, -14, .03]], .080, .040), lock([[k * 4, 72, .02], [k * 22, 48, .042], [k * 42, 28, .034], [k * 60, 6, .02]], .055, .012),
    lock([[k * 4, 66, .015], [k * 10, 44, .045], [k * 21, 26, .035], [k * 27, 17, .025]], .05, .010), lock([[k * 150, 70, .02], [k * 125, 40, .035], [k * 112, 10, .03], [k * 104, -16, .03]], .08, .045), lock([[k * 175, 60, .01], [k * 165, 20, .025], [k * 135, -14, .025], [k * 112, -24, .03]], .08, .045));
  L.push(lock([[2, 60, .02], [-3, 42, .045], [-8, 27, .040], [-12, 21, .030]], .050, .010));
  return sdf(S.cut(.02, uni(.022, [cap, ...L]), S.curve([[-150, 60, .075], [180, 80, .080], [0, 80, .080], [0, 62, .085], [0, 50, .10]].map(p => onSkull(...p)), () => .020, 10)), [-.56, -.02, -.5], [.56, .92, .5], .031);
}
const plaitGeo = () => { const f = []; for (let i = 0; i < 6; i++) { const k = i % 2 ? 1 : -1, s = 1 - i * .075; f.push(S.rot(S.ell([k * .022 * s, -.03 - i * .056, 0], [.060 * s, .044 * s, .052 * s]), [k * .022 * s, -.03 - i * .056, 0], [0, 0, 1], k * -.55)); } f.push(S.ell([0, 0, 0], [.05, .05, .05])); return sdf(uni(.012, f), [-.12, -.42, -.09], [.12, .08, .09], .02); };
const tuftGeo = () => sdf(uni(.015, [S.cap([0, 0, 0], [-.018, -.095, .01], .030, .006), S.cap([0, 0, 0], [.022, -.085, 0], .030, .006), S.cap([0, 0, 0], [0, -.11, -.005], .03, .006)]), [-.08, -.15, -.06], [.08, .06, .06], .016);
const bowGeo = () => sdf(uni(.012, [S.ell([0, 0, .012], [.024, .026, .026]), ...[-1, 1].flatMap(k => [S.rot(S.ell([k * .058, .014, .01], [.046, .032, .018]), [0, 0, 0], [0, 0, 1], k * .22), S.cap([k * .008, -.01, .012], [k * .038, -.075, .016], .010, .017)])]), [-.13, -.12, -.05], [.13, .08, .07], .015);

const handGeos = (() => { let c; return () => c || (c = { // wrist at origin, fingers +y, palm +z, thumb +x
  open: sdf(uni(.022, [S.ell([0, .055, 0], [.055, .062, .034]), ...[-.042, -.015, .013, .040].map((x, i) => S.cap([x, .085, 0], [x * 1.75, .152 + [-.012, .006, .004, -.008][i], .004], .0205, .0185)), S.cap([.035, .035, .006], [.092, .078, .014], .022, .019)]), [-.13, -.03, -.06], [.14, .2, .07], .0165),
  rest: sdf(uni(.015, [S.ell([0, .055, 0], [.053, .062, .036]), ...[-.034, -.012, .011, .034].map((x, i) => S.cap([x, .085, .004], [x * .95, .128 + [-.008, .004, .004, -.004][i], .024], .0215, .019)), S.cap([.032, .035, .012], [.056, .088, .030], .021, .018)]), [-.12, -.03, -.06], [.12, .19, .09], .0165),
  point: sdf(uni(.02, [S.ell([0, .055, 0], [.053, .058, .038]), S.cap([.028, .08, 0], [.030, .178, 0], .0215, .019), ...[-.036, -.014, .008].map(x => S.cap([x, .088, .004], [x, .085, .040], .022, .021)), S.cap([.036, .035, .012], [.012, .070, .046], .021, .018)]), [-.12, -.03, -.06], [.12, .23, .1], .0165) }); })();
const shoeGeo = lina => sdf(S.and(.012, S.sm(.05, S.ell([0, .055, .095], [.084, .075, .095]), S.ell([0, .055, -.005], [.070, lina ? .072 : .085, .085])), S.above(.018)), [-.12, -.02, -.12], [.12, .18, .22], .022);
const soleGeo = () => sdf(S.and(.01, S.sm(.05, S.ell([0, .02, .095], [.092, .06, .104]), S.ell([0, .02, -.005], [.078, .06, .094])), S.and(.01, S.above(0), S.below(.03))), [-.13, -.03, -.14], [.13, .07, .24], .02);

function makeKid(c) {
  const g = new THREE.Group(); g.name = c.name; const rig = new THREE.Group(), torso = new THREE.Group(), head = new THREE.Group(); torso.name = 'torso'; head.name = 'head'; g.add(rig); rig.scale.setScalar(c.scale); rig.add(torso); torso.add(head); head.position.y = .52;
  const lina = c.name === 'lina', skin = (o = {}) => paint(SK.base, { ...SK.o, ...o });
  const face = new Face(.36, 768), fm = skin({ decal: face.t, decalM: face.matrix([0, HC[1], 0]), facet: .03, bias: .05, light: '#f7c693' });
  head.add(mesh(sdf(S.sm(.028, S.sm(.13, S.ell([0, HC[1] + .03, -.01], HR), S.ell([0, HC[1] - .135, .035], [.285, .215, .265])), S.ell([-.352, HC[1] - .055, -.01], [.048, .078, .046]), S.ell([.352, HC[1] - .055, -.01], [.048, .078, .046]), S.ell([0, HC[1] - .095, .318], [.036, .030, .036])), [-.45, -.05, -.42], [.45, .82, .42], .036), fm));
  const hm = paint(c.hair, { shade: '#4a2a35', deep: '#33203a', light: '#a2643c', facet: .20, scale: .62, outline: '#2f1a28', rim: .45, width: .85 }), hair = mesh(lina ? hairLina() : hairSami(), hm); hair.name = 'hair'; head.add(hair);
  const plaits = []; if (lina) { const pg = plaitGeo(), tg = tuftGeo(), bg = bowGeo(), rm = paint('#e2412f', { facet: .2 }); for (const k of [-1, 1]) { const p = new THREE.Group(); p.name = k < 0 ? 'plaitL' : 'plaitR'; p.position.set(k * .345, HC[1] - .185, .03); p.add(mesh(pg, hm), mesh(tg, hm, { at: [0, -.35, 0] }), mesh(bg, rm, { at: [0, -.345, .022] })); head.add(p); plaits.push(p); } }
  // neck, torso
  torso.add(mesh(tubeGeo([[0, .40, 0], [0, .50, 0], [0, .62, .0]], .075, { n: 8 }), skin(), { outline: false }));
  const top = paint(c.top, { ...c.topO }), dk = c.trim;
  const tor = S.sm(.16, S.ell([0, .07, 0], [.225, .17, .175]), S.ell([0, .32, 0], [.205, .205, .155])), sleeves = [], cuffs = [], arms = [];
  if (!lina) {
    torso.add(mesh(sdf(S.and(.03, S.off(tor, .015), S.above(-.06)), [-.3, -.1, -.25], [.3, .6, .25], .034), top));
    torso.add(mesh(sdf(S.and(.025, S.and(.025, S.off(tor, .026), S.above(-.082)), S.below(-.015)), [-.32, -.14, -.27], [.32, .05, .27], .025), paint(dk, { pattern: 'rib', facet: .15 })));
    torso.add(mesh(tubeGeo(Array.from({ length: 12 }, (_, i) => [cos(i / 12 * TAU) * .098, .492 + sin(i / 12 * TAU) * -.010, sin(i / 12 * TAU) * .092]), .034, { closed: true, n: 36, m: 10, flat: [0, 1, 0] }), paint(dk, { facet: .15 })));
    torso.add(mesh(sdf(S.and(.03, S.ell([0, -.03, 0], [.222, .135, .178]), S.below(.03)), [-.27, -.2, -.22], [.27, .08, .22], .034), c.shorts()));
  } else {
    torso.add(mesh(sdf(tor, [-.3, -.15, -.25], [.3, .6, .25], .034), top));
    torso.add(mesh(sdf(S.and(.014, S.cut(.012, S.off(tor, .036), S.cap([0, .37, .20], [0, .53, .09], .034, .004)), S.and(.014, (x, y, z) => .432 - .012 * cos(Math.atan2(x, z) * 4) - y, S.below(.545))), [-.26, .36, -.22], [.26, .58, .22], .016), paint('#fffaf0', { facet: .08, shade: '#e3cfd8', light: '#ffffff' })));
    const pin = c.dress, bib = S.cut(.02, S.cut(.02, S.off(tor, .020), S.ell([0, .50, .02], [.155, .070, .26])), S.sm(.02, S.ell([-.235, .36, 0], [.085, .13, .13]), S.ell([.235, .36, 0], [.085, .13, .13])));
    torso.add(mesh(sdf(S.and(.02, bib, S.above(.08)), [-.3, .02, -.25], [.3, .6, .25], .027), pin));
    const ripple = (x, z, t) => 1 + .055 * t * sin(Math.atan2(x, z) * 9 + 1), hem = -.235, y0 = .22;
    const sk1 = (x, y, z) => { const t = cl((y0 - y) / (y0 - hem)), r = (.198 + .125 * Math.pow(t, .85)) * ripple(x, z, t), d = Math.hypot(x, z / .86) - r; return max(d * .85, y - y0, hem - y + .03 * cl(1 - Math.hypot(x, z) / .3)); };
    const sk2 = S.and(.03, S.sm(.10, S.ell([0, .05, .0], [.25, .24, .21]), S.ell([-.11, -.045, .19], [.165, .125, .24]), S.ell([.11, -.045, .19], [.165, .125, .24])), S.above(-.13));
    const A = mesh(sdf(sk1, [-.42, -.27, -.36], [.42, .26, .36], .026), pin), B = mesh(sdf(S.off(sk2, 0), [-.35, -.18, -.3], [.35, .34, .5], .034), pin); A.name = 'skirt'; B.name = 'skirtSit'; torso.add(A, B); g.skirts = [A, B];
    torso.add(mesh(tubeGeo(Array.from({ length: 14 }, (_, i) => [cos(i / 14 * TAU) * .222, .165, sin(i / 14 * TAU) * .180]), t => .021, { closed: true, n: 40, m: 8, flat: [0, 1, 0] }), paint('#c22f2c', { facet: .15 })));
    for (const k of [-1, 1]) torso.add(mesh(new THREE.SphereGeometry(.022, 14, 10), paint('#fff0c8', { facet: .05 }), { at: [k * .082, .325, .166], scale: [1, 1, .5] }));
    const pk = mesh(sdf(S.box([0, 0, 0], [.062, .052, .014], .014), [-.09, -.08, -.04], [.09, .08, .04], .014), paint('#cf3530', { facet: .12 }), { at: [.125, .035, .222], rot: [-.16, .50, -.02] }); A.add(pk);
  }
  const gm = handGeos(), hskin = skin();
  for (const k of [-1, 1]) {
    const sl = new Sweep(lina ? round(s => .072 + .022 * sin(cl(s / .5) * PI) * (s < .5 ? 1 : 0) - .018 * s + .012 * sin(cl((s - .5) / .5) * PI), .12, .03) : round(s => .078 - .008 * s, .16, .03), null, { len: .5, n: 22, m: 14, seed: k * .5 }); sl.L = .5; torso.add(Object.assign(mesh(sl.geo, paint(c.top, { ...c.topO, pattern: lina ? undefined : 'wool', rest: true })), { name: k < 0 ? 'armL' : 'armR' }));
    const cu = new Sweep(round(s => (lina ? .056 : .073) + (lina ? .006 : .004) * sin(s * PI), .35, .35), null, { len: .1, n: 10, m: 14 }); cu.L = 1; torso.add(mesh(cu.geo, paint(lina ? '#fff3d8' : dk, { rest: true, facet: .12, pattern: lina ? undefined : 'rib' })));
    const h = new THREE.Group(); h.name = k < 0 ? 'handL' : 'handR'; h.userData = {}; for (const n in gm) { const m = mesh(gm[n], hskin); h.add(m); h.userData[n] = m; } torso.add(h); arms.push({ sl, cu, h, k });
  }
  const legs = [-1, 1].map(k => {
    const l = new Sweep(s => .070 - .010 * s, null, { len: .5, n: 16, m: 14 }), so = new Sweep(round(s => .068 + .003 * sin(s * 9), .10, .02), null, { len: .25, n: 14, m: 14 }), cf = new Sweep(round(s => .078, .4, .4), null, { len: .06, n: 8, m: 14 }); l.L = .5; so.L = cf.L = 1; const nm = k < 0 ? 'L' : 'R';
    rig.add(Object.assign(mesh(l.geo, skin({ rest: true })), { name: 'leg' + nm }), mesh(so.geo, paint(c.sock, { rest: true, facet: .12, pattern: 'rib', pcol: c.sockD, pscale: .5 })), mesh(cf.geo, paint(c.sock, { rest: true, facet: .1 })));
    let sh; if (!lina) { sh = new Sweep(round(s => .114 + .014 * s, .2, .035), round(s => .118 + .010 * s, .2, .035), { len: .3, n: 16, m: 18 }); sh.L = .3; rig.add(mesh(sh.geo, c.shorts(true))); }
    const f = new THREE.Group(); f.name = 'shoe' + nm; f.add(mesh(shoeGeo(lina), paint(c.shoe, { facet: .2, light: c.shoeL })), mesh(soleGeo(), paint(c.sole, { facet: .1 })));
    if (lina) f.add(mesh(tubeGeo([[-.074, .075, .045], [-.045, .122, .05], [0, .137, .05], [.045, .122, .05], [.074, .075, .045]], .012, { n: 14, m: 8 }), paint(c.shoe, { facet: .1 })), mesh(new THREE.SphereGeometry(.014, 10, 8), paint('#f2c14a'), { at: [k * .066, .098, .052], outline: false }));
    else for (const z of [.055, .085, .112]) f.add(mesh(tubeGeo([[-.040, .124 - (z - .05) * .12, z], [0, .138 - (z - .05) * .14, z + .004], [.040, .124 - (z - .05) * .12, z]], .0075, { n: 8, m: 6 }), paint('#f6e3bd', { facet: .05 }), { outline: false }));
    rig.add(f); return { l, so, cf, sh, f, k };
  });
  const lowSit = lina ? .135 : .150;
  const poses = {
    // hands are in torso space (origin at the hip), feet in rig space: [x, y, z, pitch, turn]
    base: t => ({ y: 0, hip: [0, .60 + sin(t * 2) * .004, 0], r: [0, 0, sin(t * 1.0) * .015], hd: [.02, 0, sin(t * 1.0 + .5) * .03], a: [[-.335, .015, .05], [.335, .015, .05]], pole: [[-.4, 0, -1], [.4, 0, -1]], palm: [[1, 0, -.25], [-1, 0, -.25]], hk: ['rest', 'rest'], f: [[-.115, 0, .0, 0, -.18], [.115, 0, .0, 0, .18]], kn: [[-.15, .1, 1], [.15, .1, 1]], open: 1, smile: false, mouth: 'smile', m: 0, look: [0, 0], brow: 0, sit: 0, sw: sin(t * 1.4) * .04, breathe: sin(t * 2) * .01 }),
    idle: t => ({ look: [sin(t * .7) * .3, 0] }),
    wave: t => ({ hip: [-.018, .60 + sin(t * 2) * .004, 0], f: [[-.115, 0, .0, 0, -.18], [.135, 0, .03, 0, .42]], a: [[-.335, .015, .05], [(lina ? .53 : .46) + sin(t * 8) * .055, lina ? .66 : .70, .13]], pole: [[-.4, 0, -1], [1, -.75, -.1]], palm: [[1, 0, -.25], [-.1, 0, 1]], hk: ['rest', 'open'], r: [0, 0, .04], hd: [0, 0, .09 + sin(t * 4) * .02], m: .55, brow: .012, sw: sin(t * 8) * .05 }),
    point: t => ({ a: [[-.27, .10, .13], [.60, .44 + sin(t * 3) * .01, .20]], pole: [[-1, .1, -.5], [.2, -1, -.3]], palm: [[1, -.2, -.6], [0, -1, .3]], hk: ['rest', 'point'], r: [0, .14, -.03], hd: [0, .22, -.04], look: [.75, .1], brow: .014, m: .3 }),
    jump: t => { const [h, s] = hop(t), k = h; return { y: h * .34, hip: [0, .60 + min(s, 0) * .16, 0], a: [[-.40 - .13 * k, .16 + .50 * k, .12], [.40 + .13 * k, .16 + .50 * k, .12]], pole: [[-1, -.6, -.2], [1, -.6, -.2]], palm: [[.3, 0, 1], [-.3, 0, 1]], hk: ['open', 'open'], f: [[-.14, k * .10, -.10 * k, k * .55, -.18], [.14, k * .17, -.02 * k, k * .35, .18]], m: .85, brow: .02, sw: .22 * k, hd: [-.05, 0, 0] }; },
    stretch: t => { const k = .5 + .5 * sin(t * 1.5 - 1); return { hip: [0, .605 + .008 * k, 0], r: [-.04 * k, 0, .03 * sin(t * .8)], a: [[-.555 + .02 * k, .60 + .05 * k, .04], [.555 - .02 * k, .60 + .05 * k, .04]], pole: [[-1, -.4, 0], [1, -.4, 0]], palm: [[0, .3, 1], [0, .3, 1]], hk: ['open', 'open'], hd: [-.10 * k, 0, 0], m: .7, brow: .028 }; },
    sit: t => ({ sit: 1, hip: [0, lowSit, -.10], r: [-.05, 0, sin(t) * .012], a: [[-.225, .055, .30], [.225, .055, .30]], pole: [[-1, -.1, -.2], [1, -.1, -.2]], palm: [[.2, -1, 0], [-.2, -1, 0]], f: [[-.165, .085, .46, -1.15, -.25], [.165, .085, .46, -1.15, .25]], kn: [[-.2, 1, 0], [.2, 1, 0]], look: [sin(t * .6) * .3, .05] }),
    sleep: t => ({ sit: 1, hip: [0, lowSit, -.10], r: [.10 + sin(t * 1.4) * .012, 0, .05], hd: [.10 + sin(t * 1.4) * .02, 0, .22], a: [[-.10, .10, .335], [.10, .10, .335]], pole: [[-1, -.1, -.1], [1, -.1, -.1]], palm: [[.3, -1, .1], [-.3, -1, .1]], f: [[-.165, .085, .46, -1.15, -.25], [.165, .085, .46, -1.15, .25]], kn: [[-.2, 1, 0], [.2, 1, 0]], open: 0, mouth: 'sleep', brow: -.012 }),
    happy: t => { const k = abs(sin(t * 5)); return { y: k * .035, r: [0, 0, sin(t * 5) * .035], a: [[-.050 - .10 * k, .25, .27], [.050 + .10 * k, .25, .27]], fd: [[.1, 1, .35], [-.1, 1, .35]], pole: [[-1, -.7, 0], [1, -.7, 0]], palm: [[1, 0, .1], [-1, 0, .1]], hk: ['open', 'open'], m: .95, brow: .032, sw: sin(t * 5) * .10, hd: [-.03, 0, sin(t * 5) * .06] }; },
  };
  poses.sad = t => ({ look: [0, -.6], mouth: 'sad', hd: [.12, 0, .03], brow: -.005, bsad: 1 });
  const bone = (a, w, L, pole) => { const d = w.clone().sub(a), l = d.length(); if (l > L * .995) { w = a.clone().addScaledVector(d, L * .995 / l); d.copy(w).sub(a); } const D = d.clone().normalize(), p = V(...pole); p.addScaledVector(D, -p.dot(D)).normalize(); const e = a.clone().add(w).multiplyScalar(.5).addScaledVector(p, Math.sqrt(max(L * L - d.lengthSq(), 0)) / 2 * .82); const c = e.clone().multiplyScalar(2).sub(a.clone().add(w).multiplyScalar(.5)); // rounded elbow: polyline a-e-w softened
    return { w, at: s => { const q1 = s < .5 ? a.clone().lerp(e, s * 2) : e.clone().lerp(w, s * 2 - 1), k = 1 - s, q2 = a.clone().multiplyScalar(k * k).addScaledVector(c, 2 * k * s).addScaledVector(w, s * s); return q1.lerp(q2, .72); } }; };
  g.pose = (name, t = 0, o = {}) => {
    const P = blend(poses, name, t + c.phase, o), T = talkAmt(o.talk, t), bl = o.blink ?? autoBlink(t, c.phase * 3 + .5), sit = P.sit > .5;
    rig.position.y = P.y * c.scale; torso.position.set(...P.hip); torso.rotation.set(...P.r); torso.scale.set(1 + P.breathe * .5, 1, 1 + P.breathe); head.rotation.set(...P.hd); if (g.skirts) { g.skirts[0].visible = !sit; g.skirts[1].visible = sit; }
    for (const q of arms) { const i = q.k < 0 ? 0 : 1, sh = V(q.k * (lina ? .140 : .150), .375, 0), { w, at } = bone(sh, V(...P.a[i]), .47, P.pole[i]); q.sl.update(s => at(s * .97)); q.cu.update(s => at(.90 + s * .11));
      const Y = P.fd ? V(...P.fd[i]).normalize() : at(1).sub(at(.86)).normalize(), Z = V(...P.palm[i]); Z.addScaledVector(Y, -Z.dot(Y)).normalize(); const X = V().crossVectors(Y, Z); q.h.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(X, Y, Z)); q.h.scale.set(-q.k * 1.12, 1.12, 1.12); q.h.position.copy(w).addScaledVector(Y, -.012); for (const n in gm) q.h.userData[n].visible = n === P.hk[i]; }
    torso.updateMatrix(); const M = torso.matrix;
    for (const q of legs) { const i = q.k < 0 ? 0 : 1, F = P.f[i], hp = V(q.k * .105, -.02, 0).applyMatrix4(M), rot = new THREE.Euler(F[3], F[4], 0, 'YXZ'); q.f.position.set(F[0], F[1], F[2]); q.f.rotation.copy(rot); const an = V(0, .085, -.005).applyEuler(rot).add(q.f.position), { w, at } = bone(hp, an, .515, P.kn[i]); q.f.position.add(w.clone().sub(an)); q.l.update(at); q.so.update(s => at(.60 + s * .40), V(1, 0, 0)); q.cf.update(s => at(.585 + s * .075), V(1, 0, 0)); if (q.sh) q.sh.update(s => at(s * (sit ? .60 : .50)), V(0, sit ? 1 : 0, sit ? 0 : 1)); }
    plaits.forEach((p, i) => { const k = i ? 1 : -1; p.rotation.set(-P.hd[0] - P.r[0] - .10, 0, -P.hd[2] - P.r[2] + k * .10 + P.sw + k * abs(P.sw) * .6); });
    const open = P.open * (1 - bl), m = T > .02 ? T : P.m, sm = P.smile;
    face.draw([open, ...P.look, m, P.brow].map(v => v.toFixed(2)).join() + P.mouth + sm + P.bsad + (T > .02), q => {
      for (const k of [-1, 1]) {
        cheek(q, k * .226, -.158, .056, '236,92,78', .62);
        eye(q, k * .138, -.028, .080, .102, { open, look: P.look, iris: lina ? '#8a4a22' : '#7a4426', ink: '#2c1822', smile: sm, side: k, lash: lina ? 1 : 0, ir: .85, rimLine: 'rgba(110,56,44,.75)' });
        const by = .106 + P.brow * 1.25, bs = P.bsad ? 1 : 0; curve(q, lina ? .021 : .028, '#3f2222', k * .082, by + bs * .028, k * .134, by + .034, k * .200, by - .006 - bs * .018);
      }
      curve(q, .012, 'rgba(166,82,62,.85)', -.026, -.136, 0, -.152, .026, -.136);
      mouth(q, 0, -.212, lina ? .092 : .100, T > .02 ? 'talk' : P.mouth, P.mouth === 'smile' || T > .02 ? m : 0, { ink: '#6a2230', lw: .018 });
      if (!lina) for (const [x, y] of [[-.185, -.075], [-.215, -.088], [-.158, -.092], [.185, -.075], [.215, -.088], [.158, -.092]]) { q.fillStyle = 'rgba(176,96,62,.5)'; E(q, x, y, .006, .0055); q.fill(); }
    });
  };
  g.parts = { rig, torso, head, hair, arms: arms.map(a => a.h), legs: legs.map(l => l.f), plaits, face }; g.userData.height = 2 * c.scale; g.pose('idle', 0); return g;
}
export const makeSami = () => makeKid({ name: 'sami', scale: 1, phase: 0, hair: '#6b4030', top: '#f0ad2c', topO: { shade: '#d1822c', deep: '#96543a', light: '#ffd766', pattern: 'knit', pcol: '#d98f22', facet: .20, width: 1.05 }, trim: '#dd9322', shorts: leg => paint('#34487f', { shade: '#27336a', deep: '#1d2150', light: '#5a78b4', pattern: leg ? 'cord' : undefined, rest: leg, pcol: '#2a3a70', facet: .15, pscale: .9 }), sock: '#fbf0d6', sockD: '#e2cfae', shoe: '#8a4f30', shoeL: '#c07c48', sole: '#e9cf9e' });
export const makeLina = () => makeKid({ name: 'lina', scale: .90, phase: 1.3, hair: '#643a2e', top: '#fff0d2', topO: { facet: .12, shade: '#e3c6bd', deep: '#b793ac' }, trim: '#fff0d2', dress: paint('#ea4a34', { shade: '#c0303a', deep: '#84234a', light: '#ff8358', facet: .20, scale: .7 }), sock: '#fffaf0', sockD: '#e6d8dc', shoe: '#7a3b34', shoeL: '#b0604a', sole: '#e9cf9e' });
export const CAST = { pousko: makePousko, coco: makeCoco, sami: makeSami, lina: makeLina };
