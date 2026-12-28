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
  const { THREE, makeRenderer, addKeyLight, LIGHT, paint } = await import('./painted.js?v=9'), { CAST } = await import('./cast.js?v=9'), { makeGarden, makeProp } = await import('./world.js?v=9');
  const small = innerWidth < 760, tallStart = innerWidth < innerHeight, stage = $('#stage'), canvas = $('#garden'), words = [...document.querySelectorAll('.words span')];
  const R = makeRenderer(16, 16, { canvas, shadow: small ? 1024 : 2048 }), scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(26, 1, .1, 200);
  const garden = makeGarden({ time: 'day', place: 'lake', wind: .5, shadows: small ? 1024 : 2048 }); scene.add(garden); await rest();
  const who = ['pousko', 'coco', 'sami', 'lina'], C = {}; for (const n of who) { C[n] = CAST[n](); await rest(); }
  // the story: a cloud comes, it rains, carrots grow in the soil, the sun and a rainbow come back, Pousko pulls one up
  const bed = makeProp('carrots'); scene.add(bed); await rest(); const prize = makeProp('carrot'), ball = makeProp('ball'), rainbow = makeProp('rainbow'), cloud = makeProp('cloud.rain'); scene.add(prize, ball, rainbow, cloud); cloud.children.slice(1).forEach(m => m.visible = false); cloud.scale.setScalar(1.75);
  rainbow.traverse(m => { if (m.name === 'outline') m.visible = false; else if (m.material) { m.material.transparent = true; m.material.depthWrite = false; } }); const bowAt = k => rainbow.traverse(m => { if (m.material?.uniforms?.uOpacity) m.material.uniforms.uOpacity.value = Math.min(.995, k); });
  const N = small ? 70 : 120, drop = Array.from({ length: N }, () => [(Math.random() - .5) * 3.0, Math.random(), Math.random() * 1.5 - .5, .8 + Math.random() * .5]), rain = new THREE.InstancedMesh(new THREE.CylinderGeometry(.008, .015, .26, 5), paint('#cfeaff', { facet: 0, glow: .75, shadow: false, light: '#ffffff' }), N), mat = new THREE.Matrix4(); rain.frustumCulled = false; scene.add(rain);
  const sun = new THREE.Color('#ffffff'), shade = new THREE.Color('#c9d9ee');
  const PR = makeRenderer(16, 16, { transparent: true, shadow: 0 }), ps = new THREE.Scene(), pc = new THREE.PerspectiveCamera(18, 1, .1, 60);

  let W = 0, H = 0, q = Math.min(devicePixelRatio || 1, small ? 1.5 : 1.6), tall = false;
  let fit = true; const size = () => { fit = false; const w = canvas.clientWidth, h = canvas.clientHeight; if (!w || !h) return; W = w; H = h; R.setSize(Math.round(w * q), Math.round(h * q), false); cam.aspect = w / h; tall = cam.aspect < .95; cam.fov = tall ? 34 : 26; cam.updateProjectionMatrix(); };
  size(); new ResizeObserver(() => { fit = true; }).observe(canvas); // the new size is applied just before the next picture is drawn, so the canvas is never empty

  // pointer: everybody looks at it
  const ptr = { x: 0, y: 0, t: -99 }, eye = { x: 0, y: 0 }, jumpAt = {}; let clock = 0, paused = false;
  addEventListener('pointermove', e => { ptr.x = e.clientX; ptr.y = e.clientY; ptr.t = clock; }, { passive: true });
  const ray = new THREE.Raycaster(), v2 = new THREE.Vector2(), box = new THREE.Box3(), hit = new THREE.Vector3();
  canvas.addEventListener('click', e => { const b = canvas.getBoundingClientRect(); v2.set((e.clientX - b.left) / b.width * 2 - 1, 1 - (e.clientY - b.top) / b.height * 2); ray.setFromCamera(v2, cam); let best, d = 1e9; for (const n of who) { if (C[n].parent !== scene) scene.add(C[n]); place(n); C[n].updateMatrixWorld(true); if (ray.ray.intersectBox(box.setFromObject(C[n]), hit)) { const k = hit.distanceTo(cam.position); if (k < d) { d = k; best = n; } } } if (best) jumpAt[best] = clock; });
  const btn = $('#calm'), label = () => { const n = btn.firstChild, l = root.lang, t = paused ? { en: 'Start the movement', fr: 'Relancer le mouvement', ar: 'تشغيل الحركة' } : { en: 'Pause the movement', fr: 'Arrêter le mouvement', ar: 'إيقاف الحركة' }; n.data = t[l] || t.en; };
  btn.onclick = () => { paused = !paused; btn.setAttribute('aria-pressed', paused); label(); }; new MutationObserver(label).observe(root, { attributes: true, attributeFilter: ['lang'] });

  const spot = () => tall ? { sami: [-1.02, -.45, .16], lina: [1.02, -.45, -.14], pousko: [-.62, .75, .10], coco: [.80, .75, 0] } : { sami: [-3.05, .1, .22], pousko: [-1.72, .35, .12], coco: [2.02, .30, 0], lina: [3.35, 0, -.18] };
  const garden5 = () => tall ? [0, 2.15, .60] : [0, .95, .78]; // the carrot bed: x, z, size
  const place = n => { const s = spot()[n]; C[n].position.set(s[0], 0, s[1]); C[n].rotation.set(0, s[2], 0); C[n].scale.x = Math.abs(C[n].scale.x); };
  // camera: x, height, look height, distance. hello, close on the soil, wide for the ball, close for the surprise
  const beat = [0, .13, .24, .44, .56, .74, .84, 1], stops = () => tall ? [[0, 1.9, 2.15, 13.4], [0, 1.8, 2.0, 12.6], [0, 1.15, 1.35, 9.2], [0, 1.15, 1.35, 9.2], [0, 1.9, 2.5, 13.8], [0, 1.9, 2.4, 13.4], [0, 1.6, 2.0, 11.2], [0, 1.6, 2.15, 11.4]] : [[0, 1.9, 1.95, 11.4], [0, 1.75, 1.9, 10.8], [.05, 1.2, 1.30, 7.6], [.05, 1.2, 1.28, 7.4], [0, 1.9, 2.25, 11.9], [0, 1.9, 2.2, 11.7], [0, 1.5, 1.9, 9.0], [0, 1.6, 2.55, 10.6]];
  let state = {}, slow = 16, tries = 0, frames = 0, last = 0, sound = null;

  const act = (n, pose, t, o = {}) => { // soft change between poses, jump when tapped
    const s = state[n] ||= { pose, from: pose, at: -9 }; const j = clock - (jumpAt[n] ?? -9); if (j < 1.1) { C[n].pose('jump', j, { ...o, from: undefined }); s.pose = 'jump'; s.at = clock; s.from = 'jump'; return; }
    if (s.pose !== pose) { s.from = s.pose; s.pose = pose; s.at = clock; } const k = clamp((clock - s.at) / .4); C[n].pose(pose, t, k < 1 && s.from !== pose ? { ...o, from: s.from, mix: ease(k) } : o); };

  let P0 = 0, ps1 = 0; const target = () => { const b = stage.getBoundingClientRect(); P0 = clamp(-b.top / Math.max(1, b.height - innerHeight)); return !(b.bottom < 0 || b.top > innerHeight); };
  const seg = (a, b) => ease((ps1 - a) / (b - a));
  function hero(all) {
    if (!target() && !all) return; const p = ps1, S = stops(); let i = 0; while (i < beat.length - 2 && p > beat[i + 1]) i++; const k = ease((p - beat[i]) / (beat[i + 1] - beat[i])), c = S[i].map((a, j) => mix(a, S[i + 1][j], k));
    cam.position.set(c[0] + eye.x * .28, c[1] + eye.y * -.12, c[3]); cam.lookAt(c[0], c[2], 0);
    const word = p < .13 ? -1 : p < .50 ? 0 : p < .76 ? 1 : 2; words.forEach((w, j) => w.classList.toggle('on', j === word));
    for (const n of who) { if (C[n].parent !== scene) scene.add(C[n]); place(n); C[n].position.y = 0; }
    const t = clock, look = [eye.x, -eye.y], sp = spot(), B = garden5();
    // 1. the cloud comes in and it rains on the soil
    const come = seg(.09, .19), go = seg(.45, .56), wet = seg(.17, .22) * (1 - seg(.42, .48)); cloud.visible = all || (come > 0 && go < 1); cloud.position.set(mix(tall ? 4.2 : 7.5, 0, come) - go * (tall ? 4.6 : 8) + B[0] + Math.sin(t * .5) * .08, mix(tall ? 4.4 : 3.6, tall ? 3.25 : 2.18, seg(.12, .23)) + go * 1.6, B[1] - .35); cloud.scale.setScalar(mix(1.75, tall ? 1.15 : 1.25, seg(.12, .23))); LIGHT.uTint.value.copy(sun).lerp(shade, come * (1 - go));
    rain.visible = all || wet > .02; if (rain.visible) { rain.count = Math.max(1, Math.round(N * wet)); const top = cloud.position.y - .15; for (let j = 0; j < rain.count; j++) { const d = drop[j], f = (d[1] + t * 1.05 * d[3]) % 1; mat.makeTranslation(cloud.position.x + d[0] * (tall ? .62 : .8), mix(top, .05, f), B[1] + d[2] * .8); rain.setMatrixAt(j, mat); } rain.instanceMatrix.needsUpdate = true; }
    // 2. five carrots grow, one after the other: leaves above, roots below
    bed.position.set(B[0], 0, B[1]); bed.scale.setScalar(B[2]); const pull = clamp((p - .83) / .075), out = clamp((p - .905) / .05); bed.userData.hide(2, p > .905); bed.userData.grow(clamp((p - .20) / .24), t);
    // 3. the sun is back, and only then the rainbow
    const bow = seg(.50, .60); rainbow.visible = all || bow > .01; bowAt(bow * .80); rainbow.position.set(tall ? .5 : 2.6, -.3, -10); rainbow.scale.setScalar((tall ? 2.6 : 3.5) * mix(.94, 1, bow));
    // 4. a ball game under the rainbow
    ball.visible = all || word === 1; let bx = 0; if (ball.visible) { const T = 1.5, u = t % (2 * T) / T, f = u < 1 ? u : 2 - u, a = sp.sami[0] + .42, z = sp.lina[0] - .42; bx = mix(a, z, f); ball.position.set(bx, .95 + (tall ? 1.55 : 1.75) * 4 * f * (1 - f), sp.sami[1] + .30); ball.rotation.z = -bx * 2.4; }
    // 5. what was under the ground? Pousko hops over, pulls, and holds it up
    const h = clamp((p - .755) / .065), m = C.pousko; if (h > 0) { m.position.set(mix(sp.pousko[0], B[0] - .02, ease(h)), .62 * 4 * h * (1 - h) + (.90 * B[2]) * ease(h), mix(sp.pousko[1], B[1] - .14, ease(h))); m.rotation.y = mix(sp.pousko[2], 0, h); }
    const tug = pull > 0 && out <= 0 ? Math.sin(t * 13) * .05 * pull : 0; m.rotation.z = tug; m.scale.y = 1 - .14 * pull * (1 - out) + .10 * Math.sin(Math.PI * out); m.scale.x = C.pousko.scale.z = 1 + .07 * pull * (1 - out);
    prize.visible = all || p > .905; if (prize.visible) { const s0 = B[2], x0 = B[0], y0 = .93 * s0, z0 = B[1] + .115 * s0, u = ease(out); prize.position.set(mix(x0, m.position.x, u), mix(y0, .90 * B[2] + 2.02, u) + .35 * Math.sin(Math.PI * u) + (out >= 1 ? Math.sin(t * 5) * .03 : 0), mix(z0, m.position.z + .20, u)); prize.scale.setScalar(mix(s0, 1.18, u)); prize.rotation.z = Math.sin(t * 2.4) * .10 * out; }
    const low = [-.05, -.75], bedL = n => [clamp((B[0] - sp[n][0]) * .6, -.9, .9), -.45], sky = [0, .9], at = n => word === 0 ? (wet > .3 && t % 5 < 1.6 ? sky : bedL(n)) : word === 1 ? [clamp((bx - sp[n][0]) * .5, -1, 1), .5] : word === 2 ? [clamp((m.position.x - sp[n][0]) * .5, -.9, .9), out > 0 ? .5 : -.2] : look, won = out > .3;
    act('sami', word === -1 ? 'wave' : word === 0 ? (wet > .3 ? 'happy' : 'idle') : word === 1 ? 'jump' : won ? 'jump' : 'idle', t, { look: at('sami') });
    act('lina', word === -1 ? 'wave' : word === 0 ? (wet > .3 ? 'happy' : 'idle') : word === 1 ? 'jump' : won ? 'jump' : 'idle', t + .55, { look: at('lina') });
    act('pousko', word === -1 ? 'wave' : word === 0 ? (wet > .3 ? 'stretch' : 'idle') : word === 1 ? 'wave' : out > 0 ? 'stretch' : 'idle', t + .3, { look: word === 2 && out <= 0 ? low : word === 0 ? sky : at('pousko') });
    act('coco', word === 0 ? 'idle' : word === -1 ? 'wave' : won || word === 1 ? 'happy' : 'idle', t, { look: at('coco') });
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
    if (fit) size(); const near = clock - ptr.t < 4, tx = near ? clamp(ptr.x / innerWidth * 2 - 1, -1, 1) : Math.sin(clock * .5) * .35, ty = near ? clamp(ptr.y / innerHeight * 2 - 1, -1, 1) : 0; eye.x += (tx - eye.x) * .08; eye.y += (ty - eye.y) * .08;
    if (paused && frames > 5 && lastScroll === scrollY) return; lastScroll = scrollY;
    const back = target() ? P0 - ps1 : 0; ps1 += Math.abs(back) < .0004 ? back : back * (1 - Math.exp(-dt * 7)); if (Math.abs(back) > .5) ps1 = P0; // the camera glides after the scroll instead of jumping with it
    const on = hero(); if (!on) LIGHT.uTint.value.copy(sun); portraits(); frames++; if (sound) sound.level(on ? seg(.17, .22) * (1 - seg(.42, .48)) : 0, on);
    if (on && frames > 40 && raw < 400) { slow = slow * .96 + raw * .04; if (slow > 34 && q > .75 && ++tries < 4) { q = Math.max(.75, q * .82); slow = 16; fit = true; } }
  }
  // draw everything once before the page shows it: no shader or model is met for the first time while scrolling
  let lastScroll = -1; target(); hero(true); await rest(); for (const n of who) { const m = C[n]; ps.add(m); m.position.set(0, 0, 0); m.pose('happy', 0); PR.setSize(P[0].c.width, P[0].c.height, false); PR.render(ps, pc); await rest(); }
  LIGHT.uTint.value.copy(sun); ps1 = P0; state = {}; hero(); root.classList.add('ready');
  // sound is off until somebody asks for it
  const sb = $('#sound'); if (sb) { const say = () => { const on = sb.getAttribute('aria-pressed') === 'true', l = root.lang, w = on ? { en: 'Sound off', fr: 'Couper le son', ar: 'إيقاف الصوت' } : { en: 'Sound on', fr: 'Mettre le son', ar: 'تشغيل الصوت' }; sb.textContent = w[l] || w.en; }; say(); sb.hidden = false; new MutationObserver(say).observe(root, { attributes: true, attributeFilter: ['lang'] });
    sb.onclick = () => { const on = sb.getAttribute('aria-pressed') !== 'true'; sb.setAttribute('aria-pressed', on); say(); sound ||= makeSound(); sound.on(on); }; document.addEventListener('visibilitychange', () => sound?.on(!document.hidden && sb.getAttribute('aria-pressed') === 'true')); }
  requestAnimationFrame(loop); window.pousko3d = { ok: true, info: () => ({ q, slow, frames, calls: R.info.render.calls, tris: R.info.render.triangles }) };
}

// wind, small waves and rain, made in the browser: filtered noise, very soft
function makeSound() {
  const A = new (window.AudioContext || window.webkitAudioContext)(), n = A.sampleRate * 4, b = A.createBuffer(2, n, A.sampleRate); for (let c = 0; c < 2; c++) { const d = b.getChannelData(c); for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1; const k = 4000; for (let i = 0; i < k; i++) d[i] = d[i] * (i / k) + d[n - k + i] * (1 - i / k); }
  const out = A.createGain(); out.gain.value = 0; out.connect(A.destination); const layer = (type, f, q, g, lfo, depth, rate = 1) => { const s = A.createBufferSource(); s.buffer = b; s.loop = true; s.playbackRate.value = rate; const F = A.createBiquadFilter(); F.type = type; F.frequency.value = f; F.Q.value = q; const G = A.createGain(); G.gain.value = g; s.connect(F).connect(G).connect(out); s.start(); if (lfo) { const o = A.createOscillator(), d = A.createGain(); o.frequency.value = lfo; d.gain.value = depth; o.connect(d).connect(G.gain); o.start(); } return G; };
  layer('bandpass', 380, .5, .10, .09, .05); layer('bandpass', 620, .8, .035, .21, .03, .7); const rain = layer('highpass', 2600, .3, 0), want = { v: -1 };
  return { on: v => { A.resume(); out.gain.setTargetAtTime(v ? .55 : 0, A.currentTime, .5); }, level: k => { if (Math.abs(k - want.v) > .02) { want.v = k; rain.gain.setTargetAtTime(k * .035, A.currentTime, .4); } } };
}
