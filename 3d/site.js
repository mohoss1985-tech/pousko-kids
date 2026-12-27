// Live garden for the Pousko Kids page. Our own characters, drawn in real time.
const root = document.documentElement, $ = s => document.querySelector(s);
const off = () => { root.classList.remove('live', 'ready'); document.querySelectorAll('.port').forEach(p => p.classList.remove('on')); };
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), ease = x => { x = clamp(x); return x * x * (3 - 2 * x); }, mix = (a, b, k) => a + (b - a) * k;
const rest = () => new Promise(r => setTimeout(r, 16));

if (root.classList.contains('live')) {
  const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { threshold: .12 });
  document.querySelectorAll('.th article,.prom article,.ages>div').forEach(e => { e.style.setProperty('--i', [...e.parentNode.children].indexOf(e) % 4); io.observe(e); });
  start().catch(e => { console.warn('3D off:', e); off(); });
}

async function start() {
  const { THREE, makeRenderer, addKeyLight } = await import('./painted.js'), { CAST } = await import('./cast.js'), { makeGarden, makeProp } = await import('./world.js?v=7');
  const small = innerWidth < 760, tallStart = innerWidth < innerHeight, stage = $('#stage'), canvas = $('#garden'), words = [...document.querySelectorAll('.words span')];
  const R = makeRenderer(16, 16, { canvas, shadow: small ? 1024 : 2048 }), scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(26, 1, .1, 200);
  const garden = makeGarden({ time: 'day', shadows: small ? 1024 : 2048 }); scene.add(garden); await rest();
  const who = ['pousko', 'coco', 'sami', 'lina'], C = {}; for (const n of who) { C[n] = CAST[n](); await rest(); }
  const pots = []; for (let i = 1; i <= 5; i++) { const p = makeProp('pot.g' + i); p.visible = false; p.scale.setScalar(tallStart ? .5 : .55); scene.add(p); pots.push(p); }
  await rest(); const ball = makeProp('ball'), rainbow = makeProp('rainbow'), apple = makeProp('apple'); scene.add(ball, rainbow, apple);
  rainbow.position.set(0, .2, -9); rainbow.scale.setScalar(3.1);
  const PR = makeRenderer(16, 16, { transparent: true, shadow: 0 }), ps = new THREE.Scene(), pc = new THREE.PerspectiveCamera(18, 1, .1, 60);

  let W = 0, H = 0, q = Math.min(devicePixelRatio || 1, small ? 1.5 : 1.6), tall = false;
  const size = () => { const w = canvas.clientWidth, h = canvas.clientHeight; if (!w || !h) return; W = w; H = h; R.setSize(Math.round(w * q), Math.round(h * q), false); cam.aspect = w / h; tall = cam.aspect < .95; cam.fov = tall ? 34 : 26; cam.updateProjectionMatrix(); };
  size(); new ResizeObserver(size).observe(canvas);

  // pointer: everybody looks at it
  const ptr = { x: 0, y: 0, t: -99 }, eye = { x: 0, y: 0 }, jumpAt = {}; let clock = 0, paused = false;
  addEventListener('pointermove', e => { ptr.x = e.clientX; ptr.y = e.clientY; ptr.t = clock; }, { passive: true });
  const ray = new THREE.Raycaster(), v2 = new THREE.Vector2(), box = new THREE.Box3(), hit = new THREE.Vector3();
  canvas.addEventListener('click', e => { const b = canvas.getBoundingClientRect(); v2.set((e.clientX - b.left) / b.width * 2 - 1, 1 - (e.clientY - b.top) / b.height * 2); ray.setFromCamera(v2, cam); let best, d = 1e9; for (const n of who) { if (C[n].parent !== scene) scene.add(C[n]); place(n); C[n].updateMatrixWorld(true); if (ray.ray.intersectBox(box.setFromObject(C[n]), hit)) { const k = hit.distanceTo(cam.position); if (k < d) { d = k; best = n; } } } if (best) jumpAt[best] = clock; });
  const btn = $('#calm'), label = () => { const n = btn.firstChild, l = root.lang, t = paused ? { en: 'Start the movement', fr: 'Relancer le mouvement', ar: 'تشغيل الحركة' } : { en: 'Pause the movement', fr: 'Arrêter le mouvement', ar: 'إيقاف الحركة' }; n.data = t[l] || t.en; };
  btn.onclick = () => { paused = !paused; btn.setAttribute('aria-pressed', paused); label(); }; new MutationObserver(label).observe(root, { attributes: true, attributeFilter: ['lang'] });

  const spot = () => tall ? { sami: [-.98, -.55, .16], lina: [.92, -.55, -.14], pousko: [-.62, .95, .12], coco: [.72, 1.0, 0] } : { sami: [-2.55, .1, .22], pousko: [-1.0, .55, .10], coco: [.85, .45, 0], lina: [2.55, .1, -.18] };
  const place = n => { const s = spot()[n]; C[n].position.set(s[0], 0, s[1]); C[n].rotation.set(0, s[2], 0); C[n].scale.x = Math.abs(C[n].scale.x); };
  // camera stops: x, y, look height, distance, for the wide view and the three words
  const stops = () => tall ? [[0, 1.9, 2.15, 13.2], [0, 1.6, 1.8, 10.2], [0, 1.9, 2.25, 13.0], [.25, 1.5, 2.2, 11.6]] : [[0, 1.9, 1.95, 11.4], [-.35, 1.5, 1.62, 8.6], [0, 1.8, 1.95, 11.2], [.2, 1.5, 1.85, 10.6]];
  const beat = [0, .30, .62, .92];
  let state = {}, slow = 0, frames = 0, last = 0;

  const act = (n, pose, t, o = {}) => { // soft change between poses, jump when tapped
    const s = state[n] ||= { pose, from: pose, at: -9 }; const j = clock - (jumpAt[n] ?? -9); if (j < 1.1) { C[n].pose('jump', j, { ...o, from: undefined }); s.pose = 'jump'; s.at = clock; s.from = 'jump'; return; }
    if (s.pose !== pose) { s.from = s.pose; s.pose = pose; s.at = clock; } const k = clamp((clock - s.at) / .4); C[n].pose(pose, t, k < 1 && s.from !== pose ? { ...o, from: s.from, mix: ease(k) } : o); };

  function hero() {
    const b = stage.getBoundingClientRect(), p = clamp(-b.top / Math.max(1, b.height - innerHeight)); if (b.bottom < 0 || b.top > innerHeight) return;
    const S = stops(); let i = 0; while (i < 2 && p > beat[i + 1]) i++; const k = ease((p - beat[i]) / (beat[i + 1] - beat[i])), c = S[i].map((a, j) => mix(a, S[i + 1][j], k));
    const cx = c[0] + eye.x * .28; cam.position.set(cx, c[1] + eye.y * -.12, c[3]); cam.lookAt(c[0], c[2], 0);
    const word = p < .14 ? -1 : p < .46 ? 0 : p < .77 ? 1 : 2; words.forEach((w, j) => w.classList.toggle('on', j === word));
    for (const n of who) { if (C[n].parent !== scene) scene.add(C[n]); place(n); }
    const t = clock, look = [eye.x, -eye.y], sp = spot();
    // grow: sprouts come up beside Pousko
    const g = Math.floor(clamp((p - .12) / .22) * 5.99); pots.forEach((m, j) => { m.visible = g === j + 1 && word < 1; m.position.set(sp.pousko[0] + (tall ? .75 : .45), 0, sp.pousko[1] + (tall ? 1.0 : 1.25)); });
    // play: a ball between Sami and Lina
    ball.visible = word === 1; let bx = 0; if (ball.visible) { const T = 1.5, u = t % (2 * T) / T, f = u < 1 ? u : 2 - u; bx = mix(sp.sami[0] + .45, sp.lina[0] - .45, f); ball.position.set(bx, .9 + (tall ? 1.7 : 1.25) * 4 * f * (1 - f), sp.sami[1] + .35); ball.rotation.z = -bx * 2.4; }
    // discover: rainbow and an apple for Coco
    const d = ease((p - .70) / .16); rainbow.visible = d > .01; rainbow.scale.setScalar(3.1 * (.55 + .45 * d)); rainbow.position.y = mix(-6, .1, d); apple.visible = word === 2; apple.position.set(sp.coco[0] - (tall ? .95 : 1.15), Math.abs(Math.sin(t * 2.2)) * .12, sp.coco[1] + .7); apple.scale.setScalar(1.15);
    const at = word === 1 ? [clamp(bx * .5, -1, 1), .5] : look;
    act('sami', word === -1 ? 'wave' : word === 1 ? 'jump' : word === 2 ? 'happy' : 'idle', t, { look: word === 0 ? [.8, -.2] : at });
    act('lina', word === -1 ? 'wave' : word === 1 ? 'jump' : word === 2 ? 'happy' : 'idle', t + .55, { look: word === 0 ? [-.8, -.2] : at });
    act('pousko', word === -1 ? 'wave' : word === 0 ? 'stretch' : word === 1 ? 'happy' : 'point', t + .3, { look: word === 2 ? [.7, .4] : at, talk: word === 2 ? .5 + .4 * Math.sin(t * 9) : 0 });
    act('coco', word === 2 || word === 1 ? 'happy' : 'idle', t, { look: at });
    garden.update(t); R.render(scene, cam); return true;
  }

  // one live portrait per friend
  const V = { pousko: [.78, 5.9], coco: [.64, 6.7], sami: [1.02, 7.7], lina: [.92, 7.0] }, P = who.map(n => { const port = $('#c-' + n + ' .port'), c = document.createElement('canvas'); c.width = c.height = small ? 560 : 860; c.setAttribute('aria-hidden', 'true'); port.append(c); c.onclick = () => { jumpAt[n] = clock; }; return { n, port, c, x: c.getContext('2d'), seen: -9 }; });
  function portraits() {
    for (const o of P) { const b = o.port.getBoundingClientRect(); if (b.bottom < 0 || b.top > innerHeight) { o.seen = -9; continue; } if (o.seen < 0) o.seen = clock;
      const m = C[o.n], s = V[o.n], cx = b.left + b.width / 2, cy = b.top + b.height / 2, near = clock - ptr.t < 6, lx = near ? clamp((ptr.x - cx) / 420, -1, 1) : Math.sin(clock * .7) * .4, ly = near ? clamp((cy - ptr.y) / 380, -1, 1) : 0, age = clock - o.seen;
      for (const n of who) if (n !== o.n && C[n].parent === ps) ps.remove(C[n]); ps.add(m); m.position.set(o.n === 'coco' ? -.1 : 0, 0, 0); m.rotation.set(0, lx * .38 + (b.top + b.height / 2 - innerHeight / 2) / innerHeight * -.5, 0);
      act(o.n, age % 9 < 3.4 ? (o.n === 'coco' ? 'happy' : 'wave') : age % 9 < 6.4 ? 'idle' : 'happy', clock, { look: [lx, ly] });
      pc.position.set(0, s[0] + .35, s[1] + .9); pc.lookAt(0, s[0] + .06, 0); if (PR.domElement.width !== o.c.width) PR.setSize(o.c.width, o.c.height, false); PR.render(ps, pc); o.x.clearRect(0, 0, o.c.width, o.c.height); o.x.drawImage(PR.domElement, 0, 0); o.port.classList.add('on'); }
  }
  addKeyLight(ps, { area: 2, size: 512 });

  function loop(now) {
    requestAnimationFrame(loop); const dt = Math.min(.05, (now - last) / 1000 || 0), raw = now - last; last = now; if (document.hidden) return; if (!paused) clock += dt;
    const near = clock - ptr.t < 4, tx = near ? clamp(ptr.x / innerWidth * 2 - 1, -1, 1) : Math.sin(clock * .5) * .35, ty = near ? clamp(ptr.y / innerHeight * 2 - 1, -1, 1) : 0; eye.x += (tx - eye.x) * .08; eye.y += (ty - eye.y) * .08;
    if (paused && frames > 5 && lastScroll === scrollY) return; lastScroll = scrollY;
    const on = hero(); portraits(); frames++;
    if (on && frames > 20 && raw < 1000) { slow = slow * .95 + raw * .05; if (slow > 36 && q > .7) { q = Math.max(.7, q * .8); slow = 20; size(); } }
  }
  let lastScroll = -1; hero(); root.classList.add('ready'); requestAnimationFrame(loop); window.pousko3d = { ok: true, info: () => ({ q, slow, frames, calls: R.info.render.calls, tris: R.info.render.triangles }) };
}
