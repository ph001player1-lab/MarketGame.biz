/* ===================== мир: небо, вода, земля, трава, деревья ===================== */
const BIOME = {
  temperate: { name: 'средняя полоса', grass: ['#4f8232', '#86ad48'], dirt: '#8b6a47', sand: '#b9a57c', hill: '#4d7550', far: '#5f7f98', lake: [8, -80, 95, 50], amp: 58, mount: 105, snow: 88, trees: ['birch', 'fir'], belt: ['fir', 'birch'], flowers: 1, shallow: '#4f8f8a', deep: '#123a52', town: 1 },
  med: { name: 'средиземноморье', grass: ['#6c7f38', '#a09a55'], dirt: '#b08a5c', sand: '#dcc79a', hill: '#7d8a55', far: '#8b8fa8', lake: [30, -590, 760, 550], amp: 66, mount: 135, snow: 105, trees: ['cypress', 'olive'], belt: ['cypress', 'olive'], flowers: 0.6, shallow: '#4fb7b5', deep: '#0f4a78', town: 1 },
  tropic: { name: 'тропики', grass: ['#38742f', '#6d9e44'], dirt: '#a8774c', sand: '#ead9ae', hill: '#3a7a43', far: '#5b8ca0', lake: [30, -585, 760, 550], amp: 74, mount: 110, trees: ['palm', 'broad'], belt: ['palm', 'broad'], flowers: 0.8, shallow: '#5fd6c4', deep: '#0b5f86', karst: 1 },
  desert: { name: 'пустыня у моря', grass: ['#cfa468', '#e6c48c'], dirt: '#c39a68', sand: '#ecd5a8', hill: '#d3a870', far: '#c9a892', lake: [30, -590, 760, 550], amp: 13, mount: 10, trees: ['date'], belt: ['date'], flowers: 0, shallow: '#58c9c6', deep: '#0d5a86', towers: 1 }
};
const KEYS = [   // ночь → предрассветье → утро
  { top: '#0a1638', mid: '#1c3263', hor: '#3d5584', sunC: '#ffb27a', key: '#8fb0ff', keyI: 0.42, hemi: '#7f9de0', gnd: '#1c2230', hemiI: 0.32, rim: '#7f9be8', rimI: 0.5, win: 1.5, star: 1, exp: 1.08, el: -5, cloud: '#33456f', fog: '#2f4470' },
  { top: '#3c5fa6', mid: '#d08c9c', hor: '#ffb074', sunC: '#ff8f45', key: '#ffc49a', keyI: 1.05, hemi: '#b9b6e6', gnd: '#5a4a48', hemiI: 0.5, rim: '#ff9f5c', rimI: 1.9, win: 1.0, star: 0.12, exp: 1.02, el: 2.2, cloud: '#ffab8c', fog: '#c99a9c' },
  { top: '#3f8ede', mid: '#9fd0f0', hor: '#fff0cc', sunC: '#ffe2a8', key: '#ffeccb', keyI: 2.15, hemi: '#d6ebff', gnd: '#978d70', hemiI: 0.58, rim: '#ffe3ae', rimI: 1.35, win: 0.14, star: 0, exp: 0.84, el: 12, cloud: '#ffffff', fog: '#cfe2ea' }];
const SKYU = { top: { value: C('#0a1638') }, mid: { value: C('#1c3263') }, hor: { value: C('#3d5584') }, sunC: { value: C('#ffffff') }, sunD: { value: V3(0, 0, -1) }, cloudC: { value: C('#33456f') }, star: { value: 1 }, day: { value: 0 }, uT: TIME, fogC: { value: C('#2f4470') } };
const SKY_GLSL = GLSL_NOISE + `uniform vec3 top, mid, hor, sunC, sunD, cloudC, fogC; uniform float star, day, uT;
  vec3 skyBase(vec3 d){ float h = max(d.y, 0.0); vec3 c = mix(hor, mid, smoothstep(0.0, 0.2, h)); c = mix(c, top, smoothstep(0.12, 0.65, h)); float s = max(dot(d, sunD), 0.0);
    c += sunC * (pow(s, 6.0) * 0.22 + pow(s, 48.0) * 0.45) * smoothstep(0.12, 0.6, day + 0.12); return c; }`;
let W = null;   // текущий мир
const moonD = V3(0.42, 0.33, -0.84).normalize();
function makeSky() {
  const m = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: { ...SKYU, moonD: { value: moonD } },
    vertexShader: 'varying vec3 vP; void main(){ vP = position; vec4 p = projectionMatrix * mat4(mat3(modelViewMatrix)) * vec4(position, 1.0); gl_Position = p.xyww; }',
    fragmentShader: SKY_GLSL + `uniform vec3 moonD; varying vec3 vP; void main(){ vec3 d = normalize(vP); vec3 c = skyBase(d); float s = max(dot(d, sunD), 0.0);
      c += sunC * smoothstep(0.99955, 0.9998, s) * 5.0 * smoothstep(0.2, 0.5, day);
      if (d.y > 0.0) { vec2 q = d.xz / (d.y + 0.12); vec2 g = q * 34.0; vec2 id = floor(g); float r = h21(id); vec2 o = fract(g) - 0.5 - 0.35 * (vec2(h21(id + 3.1), h21(id + 7.7)) - 0.5); c += star * step(0.955, r) * smoothstep(0.11, 0.0, length(o)) * (0.55 + 0.45 * sin(uT * 2.0 + r * 90.0)) * vec3(0.85, 0.92, 1.0) * smoothstep(0.02, 0.2, d.y) * 1.6;
        float mw = fbm(q * 0.9 + vec2(4.0, 1.0)); c += star * vec3(0.10, 0.12, 0.2) * smoothstep(0.42, 0.75, mw) * smoothstep(1.3, 0.0, abs(q.x * 0.7 + q.y * 0.5 + 0.8));
        float n = fbm(q * 1.15 + vec2(uT * 0.006, 0.0)), k = smoothstep(0.5, 0.78, n) * smoothstep(0.03, 0.22, d.y); vec3 cc = mix(cloudC * 0.75, cloudC + sunC * 0.35 * day, smoothstep(0.5, 0.95, n + 0.25 * pow(s, 3.0))); c = mix(c, cc, k * mix(0.55, 0.8, day)); }
      float md = dot(d, moonD); vec2 mp = (d - moonD * md).xy * 24.0; float disc = smoothstep(0.9990, 0.99925, md); c = mix(c, vec3(1.0, 0.95, 0.84) * (1.15 - 0.35 * fbm(mp * 4.0 + 3.0)), disc * star); c += star * vec3(0.55, 0.62, 0.8) * (pow(max(md, 0.0), 900.0) * 0.5 + pow(max(md, 0.0), 60.0) * 0.12);
      if (d.y < 0.0) c = mix(hor, fogC, 0.7);
      gl_FragColor = vec4(c, 1.0);
      #include <tonemapping_fragment>
      #include <encodings_fragment>
    }` });
  const s = new THREE.Mesh(new THREE.SphereGeometry(1000, 40, 24), m); s.frustumCulled = false; s.renderOrder = -10; return s;
}
function makeWater(B) {
  const [cx, cz, rx, rz] = B.lake, g = new THREE.CircleGeometry(1.25, 96).rotateX(-Math.PI / 2).scale(rx, 1, rz);
  const m = new THREE.ShaderMaterial({ uniforms: { ...SKYU, moonD: { value: moonD }, lk: { value: new THREE.Vector4(cx, cz, rx, rz) }, deep: { value: C(B.deep) }, shal: { value: C(B.shallow) }, hillC: { value: C(B.hill) }, big: { value: rx > 300 ? 1 : 0 } },
    vertexShader: 'varying vec3 vW; void main(){ vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
    fragmentShader: SKY_GLSL + `uniform vec3 moonD, deep, shal, hillC; uniform vec4 lk; uniform float big; varying vec3 vW;
      float fd; float wv(vec2 p){ p.y *= 1.5; return vn(p * 0.4 + vec2(uT * 0.25, uT * 0.12)) * 1.3 + (0.55 * vn(p * 1.2 - vec2(uT * 0.3, uT * 0.42)) + 0.25 * vn(p * 3.2 + vec2(uT * 0.7, -uT * 0.5)) * fd) * fd; }
      void main(){ vec3 V = cameraPosition - vW; float dist = length(V); V /= dist; fd = 1.0 / (1.0 + dist * 0.03); float a = 0.17 / (1.0 + dist * 0.045); vec2 p = vW.xz; float e0 = wv(p), e = 0.12; vec3 n = normalize(vec3((e0 - wv(p + vec2(e, 0.0))) / e * a, 1.0, (e0 - wv(p + vec2(0.0, e))) / e * a));
        vec3 Rf = reflect(-V, n); Rf.y = abs(Rf.y); float fr = 0.03 + 0.97 * pow(1.0 - max(dot(n, V), 0.0), 5.0); vec3 sk = skyBase(Rf);
        if (big < 0.5) sk = mix(hillC * mix(0.10, 0.55, day) + hor * 0.12, sk, smoothstep(0.03, 0.15, Rf.y + (n.x) * 0.25));
        float el = length((p - lk.xy) / lk.zw), sh = big > 0.5 ? smoothstep(0.955, 1.0, el) : smoothstep(0.72, 1.02, el); float lum = mix(0.16, 1.0, day); vec3 body = mix(deep, shal, sh) * lum; sk = mix(sk, sk * (0.35 + 1.1 * shal), 0.6 * big * day);
        vec3 c = mix(body, sk, clamp(fr * mix(0.86, 0.34, big * day) + 0.05, 0.0, 1.0)); float s = max(dot(Rf, sunD), 0.0), mn = max(dot(Rf, moonD), 0.0);
        c += sunC * (pow(s, 260.0) * 2.6 + pow(s, 40.0) * 0.3) * smoothstep(0.15, 0.5, day) + star * vec3(0.8, 0.86, 1.0) * (pow(mn, 420.0) * 1.3 + pow(mn, 60.0) * 0.12);
        float foam = smoothstep(0.55, 0.8, vn(p * 1.7 + uT * 0.4)) * smoothstep(big > 0.5 ? 0.9925 : 0.985, big > 0.5 ? 0.9985 : 1.01, el + 0.0012 * sin(uT * 0.9 + p.x * 0.3)); c = mix(c, vec3(1.0) * mix(0.35, 1.0, day), foam * 0.6);
        c = mix(c, mix(hor, fogC, 0.5), smoothstep(120.0, 900.0, dist) * 0.75);
        gl_FragColor = vec4(c, 1.0);
        #include <tonemapping_fragment>
        #include <encodings_fragment>
      }` });
  const w = new THREE.Mesh(g, m); w.position.set(cx, -0.9, cz); w.frustumCulled = false; return w;
}
function heightFn(B, flat) {   // flat: площадки, которые нужно держать ровными: [x, z, радиус]
  const [cx, cz, rx, rz] = B.lake;
  return (x, z) => { const r = Math.hypot(x, z); let y = (fbm(x * 0.05 + 3, z * 0.05 + 9) - 0.47) * 2.0 * sstep(9, 34, r);
    const e = Math.hypot((x - cx) / rx, (z - cz) / rz), lakeK = rx > 300 ? sstep(1.035, 0.99, e) : sstep(1.16, 0.84, e);
    const out = sstep(rx > 300 ? 1.02 : 1.1, rx > 300 ? 1.12 : 2.2, e), far = sstep(95, 380, r) * out; const n = fbm(x * 0.0085 + 31, z * 0.0085 + 7, 5);
    y += far * Math.max(0, n * 1.7 - 0.42) * B.amp * 1.5; const rd = 1 - Math.abs(fbm(x * 0.0042 + 5, z * 0.0042 + 2, 5) * 2 - 1); y += sstep(330, 900, r) * out * rd * rd * B.mount * 1.6;
    let hold = 0; for (const f of flat) { const k = sstep(f[2] * 1.5, f[2], Math.hypot(x - f[0], z - f[1])); y = lerp(y, f[3] || 0, k); hold = Math.max(hold, k); }
    return lerp(y, -4.2, lakeK * (1 - hold)); };
}
const groundTex = () => geo('groundT', () => { const t = ctex(512, 512, (g) => { g.fillStyle = '#e9e9e9'; g.fillRect(0, 0, 512, 512); const r = mkRnd(9); for (let i = 0; i < 9000; i++) { const v = 170 + r() * 85 | 0; g.strokeStyle = `rgba(${v},${v},${v * 0.94 | 0},.55)`; g.lineWidth = 1 + r(); const x = r() * 512, y = r() * 512, a = r() * 6.3, l = 3 + r() * 9; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke(); } }); return t; });
const _snow = C('#eef3f8'), n2 = (x, z) => fbm(x * 0.03, z * 0.03, 3);
function makeGround(B, H) {
  const N = small ? 90 : 128, S = small ? 160 : 260, P = [], K = [], U = [], I = [], g0 = C(B.grass[0]), g1 = C(B.grass[1]), sand = C(B.sand), hill = C(B.hill), farC = C(B.far), c = new THREE.Color();
  for (let i = 0; i <= N; i++) for (let j = 0; j <= S; j++) { const r = 1500 * Math.pow(i / N, 2.7) + i * 0.12, a = j / S * Math.PI * 2, x = Math.cos(a) * r, z = Math.sin(a) * r, y = H(x, z); P.push(x, y, z); U.push(x / 5, z / 5);
    c.copy(g0).lerp(g1, clamp(fbm(x * 0.09 + 50, z * 0.09, 4) * 1.6 - 0.3)); c.lerp(hill, sstep(60, 190, r) * 0.85); c.lerp(farC, sstep(320, 1000, r) * 0.45); c.lerp(sand, sstep(0.05, -0.55, y) * (r < 700 ? 1 : 0)); if (B.snow) c.lerp(_snow, sstep(B.snow, B.snow * 1.5, y + (n2(x, z) - 0.5) * 30)); const sl = 0.86 + 0.28 * fbm(x * 0.35, z * 0.35, 3); c.multiplyScalar(sl); K.push(c.r, c.g, c.b); }
  for (let i = 0; i < N; i++) for (let j = 0; j < S; j++) { const a = i * (S + 1) + j, b = a + S + 1; I.push(a, a + 1, b, a + 1, b + 1, b); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(K, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I); g.computeVertexNormals();
  const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, map: groundTex(), roughness: 1 })); m.receiveShadow = true; m.userData.own = true; return m;
}
const windM = new Map();
function windMat(key, base, amp, hgt, noFlip = true) {   // материал с ветром; у листвы нормаль смотрит от центра кроны, поэтому крона светится мягко
  if (windM.has(key)) return windM.get(key); const m = base();
  m.onBeforeCompile = (s) => { s.uniforms.uT = TIME; s.vertexShader = 'uniform float uT;\n' + s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      #ifdef USE_INSTANCING
      vec2 ip = vec2(instanceMatrix[3].x, instanceMatrix[3].z);
      #else
      vec2 ip = vec2(modelMatrix[3].x, modelMatrix[3].z);
      #endif
      float bend = pow(max(position.y, 0.0) / ${hgt.toFixed(2)}, 1.6) * ${amp.toFixed(3)}; float gust = 0.6 + 0.4 * sin(uT * 0.5 + ip.x * 0.05);
      transformed.x += bend * gust * (sin(uT * 1.4 + ip.x * 0.35 + ip.y * 0.2) + 0.35 * sin(uT * 3.7 + position.x * 3.0 + position.y * 2.0 + ip.x)); transformed.z += bend * gust * 0.6 * sin(uT * 1.1 + ip.y * 0.4 + position.z * 2.0);`);
    if (noFlip) s.fragmentShader = s.fragmentShader.replace(/\( gl_FrontFacing \)/g, '( true )').replace('#include <normal_fragment_begin>', 'float faceDirection = 1.0; vec3 normal = normalize(vNormal); vec3 geometryNormal = normal;'); };
  windM.set(key, m); return m;
}
const setInst = (im, list, H, tintR) => { const o = new THREE.Object3D(), c = new THREE.Color(); list.forEach((p, i) => { o.position.set(p[0], p[4] ?? (H ? H(p[0], p[1]) : 0), p[1]); o.rotation.set(p[5] || 0, p[3] ?? 0, p[6] || 0); o.scale.setScalar(p[2]); if (p[7]) o.scale.y *= p[7]; o.updateMatrix(); im.setMatrixAt(i, o.matrix); if (tintR) { const k = 1 - tintR + rnd() * tintR * 2; im.setColorAt(i, c.setRGB(k * (0.96 + rnd() * 0.1), k, k * (0.9 + rnd() * 0.14))); } }); im.instanceMatrix.needsUpdate = true; im.count = list.length; im.frustumCulled = false; return im; };

/* ---------- трава и цветы ---------- */
const tuftG = () => geo('tuft', () => { const P = [], K = [], N = [], I = [], r = mkRnd(5), a0 = C('#ffffff'); for (let b = 0; b < 13; b++) { const a = r() * 6.28, d = Math.sqrt(r()) * 0.2, h = 0.09 + r() * 0.13, w = 0.009 + r() * 0.007, lean = 0.02 + r() * 0.08, bx = Math.cos(a) * d, bz = Math.sin(a) * d, dx = Math.cos(a), dz = Math.sin(a), s = P.length / 3;
  for (let k = 0; k <= 2; k++) { const t = k / 2, ww = w * (1 - t * 0.92), y = h * t, l = lean * t * t; for (const q of [-1, 1]) { P.push(bx + dx * l - dz * ww * q, y, bz + dz * l + dx * ww * q); const v = 0.42 + t * 0.75; K.push(v, v, v * 0.9); N.push(0, 1, 0); } } for (let k = 0; k < 2; k++) { const q = s + k * 2; I.push(q, q + 1, q + 2, q + 1, q + 3, q + 2); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(K, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setIndex(I); return g; });
function makeGrass(B, H, blocked, n) {
  const c0 = C(B.grass[0]), c1 = C(B.grass[1]), m = windMat('grass', () => new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }), 0.07, 0.3), im = new THREE.InstancedMesh(tuftG(), m, n), o = new THREE.Object3D(), c = new THREE.Color(); let i = 0, guard = 0;
  while (i < n && guard++ < n * 6) { const q = Math.pow(rnd(), 1.45), z = 6.6 - q * 34, r = 6.6 - z, x = (rnd() - 0.5) * (7 + r * 1.55); if (blocked(x, z)) continue; const y = H(x, z); if (y < -0.5) continue;
    o.position.set(x, y - 0.01, z); o.rotation.set(0, rnd() * 6.3, 0); o.scale.setScalar(0.8 + rnd() * 0.75 + r * 0.03); o.updateMatrix(); im.setMatrixAt(i, o.matrix); c.copy(c0).lerp(c1, clamp(fbm(x * 0.09 + 50, z * 0.09, 4) * 1.6 - 0.3)).multiplyScalar(0.92 + rnd() * 0.38); im.setColorAt(i, c); i++; }
  im.count = i; im.receiveShadow = true; im.frustumCulled = false; return im;
}
function flowerG(col, core, petals, size) { return geo('fl' + col + petals, () => { const gs = [], add = (g, c) => { const n = g.attributes.position.count, a = new Float32Array(n * 3), k = C(c); for (let i = 0; i < n; i++) a.set([k.r, k.g, k.b], i * 3); g.setAttribute('color', new THREE.BufferAttribute(a, 3)); gs.push(g); };
  add(new THREE.CylinderGeometry(0.006, 0.008, 0.34, 5).translate(0, 0.17, 0), '#4f8a35'); for (const s of [-1, 1]) add(new THREE.SphereGeometry(0.03, 6, 4).scale(1.4, 0.2, 0.6).rotateZ(s * 0.6).translate(s * 0.035, 0.13, 0), '#5c9a3e');
  for (let i = 0; i < petals; i++) add(new THREE.SphereGeometry(size, 7, 5).scale(1, 0.22, 0.55).translate(size * 1.15, 0.01, 0).rotateZ(0.25).rotateY(i / petals * 6.283).rotateX(0.35).translate(0, 0.345, 0), col); add(new THREE.SphereGeometry(size * 0.55, 8, 6).scale(1, 0.6, 1).rotateX(0.35).translate(0, 0.352, 0), core); return THREE.BufferGeometryUtils.mergeBufferGeometries(gs); }); }

/* ---------- деревья ---------- */
const leafTex = (kind) => geo('leafT' + kind, () => {   // цвет без прозрачности и отдельная маска: у листьев нет светлой каймы
  const N = 256, col = document.createElement('canvas'), al = document.createElement('canvas'); col.width = col.height = al.width = al.height = N; const g = col.getContext('2d'), a = al.getContext('2d'), r = mkRnd(kind.length * 13 + 3);
  const pal = { birch: ['#6f9a3a', '#85ad48', '#5c8830', '#9dbb58'], broad: ['#377c30', '#4c9540', '#28662b', '#6aa84c'], olive: ['#7d8c60', '#96a27b', '#62724a', '#a9b28f'], cypress: ['#2c552a', '#3a6a33', '#234724'], bush: ['#457f34', '#5c9742', '#336d2b'], fir: ['#2a5636', '#356840', '#21472c', '#447a4c'], frond: ['#4f8f34', '#66a642', '#3d782c', '#7db350'] }[kind];
  g.fillStyle = pal[0]; g.fillRect(0, 0, N, N); a.fillStyle = '#000'; a.fillRect(0, 0, N, N); g.lineCap = a.lineCap = 'round';
  const line = (x0, y0, cx, cy, x1, y1, w, c) => { for (const [q, k, ww] of [[g, c, w + 1], [a, '#fff', w]]) { q.strokeStyle = k; q.lineWidth = ww; q.beginPath(); q.moveTo(x0, y0); q.quadraticCurveTo(cx, cy, x1, y1); q.stroke(); } };
  if (kind === 'fir') { line(128, 252, 128, 130, 128, 10, 5, '#4a3a28'); for (let y = 240; y > 16; y -= 13) for (const e of [-1, 1]) { const w = (y / 250) * 100 * (0.75 + r() * 0.35) + 12, x1 = 128 + e * w, y1 = y - 16 - w * 0.32; line(128, y, 128 + e * w * 0.5, y - 6, x1, y1, 2.4, '#4a4030'); for (let k = 0; k < w / 3.4; k++) { const t = k / (w / 3.4), px = 128 + e * w * t, py = y - (16 + w * 0.32) * t * t - 4 * t; for (const m of [-1, 1]) { const l = 11 + r() * 8; line(px, py, px + e * l * 0.4, py + m * l * 0.5, px + e * l * 0.75, py + m * l * 0.8 - 3, 2.3, pal[r() * 4 | 0]); } } } }
  else if (kind === 'frond') { line(128, 255, 128, 130, 128, 6, 5, '#7f8a44'); for (let y = 246; y > 8; y -= 5) { const w = Math.sin(clamp((256 - y) / 250) * Math.PI * 0.86 + 0.25) * 110 + 8; for (const e of [-1, 1]) line(128, y, 128 + e * w * 0.55, y - 16, 128 + e * w, y - 22 + r() * 10, 3.5, pal[r() * 4 | 0]); } }
  else { const n = { cypress: 190, olive: 120, birch: 70 }[kind] || 50; for (let i = 0; i < n; i++) { const t = r() * 6.283, d = Math.sqrt(r()) * 98, x = 128 + Math.cos(t) * d, y = 128 + Math.sin(t) * d, l = ({ olive: 26, birch: 25, cypress: 20 }[kind] || 36) * (0.7 + r() * 0.6), w = l * ({ olive: 0.24, cypress: 0.3 }[kind] || 0.38), an = r() * 6.283; for (const [q, c] of [[g, pal[r() * pal.length | 0]], [a, '#fff']]) { q.save(); q.translate(x, y); q.rotate(an); q.fillStyle = c; q.beginPath(); q.moveTo(0, 0); q.quadraticCurveTo(l * 0.4, -w, l, 0); q.quadraticCurveTo(l * 0.4, w, 0, 0); q.fill(); if (q === g) { q.strokeStyle = 'rgba(230,240,190,.28)'; q.lineWidth = 1; q.beginPath(); q.moveTo(0, 0); q.lineTo(l * 0.9, 0); q.stroke(); } q.restore(); } } }
  const map = new THREE.CanvasTexture(col), alpha = new THREE.CanvasTexture(al); map.encoding = THREE.sRGBEncoding; map.anisotropy = 4; return { map, alpha }; });
const leafDepth = (kind) => geo('dep' + kind, () => new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, alphaMap: leafTex(kind).alpha, map: leafTex(kind).map, alphaTest: 0.36 }));
function cards(n, place, size, seed, flatK = 0) {   // облако карточек с листьями
  const P = [], N = [], T = [], K = [], I = [], r = mkRnd(seed), q = new THREE.Quaternion(), e = new THREE.Euler(), v = V3(0, 0, 0);
  for (let i = 0; i < n; i++) { const c = place(r, i / n), s = (c.s ? c.s * 1.25 : size) * (0.75 + r() * 0.5), b = P.length / 3; if (c.q) q.copy(c.q); else { e.set(r() * 3.1, r() * 6.3, r() * 3.1); q.setFromEuler(e); }
    for (const [x, y] of [[-0.5, -0.5], [0.5, -0.5], [0.5, 0.5], [-0.5, 0.5]]) { v.set(x * s, y * s, 0).applyQuaternion(q).add(c.p); P.push(v.x, v.y, v.z); N.push(c.n.x, c.n.y, c.n.z); T.push(x + 0.5, y + 0.5); K.push(c.k, c.k, c.k * 0.96); } I.push(b, b + 1, b + 2, b, b + 2, b + 3); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(T, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(K, 3)); g.setIndex(I); return g;
}
const blob = (blobs) => (r) => { const b = blobs[r() * blobs.length | 0], a = r() * 6.283, u = r() * 2 - 1, d = Math.pow(r(), 0.36), s = Math.sqrt(1 - u * u), x = Math.cos(a) * s * d, y = u * d, z = Math.sin(a) * s * d; return { p: V3(b[0] + x * b[3], b[1] + y * b[4], b[2] + z * b[5]), n: V3(x, y * 0.8 + 0.45, z).normalize(), k: 0.42 + 0.42 * d + 0.24 * (y * 0.5 + 0.5) }; };
function trunkG(k, pts, r0, r1, branches = []) { return geo('trunk' + k, () => { const gs = [], tube = (p, a, b) => { const cr = new THREE.CatmullRomCurve3(p.map((q) => V3(...q))), g = new THREE.TubeGeometry(cr, 14, 1, 9, false), ps = g.attributes.position, nr = g.attributes.normal; for (let i = 0; i < ps.count; i++) { const t = Math.floor(i / 10) / 14, rr = lerp(a, b, t), c = cr.getPointAt(Math.min(1, t)); ps.setXYZ(i, c.x + nr.getX(i) * rr, c.y + nr.getY(i) * rr, c.z + nr.getZ(i) * rr); } gs.push(g); }; tube(pts, r0, r1); for (const b of branches) tube(b, r1 * 1.1, r1 * 0.35); return THREE.BufferGeometryUtils.mergeBufferGeometries(gs); }); }
const barkT = { birch: () => geo('bkB', () => ctex(128, 512, (g) => { g.fillStyle = '#efece4'; g.fillRect(0, 0, 128, 512); const r = mkRnd(3); for (let i = 0; i < 90; i++) { g.fillStyle = `rgba(35,32,30,${0.5 + r() * 0.5})`; const w = 8 + r() * 46; g.beginPath(); g.ellipse(r() * 128, r() * 512, w / 2, 1.5 + r() * 3.5, 0, 0, 7); g.fill(); } g.fillStyle = 'rgba(60,54,48,.6)'; for (let i = 0; i < 40; i++) g.fillRect(r() * 128, 440 + r() * 72, 12 + r() * 20, 6 + r() * 14); })),
  brown: () => geo('bkN', () => ctex(128, 256, (g) => { g.fillStyle = '#6d5238'; g.fillRect(0, 0, 128, 256); const r = mkRnd(4); for (let i = 0; i < 420; i++) { g.fillStyle = r() < 0.5 ? 'rgba(35,24,14,.35)' : 'rgba(160,130,95,.25)'; g.fillRect(r() * 128, r() * 256, 2 + r() * 4, 14 + r() * 40); } })),
  palm: () => geo('bkP', () => ctex(64, 256, (g) => { for (let y = 0; y < 256; y += 16) { const gr = g.createLinearGradient(0, y, 0, y + 16); gr.addColorStop(0, '#a08a68'); gr.addColorStop(0.7, '#84704f'); gr.addColorStop(1, '#55442c'); g.fillStyle = gr; g.fillRect(0, y, 64, 16); } })) };
const frondG = (len, droop, up) => { const g = new THREE.PlaneGeometry(1, len, 4, 9); const p = g.attributes.position, n = g.attributes.normal; for (let i = 0; i < p.count; i++) { const x = p.getX(i), t = p.getY(i) / len + 0.5, w = 0.62 + 0.25 * Math.sin(t * 3.1), y = up * t * len - droop * t * t * len; p.setXYZ(i, x * w * 1.35, y - Math.abs(x) * 0.42, t * len * (1 - droop * 0.28 * t)); n.setXYZ(i, x * 0.5, 0.9, 0.35 * t); } return g; };
function palmLeaves(k, n, len, y0, x0, z0) { return geo('palmL' + k, () => { const gs = [], r = mkRnd(8); for (let i = 0; i < n; i++) { const t = i / n, g = frondG(len * (0.85 + r() * 0.25), lerp(0.25, 1.05, t), lerp(0.75, 0.12, t)); g.rotateY(i * 2.399); g.translate(x0, y0, z0); const c = new Float32Array(g.attributes.position.count * 3); const v = 0.62 + (1 - t) * 0.33; for (let j = 0; j < c.length; j += 3) { c[j] = v; c[j + 1] = v; c[j + 2] = v * 0.92; } g.setAttribute('color', new THREE.BufferAttribute(c, 3)); gs.push(g); } return THREE.BufferGeometryUtils.mergeBufferGeometries(gs); }); }
const TREE = {   // [ствол, кора, листва, текстура]
  birch: () => [trunkG('birch', [[0, -0.2, 0], [0.12, 2, 0.05], [0.05, 4.4, -0.05], [0.2, 7.2, 0.05]], 0.15, 0.04, [[[0.08, 3.2, 0], [0.8, 4.5, 0.3], [1.3, 5.2, 0.5]], [[0.06, 3.8, 0], [-0.7, 5, -0.2], [-1.2, 5.7, -0.5]], [[0.06, 4.4, 0], [0.1, 5.5, 0.8], [0.2, 6.1, 1.2]]]), barkT.birch, geo('cBirch', () => cards(330, blob([[0.1, 5.4, 0, 1.45, 2.3, 1.45], [0.9, 4.9, 0.3, 0.9, 1.1, 0.9], [-0.9, 5.3, -0.3, 0.9, 1.2, 0.9], [0.15, 7.1, 0, 0.75, 1.1, 0.75]]), 0.86, 3)), 'birch'],
  fir: () => [trunkG('fir', [[0, -0.2, 0], [0, 3, 0], [0.03, 6, 0], [0, 9, 0]], 0.17, 0.03), barkT.brown, geo('cFir', () => { const q = new THREE.Quaternion(), e = new THREE.Euler(0, 0, 0, 'YXZ'); const N = 27, per = 9; return cards(N * per, (r, t) => { const i = Math.round(t * N * per), l = Math.floor(i / per), k = l / (N - 1), R = (Math.pow(1 - k, 0.85) * 1.95 + 0.16) * (0.85 + r() * 0.3), a = (i % per) / per * 6.283 + l * 0.7 + r() * 0.4, y = 0.75 + k * 8.2 + r() * 0.2; e.set(-Math.PI / 2 - 0.62 + k * 0.75, a, (r() - 0.5) * 0.5); q.setFromEuler(e); return { p: V3(-Math.sin(a) * R * 0.5, y - R * 0.22, -Math.cos(a) * R * 0.5), n: V3(-Math.sin(a) * 0.8, 0.65, -Math.cos(a) * 0.8).normalize(), k: 0.55 + k * 0.35 + r() * 0.2, q: q.clone(), s: R }; }, 1, 5); }), 'fir'],
  cypress: () => [trunkG('cyp', [[0, -0.2, 0], [0, 1, 0], [0, 4, 0], [0, 6.6, 0]], 0.12, 0.03), barkT.brown, geo('cCyp', () => cards(300, (r) => { const y = Math.pow(r(), 0.9), a = r() * 6.283, R = Math.sin(clamp(y * 0.93 + 0.07) * Math.PI) ** 0.6 * 0.62 * (0.6 + r() * 0.45), x = Math.cos(a) * R, z = Math.sin(a) * R; return { p: V3(x, 0.5 + y * 6.8, z), n: V3(x * 1.6, 0.35, z * 1.6).normalize(), k: 0.45 + R * 0.75 }; }, 0.85, 6)), 'cypress'],
  olive: () => [trunkG('olv', [[0, -0.2, 0], [0.25, 0.7, 0.1], [-0.05, 1.5, 0], [0.15, 2.5, 0]], 0.24, 0.07, [[[0.1, 1.1, 0], [0.8, 1.9, 0.2], [1.2, 2.5, 0.3]], [[0, 1.3, 0], [-0.7, 2, -0.3], [-1.1, 2.5, -0.5]]]), barkT.brown, geo('cOlv', () => cards(300, blob([[0.1, 3.0, 0, 1.25, 0.9, 1.2], [1.2, 2.7, 0.3, 0.95, 0.7, 0.9], [-1.1, 2.8, -0.4, 1.0, 0.75, 0.95], [0.1, 2.7, 1.0, 0.8, 0.6, 0.8]]), 0.8, 7)), 'olive'],
  broad: () => [trunkG('brd', [[0, -0.3, 0], [0.1, 1.6, 0], [-0.1, 3.2, 0.1], [0.1, 4.8, 0]], 0.36, 0.12, [[[0, 2.6, 0], [1.5, 4.2, 0.4], [2.6, 5, 0.8]], [[0, 2.9, 0], [-1.5, 4.4, -0.3], [-2.6, 5.1, -0.6]], [[0, 3, 0], [0.3, 4.4, 1.6], [0.4, 5, 2.6]], [[0, 3, 0], [-0.2, 4.5, -1.6], [0, 5, -2.5]]]), barkT.brown, geo('cBrd', () => cards(520, blob([[0, 5.9, 0, 2.2, 1.35, 2.2], [2.2, 5.4, 0.6, 1.5, 0.95, 1.5], [-2.2, 5.5, -0.5, 1.6, 1.0, 1.6], [0.4, 5.3, 2.1, 1.5, 0.95, 1.5], [0, 5.4, -2.1, 1.5, 1.0, 1.5]]), 1.15, 9)), 'broad'],
  palm: () => [trunkG('plm', [[0, -0.3, 0], [0.28, 2, 0], [0.85, 4.6, 0.1], [1.7, 7.0, 0.15]], 0.2, 0.1), barkT.palm, palmLeaves('p', 21, 3.2, 7.0, 1.7, 0.15), 'frond'],
  date: () => [trunkG('dat', [[0, -0.3, 0], [0.03, 2, 0], [0, 4, 0], [0.05, 5.4, 0]], 0.3, 0.24), barkT.palm, palmLeaves('d', 34, 2.6, 5.4, 0.05, 0), 'frond']
};
const leafMat = (kind, hgt) => windMat('leaf' + kind, () => new THREE.MeshLambertMaterial({ map: leafTex(kind).map, alphaMap: leafTex(kind).alpha, alphaTest: 0.36, color: 0xc4c4c4, side: THREE.DoubleSide, vertexColors: true }), kind === 'frond' ? 0.16 : 0.1, hgt);
function plant(kind, list, H, par, shadow = true) {
  if (!list.length) return; const [tg, bark, lg, tex] = TREE[kind](), bm = geo('barkM' + kind, () => new THREE.MeshStandardMaterial({ map: bark(), roughness: 0.95 }));
  const a = setInst(new THREE.InstancedMesh(tg, bm, list.length), list, H), s0 = rnd; const b = setInst(new THREE.InstancedMesh(lg, leafMat(tex, 7), list.length), list, H, 0.13);
  a.castShadow = b.castShadow = shadow; a.receiveShadow = true; b.receiveShadow = false; if (shadow) b.customDepthMaterial = leafDepth(tex); par.add(a, b);
}
const bushG = () => geo('cBush', () => cards(90, blob([[0, 0.45, 0, 0.6, 0.42, 0.6], [0.45, 0.32, 0.1, 0.4, 0.3, 0.4], [-0.4, 0.34, -0.1, 0.42, 0.32, 0.42]]), 0.42, 11));

// дальний лес: простые кроны, но с тем же светом
const farG = (kind) => geo('far' + kind, () => { const gs = [], add = (g, lo, hi, y0, y1) => { g = g.index ? g.toNonIndexed() : g; const p = g.attributes.position, n = p.count, a = new Float32Array(n * 3), A = C(lo), Z = C(hi), c = new THREE.Color(); for (let i = 0; i < n; i++) { c.copy(A).lerp(Z, clamp((p.getY(i) - y0) / (y1 - y0))); a.set([c.r, c.g, c.b], i * 3); } g.setAttribute('color', new THREE.BufferAttribute(a, 3)); g.deleteAttribute('uv'); gs.push(g); };
  const lump = (x, y, z, rx, ry, s) => { const g = THREE.BufferGeometryUtils.mergeVertices(new THREE.IcosahedronGeometry(1, 2)), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const k = 0.72 + 0.55 * noise2(p.getX(i) * 2.2 + s, p.getY(i) * 2.2 + p.getZ(i) * 1.7 + s * 3); p.setXYZ(i, p.getX(i) * rx * k + x, p.getY(i) * ry * k + y, p.getZ(i) * rx * k + z); } g.computeVertexNormals(); return g; };
  if (kind === 'fir') { for (let i = 0; i < 6; i++) add(new THREE.ConeGeometry(2.0 - i * 0.3, 2.5, 9).translate(0, 1.9 + i * 1.25, 0), '#1c3a26', '#4c7f4e', 0.6, 9); }
  else if (kind === 'cypress') add(lump(0, 3.6, 0, 0.8, 3.8, 1), '#1f3f22', '#4a7a3e', 0, 7);
  else { const pl = { birch: ['#3f6a28', '#9cc458'], olive: ['#56663f', '#aab48c'], broad: ['#1f5a26', '#6cb04c'] }[kind] || ['#2f6a28', '#7cba57'], h = kind === 'olive' ? 2.6 : kind === 'broad' ? 5 : 4.9; add(new THREE.CylinderGeometry(0.1, 0.18, h, 6).translate(0, h / 2, 0), '#8d8474', '#8d8474', 0, 1); for (const [x, y, z, a, b, q] of kind === 'broad' ? [[0, 5.4, 0, 3.4, 2.4, 1], [2.4, 4.5, 0.6, 2.3, 1.8, 2], [-2.4, 4.6, -0.4, 2.4, 1.8, 3]] : kind === 'olive' ? [[0, 3, 0, 1.6, 1.1, 1], [1, 2.6, 0.3, 1.1, 0.8, 2]] : [[0, 4.7, 0, 2.0, 3.0, 1], [0.8, 3.9, 0.4, 1.6, 1.8, 2], [-0.8, 4.2, -0.3, 1.5, 1.9, 4]]) add(lump(x, y, z, a, b, q), pl[0], pl[1], h * 0.7, h * 1.5); }
  return THREE.BufferGeometryUtils.mergeBufferGeometries(gs); });
function plantFar(kind, list, H, par) { if (!list.length) return; if (kind === 'palm' || kind === 'date') { plant(kind, list, H, par, false); return; } const m = geo('farM', () => new THREE.MeshLambertMaterial({ vertexColors: true })); par.add(setInst(new THREE.InstancedMesh(farG(kind), m, list.length), list, H, 0.16)); }
