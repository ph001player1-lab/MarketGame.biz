<script>
{
const $ = (s) => document.querySelector(s);
const nf = (v, d = 0) => Number(v).toLocaleString('ru-RU', { maximumFractionDigits: d, minimumFractionDigits: d });
const usd = (v) => (v < 0 ? '−' : '') + '$' + nf(Math.abs(Math.round(v)));
const plural = (n, a, b, c) => { const m = n % 10, h = n % 100; return m === 1 && h !== 11 ? a : m >= 2 && m <= 4 && (h < 12 || h > 14) ? b : c; };
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const small = Math.min(innerWidth, innerHeight) < 700 || matchMedia('(pointer: coarse)').matches;   // телефон: меньше травы и мельче тени
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const lerp = (a, b, k) => a + (b - a) * k;
const sstep = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };

if (!window.THREE || !THREE.OrbitControls || !THREE.BufferGeometryUtils) { document.body.insertAdjacentHTML('beforeend', '<p class="nogl">Не загрузилась 3D-графика. Обновите страницу.</p>'); throw new Error('no three'); }
let R;
try { R = new THREE.WebGLRenderer({ canvas: $('#cv'), antialias: true, powerPreference: 'high-performance' }); }
catch (e) { document.body.insertAdjacentHTML('beforeend', '<p class="nogl">Браузер не дал 3D-графику — попробуйте другой браузер или компьютер.</p>'); throw e; }
let pixelR = Math.min(devicePixelRatio || 1, small ? 1.5 : 1.75);
R.setPixelRatio(pixelR);
R.outputEncoding = THREE.sRGBEncoding; R.toneMapping = THREE.ACESFilmicToneMapping; R.toneMappingExposure = 1;
R.shadowMap.enabled = true; R.shadowMap.type = THREE.PCFSoftShadowMap;
const C = (h) => new THREE.Color(h).convertSRGBToLinear();
const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
const D2R = Math.PI / 180;
const mkRnd = (a) => () => (a = (a * 16807) % 2147483647) / 2147483647;
let rnd = mkRnd(12345);
const cam = new THREE.PerspectiveCamera(38, innerWidth / innerHeight, 0.25, 3000);
const TIME = { value: 0 };       // общее время для ветра, воды и плащей

/* ===================== материалы и текстуры ===================== */
function ctex(w, h, draw, rep = [1, 1]) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rep[0], rep[1]); t.anisotropy = Math.min(8, R.capabilities.getMaxAnisotropy()); return t;
}
const STD = (c, o = {}) => new THREE.MeshStandardMaterial({ color: C(c), roughness: o.r ?? 0.7, metalness: o.m ?? 0, ...(o.e ? { emissive: C(o.e), emissiveIntensity: o.ei ?? 1 } : {}),
  ...(o.t ? { transparent: true, opacity: o.t } : {}), ...(o.map ? { map: o.map } : {}), ...(o.side ? { side: o.side } : {}), ...(o.vc ? { vertexColors: true } : {}) });
// один материал на все гладкие цветные детали: цвет хранится в вершинах, поэтому человек из ста деталей рисуется за десяток вызовов
const VC = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.55 });
const VCM = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.28, metalness: 0.75 });
const winM = new THREE.MeshStandardMaterial({ color: C('#33424d'), roughness: 0.12, metalness: 0.2, emissive: C('#ffb35c'), emissiveIntensity: 1 });   // окна: свет внутри гаснет к утру
const glowTex = ctex(128, 128, (g) => { const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.22, 'rgba(255,255,255,.5)'); gr.addColorStop(0.55, 'rgba(255,255,255,.12)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 128, 128); });
const GLOWM = new Map();
function glow(color, size, x, y, z, par, op = 0.8) {
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color: C(color), transparent: true, opacity: op, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }));
  s.scale.set(size, size, 1); s.position.set(x, y, z); if (par) par.add(s); return s;
}

/* ===================== геометрия: помощники ===================== */
const GC = new Map(); const geo = (k, f) => { if (!GC.has(k)) GC.set(k, f()); return GC.get(k); };
function rrShape(w, h, r) { const s = new THREE.Shape(), x = -w / 2, y = -h / 2; r = Math.min(r, w / 2, h / 2);
  s.moveTo(x + r, y); s.lineTo(x + w - r, y); s.quadraticCurveTo(x + w, y, x + w, y + r); s.lineTo(x + w, y + h - r); s.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  s.lineTo(x + r, y + h); s.quadraticCurveTo(x, y + h, x, y + h - r); s.lineTo(x, y + r); s.quadraticCurveTo(x, y, x + r, y); return s; }
function rbox(w, h, d, r = 0.03, seg = 3) {   // скруглённый брус: кромки ловят свет, как у настоящих деталей
  return geo('rb' + [w, h, d, r, seg].map((v) => (+v).toFixed(3)).join('|'), () => {
    r = Math.max(0.002, Math.min(r, w / 2.2, h / 2.2, d / 2.2));
    const g = new THREE.ExtrudeGeometry(rrShape(w - 2 * r, h - 2 * r, r * 0.7), { depth: Math.max(0.001, d - 2 * r), bevelEnabled: true, bevelThickness: r, bevelSize: r, bevelSegments: seg, curveSegments: 4 });
    g.translate(0, 0, -(d - 2 * r) / 2); g.computeVertexNormals(); return g; });
}
function mk(g, mat, x, y, z, par, rx = 0, ry = 0, rz = 0) { const m = new THREE.Mesh(g, mat); m.position.set(x, y, z); m.rotation.set(rx, ry, rz); m.castShadow = true; m.receiveShadow = true; if (par) par.add(m); return m; }
function vm(g, color, x, y, z, par, rx, ry, rz) { const m = mk(g, VC, x, y, z, par, rx, ry, rz); m.userData.col = color; return m; }      // цветная деталь
function vmm(g, color, x, y, z, par, rx, ry, rz) { const m = mk(g, VCM, x, y, z, par, rx, ry, rz); m.userData.col = color; return m; }    // металлическая
const cylG = (rt, rb, h, s = 24, open = false) => new THREE.CylinderGeometry(rt, rb, h, s, 1, open);
const sphG = (r, ws = 20, hs = 14) => geo(`sp${r}|${ws}|${hs}`, () => new THREE.SphereGeometry(r, ws, hs));
const torG = (r, t, a = 8, b = 24, arc = Math.PI * 2) => new THREE.TorusGeometry(r, t, a, b, arc);
const boxG = (w, h, d) => geo(`bx${w}|${h}|${d}`, () => new THREE.BoxGeometry(w, h, d));
const grp = (x = 0, y = 0, z = 0, par) => { const g = new THREE.Group(); g.position.set(x, y, z); if (par) par.add(g); return g; };
const joint = (x, y, z, par) => { const g = grp(x, y, z, par); g.userData.joint = true; return g; };

// склейка: все неподвижные детали узла с одним материалом становятся одной сеткой
function bake(root) {
  root.updateMatrixWorld(true);
  const inv = root.matrixWorld.clone().invert(), by = new Map(), gone = [], m4 = new THREE.Matrix4();
  (function walk(o) { for (const c of [...o.children]) {
    if (c.userData.joint) { bake(c); continue; }
    if (c.isMesh && !c.isInstancedMesh && !c.userData.live) {
      const src = c.geometry, g = new THREE.BufferGeometry(); for (const k of ['position', 'normal', 'uv']) if (src.attributes[k]) g.setAttribute(k, src.attributes[k].clone());
      const n = g.attributes.position.count;
      if (!g.attributes.uv) g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(n * 2), 2));
      if (src.index) g.setIndex(src.index.clone()); else { const ix = new Uint32Array(n); for (let i = 0; i < n; i++) ix[i] = i; g.setIndex(new THREE.BufferAttribute(ix, 1)); }
      if (c.material.vertexColors) { if (src.attributes.color && !c.userData.col) g.setAttribute('color', src.attributes.color.clone()); else { const k = C(c.userData.col || '#ffffff'), a = new Float32Array(n * 3); for (let i = 0; i < n; i++) a.set([k.r, k.g, k.b], i * 3); g.setAttribute('color', new THREE.BufferAttribute(a, 3)); } }
      g.applyMatrix4(m4.multiplyMatrices(inv, c.matrixWorld));
      const key = c.material.uuid + c.castShadow + (c.renderOrder || 0); if (!by.has(key)) by.set(key, { mat: c.material, sh: c.castShadow, rc: c.receiveShadow, ro: c.renderOrder, gs: [] }); by.get(key).gs.push(g); gone.push(c);
    }
    walk(c); } })(root);
  for (const c of gone) { for (const k of [...c.children]) { if (k.userData.joint || k.isSprite || k.isLight || k.userData.live) { c.updateMatrix(); root.attach(k); } } if (c.parent) c.parent.remove(c); }
  for (const b of by.values()) { const g = b.gs.length > 1 ? THREE.BufferGeometryUtils.mergeBufferGeometries(b.gs, false) : b.gs[0]; if (!g) continue; const m = new THREE.Mesh(g, b.mat); m.castShadow = b.sh; m.receiveShadow = b.rc; m.renderOrder = b.ro; m.userData.own = true; root.add(m); }
  return root;
}
function dispose(o) { o.traverse((c) => { if (c.userData.own && c.geometry) c.geometry.dispose(); }); if (o.parent) o.parent.remove(o); }
function normalFrom(c, k = 2) {   // карта рельефа из серой высоты
  const w = c.width, h = c.height, src = c.getContext('2d').getImageData(0, 0, w, h).data, out = document.createElement('canvas'); out.width = w; out.height = h; const g = out.getContext('2d'), img = g.createImageData(w, h);
  const H = (x, y) => src[(((y + h) % h) * w + ((x + w) % w)) * 4] / 255;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const dx = (H(x + 1, y) - H(x - 1, y)) * k, dy = (H(x, y + 1) - H(x, y - 1)) * k, l = Math.hypot(dx, dy, 1), i = (y * w + x) * 4; img.data[i] = (-dx / l * 0.5 + 0.5) * 255; img.data[i + 1] = (dy / l * 0.5 + 0.5) * 255; img.data[i + 2] = (1 / l * 0.5 + 0.5) * 255; img.data[i + 3] = 255; }
  g.putImageData(img, 0, 0); const t = new THREE.CanvasTexture(out); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
}
// шум
const hash2 = (x, y) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); };
const noise2 = (x, y) => { const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi, u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf); return lerp(lerp(hash2(xi, yi), hash2(xi + 1, yi), u), lerp(hash2(xi, yi + 1), hash2(xi + 1, yi + 1), u), v); };
const fbm = (x, y, o = 4) => { let a = 0.5, s = 0; for (let i = 0; i < o; i++) { s += a * noise2(x, y); x = x * 2.03 + 11.3; y = y * 2.03 + 7.7; a *= 0.5; } return s; };
const GLSL_NOISE = 'float h21(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); } float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.0-2.0*f); return mix(mix(h21(i), h21(i+vec2(1,0)), f.x), mix(h21(i+vec2(0,1)), h21(i+vec2(1,1)), f.x), f.y); } float fbm(vec2 p){ float a = .5, s = 0.; for (int i = 0; i < 5; i++){ s += a * vn(p); p = p * 2.03 + 11.3; a *= .5; } return s; }\n';
