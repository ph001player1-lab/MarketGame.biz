/* ===================== модели ===================== */
const TEX = {
  tiles: ctex(256, 256, (g, w, h) => { for (let y = 0; y < 8; y++) { for (let x = 0; x < 8; x++) { const ox = (y % 2) * 16;
    const gr = g.createLinearGradient(0, y * 32, 0, y * 32 + 32); gr.addColorStop(0, '#7e3420'); gr.addColorStop(0.25, '#c45a36'); gr.addColorStop(0.85, '#d9744a'); gr.addColorStop(1, '#6e2c1a');
    g.fillStyle = gr; g.fillRect(x * 32 + ox, y * 32, 31, 32); g.fillRect(x * 32 + ox - 256, y * 32, 31, 32); } } }),
  planks: ctex(256, 256, (g) => { for (let i = 0; i < 8; i++) { g.fillStyle = ['#8a5a35', '#7c4f2e', '#956440', '#83563a'][i % 4]; g.fillRect(0, i * 32, 256, 31); g.fillStyle = 'rgba(0,0,0,.25)'; g.fillRect(0, i * 32 + 31, 256, 1);
    for (let k = 0; k < 30; k++) { g.fillStyle = `rgba(40,20,5,${0.05 + rnd() * 0.08})`; g.fillRect(rnd() * 256, i * 32 + rnd() * 30, 30 + rnd() * 60, 1); } } }),
  plaster: ctex(256, 256, (g) => { g.fillStyle = '#efe9df'; g.fillRect(0, 0, 256, 256); for (let k = 0; k < 2500; k++) { g.fillStyle = `rgba(${rnd() > 0.5 ? '255,255,255' : '120,110,95'},${rnd() * 0.08})`; g.fillRect(rnd() * 256, rnd() * 256, 2, 2); } }),
  solar: ctex(128, 128, (g) => { g.fillStyle = '#c9d2dc'; g.fillRect(0, 0, 128, 128); for (let y = 0; y < 6; y++) for (let x = 0; x < 4; x++) { const gr = g.createLinearGradient(x * 32, y * 21, x * 32 + 30, y * 21 + 20); gr.addColorStop(0, '#1d3f8f'); gr.addColorStop(1, '#0f2457');
    g.fillStyle = gr; g.fillRect(x * 32 + 1, y * 21 + 1, 30, 19); g.fillStyle = 'rgba(255,255,255,.12)'; g.fillRect(x * 32 + 15, y * 21 + 1, 1, 19); } }),
  bark: ctex(64, 256, (g) => { for (let y = 0; y < 256; y += 8) { g.fillStyle = y % 16 ? '#7d6448' : '#6a523a'; g.fillRect(0, y, 64, 8); g.fillStyle = 'rgba(30,20,10,.35)'; g.fillRect(0, y + 6, 64, 2); } }, [2, 6]),
  asphalt: ctex(64, 512, (g) => { g.fillStyle = '#3b3e42'; g.fillRect(0, 0, 64, 512); for (let k = 0; k < 900; k++) { g.fillStyle = `rgba(${rnd() > 0.5 ? 255 : 0},${rnd() > 0.5 ? 255 : 0},${rnd() > 0.5 ? 255 : 0},.05)`; g.fillRect(rnd() * 64, rnd() * 512, 1.5, 1.5); }
    g.fillStyle = '#e8e2c8'; for (let y = 0; y < 512; y += 128) g.fillRect(31, y, 2.4, 64); g.fillStyle = '#d8d8d0'; g.fillRect(3, 0, 1.6, 512); g.fillRect(59.4, 0, 1.6, 512); }),
  rows: ctex(64, 64, (g) => { g.fillStyle = '#5b3d26'; g.fillRect(0, 0, 64, 64); for (let i = 0; i < 4; i++) { g.fillStyle = '#4a3220'; g.fillRect(i * 16 + 10, 0, 6, 64); } for (let k = 0; k < 300; k++) { g.fillStyle = `rgba(0,0,0,${rnd() * 0.15})`; g.fillRect(rnd() * 64, rnd() * 64, 2, 2); } }),
  windows: ctex(128, 128, (g) => { g.fillStyle = '#d9d4c9'; g.fillRect(0, 0, 128, 128); for (let y = 0; y < 8; y++) for (let x = 0; x < 6; x++) { g.fillStyle = rnd() > 0.3 ? '#3d5263' : '#8aa5b8'; g.fillRect(x * 21 + 4, y * 16 + 4, 13, 9); } })
};

const M = {
  white: STD('#f1f3f5', { r: 0.35, m: 0.15 }), dark: STD('#2b3037', { r: 0.45, m: 0.4 }), black: STD('#16191d', { r: 0.6, m: 0.2 }), rubber: STD('#1c1d1f', { r: 0.92 }),
  orange: STD('#e8562a', { r: 0.38, m: 0.25 }), yellow: STD('#f2c14e', { r: 0.4, m: 0.3 }), steel: STD('#c3cad2', { r: 0.25, m: 0.85 }), chrome: STD('#e8edf2', { r: 0.12, m: 1 }),
  glass: STD('#9cc2d6', { r: 0.04, m: 0.3, t: 0.42 }), glassDark: STD('#1b2a36', { r: 0.05, m: 0.6, t: 0.82 }), visor: STD('#0a0e13', { r: 0.06, m: 0.8 }),
  lampW: STD('#fffbe8', { e: '#fff3c4', ei: 1.6 }), lampO: STD('#ffae3a', { e: '#ff8a1a', ei: 2 }), cyan: STD('#5ee8ff', { e: '#3fd6ff', ei: 2.2 }), red: STD('#ff3b30', { e: '#ff2a1f', ei: 1.4 }),
  plaster: STD('#ffffff', { r: 0.92, map: TEX.plaster }), wood: STD('#ffffff', { r: 0.75, map: TEX.planks }), woodDark: STD('#6b4428', { r: 0.7 }), concrete: STD('#bcb6ab', { r: 0.95 }),
  tiles: STD('#ffffff', { r: 0.7, map: TEX.tiles, side: THREE.DoubleSide }), solar: STD('#ffffff', { r: 0.25, m: 0.5, map: TEX.solar }),
  bark: STD('#ffffff', { r: 0.95, map: TEX.bark }), soil: STD('#ffffff', { r: 1, map: TEX.rows }), water: STD('#4fb4cf', { r: 0.08, m: 0.15, e: '#0d3d4c', ei: 0.5 }),
  skin: STD('#d9a77f', { r: 0.6 }), skin2: STD('#a8734e', { r: 0.6 }), hair: STD('#2a1e17', { r: 0.8 }), cloth: STD('#f6f4ee', { r: 0.95 }), terracotta: STD('#b8653f', { r: 0.85 })
};


function humanoid() {
  const g = new THREE.Group(), W = M.white, D = M.dark;
  const hips = joint(0, 0.96, 0, g); mk(rbox(0.32, 0.16, 0.2, 0.06), D, 0, 0, 0, hips);
  const torso = joint(0, 0.08, 0, hips);
  mk(rbox(0.38, 0.44, 0.23, 0.08), W, 0, 0.3, 0, torso); mk(rbox(0.3, 0.12, 0.2, 0.05), W, 0, 0.06, 0, torso);
  mk(rbox(0.22, 0.17, 0.02, 0.02), M.visor, 0, 0.36, 0.118, torso); mk(rbox(0.15, 0.012, 0.01, 0.004), M.cyan, 0, 0.26, 0.12, torso);
  mk(rbox(0.26, 0.34, 0.1, 0.04), D, 0, 0.3, -0.16, torso); mk(rbox(0.06, 0.06, 0.01, 0.01), M.cyan, 0.08, 0.42, -0.215, torso);
  mk(cylG(0.045, 0.05, 0.09, 14), D, 0, 0.56, 0, torso);
  const head = grp(0, 0.7, 0, torso); mk(rbox(0.21, 0.25, 0.23, 0.08), W, 0, 0, 0, head);
  mk(rbox(0.19, 0.09, 0.03, 0.03), M.visor, 0, 0.02, 0.112, head); for (const s of [-1, 1]) mk(rbox(0.04, 0.012, 0.01, 0.004), M.cyan, s * 0.045, 0.025, 0.128, head);
  for (const s of [-1, 1]) mk(cylG(0.035, 0.035, 0.03, 16).rotateZ(Math.PI / 2), D, s * 0.11, 0.0, 0, head);
  const limb = (side) => {
    const sh = joint(side * 0.245, 0.47, 0, torso); mk(sphG(0.065), D, 0, 0, 0, sh); mk(rbox(0.09, 0.27, 0.095, 0.035), W, 0, -0.16, 0, sh);
    const el = joint(0, -0.31, 0, sh); mk(sphG(0.045), D, 0, 0, 0, el); mk(rbox(0.078, 0.25, 0.085, 0.03), W, 0, -0.14, 0, el);
    const hd = grp(0, -0.29, 0, el); mk(rbox(0.075, 0.09, 0.035, 0.012), D, 0, -0.03, 0, hd);
    for (let i = 0; i < 4; i++) mk(rbox(0.014, 0.06, 0.016, 0.006), D, -0.027 + i * 0.018, -0.1, 0.004, hd);
    mk(rbox(0.014, 0.045, 0.016, 0.006), D, side * 0.045, -0.05, 0.012, hd, 0, 0, side * 0.5);
    const hp = joint(side * 0.1, -0.02, 0, hips); mk(sphG(0.06), D, 0, 0, 0, hp); mk(rbox(0.12, 0.38, 0.13, 0.045), W, 0, -0.22, 0, hp);
    const kn = joint(0, -0.44, 0, hp); mk(sphG(0.055), D, 0, 0, 0, kn); mk(rbox(0.1, 0.38, 0.11, 0.04), W, 0, -0.22, 0, kn); mk(rbox(0.08, 0.1, 0.03, 0.02), D, 0, -0.08, 0.055, kn);
    const ft = grp(0, -0.44, 0, kn); mk(rbox(0.11, 0.06, 0.25, 0.025), D, 0, -0.02, 0.04, ft);
    return { sh, el, hp, kn };
  };
  const L = limb(-1), Rr = limb(1);
  g.userData = { kind: 'humanoid', hips, torso, L, R: Rr, phase: rnd() * 6 };
  return g;
}
function poseWalk(u, t, sp = 1) { const a = Math.sin(t * 5.5 * sp + u.phase) * 0.55;
  u.L.hp.rotation.x = a; u.R.hp.rotation.x = -a; u.L.kn.rotation.x = Math.max(0, -a) * 0.9; u.R.kn.rotation.x = Math.max(0, a) * 0.9;
  u.L.sh.rotation.x = -a * 0.8; u.R.sh.rotation.x = a * 0.8; u.L.el.rotation.x = -0.25; u.R.el.rotation.x = -0.25; u.torso.rotation.x = 0.04; u.hips.position.y = 0.94 + Math.abs(Math.cos(t * 5.5 * sp + u.phase)) * 0.03; }
function poseWork(u, t) { const b = 0.9 + Math.sin(t * 2.2 + u.phase) * 0.15;
  u.torso.rotation.x = b; u.L.hp.rotation.x = -0.35; u.R.hp.rotation.x = -0.1; u.L.kn.rotation.x = 0.5; u.R.kn.rotation.x = 0.2; u.hips.position.y = 0.86;
  u.L.sh.rotation.x = -1.2 + Math.sin(t * 3 + u.phase) * 0.3; u.R.sh.rotation.x = -1.0 - Math.sin(t * 3 + u.phase) * 0.3; u.L.el.rotation.x = -0.4; u.R.el.rotation.x = -0.4; }
function poseIdle(u, t) { u.torso.rotation.x = Math.sin(t * 0.8 + u.phase) * 0.02; for (const s of [u.L, u.R]) { s.hp.rotation.x = 0; s.kn.rotation.x = 0; s.sh.rotation.x = 0.05; s.el.rotation.x = -0.1; } u.hips.position.y = 0.94; }


function hipRoof(w, d, ridge, h) {   // вальма: передний/задний скаты-трапеции и боковые треугольники, UV в метрах
  const x = w / 2, z = d / 2, rx = ridge / 2, P = [], U = [];
  const tri = (a, b, c, ua, ub, uc) => { P.push(...a, ...b, ...c); U.push(...ua, ...ub, ...uc); };
  const sl = Math.hypot(h, z), ss = Math.hypot(h, x - rx);
  const A = [-x, 0, z], B = [x, 0, z], Cc = [x, 0, -z], Dd = [-x, 0, -z], R1 = [-rx, h, 0], R2 = [rx, h, 0];
  tri(A, B, R2, [0, 0], [w, 0], [x + rx, sl]); tri(A, R2, R1, [0, 0], [x + rx, sl], [x - rx, sl]);
  tri(Cc, Dd, R1, [0, 0], [w, 0], [x + rx, sl]); tri(Cc, R1, R2, [0, 0], [x + rx, sl], [x - rx, sl]);
  tri(B, Cc, R2, [0, 0], [d, 0], [z, ss]); tri(Dd, A, R1, [0, 0], [d, 0], [z, ss]);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U.map((v) => v / 2.2), 2)); g.computeVertexNormals(); return g;
}
const ROOF_TINTS = ['#ffffff', '#d7e3ff', '#e8ffe0', '#fff0d0'];
const roofMats = ROOF_TINTS.map((t) => STD(t, { r: 0.7, map: TEX.tiles, side: THREE.DoubleSide }));
const balG = rbox(0.05, 0.7, 0.05, 0.015);
function house(seed = 0) {
  const g = new THREE.Group();
  mk(rbox(8.6, 0.55, 6.6, 0.05), M.concrete, 0, 0.27, 0, g);
  mk(rbox(8, 2.9, 6, 0.04), M.plaster, 0, 2.0, 0, g);
  mk(rbox(8.1, 0.14, 6.1, 0.03), M.woodDark, 0, 3.42, 0, g);
  const win = (x, z, ry, wide = 1.4) => { const w = grp(x, 2.05, z, g); w.rotation.y = ry;
    mk(rbox(wide + 0.16, 1.36, 0.14, 0.03), M.woodDark, 0, 0, 0.02, w); mk(rbox(wide, 1.2, 0.04, 0.01), winM, 0, 0, 0.06, w);
    mk(rbox(0.05, 1.2, 0.06, 0.01), M.woodDark, 0, 0, 0.08, w); mk(rbox(wide, 0.05, 0.06, 0.01), M.woodDark, 0, 0.12, 0.08, w);
    mk(rbox(wide + 0.36, 0.08, 0.26, 0.02), M.concrete, 0, -0.72, 0.1, w);
    for (const s of [-1, 1]) { const sh = mk(rbox(wide * 0.52, 1.36, 0.05, 0.015), M.wood, s * (wide * 0.78 + 0.06), 0, 0.06, w); for (let i = 0; i < 9; i++) mk(rbox(wide * 0.46, 0.025, 0.03, 0.008), M.woodDark, s * (wide * 0.78 + 0.06), -0.56 + i * 0.14, 0.09, w); } };
  win(-2.5, 3.0, 0); win(2.5, 3.0, 0); win(-2.2, -3.0, Math.PI); win(2.2, -3.0, Math.PI); win(4.0, 0, Math.PI / 2, 1.2); win(-4.0, 0, -Math.PI / 2, 1.2);
  const dr = grp(0, 1.62, 3.0, g); mk(rbox(1.2, 2.3, 0.14, 0.03), M.woodDark, 0, 0, 0.02, dr); mk(rbox(1.0, 2.15, 0.06, 0.02), M.wood, 0, -0.05, 0.07, dr);
  for (let i = 0; i < 3; i++) mk(rbox(0.8, 0.5, 0.02, 0.01), M.woodDark, 0, 0.55 - i * 0.65, 0.105, dr); mk(sphG(0.04, 10, 8), M.chrome, 0.38, -0.05, 0.13, dr);
  // веранда
  mk(rbox(8.6, 0.16, 2.5, 0.03), M.wood, 0, 0.62, 4.3, g);
  for (const x of [-4.1, -1.4, 1.4, 4.1]) { mk(cylG(0.1, 0.12, 2.9, 16), M.woodDark, x, 2.05, 5.35, g); mk(rbox(0.3, 0.12, 0.3, 0.03), M.concrete, x, 0.6, 5.35, g); }
  const rail = (x0, x1) => { mk(rbox(x1 - x0, 0.07, 0.09, 0.02), M.woodDark, (x0 + x1) / 2, 1.42, 5.4, g); const n = Math.round((x1 - x0) / 0.22);
    const im = new THREE.InstancedMesh(balG, M.woodDark, n); const m4 = new THREE.Matrix4(); for (let i = 0; i < n; i++) { m4.makeTranslation(x0 + 0.11 + i * 0.22, 1.05, 5.4); im.setMatrixAt(i, m4); } im.castShadow = true; g.add(im); };
  rail(-4.1, -0.7); rail(0.7, 4.1);
  for (let i = 0; i < 3; i++) mk(rbox(1.4, 0.15, 0.35, 0.03), M.concrete, 0, 0.47 - i * 0.16, 5.7 + i * 0.32, g);
  const roof = mk(hipRoof(10.2, 9.6, 3.6, 2.4), roofMats[seed % roofMats.length], 0, 3.5, 1.0, g);
  mk(cylG(0.11, 0.11, 3.7, 12).rotateZ(Math.PI / 2), M.terracotta, 0, 5.92, 1.0, g);
  for (const [x, z, w, d] of [[0, 5.8, 10.3, 0.12], [0, -3.8, 10.3, 0.12], [5.1, 1.0, 0.12, 9.7], [-5.1, 1.0, 0.12, 9.7]]) mk(rbox(w, 0.22, d, 0.03), M.woodDark, x, 3.48, z, g);
  // солнечные панели на заднем скате
  const pan = grp(0, 4.55, -1.45, g); pan.rotation.x = -Math.atan2(2.4, 4.8); for (const x of [-1.6, 0, 1.6]) mk(rbox(1.5, 0.05, 1.0, 0.015), M.solar, x, 0.08, 0, pan);
  // бак для воды, кондиционер, горшки
  const tank = grp(-3.2, 0, -4.2, g); for (const [x, z] of [[-0.5, -0.5], [0.5, -0.5], [-0.5, 0.5], [0.5, 0.5]]) mk(rbox(0.08, 1.6, 0.08, 0.02), M.steel, x, 0.8, z, tank);
  mk(cylG(0.62, 0.62, 1.2, 28), M.steel, 0, 2.2, 0, tank); mk(cylG(0.2, 0.62, 0.25, 28), M.steel, 0, 2.92, 0, tank);
  mk(rbox(0.8, 0.55, 0.3, 0.04), M.white, 4.2, 1.0, -1.5, g, 0, Math.PI / 2, 0);
  for (const x of [-3.6, 3.6]) { mk(cylG(0.22, 0.16, 0.4, 18), M.terracotta, x, 0.92, 5.0, g); const b = mk(sphG(0.34, 14, 10), STD('#3e8e43', { r: 0.9 }), x, 1.32, 5.0, g); b.scale.set(1, 0.85, 1); }
  return g;
}

const TEX2 = {
  lapti: ctex(64, 64, (g) => { g.fillStyle = '#b8955a'; g.fillRect(0, 0, 64, 64); for (let y = 0; y < 64; y += 8) for (let x = 0; x < 64; x += 8) { g.fillStyle = (x + y) % 16 ? '#8f6e3c' : '#d2b27a'; g.fillRect(x, y, 7, 7); } }),
  straw: ctex(128, 128, (g) => { g.fillStyle = '#b89a55'; g.fillRect(0, 0, 128, 128); for (let k = 0; k < 900; k++) { g.strokeStyle = ['#d9bd78', '#8f7338', '#c7a65f', '#6f5a2c'][k % 4]; g.lineWidth = 1; const x = rnd() * 128, y = rnd() * 128; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (rnd() - 0.5) * 4, y + 6 + rnd() * 8); g.stroke(); } }),
  bamboo: ctex(64, 64, (g) => { for (let x = 0; x < 64; x += 8) { g.fillStyle = x % 16 ? '#c9ab6d' : '#b59357'; g.fillRect(x, 0, 8, 64); g.fillStyle = 'rgba(60,40,10,.35)'; g.fillRect(x, 0, 1, 64); g.fillRect(x, 20 + (x % 24), 8, 2); } })
};

const strawM = STD('#ffffff', { r: 1, map: TEX2.straw, side: THREE.DoubleSide }), bambooM = STD('#ffffff', { r: 0.95, map: TEX2.bamboo });
function hut() {   // хижина на сваях: бамбук, соломенная крыша, лесенка
  const g = new THREE.Group();
  for (const [x, z] of [[-1.9, -1.9], [1.9, -1.9], [-1.9, 1.9], [1.9, 1.9], [0, -1.9], [0, 1.9]]) mk(cylG(0.09, 0.1, 1.3, 10), STD('#a8894f', { r: 0.9 }), x, 0.65, z, g);
  mk(rbox(4.4, 0.16, 4.4, 0.03), M.wood, 0, 1.36, 0, g);
  mk(rbox(3.6, 2.0, 3.4, 0.03), bambooM, 0, 2.44, -0.2, g);
  mk(rbox(0.9, 1.6, 0.06, 0.02), M.wood, 0, 2.2, 1.52, g); mk(rbox(0.7, 0.55, 0.06, 0.02), winM, 1.25, 2.6, 1.52, g); mk(rbox(0.7, 0.55, 0.06, 0.02), winM, -1.25, 2.6, 1.52, g); mk(rbox(0.78, 0.62, 0.04, 0.02), M.wood, 1.25, 2.6, 1.56, g, 0.5, 0, 0);
  mk(hipRoof(5.2, 5.0, 0.6, 2.2), strawM, 0, 3.4, -0.2, g);
  for (const s of [-1, 1]) mk(rbox(0.07, 1.8, 0.07, 0.02), STD('#a8894f'), s * 0.35, 0.8, 2.6, g, -0.55, 0, 0);
  for (let i = 0; i < 4; i++) mk(rbox(0.7, 0.05, 0.08, 0.02), STD('#a8894f'), 0, 0.3 + i * 0.32, 2.85 - i * 0.18, g);
  for (let i = 0; i < 3; i++) mk(rbox(4.2, 0.06, 0.06, 0.02), STD('#a8894f'), 0, 1.65 + i * 0.25, 2.15, g);
  return g;
}
function villa(big) {   // современная вилла: два объёма, стекло, деревянные ламели, бассейн; большая — с крылом, длинным бассейном и машиной
  const g = new THREE.Group(), slat = STD('#8a5a35', { r: 0.6 });
  mk(rbox(big ? 24 : 15, 0.45, 12, 0.05), M.concrete, big ? -4 : 0, 0.22, 0, g);
  mk(rbox(12, 3.2, 8, 0.05), M.plaster, 0, 2.05, 0, g);
  mk(rbox(10, 2.7, 0.08, 0.02), winM, -0.6, 1.95, 4.02, g);
  for (let i = 0; i < 7; i++) mk(rbox(0.07, 2.8, 0.1, 0.02), M.black, -5.6 + i * 1.66, 1.95, 4.05, g);
  mk(rbox(13.2, 0.32, 9.2, 0.05), M.white, 0.2, 3.8, 0.2, g);
  mk(rbox(9, 3.0, 7, 0.05), M.plaster, 1.4, 5.45, -0.4, g);
  for (let i = 0; i < 16; i++) mk(rbox(0.12, 2.6, 0.1, 0.02), slat, -2.4 + i * 0.32, 5.4, 3.18, g);
  mk(rbox(3.6, 2.4, 0.06, 0.02), winM, 4.0, 5.4, 3.12, g);
  mk(rbox(10, 0.3, 8, 0.05), M.white, 1.4, 7.1, -0.4, g);
  mk(rbox(4.2, 1.0, 0.05, 0.01), M.glass, -3.8, 4.45, 4.2, g);
  const pl = grp(0, 0, 8.2, g), pw = big ? 16 : 9;
  mk(rbox(pw + 1, 0.5, 4.4, 0.05), M.concrete, big ? -3.5 : 0, 0.25, 0, pl); mk(new THREE.PlaneGeometry(pw, 3.4).rotateX(-Math.PI / 2), M.water, big ? -3.5 : 0, 0.52, 0, pl);
  for (let i = 0; i < (big ? 4 : 2); i++) { const l = grp((big ? -9 : -2) + i * 3.2, 0.5, 3.2, pl); mk(rbox(0.7, 0.08, 1.9, 0.03), M.white, 0, 0.3, 0, l); mk(rbox(0.7, 0.08, 0.7, 0.03), M.white, 0, 0.53, -0.75, l, -0.7, 0, 0); }
  if (big) { mk(rbox(8, 3.2, 8, 0.05), M.plaster, -10.5, 2.05, 0, g); mk(rbox(8.6, 0.32, 8.6, 0.05), M.white, -10.5, 3.8, 0, g); mk(rbox(6.4, 2.4, 0.08, 0.02), winM, -10.5, 1.95, 4.02, g);
    const cr = car('#c8102e'); cr.position.set(9.5, 0.45, 3); cr.rotation.y = Math.PI / 2; g.add(cr); }
  return g;
}

function car(color) { const g = new THREE.Group(), b = STD(color, { r: 0.3, m: 0.5 });
  mk(rbox(4.3, 0.7, 1.8, 0.22), b, 0, 0.62, 0, g); mk(rbox(2.3, 0.62, 1.66, 0.25), winM, -0.2, 1.22, 0, g); mk(rbox(2.2, 0.08, 1.6, 0.05), b, -0.2, 1.54, 0, g);
  for (const s of [-1, 1]) { mk(rbox(0.06, 0.12, 0.36, 0.03), M.lampW, 2.15, 0.72, s * 0.6, g); mk(rbox(0.06, 0.12, 0.36, 0.03), M.red, -2.15, 0.72, s * 0.6, g); }
  const W = []; for (const [x, z] of [[1.35, -0.86], [1.35, 0.86], [-1.35, -0.86], [-1.35, 0.86]]) W.push(wheel(0.34, 0.22, M.steel, g, x, 0.34, z, 14));
  g.userData.wheels = W; return g; }
function tireGeo(R, W, lugs = 20) {
  const g = new THREE.CylinderGeometry(R, R, W, lugs * 8, 10, true), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i), a = Math.atan2(z, x), t = y / W + 0.5;
    const side = t < 0.5 ? 0 : 0.5, chev = Math.abs(t - 0.5) * 1.6, ph = (((a / (Math.PI * 2)) * lugs + chev + side) % 1 + 1) % 1;
    const edge = Math.max(0, Math.sin(Math.PI * t)), lug = ph < 0.38 && Math.abs(t - 0.5) > 0.04 ? 1 : 0;
    const rr = R * (0.9 + 0.1 * Math.pow(edge, 0.3)) + lug * R * 0.07 * Math.pow(edge, 0.4), k = rr / Math.hypot(x, z);
    p.setX(i, x * k); p.setZ(i, z * k);
  }
  g.computeVertexNormals(); g.rotateX(Math.PI / 2); return g;
}
function wheel(R, W, rimMat, par, x, y, z, lugs) {
  const w = grp(x, y, z, par), spin = grp(0, 0, 0, w);
  mk(tireGeo(R, W, lugs), M.rubber, 0, 0, 0, spin);
  mk(cylG(R * 0.86, R * 0.86, W * 0.96, 40).rotateX(Math.PI / 2), M.rubber, 0, 0, 0, spin);
  const rim = mk(cylG(R * 0.58, R * 0.58, W * 0.99, 36).rotateX(Math.PI / 2), rimMat, 0, 0, 0, spin);
  const dish = new THREE.LatheGeometry([new THREE.Vector2(R * 0.57, 0), new THREE.Vector2(R * 0.5, W * 0.12), new THREE.Vector2(R * 0.25, W * 0.22), new THREE.Vector2(R * 0.18, W * 0.3)], 36).rotateX(Math.PI / 2);
  mk(dish, rimMat, 0, 0, W * 0.5, spin); const d2 = mk(dish, rimMat, 0, 0, -W * 0.5, spin); d2.rotation.y = Math.PI;
  mk(cylG(R * 0.17, R * 0.17, W * 1.08, 24).rotateX(Math.PI / 2), M.dark, 0, 0, 0, spin);
  for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2; mk(cylG(R * 0.025, R * 0.025, W * 1.12, 8).rotateX(Math.PI / 2), M.chrome, Math.cos(a) * R * 0.12, Math.sin(a) * R * 0.12, 0, spin); }
  for (let i = 0; i < 10; i++) { const a = (i / 10) * Math.PI * 2; mk(sphG(R * 0.03, 8, 6), M.dark, Math.cos(a) * R * 0.42, Math.sin(a) * R * 0.42, W * 0.52, spin); }
  w.userData.spin = spin; w.userData.R = R; return w;
}


/* ---------- изба: сруб, резные наличники, причелины, крыльцо, труба ---------- */
const logT = ctex(256, 64, (g) => { g.fillStyle = '#9a6b3f'; g.fillRect(0, 0, 256, 64); const r = mkRnd(21); for (let i = 0; i < 130; i++) { g.strokeStyle = r() < 0.5 ? 'rgba(70,42,20,.35)' : 'rgba(205,160,105,.3)'; g.lineWidth = 0.8 + r() * 1.6; const y = r() * 64, x = r() * 256; g.beginPath(); g.moveTo(x, y); g.bezierCurveTo(x + 30, y + r() * 3, x + 60, y - r() * 3, x + 90 + r() * 60, y); g.stroke(); } for (let i = 0; i < 7; i++) { g.fillStyle = 'rgba(60,34,16,.6)'; g.beginPath(); g.ellipse(r() * 256, r() * 64, 5, 3, 0, 0, 7); g.fill(); } }, [2, 1]);
const shingleT = ctex(256, 256, (g) => { const r = mkRnd(6); for (let y = 0; y < 8; y++) for (let x = -1; x < 12; x++) { const v = 0.75 + r() * 0.4, c = new THREE.Color('#7a6a58').multiplyScalar(v); g.fillStyle = c.getStyle(); g.beginPath(); const X = x * 23 + (y % 2) * 11, Y = y * 32; g.moveTo(X, Y); g.lineTo(X + 22, Y); g.lineTo(X + 22, Y + 25); g.lineTo(X + 11, Y + 33); g.lineTo(X, Y + 25); g.fill(); g.fillStyle = 'rgba(0,0,0,.28)'; g.fillRect(X, Y, 1.5, 28); g.fillRect(X, Y, 23, 3); } }, [2.4, 1.6]);
const logM = new THREE.MeshStandardMaterial({ map: logT, roughness: 0.9 }), shingM = new THREE.MeshStandardMaterial({ map: shingleT, roughness: 0.95, side: THREE.DoubleSide });
function carvedWindow(x, y, z, ry, par, blue = '#2f7fb0') { const w = grp(x, y, z, par); w.rotation.y = ry; const wh = '#f6f1e4';
  mk(rbox(0.72, 0.95, 0.05, 0.01), winM, 0, 0, 0.02, w); vm(rbox(0.045, 0.95, 0.06, 0.01), wh, 0, 0, 0.05, w); vm(rbox(0.72, 0.045, 0.06, 0.01), wh, 0, 0.16, 0.05, w);
  for (const s of [-1, 1]) { vm(rbox(0.13, 1.15, 0.09, 0.02), wh, s * 0.42, 0, 0.04, w); vm(rbox(0.32, 1.02, 0.045, 0.012), blue, s * 0.68, 0, 0.03, w); for (const k of [-0.26, 0.26]) { vm(rbox(0.2, 0.36, 0.02, 0.008), '#4f9dcb', s * 0.68, k, 0.058, w); vm(sphG(0.045, 10, 8), wh, s * 0.68, k, 0.066, w).scale.z = 0.4; } for (let i = 0; i < 5; i++) vm(sphG(0.034, 10, 8), blue, s * 0.42, -0.44 + i * 0.22, 0.09, w).scale.z = 0.5; }
  vm(rbox(1.14, 0.1, 0.13, 0.02), wh, 0, -0.6, 0.05, w); for (let i = 0; i < 7; i++) vm(cylG(0.055, 0.055, 0.04, 14), wh, -0.42 + i * 0.14, -0.67, 0.05, w, Math.PI / 2);
  mk(geo('kok', () => { const s = new THREE.Shape(); s.moveTo(-0.6, 0); s.lineTo(0.6, 0); s.quadraticCurveTo(0.58, 0.14, 0.36, 0.16); s.quadraticCurveTo(0.2, 0.18, 0.13, 0.3); s.quadraticCurveTo(0.06, 0.42, 0, 0.44); s.quadraticCurveTo(-0.06, 0.42, -0.13, 0.3); s.quadraticCurveTo(-0.2, 0.18, -0.36, 0.16); s.quadraticCurveTo(-0.58, 0.14, -0.6, 0); return new THREE.ExtrudeGeometry(s, { depth: 0.07, bevelEnabled: true, bevelSize: 0.015, bevelThickness: 0.015, bevelSegments: 2, curveSegments: 10 }); }), VC, 0, 0.57, 0, w).userData.col = wh;
  for (const [a, b, r] of [[0, 0.17, 0.07], [-0.27, 0.07, 0.045], [0.27, 0.07, 0.045]]) { for (let i = 0; i < 6; i++) { const t = i / 6 * 6.283; vm(sphG(r * 0.42, 8, 6), blue, a + Math.cos(t) * r * 0.72, 0.57 + b + Math.sin(t) * r * 0.72, 0.09, w).scale.z = 0.5; } vm(sphG(r * 0.42, 8, 6), '#e8b43a', a, 0.57 + b, 0.095, w).scale.z = 0.5; }
  return w; }
function izba() {
  const g = new THREE.Group(), LX = 6.4, LZ = 5.2, r = 0.15, n = 10; mk(rbox(LX + 0.5, 0.5, LZ + 0.5, 0.06), M.concrete, 0, 0.2, 0, g);
  for (let i = 0; i < n; i++) { const y = 0.55 + i * r * 1.86; for (const s of [-1, 1]) { mk(cylG(r, r, LX + 0.7, 14).rotateZ(Math.PI / 2), logM, 0, y, s * LZ / 2, g); mk(cylG(r, r, LZ + 0.7, 14).rotateX(Math.PI / 2), logM, s * LX / 2, y + r * 0.93, 0, g); for (const e of [-1, 1]) { vm(cylG(r * 0.9, r * 0.9, 0.02, 14), '#d9b27c', e * (LX + 0.7) / 2 + e * 0.01, y, s * LZ / 2, g, 0, 0, Math.PI / 2); vm(cylG(r * 0.9, r * 0.9, 0.02, 14), '#d9b27c', s * LX / 2, y + r * 0.93, e * (LZ + 0.7) / 2 + e * 0.01, g, Math.PI / 2); } } }
  const top = 0.55 + n * r * 1.86, RH = 2.5, hx = LX / 2 + 0.55, sl = Math.hypot(RH, hx), an = Math.atan2(RH, hx);
  for (const s of [-1, 1]) { mk(rbox(sl + 0.35, 0.1, LZ + 1.6, 0.02), shingM, s * (hx / 2 + 0.06), top + RH / 2 - 0.06, 0.15, g, 0, 0, -s * an);
    mk(geo('gable', () => { const q = new THREE.Shape(); q.moveTo(-LX / 2 - 0.1, 0); q.lineTo(LX / 2 + 0.1, 0); q.lineTo(0, RH - 0.16); return new THREE.ExtrudeGeometry(q, { depth: 0.08, bevelEnabled: false }); }), M.wood, 0, top - 0.05, s * (LZ / 2 + 0.05) - 0.04, g);
    const bb = grp(0, top + RH + 0.02, LZ / 2 + 0.98, g); const b1 = grp(0, 0, 0, bb); b1.rotation.z = -s * an; vm(rbox(sl + 0.3, 0.22, 0.05, 0.015), '#f6f1e4', s * (sl / 2 + 0.05), -0.1, 0, b1); for (let i = 0; i < 17; i++) { vm(cylG(0.075, 0.075, 0.045, 14), '#f6f1e4', s * (0.2 + i * 0.235), -0.23, 0, b1, Math.PI / 2); vm(sphG(0.03, 8, 6), '#2f7fb0', s * (0.2 + i * 0.235), -0.2, 0.03, b1).scale.z = 0.5; } }
  vm(rbox(0.26, 0.9, 0.05, 0.02), '#f6f1e4', 0, top + RH - 0.45, LZ / 2 + 1.0, g); for (let i = 0; i < 8; i++) { const t = i / 8 * 6.283; vm(sphG(0.05, 8, 6), '#e8b43a', Math.cos(t) * 0.15, top + RH - 0.75 + Math.sin(t) * 0.15, LZ / 2 + 1.03, g).scale.z = 0.4; }
  mk(cylG(0.14, 0.14, LZ + 1.7, 12).rotateX(Math.PI / 2), logM, 0, top + RH + 0.08, 0.15, g);
  for (const x of [-2.05, 0, 2.05]) carvedWindow(x, 1.85, LZ / 2 + 0.17, 0, g); carvedWindow(0, top + 0.75, LZ / 2 + 0.1, 0, g).scale.setScalar(0.72); carvedWindow(LX / 2 + 0.17, 1.85, -1.1, Math.PI / 2, g);
  // крыльцо сбоку
  const p = grp(LX / 2 + 1.05, 0, 1.2, g); mk(rbox(1.8, 0.14, 1.9, 0.03), M.wood, 0, 0.62, 0, p); for (const [x, z] of [[0.8, -0.85], [0.8, 0.85]]) { mk(cylG(0.09, 0.1, 2.4, 14), logM, x, 1.8, z, p); vm(sphG(0.13, 14, 10), '#f6f1e4', x, 1.5, z, p).scale.y = 0.6; }
  for (const s of [-1, 1]) mk(rbox(2.4, 0.08, 1.45, 0.02), shingM, 0.05, 3.22, s * 0.58, p, s * 0.55); mk(rbox(0.9, 1.9, 0.08, 0.02), M.wood, -0.86, 1.65, 0, p, 0, Math.PI / 2); for (let i = 0; i < 3; i++) mk(rbox(0.36, 0.13, 1.3, 0.03), M.wood, 1.1 + i * 0.3, 0.46 - i * 0.17, 0, p); for (let i = 0; i < 6; i++) vm(cylG(0.03, 0.03, 0.6, 8), '#f6f1e4', -0.6 + i * 0.25, 1.0, 0.88, p); mk(rbox(1.6, 0.07, 0.1, 0.02), M.wood, 0, 1.33, 0.88, p);
  // труба и лавка с цветами
  const ch = grp(-1.4, top + RH - 1.0, -0.9, g); mk(rbox(0.62, 1.7, 0.62, 0.02), geo('brickM', () => new THREE.MeshStandardMaterial({ roughness: 0.95, map: ctex(128, 128, (q) => { q.fillStyle = '#cbbfae'; q.fillRect(0, 0, 128, 128); const e = mkRnd(2); for (let y = 0; y < 8; y++) for (let x = -1; x < 5; x++) { q.fillStyle = ['#a9512f', '#b7603a', '#984527'][e() * 3 | 0]; q.fillRect(x * 32 + (y % 2) * 16 + 1, y * 16 + 1, 30, 14); } }) })), 0, 0.4, 0, ch); vm(rbox(0.76, 0.14, 0.76, 0.02), '#8a8279', 0, 1.27, 0, ch); g.userData.smoke = [-1.4, top + RH + 0.5, -0.9];
  mk(rbox(2.6, 0.1, 0.42, 0.03), M.wood, -1.0, 0.62, LZ / 2 + 0.62, g); for (const x of [-2.1, 0.1]) mk(rbox(0.1, 0.5, 0.36, 0.02), M.wood, x, 0.34, LZ / 2 + 0.62, g);
  return g;
}
function houseOf(tier, biome, seed = 0) { const h = tier === 0 ? (biome === 'temperate' ? izba() : hut()) : tier === 1 ? house(seed) : tier === 2 ? villa(false) : mansion(); return bakeHouse(h); }
function bakeHouse(h) { h.traverse((o) => { if (o.isInstancedMesh) o.userData.live = true; }); const s = h.userData.smoke; bake(h); h.userData.smoke = s; return h; }
function mansion() {   // особняк: три этажа, портик с колоннами, крылья, купол, фонтан, большой бассейн, лимузин
  const g = new THREE.Group(), wall = STD2('#f3ead8', 0.9), trim = STD2('#ffffff', 0.7), slate = STD2('#3f4b5c', 0.8), st = STD2('#d9cfbd', 0.9);
  const block = (x, z, w, d, n) => { mk(rbox(w + 0.5, 0.6, d + 0.5, 0.05), st, x, 0.3, z, g); mk(rbox(w, n * 3.2, d, 0.04), wall, x, 0.6 + n * 1.6, z, g); for (let i = 1; i <= n; i++) mk(rbox(w + 0.3, 0.16, d + 0.3, 0.03), trim, x, 0.6 + i * 3.2 - (i === n ? 0.02 : 0.1), z, g); mk(rbox(w + 0.8, 0.28, d + 0.8, 0.05), trim, x, 0.75 + n * 3.2, z, g);
    const y = 0.9 + n * 3.2; mk(rbox(w + 0.5, 0.1, 0.16, 0.02), trim, x, y + 0.75, z + d / 2 + 0.2, g); const m = Math.round(w / 0.36); for (let i = 0; i <= m; i++) mk(rbox(0.1, 0.7, 0.1, 0.03), trim, x - w / 2 + i * w / m, y + 0.36, z + d / 2 + 0.2, g); };
  const win = (x, y, z, h = 1.9, arch) => { mk(rbox(1.36, h + 0.3, 0.1, 0.02), trim, x, y, z, g); mk(rbox(1.08, h, 0.06, 0.01), winM, x, y, z + 0.05, g); mk(rbox(0.05, h, 0.07, 0.01), trim, x, y, z + 0.06, g); mk(rbox(1.08, 0.05, 0.07, 0.01), trim, x, y + h * 0.15, z + 0.06, g); mk(rbox(1.6, 0.13, 0.24, 0.02), trim, x, y - h / 2 - 0.2, z + 0.05, g); if (arch) mk(new THREE.CylinderGeometry(0.68, 0.68, 0.12, 24, 1, false, -Math.PI / 2, Math.PI).rotateX(-Math.PI / 2), trim, x, y + h / 2 + 0.1, z, g); };
  block(0, 0, 11, 8, 3); block(-9, -0.8, 7, 6.6, 2); block(9, -0.8, 7, 6.6, 2);
  for (const x of [-4.2, 4.2]) for (let f = 0; f < 3; f++) win(x, 2.2 + f * 3.2, 4.02, 1.9, f === 2); for (const x of [-1.7, 1.7, 0]) { win(x, 8.6, 4.02, 1.9, 1); win(x, 5.4, 4.02, 2.1); } for (const s of [-1, 1]) for (const x of [7, 9, 11]) for (let f = 0; f < 2; f++) win(s * x, 2.2 + f * 3.2, 2.52, 1.9, f === 1);
  for (const x of [-3, -1.1, 1.1, 3]) { mk(cylG(0.3, 0.36, 6.4, 26), trim, x, 3.9, 6.4, g); mk(rbox(0.92, 0.24, 0.92, 0.04), trim, x, 0.75, 6.4, g); mk(cylG(0.46, 0.32, 0.3, 26), trim, x, 7.2, 6.4, g); mk(rbox(0.94, 0.16, 0.94, 0.03), trim, x, 7.42, 6.4, g); }
  mk(rbox(8, 0.6, 3.4, 0.05), st, 0, 0.3, 5.7, g); mk(rbox(7.6, 0.55, 3.2, 0.05), trim, 0, 7.75, 5.4, g); mk(geo('ped', () => { const q = new THREE.Shape(); q.moveTo(-4.1, 0); q.lineTo(4.1, 0); q.lineTo(0, 1.75); return new THREE.ExtrudeGeometry(q, { depth: 3.2, bevelEnabled: true, bevelSize: 0.08, bevelThickness: 0.08, bevelSegments: 2 }); }), trim, 0, 8.05, 3.9, g); vmm(torG(0.42, 0.07, 10, 30), '#e9b949', 0, 8.62, 7.24, g); vmm(sphG(0.2, 18, 12), '#e9b949', 0, 8.62, 7.24, g).scale.z = 0.4;
  mk(rbox(1.9, 3.0, 0.14, 0.03), STD2('#5a3318', 0.5), 0, 2.1, 4.05, g); mk(rbox(0.05, 2.9, 0.17, 0.01), STD2('#2e180b', 0.6), 0, 2.1, 4.06, g); for (const s of [-1, 1]) { vmm(sphG(0.07, 12, 8), '#e9b949', s * 0.18, 2.0, 4.18, g); mk(rbox(0.55, 2.3, 0.06, 0.01), winM, s * 1.4, 2.0, 4.05, g); } for (let i = 0; i < 4; i++) mk(rbox(5.2 + i * 0.5, 0.15, 0.5, 0.03), trim, 0, 0.5 - i * 0.14, 7.6 + i * 0.42, g);
  mk(cylG(2.5, 2.6, 1.1, 40), trim, 0, 11.4, -0.3, g); mk(geo('dome', () => new THREE.SphereGeometry(2.35, 40, 20, 0, 6.283, 0, Math.PI / 2)), slate, 0, 11.9, -0.3, g); vmm(cylG(0.3, 0.36, 0.7, 18), '#e9b949', 0, 14.5, -0.3, g); vmm(geo('spire', () => new THREE.ConeGeometry(0.14, 1.3, 14)), '#e9b949', 0, 15.4, -0.3, g); for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283; mk(rbox(0.5, 0.7, 0.08, 0.02), winM, Math.sin(a) * 2.54, 11.4, -0.3 + Math.cos(a) * 2.54, g, 0, a); }
  const f = grp(-5.2, 0, 12.2, g); mk(cylG(1.9, 2.0, 0.5, 40), st, 0, 0.25, 0, f); mk(cylG(1.68, 1.68, 0.1, 40), M.water, 0, 0.48, 0, f); mk(cylG(0.2, 0.28, 1.3, 18), trim, 0, 0.9, 0, f); mk(cylG(0.95, 0.3, 0.26, 32), trim, 0, 1.5, 0, f); mk(cylG(0.82, 0.82, 0.04, 32), M.water, 0, 1.63, 0, f); mk(cylG(0.09, 0.14, 0.7, 14), trim, 0, 1.95, 0, f); for (let i = 0; i < 10; i++) { const a = i / 10 * 6.283; mk(tubeG('jet' + i, [[0, 2.3, 0], [Math.cos(a) * 0.35, 2.75, Math.sin(a) * 0.35], [Math.cos(a) * 0.72, 2.2, Math.sin(a) * 0.72], [Math.cos(a) * 0.86, 1.6, Math.sin(a) * 0.86]], 0.022, 14, 5), geo('jetM', () => new THREE.MeshStandardMaterial({ color: C('#dff3fb'), transparent: true, opacity: 0.75, roughness: 0.1 })), 0, 0, 0, f); }
  const p = grp(7.6, 0, 11.6, g); mk(rbox(9.6, 0.5, 5.0, 0.05), M.concrete, 0, 0.12, 0, p); mk(new THREE.PlaneGeometry(8.4, 3.8).rotateX(-Math.PI / 2), M.water, 0, 0.39, 0, p); for (let i = 0; i < 3; i++) { const l = grp(-2.6 + i * 2.6, 0.38, -2.15, p); mk(rbox(0.7, 0.08, 1.5, 0.03), M.white, 0, 0.26, 0, l); mk(rbox(0.7, 0.08, 0.6, 0.03), M.white, 0, 0.44, -0.6, l, -0.7); }
  for (const x of [-6.6, -11, 6.2, 11.6]) { mk(cylG(0.42, 0.32, 0.6, 20), st, x, 0.3, 4.6, g); mk(sphG(0.62, 18, 12), STD2('#3c7a3a', 0.95), x, 1.1, 4.6, g); mk(sphG(0.4, 16, 10), STD2('#478a42', 0.95), x, 1.85, 4.6, g); }
  const cr = car('#15171b'); cr.scale.set(1.25, 1, 1); cr.position.set(-1.0, 0.02, 14.4); cr.rotation.y = 0.2; g.add(cr); return g;
}
const HOUSE_T = [{ max: 10000, name: 'изба' }, { max: 50000, name: 'дом' }, { max: 200000, name: 'вилла' }, { max: Infinity, name: 'особняк' }];
const houseTierOf = (c) => HOUSE_T.findIndex((h) => c < h.max);

/* ===================== мечты: чем займётся душа, когда выкупится ===================== */
const DREAMS = [{ id: 'love', t: 'проводить время с любимым человеком', n: 'столик' }, { id: 'party', t: 'тусить с друзьями', n: 'колонки' }, { id: 'science', t: 'заниматься наукой', n: 'доска' }, { id: 'paint', t: 'рисовать', n: 'мольберт' }, { id: 'music', t: 'играть музыку', n: 'гитара' }, { id: 'garden', t: 'растить сад', n: 'клумба' }, { id: 'kids', t: 'быть с детьми', n: 'змей' }, { id: 'dog', t: 'гулять с собакой', n: 'собака' }, { id: 'stars', t: 'смотреть на звёзды', n: 'телескоп' }, { id: 'travel', t: 'путешествовать', n: 'палатка' }, { id: 'books', t: 'читать книги', n: 'скамейка' }, { id: 'sea', t: 'ловить волну', n: 'доска' }];
function dreamProp(id) {
  const g = new THREE.Group(), wd = '#9a6a3c', wl = '#c08f58';
  if (id === 'paint') { for (const [x, z, rx, rz] of [[-0.3, 0, -0.12, -0.16], [0.3, 0, -0.12, 0.16], [0, -0.3, 0.32, 0]]) vm(rbox(0.045, 1.75, 0.045, 0.012), wd, x, 0.84, z, g, rx, 0, rz); vm(rbox(0.8, 0.05, 0.09, 0.015), wd, 0, 0.68, 0.09, g); const pt = mk(boxG(0.86, 0.64, 0.035), geo('paintM', () => new THREE.MeshStandardMaterial({ roughness: 0.8, map: ctex(256, 192, (q) => { const s = q.createLinearGradient(0, 0, 0, 110); s.addColorStop(0, '#4b5fa8'); s.addColorStop(0.6, '#f2a07c'); s.addColorStop(1, '#ffd89a'); q.fillStyle = s; q.fillRect(0, 0, 256, 192); q.fillStyle = '#fff2c4'; q.beginPath(); q.arc(150, 88, 17, 0, 7); q.fill(); q.fillStyle = '#5b5f8f'; q.beginPath(); q.moveTo(0, 110); q.lineTo(50, 66); q.lineTo(92, 104); q.lineTo(180, 78); q.lineTo(256, 112); q.fill(); q.fillStyle = '#3f6f8f'; q.fillRect(0, 108, 256, 40); const r = mkRnd(4); for (let i = 0; i < 40; i++) { q.fillStyle = `rgba(255,${190 + r() * 60 | 0},150,.6)`; q.fillRect(120 + r() * 60, 110 + r() * 36, 6 + r() * 16, 2); } for (let i = 0; i < 240; i++) { q.fillStyle = ['#4f8a3a', '#6fae48', '#e8c94a', '#d9573f', '#356a30'][r() * 5 | 0]; q.fillRect(r() * 256, 146 + r() * 46, 5, 8); } }) })), 0, 1.03, 0.1, g, -0.12); pt.userData.k = 1; const pl = grp(0.42, 0.72, 0.16, g); vm(cylG(0.13, 0.13, 0.015, 20), wl, 0, 0, 0, pl); ['#d9573f', '#f2c14e', '#3f7fd9', '#2f9e6b', '#ffffff'].forEach((c, i) => vm(sphG(0.026, 8, 6), c, Math.cos(i * 1.2) * 0.08, 0.012, Math.sin(i * 1.2) * 0.08, pl).scale.y = 0.4); }
  if (id === 'music') { vm(cylG(0.3, 0.34, 0.42, 20), '#8a6544', 0, 0.21, -0.1, g); vm(cylG(0.29, 0.29, 0.02, 20), '#d9b27c', 0, 0.425, -0.1, g); const t = grp(0.02, 0.5, 0.2, g); t.rotation.set(-0.32, 0.2, 0.1); const body = geo('gtr', () => { const s = new THREE.Shape(); s.moveTo(0, -0.28); s.bezierCurveTo(0.3, -0.28, 0.27, 0.0, 0.15, 0.03); s.bezierCurveTo(0.24, 0.1, 0.2, 0.26, 0, 0.26); s.bezierCurveTo(-0.2, 0.26, -0.24, 0.1, -0.15, 0.03); s.bezierCurveTo(-0.27, 0, -0.3, -0.28, 0, -0.28); return new THREE.ExtrudeGeometry(s, { depth: 0.08, bevelEnabled: true, bevelSize: 0.012, bevelThickness: 0.012, bevelSegments: 2, curveSegments: 16 }); }); vm(body, '#c8792f', 0, 0, 0, t); vm(cylG(0.07, 0.07, 0.005, 24), '#22150c', 0, 0.02, 0.094, t, Math.PI / 2); vm(torG(0.075, 0.008, 6, 24), '#f0d9a6', 0, 0.02, 0.095, t); vm(rbox(0.055, 0.62, 0.035, 0.008), '#3a2415', 0, 0.55, 0.085, t); vm(rbox(0.085, 0.16, 0.03, 0.01), '#5a3820', 0, 0.93, 0.08, t, 0.12); for (let i = 0; i < 4; i++) vm(cylG(0.003, 0.003, 0.98, 4), '#f1ead8', -0.018 + i * 0.012, 0.38, 0.108, t); vm(rbox(0.13, 0.03, 0.02, 0.005), '#3a2415', 0, -0.13, 0.1, t); }
  if (id === 'garden') { vm(rbox(1.3, 0.2, 0.62, 0.03), wd, 0, 0.1, 0, g); vm(rbox(1.2, 0.06, 0.52, 0.02), '#4a3220', 0, 0.2, 0, g); const r = mkRnd(12); for (let i = 0; i < 20; i++) { const x = -0.52 + r() * 1.04, z = -0.2 + r() * 0.4, h = 0.22 + r() * 0.3, c = ['#e8483f', '#f2c14e', '#d95f9f', '#ffffff', '#7a5fd0'][i % 5]; vm(cylG(0.008, 0.01, h, 5), '#4f8a35', x, 0.2 + h / 2, z, g); for (let k = 0; k < 6; k++) { const a = k / 6 * 6.283; vm(sphG(0.034, 8, 6), c, x + Math.cos(a) * 0.036, 0.21 + h, z + Math.sin(a) * 0.036, g).scale.y = 0.5; } vm(sphG(0.024, 8, 6), '#ffd23f', x, 0.225 + h, z, g); vm(sphG(0.05, 8, 5), '#5c9a3e', x + 0.03, 0.26, z, g).scale.set(1.3, 0.3, 0.7); } const c = grp(0.98, 0.15, 0.2, g); vmm(cylG(0.13, 0.15, 0.27, 22), '#7fb6c4', 0, 0, 0, c); vmm(tubeG('spout', [[0.12, -0.05, 0], [0.24, 0.05, 0], [0.33, 0.2, 0]], 0.022), '#7fb6c4', 0, 0, 0, c); vmm(cylG(0.055, 0.025, 0.05, 14), '#7fb6c4', 0.345, 0.225, 0, c, 0, 0, -0.6); vmm(torG(0.12, 0.013, 8, 22, Math.PI), '#7fb6c4', -0.02, 0.13, 0, c); }
  if (id === 'kids') { const k = joint(0.7, 3.5, -1.6, g); k.userData.kite = 1; const sh = geo('kite', () => { const q = new THREE.BufferGeometry(), a = [0, 0.75, 0, 0.5, 0.15, 0, 0, 0.1, 0.12, 0, 0.75, 0, 0, 0.1, 0.12, -0.5, 0.15, 0, 0.5, 0.15, 0, 0, -0.75, 0, 0, 0.1, 0.12, 0, 0.1, 0.12, 0, -0.75, 0, -0.5, 0.15, 0], cs = ['#e8483f', '#f2c14e', '#3f8fd9', '#2f9e6b'], col = []; for (let i = 0; i < 12; i++) { const c = C(cs[i / 3 | 0]); col.push(c.r, c.g, c.b); } q.setAttribute('position', new THREE.Float32BufferAttribute(a, 3)); q.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); q.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(24), 2)); q.computeVertexNormals(); return q; }); const km = mk(sh, geo('kiteM', () => new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide, roughness: 0.8 })), 0, 0, 0, k); km.castShadow = false; for (let i = 0; i < 6; i++) vm(rbox(0.13, 0.05, 0.02, 0.008), ['#e8483f', '#f2c14e', '#3f8fd9'][i % 3], Math.sin(i * 1.1) * 0.09, -0.86 - i * 0.16, 0, k, 0, 0, i % 2 ? 0.5 : -0.5); vm(sphG(0.17, 22, 16), '#e8483f', 0, 0.17, 0.2, g); vm(torG(0.171, 0.018, 8, 30), '#ffffff', 0, 0.17, 0.2, g, 0.4, 0.5); vm(tubeG('kst', [[-0.9, 1.0, 0.2], [-0.2, 1.9, -0.6], [0.7, 3.4, -1.6]], 0.004, 20, 4), '#f1ead8', 0, 0, 0, g); }
  if (id === 'dog') { const fur = '#d9a05a', lt = '#f6ead2'; const b = joint(0, 0, 0, g); b.userData.dog = 1; vm(sphG(0.2, 24, 18), fur, 0, 0.42, -0.08, b).scale.set(0.92, 1.0, 1.35); vm(sphG(0.15, 20, 14), lt, 0, 0.4, 0.1, b).scale.set(0.85, 1.15, 0.75); for (const [x, z] of [[-0.1, 0.12], [0.1, 0.12], [-0.11, -0.26], [0.11, -0.26]]) { vm(capG(0.055, 0.045, 0.24, 12), fur, x, 0.31, z, b); vm(sphG(0.055, 12, 8), lt, x, 0.045, z + 0.025, b).scale.set(1, 0.7, 1.25); } const h = joint(0, 0.68, 0.2, b); h.userData.head = 1; vm(sphG(0.165, 26, 20), fur, 0, 0, 0, h).scale.set(1, 0.95, 0.95); vm(sphG(0.09, 18, 12), lt, 0, -0.045, 0.13, h).scale.set(1, 0.75, 1.0); vm(sphG(0.032, 12, 8), '#1a1412', 0, -0.012, 0.215, h).scale.set(1.2, 0.8, 0.8); for (const s of [-1, 1]) { vm(sphG(0.028, 12, 8), '#17110e', s * 0.066, 0.045, 0.138, h); vm(sphG(0.009, 6, 5), '#ffffff', s * 0.066 + 0.009, 0.055, 0.162, h); vm(sphG(0.075, 14, 10), '#a86f36', s * 0.155, 0.02, -0.01, h, 0, 0, s * 0.35).scale.set(0.42, 1.25, 0.8); } vm(sphG(0.03, 10, 8), '#e8707a', 0.01, -0.1, 0.17, h).scale.set(0.9, 0.35, 1.3); vm(torG(0.125, 0.018, 8, 24), '#d7263d', 0, 0.56, 0.13, b, Math.PI / 2 - 0.55); vmm(sphG(0.026, 10, 8), '#e9b949', 0, 0.49, 0.25, b); const t = joint(0, 0.52, -0.33, b); t.userData.tail = 1; vm(tubeG('tail', [[0, 0, 0], [0, 0.1, -0.09], [0, 0.22, -0.08], [0, 0.28, 0]], 0.036, 14, 8), fur, 0, 0, 0, t); vm(sphG(0.045, 10, 8), lt, 0, 0.28, 0.005, t); }
  if (id === 'stars') { const h = grp(0, 1.16, 0, g); for (let i = 0; i < 3; i++) { const a = i / 3 * 6.283 + 0.5; vm(cylG(0.018, 0.022, 1.22, 8), wd, Math.cos(a) * 0.24, 0.56, Math.sin(a) * 0.24, g, Math.sin(a) * 0.4, 0, -Math.cos(a) * -0.4); } vmm(cylG(0.06, 0.07, 0.1, 16), '#3a4048', 0, -0.02, 0, h); const t = grp(0, 0.1, 0, h); t.rotation.set(0.72, 0.42, 0); vm(cylG(0.085, 0.085, 0.8, 24), '#f1f3f5', 0, 0, 0.1, t, Math.PI / 2); vm(cylG(0.1, 0.095, 0.18, 24), '#2a3f6f', 0, 0, -0.42, t, Math.PI / 2); vm(cylG(0.04, 0.045, 0.16, 18), '#23272d', 0, 0, 0.56, t, Math.PI / 2); vmm(torG(0.088, 0.012, 8, 24), '#e9b949', 0, 0, 0.25, t); vmm(torG(0.088, 0.012, 8, 24), '#e9b949', 0, 0, -0.1, t); vm(cylG(0.015, 0.015, 0.25, 10), '#23272d', 0, 0.12, 0.1, t, Math.PI / 2); }
  if (id === 'travel') { const s = geo('tent', () => { const q = new THREE.BufferGeometry(), w = 0.95, h = 1.2, l = 0.95, v = [-w, 0, l, 0, h, l * 0.9, 0, h, -l * 0.9, -w, 0, l, 0, h, -l * 0.9, -w, 0, -l, w, 0, l, 0, h, -l * 0.9, 0, h, l * 0.9, w, 0, l, w, 0, -l, 0, h, -l * 0.9, -w, 0, -l, 0, h, -l * 0.9, w, 0, -l]; q.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); q.computeVertexNormals(); return q; }); const tm = geo('tentM', () => new THREE.MeshStandardMaterial({ color: C('#e07a2f'), side: THREE.DoubleSide, roughness: 0.8 })); mk(s, tm, 0.2, 0, -0.7, g, 0, 0.35); const fl = grp(0.2, 0, -0.7, g); fl.rotation.y = 0.35; for (const e of [-1, 1]) { vm(rbox(0.03, 1.5, 0.03, 0.01), '#e9ecef', e * 0.47, 0.62, 0.92, fl, 0, 0, e * 0.67); } vm(sphG(0.3, 18, 12), '#33507e', 0, 0.12, 0.5, fl).scale.set(1.5, 0.35, 1); const p = grp(-0.72, 0, 0.35, g); vm(rbox(0.42, 0.56, 0.26, 0.1), '#2f7f6b', 0, 0.3, 0, p); vm(rbox(0.36, 0.2, 0.3, 0.08), '#27695a', 0, 0.55, 0.02, p); vm(rbox(0.3, 0.2, 0.1, 0.05), '#3a9680', 0, 0.2, 0.16, p); vm(cylG(0.09, 0.09, 0.5, 16), '#d9a05a', 0, 0.68, 0, p, 0, 0, Math.PI / 2); for (const e of [-1, 1]) vm(rbox(0.035, 0.46, 0.02, 0.006), '#c9ab6b', e * 0.11, 0.36, 0.142, p); }
  if (id === 'books') { mk(rbox(1.4, 0.07, 0.42, 0.02), M.wood, 0, 0.46, 0, g); for (let i = 0; i < 3; i++) mk(rbox(1.4, 0.1, 0.035, 0.015), M.wood, 0, 0.62 + i * 0.14, -0.22 - i * 0.015, g, -0.1); for (const x of [-0.55, 0.55]) { vmm(rbox(0.05, 0.46, 0.4, 0.015), '#3a4048', x, 0.23, 0, g); vmm(rbox(0.05, 0.6, 0.04, 0.012), '#3a4048', x, 0.72, -0.24, g, -0.1); } [['#a8323a', 0.3, 0.22, 0.2], ['#2f5f8f', 0.28, 0.2, -0.1], ['#d9a83f', 0.25, 0.19, 0.35], ['#3f7f5a', 0.22, 0.17, 0.05]].reduce((y, [c, w, d, r]) => { vm(rbox(w, 0.055, d, 0.01), c, 0.42, y + 0.028, 0.02, g, 0, r); vm(rbox(w - 0.02, 0.038, d - 0.01, 0.004), '#f4ecd8', 0.425, y + 0.028, 0.026, g, 0, r); return y + 0.056; }, 0.5); const o = grp(-0.12, 0.51, 0.04, g); for (const s of [-1, 1]) vm(rbox(0.2, 0.022, 0.26, 0.008), '#fbf5e6', s * 0.1, 0.012, 0, o, 0, 0, s * 0.12); vm(rbox(0.42, 0.012, 0.28, 0.004), '#7a3b2e', 0, -0.006, 0, o); vm(cylG(0.05, 0.042, 0.1, 18), '#ffffff', -0.48, 0.55, 0.05, g); vm(torG(0.03, 0.009, 6, 14), '#ffffff', -0.54, 0.55, 0.05, g); }
  if (id === 'love') {   // столик на двоих: скатерть, свеча, бокалы, роза, гирлянда
    vm(cylG(0.46, 0.46, 0.04, 34), '#fbf7ef', 0, 0.74, 0, g); vm(geo('cloth', () => { const q = new THREE.CylinderGeometry(0.465, 0.56, 0.36, 60, 5, true), p = q.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), a = Math.atan2(z, x), t = (0.18 - p.getY(i)) / 0.36, r = Math.hypot(x, z) * (1 + Math.sin(a * 11) * 0.05 * t); p.setX(i, Math.cos(a) * r); p.setZ(i, Math.sin(a) * r); } q.computeVertexNormals(); return q; }), '#fbf7ef', 0, 0.58, 0, g); vm(cylG(0.04, 0.05, 0.6, 14), '#6b4427', 0, 0.36, 0, g); vm(cylG(0.26, 0.28, 0.04, 24), '#6b4427', 0, 0.03, 0, g);
    vm(cylG(0.02, 0.024, 0.2, 12), '#f7efdc', 0, 0.86, -0.02, g); vmm(cylG(0.05, 0.06, 0.03, 18), '#e9b949', 0, 0.77, -0.02, g); const f = joint(0, 1.0, -0.02, g); glow('#ffb84d', 0.62, 0, 0, 0, f, 0.9); glow('#fff4d0', 0.16, 0, 0, 0, f, 1);
    for (const e of [-1, 1]) { const b = grp(e * 0.22, 0.76, 0.1, g); vm(cylG(0.045, 0.045, 0.008, 18), '#dfe9ee', 0, 0.004, 0, b); vm(cylG(0.006, 0.006, 0.11, 8), '#dfe9ee', 0, 0.06, 0, b); vm(geo('wine', () => new THREE.LatheGeometry([[0.004, 0.11], [0.04, 0.135], [0.052, 0.18], [0.046, 0.235]].map((q) => new THREE.Vector2(...q)), 20)), '#e6f0f4', 0, 0, 0, b); vm(cylG(0.046, 0.032, 0.055, 18), '#8c1330', 0, 0.165, 0, b);
      const c = grp(e * 0.82, 0, 0, g); c.rotation.y = -e * Math.PI / 2; vm(rbox(0.42, 0.05, 0.42, 0.02), '#8a5a35', 0, 0.45, 0, c); vm(rbox(0.38, 0.05, 0.38, 0.025), '#b3283c', 0, 0.49, 0, c); for (const [x, z] of [[-0.17, -0.17], [0.17, -0.17], [-0.17, 0.17], [0.17, 0.17]]) vm(rbox(0.04, 0.45, 0.04, 0.012), '#7a4e2c', x, 0.22, z, c); vm(rbox(0.4, 0.46, 0.04, 0.02), '#8a5a35', 0, 0.72, -0.2, c, -0.1); }
    vm(cylG(0.02, 0.028, 0.14, 14), '#9fc7d8', 0.06, 0.83, -0.2, g); vm(cylG(0.005, 0.005, 0.2, 6), '#3f7a35', 0.06, 0.97, -0.2, g); vm(sphG(0.04, 14, 10), '#c9203a', 0.06, 1.08, -0.2, g); }
  if (id === 'party') {   // колонки, пульт, диско-шар и гирлянда
    for (const e of [-1, 1]) { const c = grp(e * 0.86, 0, -0.2, g); c.rotation.y = -e * 0.25; vm(rbox(0.46, 1.25, 0.42, 0.03), '#1c1f26', 0, 0.63, 0, c); for (const [y, r] of [[0.38, 0.18], [0.86, 0.13], [1.1, 0.055]]) { vm(cylG(r, r, 0.02, 30), '#3b4049', 0, y, 0.212, c, Math.PI / 2); vm(cylG(r * 0.82, r * 0.35, 0.05, 30), '#0d0f13', 0, y, 0.205, c, Math.PI / 2); vmm(sphG(r * 0.3, 14, 10), '#a7b0ba', 0, y, 0.215, c); } }
    vm(rbox(1.0, 0.08, 0.5, 0.02), '#2a2e37', 0, 0.86, 0, g); for (const e of [-1, 1]) { vm(rbox(0.05, 0.84, 0.4, 0.015), '#23262e', e * 0.42, 0.42, 0, g); vm(cylG(0.16, 0.16, 0.03, 34), '#111317', e * 0.28, 0.915, 0, g); vm(cylG(0.06, 0.06, 0.034, 24), ['#e8483f', '#3fa9ff'][(e + 1) / 2], e * 0.28, 0.916, 0, g); } for (let i = 0; i < 5; i++) vm(rbox(0.025, 0.02, 0.05, 0.006), ['#e9b949', '#6fd7ab', '#ff6a9d', '#7aa7ff', '#ffffff'][i], -0.08 + i * 0.04, 0.915, 0.08, g);
    for (const e of [-1, 1]) vm(cylG(0.025, 0.03, 2.7, 10), '#4a3a2c', e * 1.25, 1.35, -0.35, g); vm(tubeG('gar', [[-1.25, 2.65, -0.35], [-0.5, 2.3, -0.35], [0, 2.22, -0.35], [0.5, 2.3, -0.35], [1.25, 2.65, -0.35]], 0.008, 30, 5), '#23262e', 0, 0, 0, g); for (let i = 0; i < 9; i++) { const x = -1.1 + i * 0.275, y = 2.2 + x * x * 0.29, c = ['#ffd062', '#ff7a8a', '#7ad0ff', '#9dff9a'][i % 4], l = joint(x, y - 0.06, -0.35, g); vm(sphG(0.045, 12, 8), c, 0, 0, 0, l); glow(c, 0.34, 0, 0, 0, l, 0.75); }
    const d = joint(0, 1.86, -0.35, g); d.userData.disco = 1; vm(cylG(0.004, 0.004, 0.36, 5), '#c8d0d8', 0, 0.36, 0, d); mk(geo('disco', () => { const q = new THREE.SphereGeometry(0.19, 20, 14).toNonIndexed(); q.computeVertexNormals(); return q; }), geo('discoM', () => new THREE.MeshStandardMaterial({ color: C('#e8eef5'), roughness: 0.12, metalness: 1, flatShading: true, envMap: VCM.envMap })), 0, 0, 0, d); }
  if (id === 'science') {   // доска с формулами, микроскоп, колбы
    const b = grp(-0.1, 0, -0.35, g); for (const e of [-1, 1]) vm(rbox(0.06, 1.95, 0.06, 0.015), '#8a5a35', e * 0.82, 0.97, 0, b); vm(rbox(1.7, 1.06, 0.05, 0.015), '#8a5a35', 0, 1.3, -0.005, b); mk(boxG(1.58, 0.94, 0.02), geo('boardM', () => new THREE.MeshStandardMaterial({ roughness: 0.9, map: ctex(512, 300, (q) => { q.fillStyle = '#1f3b34'; q.fillRect(0, 0, 512, 300); const r = mkRnd(5); for (let i = 0; i < 60; i++) { q.fillStyle = `rgba(255,255,255,${r() * 0.05})`; q.fillRect(r() * 512, r() * 300, 40 + r() * 90, 6 + r() * 16); } q.fillStyle = q.strokeStyle = '#f2f5ee'; q.lineWidth = 3; q.font = 'italic 700 46px Georgia, serif'; q.fillText('E = mc²', 34, 70); q.font = 'italic 30px Georgia, serif'; q.fillText('F = G·m₁m₂/r²', 34, 124); q.fillText('∇ × B = μ₀J', 34, 172); q.beginPath(); q.moveTo(290, 250); q.lineTo(290, 70); q.moveTo(290, 250); q.lineTo(480, 250); q.stroke(); q.strokeStyle = '#ffd98a'; q.beginPath(); for (let x = 0; x <= 180; x += 4) { const y = 250 - 150 * Math.exp(-((x - 92) ** 2) / 1300); x ? q.lineTo(292 + x, y) : q.moveTo(292, y); } q.stroke(); q.strokeStyle = '#9fd8ff'; q.beginPath(); for (let i = 0; i < 6; i++) { const a = i / 6 * 6.283; q.lineTo(90 + Math.cos(a) * 34, 236 + Math.sin(a) * 34); } q.closePath(); q.stroke(); q.beginPath(); q.arc(90, 236, 19, 0, 7); q.stroke(); }) })), 0, 1.3, 0.025, b);
    const t = grp(0.25, 0, 0.35, g); vm(rbox(1.0, 0.05, 0.46, 0.015), '#c9a071', 0, 0.68, 0, t); for (const [x, z] of [[-0.44, -0.18], [0.44, -0.18], [-0.44, 0.18], [0.44, 0.18]]) vm(rbox(0.045, 0.67, 0.045, 0.012), '#8a5a35', x, 0.33, z, t); const m = grp(-0.22, 0.71, 0, t); vm(rbox(0.17, 0.035, 0.22, 0.012), '#f1f3f5', 0, 0.018, 0, m); vm(rbox(0.045, 0.26, 0.05, 0.015), '#f1f3f5', 0, 0.15, -0.08, m, 0.12); vm(cylG(0.032, 0.032, 0.2, 18), '#2b3037', 0, 0.25, 0.01, m, 0.4); vm(cylG(0.025, 0.02, 0.07, 14), '#c3cad2', 0, 0.13, 0.055, m); vm(rbox(0.13, 0.014, 0.12, 0.004), '#2b3037', 0, 0.09, 0.04, m); vmm(cylG(0.028, 0.028, 0.1, 16), '#e9b949', 0, 0.17, -0.08, m, 0, 0, Math.PI / 2);
    for (const [x, c, h] of [[0.12, '#5ec8f2', 0.18], [0.27, '#ff8fb0', 0.14], [0.39, '#8fe08a', 0.2]]) { vm(geo('flask' + h, () => new THREE.LatheGeometry([[0.001, 0], [0.062, 0.002], [0.06, 0.03], [0.02, 0.6 * h], [0.018, h]].map((q) => new THREE.Vector2(...q)), 20)), c, x, 0.706, 0.03, t); vm(torG(0.02, 0.005, 6, 16), '#eef4f6', x, 0.706 + h, 0.03, t, Math.PI / 2); } }
  if (id === 'sea') { const b = grp(0, 0, 0, g); b.rotation.set(-0.1, 0.15, 0.09); const s = geo('surf', () => { const q = new THREE.SphereGeometry(1, 28, 20).scale(0.27, 1.05, 0.035); return q; }); vm(s, '#f6f1e4', 0, 1.02, 0, b); vm(geo('surf2', () => new THREE.SphereGeometry(1, 28, 20).scale(0.12, 0.95, 0.037)), '#2fa8b8', 0, 1.02, 0.001, b); vm(geo('surf3', () => new THREE.SphereGeometry(1, 28, 20).scale(0.045, 0.98, 0.0385)), '#ff8f5a', 0, 1.02, 0.002, b); vm(rbox(0.02, 0.14, 0.12, 0.006), '#23272d', 0, 0.2, -0.07, b); }
  return bake(g);
}

// отражения для стекла и металла: маленькое небо, снятое один раз
{ const es = new THREE.Scene(), m = new THREE.ShaderMaterial({ side: THREE.BackSide, vertexShader: 'varying vec3 v; void main(){ v = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }', fragmentShader: 'varying vec3 v; void main(){ float h = normalize(v).y; vec3 c = h > 0.0 ? mix(vec3(1.0, 0.82, 0.62), vec3(0.22, 0.42, 0.78), pow(h, 0.55)) : mix(vec3(0.5, 0.42, 0.3), vec3(0.10, 0.13, 0.07), min(1.0, -h * 3.0)); gl_FragColor = vec4(c, 1.0);\n#include <encodings_fragment>\n}' });
  es.add(new THREE.Mesh(new THREE.SphereGeometry(10, 24, 16), m)); const pg = new THREE.PMREMGenerator(R), env = pg.fromScene(es, 0.02).texture; pg.dispose(); for (const k of [VCM, winM, M.steel, M.chrome, M.visor, M.white, M.glass]) k.envMap = env; }
const SHINY = [VCM, winM, M.steel, M.chrome, M.visor, M.white, M.glass];
