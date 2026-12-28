/* ===================== плащ: белый у всех, сияет от честности, пачкается от обмана ===================== */
const SPOTS = [[0.885, 0.24, 0.8], [0.085, 0.52, 1.0], [0.79, 0.68, 1.15], [0.13, 0.19, 0.66], [0.915, 0.55, 0.95], [0.22, 0.78, 1.15]];   // где на ткани проступают пятна: сначала на полах, которые видно спереди
const MATTE = '#dcd8cd';
function cloakMat(shine, stains) {   // stains — сила каждого пятна 0…1: одно пятно на плаще — один случай
  const f = fabric('weave', '#ffffff'), nm = f.nm.clone(); nm.needsUpdate = true; nm.repeat.set(16, 12); const k = clamp(shine), dirty = stains.reduce((a, b) => a + b, 0);
  const m = new THREE.MeshStandardMaterial({ color: C(MATTE).lerp(C('#ffffff'), k), side: THREE.DoubleSide, roughness: lerp(0.95, 0.4, k), normalMap: nm, normalScale: new THREE.Vector2(0.5, 0.5) });
  const st = Array.from({ length: 6 }, (_, i) => new THREE.Vector4(SPOTS[i][0], SPOTS[i][1], SPOTS[i][2] * 0.15, stains[i] || 0));
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, { uT: TIME, uSh: { value: k * (dirty > 0.4 ? 0.35 : 1) }, uSt: { value: st }, uTrim: { value: C(k > 0.66 ? '#e9b949' : k > 0.25 ? '#c9d3db' : '#aaa696') } });
    s.vertexShader = 'uniform float uT; varying vec2 vCu;\n' + s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      vCu = uv; float sw = uv.y * uv.y, ph = modelMatrix[3].x * 1.7 + modelMatrix[3].z;
      transformed.x += sin(uT * 1.3 + ph + position.y * 2.0) * 0.045 * sw; transformed.z += (sin(uT * 1.7 + ph + position.x * 4.0) * 0.05 - 0.03) * sw;`);
    s.fragmentShader = 'uniform float uT, uSh; uniform vec4 uSt[6]; uniform vec3 uTrim; varying vec2 vCu;\n' + GLSL_NOISE + s.fragmentShader.replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
      float nv = abs(dot(normal, normalize(vViewPosition))); float edge = min(min(vCu.x, 1.0 - vCu.x) * 3.2, 1.0 - vCu.y);
      float tr = (1.0 - smoothstep(0.028, 0.034, edge)) + (smoothstep(0.045, 0.049, edge) - smoothstep(0.055, 0.059, edge)); diffuseColor.rgb = mix(diffuseColor.rgb, uTrim, clamp(tr, 0.0, 1.0));
      vec3 rb = 0.5 + 0.5 * cos(6.2831 * (vec3(0.0, 0.33, 0.67) + nv * 1.3 + vCu.y * 1.1 + vCu.x * 0.9 + uT * 0.04)); diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * 0.72 + rb * 0.36, uSh * 0.55 * pow(1.0 - nv, 1.3));
      float dirt = 0.0; for (int i = 0; i < 6; i++) { vec4 q = uSt[i]; if (q.w <= 0.0) continue; vec2 d = (vCu - q.xy) * vec2(2.3, 1.15); float a = atan(d.y, d.x), rr = q.z * (0.72 + 0.62 * vn(vec2(a * 1.6 + float(i) * 7.0, float(i) * 3.1 + 2.0)) + 0.22 * vn(vCu * 60.0)); float l = length(d); float b = 1.0 - smoothstep(rr * 0.86, rr, l); b = max(b, (1.0 - smoothstep(rr * 0.16, rr * 0.2, length(d - vec2(rr * 1.25, -rr * 0.5)))) * 0.9); b = max(b, 1.0 - smoothstep(rr * 0.1, rr * 0.13, length(d + vec2(rr * 1.1, rr * 0.75)))); float rim = smoothstep(rr * 0.6, rr * 0.92, l) * b; dirt = max(dirt, b * q.w * (0.80 + 0.2 * rim)); }
      diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.045, 0.030, 0.018) * (0.8 + 0.6 * vn(vCu * 40.0)), dirt);
      totalEmissiveRadiance += diffuseColor.rgb * uSh * (0.10 + 0.26 * pow(1.0 - nv, 2.0)) * (1.0 - dirt);`);
  }; return m;
}
function cloakGeo(torn) { return geo('cloak' + torn, () => {   // плечи накрыты, спереди запахнут у шеи и расходится, книзу складки
  const U = 72, V = 30, P = [], T = [], I = [];
  for (let j = 0; j <= V; j++) for (let i = 0; i <= U; i++) { const u = i / U * 2 - 1, v = j / V; let r, y;
    if (v < 0.22) { const k = v / 0.22, a = k * Math.PI / 2; r = 0.155 + Math.sin(a) * 0.29; y = 0.70 - (1 - Math.cos(a)) * 0.15 - k * 0.03; }
    else { const k = (v - 0.22) / 0.78; r = 0.445 + k * 0.17 + Math.sin(k * Math.PI) * -0.015; y = 0.52 - k * 1.22; }
    const fall = sstep(0.15, 1, v), span = lerp(2.72, 2.16, sstep(0.05, 0.5, v)), th = u * span;
    r += (Math.sin(th * 9.5 + 0.6) * 0.03 + Math.sin(th * 4.2 + 1.3) * 0.022) * fall;
    if (torn && v > 0.8) y += Math.abs(Math.sin(i * 1.7) * Math.sin(i * 0.63)) * 0.26 * (v - 0.8) / 0.2;
    P.push(Math.sin(th) * r, y, -Math.cos(th) * r * lerp(0.86, 0.92, fall) - fall * 0.03); T.push(i / U, v); }
  for (let j = 0; j < V; j++) for (let i = 0; i < U; i++) { const a = j * (U + 1) + i; I.push(a, a + 1, a + U + 1, a + 1, a + U + 2, a + U + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(T, 2)); g.setIndex(I); g.computeVertexNormals(); return g; }); }
const hoodGeo = () => geo('hood', () => { const g = new THREE.SphereGeometry(0.21, 24, 16); const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i); p.setXYZ(i, x * 1.15, y * 0.52 + Math.abs(x) * 0.22, z * 0.72 - (y > 0 ? 0 : 0.03)); } g.computeVertexNormals(); const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, 0.5, 0.5); return g; });

/* ===================== ткани ===================== */
const FAB = {};
function fabric(kind, base, accent = '#ffffff') {
  const key = kind + base + accent; if (FAB[key]) return FAB[key];
  const N = 256, r = mkRnd(77), mkc = () => { const c = document.createElement('canvas'); c.width = c.height = N; return c; }, col = mkc(), hei = mkc(), g = col.getContext('2d'), h = hei.getContext('2d');
  const c0 = new THREE.Color(base), shade = (k) => c0.clone().multiplyScalar(k).getStyle();
  g.fillStyle = base; g.fillRect(0, 0, N, N); h.fillStyle = '#808080'; h.fillRect(0, 0, N, N);
  if (kind === 'knit') for (let x = 0; x < N; x += 8) for (let y = 0; y < N; y += 8) { g.fillStyle = shade(0.88 + ((x / 8 + y / 8) % 2) * 0.07); g.beginPath(); g.moveTo(x, y); g.lineTo(x + 4, y + 7); g.lineTo(x + 8, y); g.lineTo(x + 4, y + 3); g.fill(); h.fillStyle = '#c0c0c0'; h.fillRect(x + 1, y, 6, 6); h.fillStyle = '#505050'; h.fillRect(x, y, 1, 8); }
  if (kind === 'denim') { for (let i = -N; i < N * 2; i += 4) { g.strokeStyle = shade(i % 8 ? 1.14 : 0.85); g.lineWidth = 1.6; g.beginPath(); g.moveTo(i, 0); g.lineTo(i + N, N); g.stroke(); h.strokeStyle = i % 8 ? '#b0b0b0' : '#505050'; h.lineWidth = 1.6; h.beginPath(); h.moveTo(i, 0); h.lineTo(i + N, N); h.stroke(); } }
  if (kind === 'gingham') { const s = 32; for (let i = 0; i < N; i += s) { g.fillStyle = accent; g.globalAlpha = 0.45; g.fillRect(i, 0, s / 2, N); g.fillRect(0, i, N, s / 2); } g.globalAlpha = 1; for (let i = 0; i < N; i += 4) { h.fillStyle = '#707070'; h.fillRect(i, 0, 1, N); h.fillRect(0, i, N, 1); } }
  if (kind === 'weave' || kind === 'plain') for (let y = 0; y < N; y += 4) for (let x = 0; x < N; x += 4) { const a = (x / 4 + y / 4) % 2; h.fillStyle = a ? '#a8a8a8' : '#585858'; h.fillRect(x, y, 4, 4); g.fillStyle = shade((a ? 1 : 0.955) + (r() - 0.5) * 0.03); g.fillRect(x, y, 4, 4); }
  if (kind === 'sack') { for (let y = 0; y < N; y += 6) for (let x = 0; x < N; x += 6) { const a = (x / 6 + y / 6) % 2; g.fillStyle = shade((a ? 1.05 : 0.78) + (r() - 0.5) * 0.2); g.fillRect(x, y, 5, 5); h.fillStyle = a ? '#c8c8c8' : '#484848'; h.fillRect(x, y, 5, 5); } for (let i = 0; i < 26; i++) { g.fillStyle = `rgba(60,42,20,${0.05 + r() * 0.12})`; g.beginPath(); g.ellipse(r() * N, r() * N, 10 + r() * 34, 8 + r() * 20, r() * 3, 0, 7); g.fill(); } }
  if (kind === 'hair') for (let i = 0; i < 520; i++) { const x = r() * N; g.strokeStyle = shade(0.68 + r() * 0.7); g.lineWidth = 0.8 + r() * 1.6; g.beginPath(); g.moveTo(x, 0); g.bezierCurveTo(x + (r() - 0.5) * 14, N / 3, x + (r() - 0.5) * 14, N * 2 / 3, x, N); g.stroke(); h.strokeStyle = r() < 0.5 ? '#c8c8c8' : '#383838'; h.lineWidth = 1.2; h.beginPath(); h.moveTo(x, 0); h.lineTo(x, N); h.stroke(); }
  if (kind === 'lapti') for (let y = 0; y < N; y += 32) for (let x = 0; x < N; x += 32) { const a = (x + y) / 32 % 2; g.fillStyle = shade(a ? 1.1 : 0.72); g.fillRect(x + 1, y + 1, 30, 30); g.fillStyle = shade(a ? 0.9 : 0.6); for (let k = 0; k < 4; k++) a ? g.fillRect(x + 1, y + k * 8, 30, 1.5) : g.fillRect(x + k * 8, y + 1, 1.5, 30); h.fillStyle = a ? '#d0d0d0' : '#606060'; h.fillRect(x + 2, y + 2, 28, 28); }
  const map = new THREE.CanvasTexture(col); map.encoding = THREE.sRGBEncoding; map.wrapS = map.wrapT = THREE.RepeatWrapping; map.anisotropy = 4;
  return FAB[key] = { map, nm: normalFrom(hei, kind === 'hair' ? 3 : 2) };
}
const CLOTH = new Map();
function clothM(kind, base, accent = '#ffffff', rx = 4, ry = 3, rough = 0.85, ds = false, rot = 0) {
  const key = [kind, base, accent, rx, ry, rough, ds, rot].join(); if (CLOTH.has(key)) return CLOTH.get(key);
  const f = fabric(kind, base, accent), map = f.map.clone(), nm = f.nm.clone(); map.needsUpdate = nm.needsUpdate = true; map.repeat.set(rx, ry); nm.repeat.set(rx, ry); map.rotation = nm.rotation = rot;
  const m = new THREE.MeshStandardMaterial({ map, normalMap: nm, normalScale: new THREE.Vector2(0.6, 0.6), roughness: rough, side: ds ? THREE.DoubleSide : THREE.FrontSide }); CLOTH.set(key, m); return m;
}

/* ===================== человек ===================== */
const SKINS = ['#efbd97', '#dda077', '#b0764d', '#744a30'];
const HAIRS = ['#2a1d16', '#5a3520', '#8c5a2b', '#c99a4e', '#1a1a1d', '#9b9b9f', '#a3431f'];
const lathe = (k, prof, seg = 32) => geo(k, () => new THREE.LatheGeometry(prof.map(([r, y]) => new THREE.Vector2(Math.max(1e-4, r), y)), seg));
function capG(r1, r2, len, rs = 18) { return geo(`cap${r1}|${r2}|${len}|${rs}`, () => { const p = []; for (let i = 0; i <= 6; i++) { const a = -Math.PI / 2 + i / 6 * Math.PI / 2; p.push(new THREE.Vector2(Math.cos(a) * r2 + 1e-4, -len + Math.sin(a) * r2)); } for (let i = 1; i <= 6; i++) { const a = i / 6 * Math.PI / 2; p.push(new THREE.Vector2(Math.cos(a) * r1 + 1e-4, Math.sin(a) * r1)); } return new THREE.LatheGeometry(p, rs); }); }
const tubeG = (k, pts, r, seg = 18, rs = 8) => geo(k, () => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((p) => V3(...p))), seg, r, rs, false));
const OUTFIT = [{ max: 501, name: 'просто' }, { max: 1501, name: 'аккуратно' }, { max: 4001, name: 'дорого' }, { max: Infinity, name: 'роскошно' }];
const outfitOf = (m) => OUTFIT.findIndex((o) => m < o.max);
const ballR = (e) => e <= 500 ? 0 : Math.min(0.6, 0.12 + 0.1 * Math.log2(e / 500));   // гиря: до $500 в месяц её нет

function person(o) {   // o: tier 0…3, shine 0…1, stains [сила], ball (траты в месяц), fem, skin, hair, color, kid, freed
  const g = new THREE.Group(), tier = o.tier ?? 1, fem = !!o.fem, skin = SKINS[o.skin ?? 0], hairC = o.hair || HAIRS[0], col = o.color || '#3fa9ff', freed = !!o.freed;
  const lipC = fem ? '#c9505f' : '#b8604c', noseC = '#' + new THREE.Color(skin).multiplyScalar(0.9).getHexString();
  const lux = fem ? ['#8c1f4a', '#0f5a4e', '#3b2a78'][(o.look || 0) % 3] : ['#14504a', '#5a1626', '#17304f'][(o.look || 0) % 3];
  const wear = [
    { top: clothM('plain', col, '#fff', 3, 3), bot: clothM('denim', fem ? '#6a86ad' : '#4a6286', '#fff', 3, 3), belt: '#5b4631', shoe: '#f4f4f2', sole: '#e8e2d4', skirt: fem, roll: true },
    { top: clothM('knit', col, '#fff', 8, 4), bot: clothM('denim', fem ? '#35517e' : '#2f4468', '#fff', 3, 3), belt: '#6b4427', shoe: '#ffffff', sole: '#f3efe6', skirt: fem },
    { top: clothM('plain', '#2b3a55', '#fff', 4, 4), bot: clothM('plain', fem ? '#22304a' : '#7b8088', '#fff', 4, 3), belt: '#3a2416', shoe: '#5a3318', sole: '#22140b', suit: '#fbfbf8', tie: fem ? null : '#a3283a', skirt: fem },
    { top: clothM('plain', lux, '#fff', 5, 5, 0.42), bot: clothM('plain', lux, '#fff', 5, 4, 0.42), belt: '#c98f2e', shoe: fem ? '#d9b04a' : '#15110f', sole: '#0c0a09', suit: fem ? null : '#15161a', gold: true, skirt: fem }][tier];
  const S = o.kid ? 0.5 : 0.78, inner = grp(0, 0, 0, g); inner.scale.setScalar(S);
  const hips = joint(0, 0.94, 0, inner);
  mk(sphG(0.3, 26, 18), wear.bot, 0, 0.05, 0, hips).scale.set(0.925, 0.5, 0.7);
  const torso = joint(0, 0, 0, hips), chest = grp(0, -0.02, 0, torso);
  const prof = fem ? [[0, 0], [0.24, 0.01], [0.26, 0.1], [0.232, 0.24], [0.265, 0.38], [0.29, 0.48], [0.28, 0.56], [0.21, 0.64], [0.12, 0.68], [0, 0.69]] : [[0, 0], [0.25, 0.01], [0.285, 0.08], [0.295, 0.22], [0.305, 0.38], [0.325, 0.5], [0.315, 0.58], [0.24, 0.65], [0.13, 0.69], [0, 0.7]];
  mk(lathe('torso' + fem, prof, 36), wear.top, 0, 0, 0, chest).scale.set(1, 1, 0.72);
  if (wear.skirt) { const sk = geo('skirt' + (tier === 3), () => { const L = tier === 3 ? 0.82 : 0.6, q = new THREE.CylinderGeometry(0.262, 0.46, L, 72, 8, true).translate(0, -L / 2, 0), p = q.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), a = Math.atan2(z, x), t = -y / L, r = Math.hypot(x, z) * (1 + Math.sin(a * 14) * 0.035 * t); p.setXYZ(i, Math.cos(a) * r, y, Math.sin(a) * r); } q.computeVertexNormals(); return q; });
    const sm = tier === 3 ? clothM('plain', lux, '#fff', 6, 4, 0.4, true) : tier === 2 ? clothM('plain', '#22304a', '#fff', 6, 3, 0.8, true) : clothM('denim', tier ? '#35517e' : '#6a86ad', '#fff', 5, 2, 0.85, true); mk(sk, sm, 0, 0.13, 0, chest).scale.set(1.02, 1, 0.82); }
  vm(torG(0.268, 0.026, 8, 36), wear.belt, 0, 0.1, 0, chest, Math.PI / 2).scale.set(fem ? 0.92 : 1.02, 0.74, 1); vmm(rbox(0.075, 0.055, 0.02, 0.008), '#e9b949', 0, 0.1, fem ? 0.19 : 0.205, chest);
  if (wear.suit) {   // пиджак: рубашка в вырезе, лацканы, пуговицы, платок
    mk(geo('vshirt', () => { const q = new THREE.Shape(); q.moveTo(-0.115, 0); q.lineTo(0.115, 0); q.lineTo(0, -0.36); return new THREE.ExtrudeGeometry(q, { depth: 0.012, bevelEnabled: false }); }), VC, 0, 0.635, 0.196, chest, -0.075).userData.col = wear.suit;
    for (const e of [-1, 1]) { mk(geo('lapel' + e, () => { const q = new THREE.Shape(); q.moveTo(0, 0); q.lineTo(e * 0.1, -0.05); q.lineTo(e * 0.115, -0.13); q.lineTo(e * 0.08, -0.14); q.lineTo(e * -0.105, -0.38); q.lineTo(e * -0.115, -0.34); return new THREE.ExtrudeGeometry(q, { depth: 0.016, bevelEnabled: true, bevelSize: 0.004, bevelThickness: 0.004, bevelSegments: 2 }); }), wear.top, e * 0.115, 0.645, 0.205, chest, -0.075); mk(rbox(0.12, 0.07, 0.018, 0.008), VC, e * 0.06, 0.655, 0.14, chest, -0.5, e * 0.5, e * 0.5).userData.col = wear.suit; }
    for (let i = 0; i < 2; i++) vmm(sphG(0.018, 12, 8), wear.gold ? '#e9b949' : '#20242c', 0.012, 0.235 - i * 0.075, 0.226, chest); vm(rbox(0.075, 0.035, 0.014, 0.005), wear.gold ? '#e9b949' : '#ffffff', 0.15, 0.475, 0.2, chest, 0, 0.35, 0.08); }
  else vm(torG(0.125, 0.032, 10, 28), tier === 3 ? '#e9b949' : '#' + new THREE.Color(col).lerp(new THREE.Color('#ffffff'), 0.35).getHexString(), 0, 0.662, 0.005, chest, Math.PI / 2 - 0.25);
  if (tier === 3 && fem) for (let i = 0; i < 13; i++) { const a = (i - 6) * 0.2; vm(sphG(0.02, 10, 8), '#fff6e6', Math.sin(a) * 0.15, 0.635 - Math.cos(a) * 0.05, 0.02 + Math.cos(a) * 0.165, chest); }
  if (tier === 3 && !fem) vmm(torG(0.13, 0.011, 8, 30), '#e9b949', 0, 0.6, 0.075, chest, Math.PI / 2 - 0.95);
  if (wear.tie) { vm(rbox(0.06, 0.05, 0.03, 0.012), wear.tie, 0, 0.6, 0.216, chest, -0.2); mk(geo('tie', () => { const s = new THREE.Shape(); s.moveTo(-0.018, 0); s.lineTo(0.018, 0); s.lineTo(0.042, -0.32); s.lineTo(0, -0.38); s.lineTo(-0.042, -0.32); return new THREE.ExtrudeGeometry(s, { depth: 0.01, bevelEnabled: true, bevelSize: 0.004, bevelThickness: 0.004, bevelSegments: 2 }); }), VC, 0, 0.585, 0.216, chest, -0.075).scale.set(0.8, 0.82, 1), chest.children[chest.children.length - 1].userData.col = wear.tie; }
  vm(cylG(0.074, 0.086, 0.18, 18), skin, 0, 0.7, 0, chest);

  // голова
  const head = joint(0, 0.96, 0, torso); if (o.kid) head.scale.setScalar(1.22);
  vm(sphG(0.32, 40, 28), skin, 0, 0, 0, head).scale.set(1, 1.03, 0.98);
  const heavy = !o.kid && (o.ball || 0) > 2600, lids = [], tired = heavy && !freed ? -0.45 : -0.95;
  for (const s of [-1, 1]) {
    const e = grp(s * 0.115, 0.03, 0.265, head);
    vm(sphG(0.068, 20, 14), '#ffffff', 0, 0, 0, e).scale.set(1, 1.18, 0.55);
    const ic = o.iris || ['#5b3a29', '#3c7d5a', '#3d6fa8', '#2a1d14'][(o.skin ?? 0) === 3 ? 3 : (hairC.charCodeAt(1) + hairC.charCodeAt(4)) % 3];
    vm(sphG(0.049, 18, 12), '#' + new THREE.Color(ic).multiplyScalar(0.55).getHexString(), 0, -0.004, 0.028, e).scale.set(1, 1.12, 0.45); vm(sphG(0.041, 18, 12), ic, 0, -0.008, 0.034, e).scale.set(1, 1.12, 0.45);
    vm(sphG(0.024, 12, 10), '#0b0b0e', 0, -0.006, 0.05, e).scale.set(1, 1.05, 0.4); vm(sphG(0.016, 8, 6), '#ffffff', 0.018, 0.024, 0.057, e); vm(sphG(0.008, 6, 5), '#ffffff', -0.016, -0.022, 0.056, e);
    const lj = joint(0, 0, 0.005, e); lj.scale.set(1.06, 1.24, 0.74); const lr = joint(0, 0, 0, lj); vm(geo('lid', () => new THREE.SphereGeometry(0.0705, 20, 12, 0, Math.PI * 2, 0, Math.PI / 2)), skin, 0, 0, 0, lr); lr.rotation.x = tired; lids.push(lr);
    vm(torG(0.069, fem ? 0.009 : 0.005, 6, 18, Math.PI * 0.9), '#1d1412', 0, 0.012, 0.02, e, 0, 0, 0.16).scale.set(1, 1.18, 0.6);
    if (fem) for (const k of [0, 1]) vm(geo('lash', () => new THREE.ConeGeometry(0.008, 0.035, 5)), '#1d1412', s * (0.062 + k * 0.012), 0.07 - k * 0.02, 0.02, e, 0, 0, -s * (0.9 + k * 0.4));
    const sad = heavy && !freed ? 0.03 : 0; vm(tubeG('brow' + s + fem + sad, [[-0.055, 0.115 + (s > 0 ? sad : 0), 0.03], [0, 0.135, 0.036], [0.055, 0.115 + (s < 0 ? sad : 0), 0.03]], fem ? 0.011 : 0.016, 10, 6), hairC, 0, 0, 0, e);
    if (heavy && !freed) vm(torG(0.06, 0.006, 6, 14, Math.PI * 0.7), noseC, 0, -0.035, 0.026, e, 0, 0, Math.PI * 1.15);
    vm(sphG(0.058, 14, 10), '#f08f7d', s * 0.19, -0.082, 0.236, head).scale.set(1, 0.6, 0.35);
    vm(sphG(0.07, 16, 12), skin, s * 0.315, -0.02, 0, head).scale.set(0.5, 1, 0.8); vm(sphG(0.035, 10, 8), noseC, s * 0.332, -0.02, 0.012, head).scale.set(0.4, 1, 0.7);
  }
  vm(sphG(0.036, 14, 10), noseC, 0, -0.042, 0.312, head).scale.set(1, 0.85, 1.1);
  const happy = freed || !heavy; const mo = vm(torG(0.054, 0.0135, 8, 22, Math.PI), lipC, 0, happy ? -0.132 : -0.17, 0.274, head, 0, 0, happy ? Math.PI : 0); mo.scale.set(1, freed ? 0.95 : happy ? 0.75 : 0.4, 1);
  if (freed) vm(sphG(0.04, 14, 8), '#ffffff', 0, -0.143, 0.27, head).scale.set(1, 0.42, 0.5);
  const hm = clothM('hair', hairC, '#fff', 2, 2, 0.5, true), hmT = clothM('hair', hairC, '#fff', 2, 1, 0.5, false, Math.PI / 2);
  const cap = geo('hcap', () => new THREE.SphereGeometry(0.345, 36, 18, 0, Math.PI * 2, 0, Math.PI * 0.53)); mk(cap, hm, 0, 0.03, -0.03, head, -0.62);
  const rr = mkRnd(41 + (o.look || 0) * 97);
  if (false) {
    const sc = clothM('gingham', '#c9b48a', '#8c3b2e', 3, 3, 0.95, true); mk(geo('scarf', () => new THREE.SphereGeometry(0.368, 36, 20, 0, Math.PI * 2, 0, Math.PI * 0.62)), sc, 0, 0.02, -0.05, head, -0.34); mk(sphG(0.05, 12, 10), sc, 0, -0.32, 0.17, head); for (const s of [-1, 1]) mk(capG(0.03, 0.045, 0.16, 10), sc, s * 0.02, -0.33, 0.18, head, -0.2, 0, s * 0.45);
  } else if (fem) {
    for (let i = 0; i < 6; i++) { const t = i / 5; mk(sphG(0.105, 14, 10), hm, -0.21 + t * 0.42, 0.215 - Math.abs(t - 0.5) * 0.07, 0.225 - Math.abs(t - 0.5) * 0.05, head, 0, 0, 0.45 - t * 0.5).scale.set(0.95, 0.55, 0.55); }
    if ((o.look || 0) % 2) { mk(sphG(0.15, 20, 14), hm, 0, 0.36, -0.13, head).scale.set(1, 0.85, 1); mk(torG(0.09, 0.025, 8, 20), hm, 0, 0.3, -0.12, head, 1.3); for (const s of [-1, 1]) mk(tubeG('side' + s, [[s * 0.27, 0.12, 0.12], [s * 0.315, -0.02, 0.14], [s * 0.3, -0.16, 0.12]], 0.03, 12, 8), hmT, 0, 0, 0, head); }
    else { mk(geo('hback', () => new THREE.LatheGeometry([[0, -0.52], [0.2, -0.49], [0.29, -0.38], [0.33, -0.18], [0.345, 0.05], [0.3, 0.22], [0.12, 0.33], [0, 0.34]].map(([r, y]) => new THREE.Vector2(Math.max(r, 1e-4), y)), 32, Math.PI * 0.4, Math.PI * 1.2)), hm, 0, 0, -0.04, head).scale.set(1.05, 1, 0.85);
      for (const s of [-1, 1]) mk(tubeG('lock' + s, [[s * 0.26, 0.14, 0.1], [s * 0.315, -0.08, 0.12], [s * 0.29, -0.28, 0.13], [s * 0.31, -0.42, 0.12]], 0.06, 22, 10), hmT, 0, 0, 0, head);
      for (let i = 0; i < 7; i++) { const x = -0.24 + i * 0.08; mk(tubeG('bl' + i, [[x, 0.18, -0.24], [x * 1.1, -0.1, -0.31], [x * 1.05 + 0.02, -0.32, -0.28], [x * 1.1, -0.5, -0.24]], 0.05, 18, 8), hmT, 0, 0, 0, head); } }
    if (tier === 3) for (const e of [-1, 1]) { vmm(sphG(0.026, 10, 8), '#e9b949', e * 0.335, -0.1, 0.02, head); vm(sphG(0.022, 10, 8), '#fff6e6', e * 0.335, -0.145, 0.02, head); }
    if (tier <= 1) { for (let i = 0; i < 5; i++) { const a = i / 5 * 6.283; vm(sphG(0.028, 10, 8), '#ffffff', 0.25 + Math.cos(a) * 0.035, 0.2 + Math.sin(a) * 0.035, 0.17, head); } vm(sphG(0.022, 10, 8), '#ffc533', 0.258, 0.2, 0.188, head); }
  } else {
    const messy = 1; [[-0.2, 0.24, 0.18], [-0.07, 0.3, 0.2], [0.07, 0.3, 0.2], [0.2, 0.24, 0.18], [-0.27, 0.1, 0.05], [0.27, 0.1, 0.05], [-0.15, 0.32, -0.05], [0, 0.35, 0.02], [0.15, 0.32, -0.05], [-0.25, 0.2, -0.15], [0.25, 0.2, -0.15], [0, 0.28, -0.22], [-0.12, 0.18, -0.27], [0.12, 0.18, -0.27], [-0.13, 0.26, 0.22], [0.13, 0.26, 0.22]].forEach(([x, y, z], i) => { mk(sphG(0.1, 14, 10), hm, x, y, z, head, rr() * 0.6, rr() * 3, rr() * 0.6).scale.set((1 + (i % 3) * 0.12) * messy, 0.7, (1 + (i % 3) * 0.12) * messy); });
    for (const s of [-1, 1]) mk(rbox(0.03, 0.12, 0.07, 0.012), hm, s * 0.3, 0.05, 0.04, head);
    if (!o.kid && (o.look || 0) % 3 === 1) { const bl = 1; for (let i = 0; i < 9; i++) { const a = (i - 4) * 0.27; mk(sphG(0.07, 12, 9), hm, Math.sin(a) * 0.235, -0.2 - Math.cos(a) * 0.045 * bl, Math.cos(a) * 0.225, head).scale.set(0.95, 1.05 * bl, 0.7); } mk(tubeG('must', [[-0.09, -0.115, 0.285], [-0.04, -0.088, 0.31], [0, -0.095, 0.315], [0.04, -0.088, 0.31], [0.09, -0.115, 0.285]], 0.02, 14, 8), hmT, 0, 0, 0, head); }
    if (tier === 3) { for (const s of [-1, 1]) { vm(sphG(0.075, 18, 12), '#15181d', s * 0.09, 0.235, 0.27, head, -0.75).scale.set(1.05, 0.8, 0.3); } vmm(rbox(0.06, 0.016, 0.016, 0.006), '#e9b949', 0, 0.245, 0.285, head, -0.75); }   // тёмные очки подняты на лоб
  }

  // руки и ноги
  const limb = (s) => {
    const sh = joint(s * 0.325, 0.56, 0, torso); mk(capG(0.08, 0.066, 0.33), wear.top, 0, 0, 0, sh); sh.rotation.z = s * 0.09;
    const el = joint(0, -0.33, 0, sh), bare = wear.roll;
    if (bare) vm(capG(0.062, 0.05, 0.3), skin, 0, 0, 0, el); else mk(capG(0.067, 0.058, 0.26), wear.top, 0, 0, 0, el);
    mk(torG(bare ? 0.066 : 0.055, 0.022, 8, 20), wear.top, 0, bare ? -0.02 : -0.27, 0, el, Math.PI / 2);
    const hd = joint(0, -0.31, 0, el); vm(sphG(0.06, 16, 12), skin, 0, -0.03, 0, hd).scale.set(0.62, 1.05, 0.9); const fs = [];
    for (let f = 0; f < 4; f++) { const fg = grp(-s * 0.008, -0.078, (f - 1.5) * 0.022, hd); fg.rotation.set((f - 1.5) * -0.05, 0, -s * 0.28); vm(capG(0.0125, 0.0105, f === 0 || f === 3 ? 0.036 : 0.045, 10), skin, 0, 0, 0, fg); }
    const th = grp(-s * 0.01, -0.03, 0.045, hd); th.rotation.set(0.9, 0, -s * 0.3); vm(capG(0.014, 0.012, 0.04, 10), skin, 0, 0, 0, th);
    if (tier >= 2 && s < 0) vmm(torG(0.056, 0.012, 8, 20), '#e9b949', 0, -0.26, 0, el, Math.PI / 2);
    if (tier === 3 && s < 0) vmm(cylG(0.034, 0.034, 0.02, 18), '#f7e6b0', 0, -0.26, 0.06, el, Math.PI / 2);
    const legSkin = wear.skirt, legM = wear.bot, hp = joint(s * 0.125, 0.02, 0, hips);
    if (legSkin) vm(capG(0.112, 0.092, 0.45), skin, 0, 0, 0, hp); else mk(capG(0.12, 0.1, 0.45), legM, 0, 0, 0, hp);
    const kn = joint(0, -0.45, 0, hp); if (legSkin) vm(capG(0.092, 0.07, 0.42), skin, 0, 0, 0, kn); else { mk(capG(0.1, 0.084, 0.4), legM, 0, 0, 0, kn); mk(torG(0.082, 0.02, 8, 20), legM, 0, -0.37, 0, kn, Math.PI / 2); }
    const ft = grp(0, -0.43, 0, kn);
    if (wear.shoe === 'lapti') { const lm = clothM('lapti', '#c79c58', '#fff', 2, 1.4, 0.95); mk(sphG(0.1, 22, 14), lm, 0, -0.005, 0.055, ft).scale.set(1, 0.66, 1.75); vm(cylG(0.09, 0.075, 0.16, 16), '#e6dcc4', 0, 0.09, 0, ft); for (let i = 0; i < 3; i++) vm(torG(0.086, 0.009, 6, 18), '#8a6a35', 0, 0.045 + i * 0.05, 0, ft, Math.PI / 2 + (i % 2 ? 0.3 : -0.3)); }
    else { vm(sphG(0.1, 20, 14), wear.shoe, 0, -0.005, 0.06, ft).scale.set(0.95, 0.68, 1.75); if (tier <= 1) { for (let i = 0; i < 3; i++) vm(rbox(0.075, 0.012, 0.016, 0.004), tier ? col : '#e9b949', 0, 0.052 - i * 0.01, 0.025 + i * 0.04, ft); vm(sphG(0.07, 14, 10), '#f1ede4', 0, -0.012, 0.165, ft).scale.set(1, 0.6, 0.7); } if (tier <= 1) vm(torG(0.075, 0.02, 8, 18), '#ffffff', 0, 0.05, -0.005, ft, Math.PI / 2); }
    vm(geo('sole', () => new THREE.CylinderGeometry(0.102, 0.102, 0.05, 24).scale(1, 1, 1.85)), wear.sole, 0, -0.06, 0.065, ft);
    return { sh, el, hp, kn, hd };
  };
  const L = limb(-1), Rr = limb(1);
  if (tier >= 2 && !o.kid) { const b = grp(0, -0.1, 0, Rr.hd), lu = tier === 3, bm = lu ? geo('mono', () => new THREE.MeshStandardMaterial({ roughness: 0.55, map: ctex(128, 128, (q) => { q.fillStyle = '#5b3a22'; q.fillRect(0, 0, 128, 128); q.strokeStyle = q.fillStyle = '#c79a4b'; q.lineWidth = 2.4; for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) { const X = x * 32 + 16, Y = y * 32 + 16; if ((x + y) % 2) { q.beginPath(); q.moveTo(X, Y - 9); q.lineTo(X + 9, Y); q.lineTo(X, Y + 9); q.lineTo(X - 9, Y); q.closePath(); q.stroke(); } else for (let i = 0; i < 4; i++) { const a = i * 1.571; q.beginPath(); q.arc(X + Math.cos(a) * 5, Y + Math.sin(a) * 5, 3.4, 0, 7); q.fill(); } } }, [3, 3]) })) : STD2('#4a2f1f', 0.55);
    mk(boxG(0.13, lu ? 0.32 : 0.28, lu ? 0.46 : 0.42), bm, 0, -0.24, 0.01, b); vm(tubeG('hnd', [[0, -0.09, -0.07], [0, -0.03, -0.05], [0, -0.03, 0.05], [0, -0.09, 0.07]], 0.013, 12, 8), lu ? '#c98f4a' : '#241610', 0, 0, 0.01, b); for (const z of [-0.11, 0.13]) vmm(rbox(0.138, 0.05, 0.035, 0.006), '#d9b25a', 0, -0.2, z, b); }
  // гиря на цепи: размер — по тратам, на боку сумма; у выкупленного цепь порвана
  let ball = null; const BR = o.kid ? 0 : ballR(o.ball || 0);
  if (BR) { const bj = joint(0, 0, 0, g), m = vmm(sphG(1, 34, 24), '#3a4048', 0, BR, 0, bj); m.scale.setScalar(BR); vmm(torG(BR * 0.26, BR * 0.075, 8, 20), '#6a727b', 0, BR * 2.02, 0, bj); vmm(cylG(BR * 0.2, BR * 0.26, BR * 0.16, 18), '#4b5158', 0, BR * 1.93, 0, bj); vmm(cylG(BR * 0.62, BR * 0.66, 0.02, 28), '#2c3137', 0, 0.01, 0, bj);
    const tm = new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, map: ctex(320, 160, (q) => { q.clearRect(0, 0, 320, 160); q.textAlign = 'center'; q.fillStyle = '#f4efe2'; q.font = "800 78px 'Golos Text', Arial, sans-serif"; q.fillText('$' + nf(o.ball), 160, 82); q.font = "700 40px 'Golos Text', Arial, sans-serif"; q.fillStyle = '#d5cfbf'; q.fillText('в месяц', 160, 132); }) });
    const tg = new THREE.Mesh(geo('ballTxt', () => { const q = new THREE.SphereGeometry(1.012, 26, 12, Math.PI / 2 - 0.92, 1.84, Math.PI / 2 - 0.5, 0.92); return q; }), tm); tg.position.set(0, BR, 0); tg.scale.setScalar(BR); tg.userData.live = true; tg.renderOrder = 2; bj.add(tg);
    const lk = new THREE.InstancedMesh(geo('link', () => new THREE.TorusGeometry(0.036, 0.0115, 6, 14).scale(1, 0.72, 1)), geo('linkM', () => new THREE.MeshStandardMaterial({ color: C('#7a828b'), roughness: 0.35, metalness: 0.7, envMap: VCM.envMap })), 11); lk.frustumCulled = false; lk.castShadow = true; g.add(lk); vmm(torG(0.082, 0.02, 8, 22), '#5b636b', 0.098, 0.085, 0, g, Math.PI / 2);
    ball = { g: bj, r: BR, links: lk, free: freed, x: null, z: null }; }

  // плащ
  if (o.shine != null) { const cm = cloakMat(o.shine, o.stains || []), cj = grp(0, -0.02, 0, torso); const c = mk(cloakGeo(false), cm, 0, 0, 0, cj); c.userData.live = true; const hd = mk(hoodGeo(), cm, 0, 0.66, -0.2, cj, 0.25); hd.userData.live = true;
    const mc = o.shine > 0.66 ? '#e9b949' : o.shine > 0.25 ? '#dfe6ec' : '#9a9a92'; g.userData.cm = cm; for (const s of [-1, 1]) vmm(cylG(0.032, 0.032, 0.018, 20), mc, s * 0.08, 0.612, 0.2, cj, Math.PI / 2 - 0.35); vmm(tubeG('clasp', [[-0.075, 0.61, 0.21], [0, 0.575, 0.24], [0.075, 0.61, 0.21]], 0.009, 12, 6), mc, 0, 0, 0, cj); }
  bake(g);
  let aura = null; const cm0 = g.userData.cm; if (o.shine != null) { const dt = (o.stains || []).reduce((a, b) => a + b, 0), k = o.shine * (dt > 0.4 ? 0.2 : 1), H = o.kid ? 1.1 : 1.75; aura = glow(k > 0.66 ? '#fff0c4' : '#e6eeff', 1, 0, H * 0.52, -0.25, g, 0.06 + k * 0.5); aura.scale.set(H * (0.95 + k * 0.5), H * (1.45 + k * 0.45), 1); aura.userData.op = aura.material.opacity; }
  let soul = null; if (freed) { soul = grp(0, o.kid ? 1.35 : 2.05, 0, g); glow('#ffb84d', 1.0, 0, 0, 0, soul, 0.6); const sf = new THREE.Sprite(geo('soulM', () => new THREE.SpriteMaterial({ map: ctex(96, 128, (q) => { const pth = (k) => { q.beginPath(); q.moveTo(48, 128 - 122 * k); q.bezierCurveTo(48 + 14 * k, 128 - 86 * k, 48 + 40 * k, 128 - 62 * k, 48 + 32 * k, 128 - 28 * k); q.bezierCurveTo(48 + 24 * k, 128 - 2 * k, 48 - 24 * k, 128 - 2 * k, 48 - 32 * k, 128 - 28 * k); q.bezierCurveTo(48 - 40 * k, 128 - 58 * k, 48 - 10 * k, 128 - 76 * k, 48, 128 - 122 * k); q.fill(); }; q.shadowColor = '#ffb02e'; q.shadowBlur = 10; q.fillStyle = '#ffb02e'; pth(0.92); q.shadowBlur = 0; q.fillStyle = '#ffd662'; pth(0.68); q.fillStyle = '#fffbe6'; pth(0.4); }), transparent: true, depthWrite: false, fog: false, toneMapped: false }))); sf.scale.set(0.27, 0.36, 1); soul.add(sf); }
  g.userData = { kind: 'person', hips, torso, head, L, R: Rr, lids, tired, aura, soul, phase: rnd() * 6, blink: rnd() * 3, slouch: freed ? 0 : heavy ? 0.1 : 0, wave: 0, bag: tier >= 2 && !o.kid, ball, cm: cm0, S };
  if (ball) placeBall(g, 0);
  return g;
}
const STD2C = new Map(); const STD2 = (c, r = 0.7, m = 0) => { const k = c + r + m; if (!STD2C.has(k)) STD2C.set(k, STD(c, { r, m })); return STD2C.get(k); };
function animPerson(u, t, dt, night = 1) {   // дыхание, моргание, перенос веса; wave > 0 — машет рукой
  const a = t + u.phase * 3, b = Math.sin(a * 1.9);
  u.torso.rotation.set(u.slouch + b * 0.012, Math.sin(a * 0.45) * 0.05, Math.sin(a * 0.6) * 0.012); u.torso.scale.y = 1 + b * 0.008;
  u.head.rotation.set(-u.slouch * 0.6 + Math.sin(a * 0.7) * 0.035, Math.sin(a * 0.33) * 0.16, Math.sin(a * 0.5) * 0.03);
  u.L.sh.rotation.set(0.04 + b * 0.02, 0, -0.1); u.L.el.rotation.x = -0.28;
  if (u.wave > 0 && !u.bag) { u.wave -= dt; const k = sstep(0, 0.4, u.wave); u.R.sh.rotation.set(-0.45 * k + 0.04, 0, lerp(0.1, 2.35, k)); u.R.el.rotation.set(-0.28 * (1 - k), 0, (0.35 + Math.sin(t * 9) * 0.38) * k); } else { u.R.sh.rotation.set(0.04 - b * 0.02, 0, 0.1); u.R.el.rotation.set(-0.28, 0, 0); }
  u.blink -= dt; const bl = u.blink < 0.12 && u.blink > 0 ? 0.5 : u.tired; if (u.blink < 0) u.blink = 2.2 + Math.random() * 3.4; for (const l of u.lids) l.rotation.x = bl;
  if (u.aura) u.aura.material.opacity = u.aura.userData.op * (0.35 + 0.65 * night) * (0.9 + 0.1 * Math.sin(a * 1.2));
  if (u.soul) { u.soul.position.y = u.soulY ?? (u.soulY = u.soul.position.y); u.soul.position.y = u.soulY + Math.sin(a * 1.4) * 0.05; }
}

const _q0 = V3(0, 0, 0), _q1 = V3(0, 0, 0), _o3 = new THREE.Object3D();
function placeBall(g, dt) {   // гиря тянется следом, пока цепь натянута; координаты внутри человека, поэтому работает и на глобусе
  const u = g.userData, b = u.ball; if (!b) return; const ry = g.rotation.y, c = Math.cos(ry), s = Math.sin(ry), k = g.scale.x || 1, L = 0.5 + b.r, wx = g.position.x / k, wz = g.position.z / k, ax = wx + c * 0.1, az = wz - s * 0.1;   // k убирает масштаб
  if (b.x == null) { const q = b.r * 0.9 + 0.55; b.x = wx + c * q + s * -0.12; b.z = wz - s * q + c * -0.12; }
  let dx = b.x - ax, dz = b.z - az; const d = Math.hypot(dx, dz) || 1e-4, lim = b.free ? 9 : L; b.mv = 0; if (d > lim) { b.mv = d - lim; dx *= lim / d; dz *= lim / d; b.x = ax + dx; b.z = az + dz; }
  const rx = b.x - wx, rz = b.z - wz; b.g.position.set(rx * c - rz * s, 0, rx * s + rz * c); b.g.rotation.y = -ry;
  const p0 = _q0.set(0.1, 0.085, 0), p1 = _q1.set(b.g.position.x, 0, b.g.position.z), dl = Math.hypot(p1.x - p0.x, p1.z - p0.z) || 1, ux = (p1.x - p0.x) / dl, uz = (p1.z - p0.z) / dl, end = Math.max(0.08, dl - b.r * 0.96), n = 11; for (let i = 0; i < n; i++) { const t = (i + 0.5) / n, gap = b.free && t > 0.35 && t < 0.62, h = b.free ? 0.025 : lerp(0.085, b.r * 0.55, t) - Math.sin(t * Math.PI) * 0.07 * clamp((L - dl) * 3 + 0.4); _o3.position.set(p0.x + ux * end * t, Math.max(0.02, h), p0.z + uz * end * t); _o3.rotation.set(i % 2 ? Math.PI / 2 : 0, 0, 0); _o3.rotation.order = 'YXZ'; _o3.rotation.y = -Math.atan2(uz, ux); _o3.scale.setScalar(gap ? 0.0001 : clamp(end / n / 0.05, 0.75, 1.5)); _o3.updateMatrix(); b.links.setMatrixAt(i, _o3.matrix); } b.links.instanceMatrix.needsUpdate = true;
}
function walkPose(u, t, sp) { const a = Math.sin(t * 6.2 * sp + u.phase) * 0.5, h = u.ball && !u.ball.free ? clamp(u.ball.r * 1.6) : 0; u.L.hp.rotation.x = -a; u.R.hp.rotation.x = a; u.L.kn.rotation.x = Math.max(0, a) * 1.0 + 0.06; u.R.kn.rotation.x = Math.max(0, -a) * 1.0 + 0.06; u.L.sh.rotation.x = a * 0.6 - h * 0.3; if (!(u.wave > 0)) u.R.sh.rotation.x = -a * (u.bag ? 0.25 : 0.6) - h * 0.3; u.torso.rotation.x = 0.05 + h * 0.3; u.hips.position.y = 0.94 + Math.abs(Math.cos(t * 6.2 * sp + u.phase)) * 0.03 - 0.015; }
function standPose(u) { for (const s of [u.L, u.R]) { s.hp.rotation.x *= 0.85; s.kn.rotation.x *= 0.85; } u.hips.position.y += (0.94 - u.hips.position.y) * 0.2; }
function walkTo(g, to, t, dt) {   // идёт к месту и встаёт; с тяжёлой гирей — медленнее
  const u = g.userData, dx = to[0] - g.position.x, dz = to[1] - g.position.z, d = Math.hypot(dx, dz), v = u.ball && !u.ball.free ? lerp(1.9, 1.15, clamp(u.ball.r / 0.6)) : 2.0; const turn = (a) => { let q = a - g.rotation.y; q = Math.atan2(Math.sin(q), Math.cos(q)); g.rotation.y += q * (1 - Math.exp(-dt * 6)); };
  if (d > 0.06) { const st = Math.min(d, v * dt); g.position.x += dx / d * st; g.position.z += dz / d * st; turn(d > 0.25 ? Math.atan2(dx, dz) : to[2]); walkPose(u, t, v / 1.5); u.going = true; } else { u.going = false; turn(to[2]); standPose(u); }
  placeBall(g, dt); return u.going;
}
