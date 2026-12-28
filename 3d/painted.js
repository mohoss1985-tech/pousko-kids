// painted.js - gouache material + geometry helpers. All colours are plain sRGB hex, no tone mapping.
import * as THREE from './three.min.js';
export { THREE };
THREE.ColorManagement.enabled = false;
export const V = (x, y, z = 0) => new THREE.Vector3(x, y, z);
export const col = c => new THREE.Color(c);
export function rng(seed = 1) { let s = seed * 7919 + 13; return () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

/* ---------- brush texture: overlapping strokes; RGB = random tilt of the surface + pigment load ---------- */
let _brush;
export function brushTexture() {
  if (_brush) return _brush;
  const N = 512, c = document.createElement('canvas'); c.width = c.height = N; const g = c.getContext('2d'), r = rng(5);
  g.fillStyle = 'rgb(128,128,128)'; g.fillRect(0, 0, N, N); g.lineCap = 'round';
  for (let i = 0; i < 620; i++) {
    const x = r() * N, y = r() * N, a = -0.6 + (r() - .5) * 1.5, L = 40 + r() * 70, w = 18 + r() * 30;
    const q = () => Math.round(128 + (r() - .5) * 190), R = q(), G = q(), B = q();
    for (const ox of [-N, 0, N]) for (const oy of [-N, 0, N]) {
      if (x + ox < -130 || x + ox > N + 130 || y + oy < -130 || y + oy > N + 130) continue;
      for (let k = 0; k < 5; k++) { // bristles make the stroke edge ragged
        const f = (k / 4 - .5), e = 8 * Math.sin(i * 3.1 + k * 2.3);
        g.strokeStyle = `rgba(${R},${G},${B},.86)`; g.lineWidth = w / 3.2; g.beginPath();
        const px = -Math.sin(a) * f * w, py = Math.cos(a) * f * w, dx = Math.cos(a), dy = Math.sin(a);
        g.moveTo(x + ox + px - dx * (L / 2 + e), y + oy + py - dy * (L / 2 + e));
        g.quadraticCurveTo(x + ox + px + dy * 6, y + oy + py - dx * 6, x + ox + px + dx * (L / 2 - e), y + oy + py + dy * (L / 2 - e)); g.stroke();
      }
    }
  }
  _brush = new THREE.CanvasTexture(c); _brush.wrapS = _brush.wrapT = THREE.RepeatWrapping; _brush.generateMipmaps = true; _brush.anisotropy = 1;
  return _brush;
}

/* ---------- mood: shared by every painted material ---------- */
export const LIGHT = {
  uL: { value: V(-.5, .75, .62).normalize() }, uRimDir: { value: V(.85, .35, -.25).normalize() },
  uWarm: { value: col('#fff0b8') }, uCool: { value: col('#6a4a9a') }, uRim: { value: col('#ffe0a0') },
  uTint: { value: col('#ffffff') }, uFog: { value: col('#a9dcec') }, uFogR: { value: new THREE.Vector2(14, 60) }, uKey: { value: 0 }, uWind: { value: new THREE.Vector4(0, 0, .5, 0) },
};
/** wind: a = quick phase, b = slow phase (radians), k = strength 0..1. Things painted with { wind } bend with their height. */
export const setWind = (a, b, k = .5) => LIGHT.uWind.value.set(a, b, k, 0);
export function setMood(m) {
  const L = LIGHT; if (m.light) L.uL.value.set(...m.light).normalize(); if (m.rimDir) L.uRimDir.value.set(...m.rimDir).normalize();
  for (const [k, u] of [['warm', 'uWarm'], ['cool', 'uCool'], ['rim', 'uRim'], ['tint', 'uTint'], ['fog', 'uFog']]) if (m[k]) L[u].value.set(m[k]);
  if (m.fogRange) L.uFogR.value.set(...m.fogRange); L.uKey.value = m.key ?? 0;
}

const PAT = { knit: 1, cord: 2, leaf: 3, weave: 4, bark: 5, stripes: 6, rib: 7, crust: 8, shell: 9, wool: 10 };
/** paint(hex, {facet, scale, rim, soft, shade, deep, light, flat, pattern, pcol, map, decal, decalM, side, fog, shadow, glow, outline})
 *  shade/deep/light: hex overrides for the light steps. pattern: knit cord leaf weave bark stripes rib crust shell. */
export function paint(hex, o = {}) {
  const base = col(hex), cool = LIGHT.uCool, D = {};
  if (o.pattern) D.PATTERN = PAT[o.pattern];
  if (o.decal) D.DECAL = ''; if (o.map) D.USEMAP = ''; if (o.rest) D.RESTPOS = ''; if (o.vcol) D.VCOL = ''; if (o.wind) D.WIND = '';
  if (o.shadow !== false) D.SHADOWS = '';
  const mix = (a, b, t) => a.clone().lerp(b, t);
  const shade = o.shade ? col(o.shade) : mix(base.clone().multiply(col('#b79cc8')), col('#5b3f86'), .10);
  const deep = o.deep ? col(o.deep) : mix(base.clone().multiply(col('#76609c')), col('#3a2560'), .22);
  const light = o.light ? col(o.light) : mix(base, col('#fff3b0'), .30);
  const m = new THREE.ShaderMaterial({
    defines: D, side: o.side ?? THREE.FrontSide, lights: true,
    uniforms: {
      ...THREE.UniformsUtils.clone(THREE.UniformsLib.lights), ...LIGHT,
      uBase: { value: base }, uShade: { value: shade }, uDeep: { value: deep }, uLight: { value: light }, uPcol: { value: col(o.pcol ?? shade) },
      uBrush: { value: brushTexture() }, uP: { value: new THREE.Vector4(o.facet ?? .34, o.scale ?? .55, o.rim ?? .75, o.pscale ?? 1) },
      uGlow: { value: o.glow ?? 0 }, uFogK: { value: o.fog ?? 1 }, uBias: { value: o.bias ?? 0 },
      uDecal: { value: o.decal ?? null }, uDecalM: { value: o.decalM ?? new THREE.Matrix4() }, uMap: { value: o.map ?? null }, uOpacity: { value: 1 }, uWK: { value: o.wind ?? 0 },
    },
    vertexShader: `
      #include <common>
      #include <shadowmap_pars_vertex>
      varying vec3 vO, vON, vN, vW; varying vec2 vUv2; varying vec3 vC; uniform vec4 uWind; uniform float uWK;
      #ifdef RESTPOS
      attribute vec3 rest;
      #endif
      #ifdef VCOL
      attribute vec3 color;
      #endif
      void main(){
        vec3 transformed=position; vec3 objectNormal=normal; vUv2=uv; vC=vec3(1.);
        #ifdef VCOL
        vC=color;
        #endif
        #ifdef USE_INSTANCING
          transformed=(instanceMatrix*vec4(transformed,1.)).xyz; objectNormal=mat3(instanceMatrix)*objectNormal;
          #ifdef USE_INSTANCING_COLOR
          vC*=instanceColor;
          #endif
        #endif
        #ifdef RESTPOS
        vO=rest;
        #else
        vO=transformed;
        #endif
        vON=objectNormal;
        #ifdef WIND
        float wy=max(transformed.y,0.), wx=transformed.x, wz=transformed.z; float wg=.25+.55*sin(uWind.y-wx*.45)+.55*sin(uWind.x-wx*1.1+wz*.6)+.14*sin(uWind.x*2.+wx*4.3+wz*3.); transformed.x+=uWK*uWind.z*wy*wg; transformed.y-=uWK*uWK*uWind.z*wy*wg*wg*.35;
        #endif
        vec4 worldPosition=modelMatrix*vec4(transformed,1.); vW=worldPosition.xyz;
        vN=normalize(transpose(inverse(mat3(modelMatrix)))*objectNormal);
        vec3 transformedNormal=normalMatrix*objectNormal;
        gl_Position=projectionMatrix*viewMatrix*worldPosition;
        #include <shadowmap_vertex>
      }`,
    fragmentShader: `
      #include <common>
      #include <packing>
      #include <lights_pars_begin>
      #include <shadowmap_pars_fragment>
      varying vec3 vO, vON, vN, vW; varying vec2 vUv2; varying vec3 vC;
      uniform vec3 uL,uRimDir,uWarm,uCool,uRim,uTint,uFog,uBase,uShade,uDeep,uLight,uPcol; uniform vec2 uFogR; uniform vec4 uP; uniform float uGlow,uFogK,uBias,uOpacity,uKey;
      uniform sampler2D uBrush,uDecal,uMap; uniform mat4 uDecalM;
      float edge(float t,float v){ float w=max(fwidth(v)*.8,.006); return smoothstep(t-w,t+w,v); }
      void main(){
        vec3 n0=normalize(vN); if(!gl_FrontFacing) n0=-n0;
        vec3 w=pow(abs(normalize(vON)),vec3(4.)); w/=(w.x+w.y+w.z);
        vec3 p=vO*uP.y;
        vec3 b=texture2D(uBrush,p.zy+.37).rgb*w.x+texture2D(uBrush,p.xz+.11).rgb*w.y+texture2D(uBrush,p.xy).rgb*w.z;
        vec3 o=(b-.5)*2.;
        vec3 n=normalize(n0+o*uP.x);
        vec3 V=normalize(cameraPosition-vW);
        float d=dot(n,uL)*.5+.5+uBias;
        #if defined(SHADOWS) && defined(USE_SHADOWMAP) && NUM_DIR_LIGHT_SHADOWS>0
          float sh=getShadow(directionalShadowMap[0],directionalLightShadows[0].shadowMapSize,directionalLightShadows[0].shadowIntensity,directionalLightShadows[0].shadowBias,directionalLightShadows[0].shadowRadius,vDirectionalShadowCoord[0]);
          float lit=edge(.5,sh+o.z*.18); d=mix(min(d,.40+o.x*.05),d,lit);
        #endif
        d+=o.z*.045;
        vec3 B=uBase*vC,S=uShade*vC,Dp=uDeep*vC,H=uLight*mix(vC,vec3(1.),.25);
        #ifdef USEMAP
          vec4 mp=texture2D(uMap,vUv2); B*=mp.rgb; S*=mp.rgb; Dp*=mp.rgb; H*=mp.rgb; if(mp.a<.5) discard;
        #endif
        #ifdef PATTERN
          float k=0.; vec3 q=vO*uP.w; vec2 u=vUv2;
          #if PATTERN==1
            float a=atan(q.x,q.z)*uP.w; vec2 g=vec2(a*9.,q.y*22.); float s=abs(fract(g.x)-.5); k=smoothstep(.30,.5,abs(fract(g.y+s*1.2)-.5))*.55+smoothstep(.42,.5,s)*.5;
          #elif PATTERN==2
            k=smoothstep(.25,.45,abs(fract(u.x*uP.w*9.)-.5));
          #elif PATTERN==3
            float x=u.x; float side=abs(x); float mid=1.-edge(.075,side); float vv=abs(fract(u.y*6.-side*1.5)-.5); k=max(mid,(1.-edge(.07,vv))*(1.-edge(.78,side))*edge(.12,u.y)*(1.-edge(.93,u.y))*.75);
          #elif PATTERN==4
            float r0=floor(u.y*uP.w); float f4=abs(fract(u.x*uP.w*2.2+mod(r0,2.)*.5)-.5); float h=abs(fract(u.y*uP.w)-.5); k=max(smoothstep(.36,.46,f4),smoothstep(.38,.47,h));
          #elif PATTERN==5
            k=smoothstep(.28,.42,abs(fract(u.x*uP.w*6.+o.x*.35+sin(u.y*9.)*.1)-.5))*.8;
          #elif PATTERN==6
            k=edge(.5,abs(fract(u.y*uP.w+.25)-.5)*2.+o.x*.04);
          #elif PATTERN==7
            k=smoothstep(.2,.45,abs(fract(u.x*uP.w*14.)-.5));
          #elif PATTERN==8
            k=1.-edge(.36+o.x*.1,n0.y*.5+.5);
          #elif PATTERN==9
            k=edge(.80,abs(u.x))*.8;
          #elif PATTERN==10
            k=smoothstep(.55,.9,b.r);
          #endif
          vec3 pc=uPcol/max(uBase,vec3(.02)); pc=mix(vec3(1.),pc,k); B*=pc;S*=pc;Dp*=pc;H*=pc;
        #endif
        vec3 c=mix(Dp,S,edge(.235,d)); c=mix(c,B,edge(.475,d)); c=mix(c,H,edge(.845,d)*.85);
        c*=1.+o.y*.055;                                    // pigment load
        float under=edge(.62,-n0.y*.5+.5); c=mix(c,c*vec3(1.02,1.0,.92)+vec3(.035,.03,.0),under*.7);  // bounce
        #ifdef DECAL
          vec4 dp=uDecalM*vec4(vO,1.); vec4 dn=uDecalM*vec4(vON,0.); vec2 duv=dp.xy;
          if(dn.z>0. && duv.x>0. && duv.x<1. && duv.y>0. && duv.y<1.){ vec4 t=texture2D(uDecal,duv); c=c*(1.-t.a)+t.rgb*mix(.86,1.,edge(.40,d)); }
        #endif
        float fr=1.-max(dot(n0,V),0.); float rm=edge(.60-.10*o.y,fr)*edge(.18+o.x*.12,dot(n,uRimDir)); c=mix(c,mix(uRim,uRim*c*1.25,.35),rm*.72*uP.z);
        c=mix(c*uTint,c,uGlow);
        c=mix(c,c*uCool*1.6,uKey*(1.-uGlow));
        float f=smoothstep(uFogR.x,uFogR.y,length(cameraPosition-vW))*uFogK; c=mix(c,uFog,f);
        gl_FragColor=vec4(c,uOpacity); if(uOpacity<1.) gl_FragColor.a=uOpacity;
      }`,
  });
  // LIGHT uniforms must stay shared (the spread above keeps references)
  m.userData.outline = o.outline ?? mix(base.clone().multiply(col('#5a3a52')), col('#3b2036'), .35);
  m.userData.width = o.width ?? 1;
  return m;
}

/* ---------- outline: inverted hull ---------- */
export function outlineMaterial(color, w = .011) {
  return new THREE.ShaderMaterial({
    side: THREE.BackSide, uniforms: { uC: { value: col(color) }, uW: { value: w }, uTint: LIGHT.uTint, uFog: LIGHT.uFog, uFogR: LIGHT.uFogR },
    vertexShader: `uniform float uW; varying float vD; void main(){ vec4 p=vec4(position,1.); vec3 n=normal;
      #ifdef USE_INSTANCING
      p=instanceMatrix*p; n=mat3(instanceMatrix)*n;
      #endif
      vec4 mv=modelViewMatrix*p; vec3 vn=normalize(normalMatrix*n); float z=-mv.z; vD=z;
      float wob=.78+.32*sin(position.x*9.+position.y*7.)*cos(position.y*11.+position.z*8.);
      mv.xyz+=vn*uW*wob*clamp(z/7.,.45,2.2); gl_Position=projectionMatrix*mv; }`,
    fragmentShader: `uniform vec3 uC,uTint,uFog; uniform vec2 uFogR; varying float vD; void main(){ gl_FragColor=vec4(mix(uC*uTint,uFog,smoothstep(uFogR.x,uFogR.y,vD)),1.);}`,
  });
}
/** mesh(geometry, paintMaterial, {outline:true|false, cast, receive}) */
export function mesh(geo, mat, o = {}) {
  const m = new THREE.Mesh(geo, mat); m.castShadow = o.cast ?? true; m.receiveShadow = true; m.frustumCulled = false;
  if (o.outline !== false && mat.userData.outline) { const h = new THREE.Mesh(geo, outlineMaterial(mat.userData.outline, .011 * (o.width ?? mat.userData.width ?? 1))); h.frustumCulled = false; h.name = 'outline'; m.add(h); }
  if (o.at) m.position.set(...o.at); if (o.rot) m.rotation.set(...o.rot); if (o.scale) typeof o.scale === 'number' ? m.scale.setScalar(o.scale) : m.scale.set(...o.scale);
  return m;
}

/* ---------- SDF modelling: blobs melt together, no seams ---------- */
const H = Math.hypot, cl = (x, a = 0, b = 1) => x < a ? a : x > b ? b : x;
export const S = {
  ell: (c, r) => (x, y, z) => { const a = (x - c[0]) / r[0], b = (y - c[1]) / r[1], d = (z - c[2]) / r[2], k0 = H(a, b, d), k1 = H(a / r[0], b / r[1], d / r[2]); return k1 < 1e-6 ? -Math.min(...r) : k0 * (k0 - 1) / k1; },
  sph: (c, r) => (x, y, z) => H(x - c[0], y - c[1], z - c[2]) - r,
  cap: (a, b, r1, r2 = r1) => { const v = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], L = v[0] ** 2 + v[1] ** 2 + v[2] ** 2; return (x, y, z) => { const p = x - a[0], q = y - a[1], r = z - a[2], t = cl((p * v[0] + q * v[1] + r * v[2]) / L); return H(p - v[0] * t, q - v[1] * t, r - v[2] * t) - (r1 + (r2 - r1) * t); }; },
  box: (c, h, r) => (x, y, z) => { const a = Math.abs(x - c[0]) - h[0] + r, b = Math.abs(y - c[1]) - h[1] + r, d = Math.abs(z - c[2]) - h[2] + r; return H(Math.max(a, 0), Math.max(b, 0), Math.max(d, 0)) + Math.min(Math.max(a, b, d), 0) - r; },
  curve: (pts, rf, n = 10) => { const c = new THREE.CatmullRomCurve3(pts.map(p => V(...p))), P = c.getPoints(n), f = []; for (let i = 0; i < n; i++) f.push(S.cap(P[i].toArray(), P[i + 1].toArray(), rf(i / n), rf((i + 1) / n))); return (x, y, z) => { let m = 9; for (const g of f) { const d = g(x, y, z); if (d < m) m = d; } return m; }; },
  sm: (k, ...f) => (x, y, z) => { let a = f[0](x, y, z); for (let i = 1; i < f.length; i++) { const b = f[i](x, y, z), h = Math.max(k - Math.abs(a - b), 0) / k; a = Math.min(a, b) - h * h * k * .25; } return a; },
  cut: (k, f, g) => (x, y, z) => { const a = f(x, y, z), b = -g(x, y, z), h = Math.max(k - Math.abs(a - b), 0) / k; return Math.max(a, b) + h * h * k * .25; },
  and: (k, f, g) => (x, y, z) => { const a = f(x, y, z), b = g(x, y, z), h = Math.max(k - Math.abs(a - b), 0) / k; return Math.max(a, b) + h * h * k * .25; },
  off: (f, d) => (x, y, z) => f(x, y, z) - d,
  above: y0 => (x, y, z) => y0 - y, below: y0 => (x, y, z) => y - y0,
  rot: (f, c, ax, a) => { const m = new THREE.Matrix4().makeRotationAxis(V(...ax).normalize(), -a), e = m.elements; return (x, y, z) => { x -= c[0]; y -= c[1]; z -= c[2]; return f(e[0] * x + e[4] * y + e[8] * z + c[0], e[1] * x + e[5] * y + e[9] * z + c[1], e[2] * x + e[6] * y + e[10] * z + c[2]); }; },
};
/** surface nets. lo/hi bounds, h cell size */
export function sdf(f, lo, hi, h = .03) {
  const nx = Math.ceil((hi[0] - lo[0]) / h) + 1, ny = Math.ceil((hi[1] - lo[1]) / h) + 1, nz = Math.ceil((hi[2] - lo[2]) / h) + 1, F = new Float32Array(nx * ny * nz);
  const id = (i, j, k) => i + nx * (j + ny * k);
  for (let k = 0; k < nz; k++) for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) F[id(i, j, k)] = f(lo[0] + i * h, lo[1] + j * h, lo[2] + k * h);
  const vid = new Int32Array(nx * ny * nz).fill(-1), P = [], I = [];
  const E = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]];
  for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
    const c = []; let mask = 0; for (let q = 0; q < 8; q++) { const v = F[id(i + (q & 1), j + (q >> 1 & 1), k + (q >> 2))]; c.push(v); if (v < 0) mask |= 1 << q; }
    if (!mask || mask === 255) continue; let x = 0, y = 0, z = 0, n = 0;
    for (const [a, b] of E) if ((c[a] < 0) !== (c[b] < 0)) { const t = c[a] / (c[a] - c[b]); x += (a & 1) + ((b & 1) - (a & 1)) * t; y += (a >> 1 & 1) + ((b >> 1 & 1) - (a >> 1 & 1)) * t; z += (a >> 2) + ((b >> 2) - (a >> 2)) * t; n++; }
    vid[id(i, j, k)] = P.length / 3; P.push(lo[0] + (i + x / n) * h, lo[1] + (j + y / n) * h, lo[2] + (k + z / n) * h);
  }
  const quad = (a, b, c, d, fl) => { if (a < 0 || b < 0 || c < 0 || d < 0) return; fl ? I.push(a, b, c, a, c, d) : I.push(a, c, b, a, d, c); };
  for (let k = 1; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) {
    const s = F[id(i, j, k)] < 0;
    if (s !== F[id(i + 1, j, k)] < 0) quad(vid[id(i, j - 1, k - 1)], vid[id(i, j, k - 1)], vid[id(i, j, k)], vid[id(i, j - 1, k)], s);
    if (s !== F[id(i, j + 1, k)] < 0) quad(vid[id(i - 1, j, k - 1)], vid[id(i - 1, j, k)], vid[id(i, j, k)], vid[id(i, j, k - 1)], s);
    if (s !== F[id(i, j, k + 1)] < 0) quad(vid[id(i - 1, j - 1, k)], vid[id(i, j - 1, k)], vid[id(i, j, k)], vid[id(i - 1, j, k)], s);
  }
  const N = new Float32Array(P.length), e = h * .35;
  for (let pass = 0; pass < 2; pass++) for (let i = 0; i < P.length; i += 3) {
    const x = P[i], y = P[i + 1], z = P[i + 2]; let a = f(x + e, y, z) - f(x - e, y, z), b = f(x, y + e, z) - f(x, y - e, z), c = f(x, y, z + e) - f(x, y, z - e); const l = H(a, b, c) || 1; a /= l; b /= l; c /= l;
    if (!pass) { const d = cl(f(x, y, z), -h * .5, h * .5); P[i] -= a * d; P[i + 1] -= b * d; P[i + 2] -= c * d; } else { N[i] = a; N[i + 1] = b; N[i + 2] = c; }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(P.length / 3 * 2), 2)); g.setIndex(I); return g;
}

/* ---------- Sweep: a soft tube whose centre line can be changed every frame ---------- */
export class Sweep {
  /** rw(s), rt(s): half-width and half-thickness along s 0..1. flat: direction the thin side faces. len: rest length for the paint texture */
  constructor(rw, rt, { n = 18, m = 14, flat = [0, 0, 1], len = 1, seed = 0 } = {}) {
    Object.assign(this, { rw, rt: rt || rw, n, m, flat: V(...flat) }); const g = this.geo = new THREE.BufferGeometry(), c = (n + 1) * (m + 1);
    this.p = new Float32Array(c * 3); this.nn = new Float32Array(c * 3); const uv = new Float32Array(c * 2), rest = new Float32Array(c * 3), I = [];
    this.s = Array.from({ length: n + 1 }, (_, i) => .5 - .5 * Math.cos(Math.PI * i / n));
    for (let i = 0; i <= n; i++) for (let j = 0; j <= m; j++) { const k = i * (m + 1) + j, a = j / m * Math.PI * 2, s = this.s[i]; uv[k * 2] = this.flatUV ? 0 : Math.cos(a); uv[k * 2 + 1] = s; rest.set([Math.cos(a) * rw(s) + seed, s * len, Math.sin(a) * this.rt(s) + seed], k * 3); if (i < n && j < m) I.push(k, k + m + 1, k + 1, k + 1, k + m + 1, k + m + 2); }
    g.setAttribute('position', new THREE.BufferAttribute(this.p, 3)); g.setAttribute('normal', new THREE.BufferAttribute(this.nn, 3)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.setAttribute('rest', new THREE.BufferAttribute(rest, 3)); g.setIndex(I);
  }
  /** fn(s) -> Vector3 centre line */
  update(fn, flat) {
    const { n, m, p, nn } = this, F = flat || this.flat, W = V(), T = V(), D = V();
    for (let i = 0; i <= n; i++) {
      const s = this.s[i], c = fn(s), a0 = Math.max(0, s - .02), a1 = Math.min(1, s + .02); T.copy(fn(a1)).sub(fn(a0)).normalize();
      W.crossVectors(T, F); if (W.lengthSq() < 1e-4) W.crossVectors(T, V(.3, 1, .2)); W.normalize(); D.crossVectors(W, T).normalize();
      const w = Math.max(this.rw(s), 1e-4), t = Math.max(this.rt(s), 1e-4), sl = (this.rw(a1) - this.rw(a0)) / ((a1 - a0) * (this.L || 1));
      for (let j = 0; j <= m; j++) { const a = j / m * Math.PI * 2, x = Math.cos(a), y = Math.sin(a), k = (i * (m + 1) + j) * 3;
        p[k] = c.x + W.x * x * w + D.x * y * t; p[k + 1] = c.y + W.y * x * w + D.y * y * t; p[k + 2] = c.z + W.z * x * w + D.z * y * t;
        let ax = x / w, ay = y / t; const q = H(ax, ay); ax /= q; ay /= q; const z = -cl(sl, -4, 4); let X = W.x * ax + D.x * ay + T.x * z, Y = W.y * ax + D.y * ay + T.y * z, Z = W.z * ax + D.z * ay + T.z * z; const l = H(X, Y, Z); nn[k] = X / l; nn[k + 1] = Y / l; nn[k + 2] = Z / l; }
    }
    this.geo.attributes.position.needsUpdate = this.geo.attributes.normal.needsUpdate = true; return this;
  }
}
/** closed rounded ends: capR(s, base radius fn, cap length in s) */
export const round = (f, a = .06, b = .06) => s => f(s) * Math.sqrt(cl(1 - (1 - cl(s / a)) ** 2)) * Math.sqrt(cl(1 - (1 - cl((1 - s) / b)) ** 2));
/** static swept leaf along points */
export function leafGeo(pts, w, t = .02, o = {}) { const c = new THREE.CatmullRomCurve3(pts.map(p => p.isVector3 ? p : V(...p))), L = c.getLength(), s = new Sweep(leafW(w), leafW(t), { n: o.n || 20, m: o.m || 12, flat: o.flat, len: L, seed: o.seed || 0 }); s.L = L; return s.update(x => c.getPoint(x)).geo; }
export const leafW = w => s => w * Math.pow(Math.sin(Math.PI * Math.pow(cl(s, .0005, .9995), .85)), .8) + .001;
export function tubeGeo(pts, r, o = {}) { const c = new THREE.CatmullRomCurve3(pts.map(p => p.isVector3 ? p : V(...p)), !!o.closed), L = c.getLength(), rf = typeof r === 'function' ? r : () => r, s = new Sweep(o.closed ? rf : round(rf, rf(0) / L, rf(1) / L), null, { n: o.n || 24, m: o.m || 12, len: L, flat: o.flat }); s.L = L; if (o.closed) s.s = s.s.map((_, i) => i / s.n); return s.update(x => c.getPoint(x)).geo; }
/** lathe from [r,y] list, smooth */
export function lathe(pts, seg = 36, smooth = true) { const v = smooth ? new THREE.SplineCurve(pts.map(p => new THREE.Vector2(...p))).getPoints(pts.length * 5) : pts.map(p => new THREE.Vector2(...p)); v.forEach(p => p.x = Math.max(p.x, 0)); const g = new THREE.LatheGeometry(v, seg); return g; }

/* ---------- renderer + lights ---------- */
export function makeRenderer(w, h, { transparent = false, canvas, shadow = 2048 } = {}) {
  const r = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true, canvas }); r.setPixelRatio(1); r.setSize(w, h, false); r.outputColorSpace = THREE.LinearSRGBColorSpace; r.toneMapping = THREE.NoToneMapping;
  r.setClearColor(0, transparent ? 0 : 1); r.shadowMap.enabled = shadow > 0; r.shadowMap.type = THREE.PCFShadowMap; r.userData = { shadow }; return r;
}
/** adds the key light that casts the painted shadows. area: half-width covered around `at` */
export function addKeyLight(scene, { area = 6, at = [0, 1, 0], size = 2048 } = {}) {
  const l = new THREE.DirectionalLight(0xffffff, 1), c = l.shadow.camera; l.castShadow = true; l.shadow.mapSize.set(size, size); l.shadow.bias = -.002; l.shadow.normalBias = .02; l.shadow.radius = 1.5;
  c.left = -area; c.right = area; c.top = area * .8; c.bottom = -area * .8; c.near = 1; c.far = 40; l.target.position.set(...at); l.position.copy(l.target.position).addScaledVector(LIGHT.uL.value, 18); scene.add(l, l.target); l.name = 'key'; return l;
}
