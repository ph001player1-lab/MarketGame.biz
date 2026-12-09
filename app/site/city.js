/* Живой город — вступительный ролик сайта: владелец находит «ИИ автоматизация для бизнеса», инженер с андроидами
   прокачивает шесть процессов, прибыль растёт (цифры — пример), в конце кнопка консультанта. Нужен three.js r128 (/vendor/three.min.js). */
{
// ---------------------------------------------------------------- data
// ---------------------------------------------------------------- language: <html lang> picks Russian or English
const LANG = /^en/i.test(document.documentElement.lang) ? 'en' : 'ru';
const TX = LANG === 'en' ? {
  names: ['Marketing', 'Sales', 'Finance', 'HR', 'Production', 'Logistics'],
  before: [['2 channels', '35 leads a month'], ['reply in 3 hours', 'conversion 8%'], ['cash discrepancies', 'cash gaps'], ['onboarding 3 weeks', 'turnover 40%'], ['40 orders a month', 'missed deadlines 30%'], ['delivery 3 days', 'losses 7%']],
  after: [[['Channels', '2', '26'], ['Leads a month', '35', '350']], [['Reply', '3 hours', '10 seconds'], ['Conversion', '8%', '22%']],
    [['Discrepancies', 'yes', 'none'], ['Cash gaps', 'yes', 'none'], 'Profit and a reserve fund'], [['Onboarding', '3 weeks', '1 day'], 'No turnover, a talent pool'],
    [['Orders a month', '40', '120'], ['Missed deadlines', '30%', '2%']], [['Delivery', '3 days', '24 hours'], ['Losses', '7%', '0.5%']]],
  add: ['+$24K · marketing', '+$34K · sales', '+$30K · finance', '+$30K · HR', '+$32K · production', '+$30K · logistics'],
  profit: [['$60K', '×1.0'], ['$84K', '×1.4'], ['$118K', '×2.0'], ['$148K', '×2.5'], ['$178K', '×3.0'], ['$210K', '×3.5'], ['$240K', '×4.0']],
  pv: v => v, wasNow: (a, b) => `was ${a} → now ${b}`, start: 'before automation', noEngine: 'Could not load the 3D engine', coin: '$', open: 'OPEN',
  tower: ['AI AUTOMATION', 'FOR BUSINESS'], band: 'AI automation services', owner: 'Business owner',
  bubs: [['Best offer!', 'Leads ×10', 'You’ll love it!', 'Channels: 2 → 26'], ['Welcome!', 'Reply in 10 seconds', 'Conversion 8% → 22%'],
    ['Turns out, the company makes a profit', 'No discrepancies', 'No cash gaps', 'A reserve fund'],
    ['Job crafting', 'Well-being', 'Work-life balance', 'Growing potential', 'All positions filled'], ['Orders +200%', 'Quality +40%', 'On-time orders: 98%'],
    ['Delivery 3× faster', 'On-time deliveries: 99%', 'Cargo intact: 99.5%']],
  profitTwo: ['Turns out, the company', 'makes a profit'],
  help: 'Help!', price: 'This will cost a lot of money', deal: 'Deal!', noMoney: 'No money', yourProfit: 'Your profit!',
  ads: [['BEST', 'OFFER'], ['YOU’LL', 'LOVE IT'], ['NEW', 'ARRIVALS']]
} : {
  names: ['Маркетинг', 'Продажи', 'Финансы', 'Персонал', 'Производство', 'Логистика'],
  before: [['2 канала', '35 заявок в месяц'], ['ответ за 3 часа', 'конверсия 8%'], ['расхождения в кассе', 'кассовые разрывы'], ['обучение 3 недели', 'текучка 40%'], ['40 заказов в месяц', 'срывы сроков 30%'], ['доставка 3 дня', 'потери 7%']],
  after: [[['Каналов', '2', '26'], ['Заявок в месяц', '35', '350']], [['Ответ', '3 часа', '10 секунд'], ['Конверсия', '8%', '22%']],
    [['Расхождения', 'есть', 'нет'], ['Кассовые разрывы', 'есть', 'нет'], 'Есть прибыль и резервный фонд'], [['Обучение', '3 недели', '1 день'], 'Текучки нет, есть кадровый резерв'],
    [['Заказов в месяц', '40', '120'], ['Срывы сроков', '30%', '2%']], [['Доставка', '3 дня', '24 часа'], ['Потери', '7%', '0,5%']]],
  add: ['+2,0 млн · маркетинг', '+2,8 млн · продажи', '+2,5 млн · финансы', '+2,5 млн · персонал', '+2,7 млн · производство', '+2,5 млн · логистика'],
  profit: [['5,0', '×1,0'], ['7,0', '×1,4'], ['9,8', '×2,0'], ['12,3', '×2,5'], ['14,8', '×3,0'], ['17,5', '×3,5'], ['20,0', '×4,0']],
  pv: v => v + ' млн ₽', wasNow: (a, b) => `было ${a} млн → стало ${b} млн ₽`, start: 'до автоматизации', noEngine: 'Не удалось загрузить 3D-движок', coin: '₽', open: 'ОТКРЫТО',
  tower: ['ИИ АВТОМАТИЗАЦИЯ', 'ДЛЯ БИЗНЕСА'], band: 'Услуги по ИИ автоматизации', owner: 'Владелец бизнеса',
  bubs: [['Лучшее предложение!', 'Заявок ×10', 'Вам понравится!', 'Каналов: 2 → 26'], ['Добро пожаловать!', 'Ответ за 10 секунд', 'Конверсия 8% → 22%'],
    ['Оказывается, в компании есть прибыль', 'Расхождений нет', 'Кассовых разрывов нет', 'Есть резервный фонд'],
    ['Джоб-крафтинг', 'Well-being', 'Баланс работы и жизни', 'Реализация потенциала', 'Все позиции закрыты'], ['Заказов +200%', 'Качество +40%', 'Заказы в срок: 98%'],
    ['Доставка быстрее в 3 раза', 'Доставок в срок: 99%', 'Сохранность грузов 99,5%']],
  profitTwo: ['Оказывается, в компании', 'есть прибыль'],
  help: 'Помогите!', price: 'Это будет стоить столько денег', deal: 'Договорились!', noMoney: 'Денег нет', yourProfit: 'Ваша прибыль!',
  ads: [['ЛУЧШЕЕ', 'ПРЕДЛОЖЕНИЕ'], ['ВАМ', 'ПОНРАВИТСЯ'], ['НОВИНКИ', 'УЖЕ ЗДЕСЬ']]
};
// b: how it is now; a: after the upgrade, «was → now» rows ([label, was, now]) or a plain line
const PROC = ['#FF6B4A', '#4D6BFF', '#E3A93F', '#8FA2FF', '#5B5F6E', '#2FB39A'].map((c, i) => ({n: TX.names[i], c, b: TX.before[i], a: TX.after[i], add: TX.add[i]}));
const PROFIT = TX.profit;
const VALS = [5,7,9.8,12.3,14.8,17.5,20];
const ARR0 = 44.1;   // the engineer reaches marketing; the owner's evening scene comes first
const T = ARR0 + 71.5, P = 15, END = T - 1.6;
const ARR = [0, 5.3, 10.6, 20.7, 26.0, 31.3].map(a => +(a + ARR0).toFixed(2));
const POP = ARR.map(a => a + 1.3);

const $ = s => document.querySelector(s);
const row = r => typeof r === 'string' ? `<p>${r}</p>` : `<p>${r[0]}: <i><s>${r[1]}</s> → <b>${r[2]}</b></i></p>`;
$('#c3-cards').innerHTML = PROC.map((p, i) => `<div class="c3-card"><div class="c3-t"><i style="background:${p.c}"></i>${p.n}</div><div class="c3-m" id="c3-m${i}"><div class="c3-bf"><b>${p.b[0]}</b><span>${p.b[1]}</span></div><div class="c3-a" style="background:${i === 3 ? '#6F84F0' : i === 2 ? '#D49A2E' : p.c}">${p.a.map(row).join('')}</div></div></div>`).join('');
$('#c3-bars').innerHTML = VALS.map((v, i) => `<i style="height:${Math.round(8 + v * 2.3)}px;${i ? `background:${PROC[i - 1].c};transform:scaleY(0)` : ''}"></i>`).join('');
let shownStep = -1;
function setStep(k) {
  if (k === shownStep) return;
  const grew = k > shownStep && shownStep >= 0; shownStep = k;
  if (grew) { const pf = $('#c3-pf'); pf.classList.remove('gain'); void pf.offsetWidth; pf.classList.add('gain'); }
  $('#c3-pv').textContent = TX.pv(PROFIT[k][0]); $('#c3-pm').textContent = PROFIT[k][1];
  $('#c3-pm').className = 'c3-chip' + (k ? ' up' : ''); $('#c3-pw').textContent = k === PROC.length ? TX.wasNow(PROFIT[0][0], PROFIT[k][0]) : k ? PROC[k - 1].add : TX.start;
  [...$('#c3-bars').children].forEach((b, i) => { if (i) b.style.transform = i <= k ? 'scaleY(1)' : 'scaleY(0)'; });
  PROC.forEach((p, i) => $('#c3-m' + i).classList.toggle('on', i < k));
}
setStep(0);

const boot = () => {
if (!window.THREE) { $('#c3-load').textContent = TX.noEngine; return; }
// ================================================================ renderer, light, day and night
const stage = $('#c3-stage'), cv = $('#c3-cv');
const R = new THREE.WebGLRenderer({canvas: cv, antialias: true, powerPreference: 'high-performance'});
R.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
R.outputEncoding = THREE.sRGBEncoding;
R.shadowMap.enabled = true; R.shadowMap.type = THREE.PCFSoftShadowMap;
const scene = new THREE.Scene();
scene.background = new THREE.Color('#EFE7D8');
scene.fog = new THREE.Fog('#EFE7D8', 175, 270);
const cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 1, 500);
const TARGET = new THREE.Vector3(15, 0, -7);
const DIR = new THREE.Vector3(0.612, 0.5, 0.612).normalize();
cam.position.copy(TARGET).addScaledVector(DIR, 160); cam.lookAt(TARGET);
const hemi = new THREE.HemisphereLight('#FFF3E2', '#B59D78', 0.62); scene.add(hemi);
const sun = new THREE.DirectionalLight('#FFF1DC', 1.18);
sun.castShadow = true; sun.shadow.mapSize.set(4096, 4096);
Object.assign(sun.shadow.camera, {left: -60, right: 60, top: 60, bottom: -60, near: 1, far: 240});
sun.shadow.bias = -0.0003; sun.shadow.normalBias = 0.03; sun.shadow.radius = 3;
sun.target.position.copy(TARGET); scene.add(sun, sun.target);
const fill = new THREE.DirectionalLight('#DCE6FF', 0.18); fill.position.set(TARGET.x + 40, 30, TARGET.z + 30); scene.add(fill);
// hour, background, sun colour, sun power, sky, ground, sky power, night amount
const SKY = [
  [0, '#0E1530', '#8FA6E8', .24, '#2A3A6E', '#15172A', .34, 1],
  [4.6, '#151E40', '#9FB0EC', .24, '#2E3F72', '#191B2C', .35, 1],
  [5.7, '#E4B8A6', '#FFB08A', .62, '#F3CFC2', '#8C7A72', .5, .55],
  [7, '#F1E2CF', '#FFE2B8', 1.02, '#FFF0DC', '#B59D78', .58, .08],
  [12, '#EFE7D8', '#FFF4E2', 1.2, '#FFF3E2', '#B59D78', .62, 0],
  [17, '#F1DEC6', '#FFD7A2', 1.1, '#FFF0DC', '#B59D78', .6, 0],
  [18.8, '#EDB48C', '#FF9A5A', .8, '#FFD2B0', '#9C8070', .55, .25],
  [20, '#6A5A86', '#C88AB4', .42, '#86739F', '#3A3048', .46, .75],
  [21.3, '#0E1530', '#8FA6E8', .24, '#2A3A6E', '#15172A', .34, 1],
  [24, '#0E1530', '#8FA6E8', .24, '#2A3A6E', '#15172A', .34, 1]];
const cA = new THREE.Color(), cB = new THREE.Color();
const lerpC = (a, b, k, out) => out.set(a).lerp(cB.set(b), k);
let NIGHT = 0;
function sky(hour) {
  let i = 0; while (i < SKY.length - 2 && hour >= SKY[i + 1][0]) i++;
  const a = SKY[i], b = SKY[i + 1], k = (hour - a[0]) / (b[0] - a[0]);
  lerpC(a[1], b[1], k, scene.background); scene.fog.color.copy(scene.background);
  lerpC(a[2], b[2], k, sun.color); sun.intensity = a[3] + (b[3] - a[3]) * k;
  lerpC(a[4], b[4], k, hemi.color); lerpC(a[5], b[5], k, hemi.groundColor); hemi.intensity = a[6] + (b[6] - a[6]) * k;
  NIGHT = a[7] + (b[7] - a[7]) * k;
  // the sun's path through the day, a high soft light at night; in the evening the sun slides into the night light
  // instead of jumping at 19:30, so the shadows never snap (the owner's flight happens just then)
  const f = Math.min(1, Math.max(0, (hour - 5.5) / 14)), night = !(hour >= 5.5 && hour <= 19.5);
  const ev = hour > 18.85 && hour < 19.5 ? (q => q * q * (3 - 2 * q))((hour - 18.85) / .65) : 0, w = night ? 1 : ev;
  const az = (-0.7 + f * 1.4) * (1 - w), el = (0.35 + Math.sin(f * Math.PI) * 0.65) * (1 - w) + 0.75 * w;
  sun.position.set(TARGET.x - 40 * Math.cos(az) - 10, 24 + 52 * el, TARGET.z + 40 * Math.sin(az + 0.9));
  fill.intensity = 0.18 * (1 - NIGHT);
}

// ================================================================ helpers
let seed = 11; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;
const MC = {};
function mat(c, o = {}) {
  const k = c + JSON.stringify(o);
  if (MC[k]) return MC[k];
  const m = o.basic ? new THREE.MeshBasicMaterial({color: c, map: o.map || null, transparent: !!o.t, opacity: o.o ?? 1, toneMapped: false, side: o.ds ? THREE.DoubleSide : THREE.FrontSide})
    : new THREE.MeshStandardMaterial({color: c, roughness: o.r ?? .82, metalness: o.m ?? 0, map: o.map || null, emissive: o.e || '#000000', emissiveIntensity: o.ei ?? 1, transparent: !!o.t, opacity: o.o ?? 1, side: o.ds ? THREE.DoubleSide : THREE.FrontSide});
  return MC[k] = m;
}
const GC = {};
const G = (k, f) => GC[k] || (GC[k] = f());
function mesh(geo, m, x = 0, y = 0, z = 0, parent = scene, sh = true) { const me = new THREE.Mesh(geo, m); me.position.set(x, y, z); me.castShadow = sh; me.receiveShadow = true; parent.add(me); return me; }
const box = (w, h, d, m, x, y, z, p, sh) => mesh(G(`b${w},${h},${d}`, () => new THREE.BoxGeometry(w, h, d)), m, x, y, z, p, sh);
const cyl = (rt, rb, h, m, x, y, z, p, seg = 14, sh) => mesh(G(`c${rt},${rb},${h},${seg}`, () => new THREE.CylinderGeometry(rt, rb, h, seg)), m, x, y, z, p, sh);
const sph = (r, m, x, y, z, p, seg = 16, sh) => mesh(G(`s${r},${seg}`, () => new THREE.SphereGeometry(r, seg, Math.max(8, seg * 3 / 4 | 0))), m, x, y, z, p, sh);
const grp = (x = 0, y = 0, z = 0, p = scene) => { const g = new THREE.Group(); g.position.set(x, y, z); p.add(g); return g; };
function plane(w, h, m, x, y, z, p = scene, rx = 0, ry = 0) { const me = mesh(G(`p${w},${h}`, () => new THREE.PlaneGeometry(w, h)), m, x, y, z, p, false); me.rotation.set(rx, ry, 0); return me; }
function canvasTex(w, h, draw, rep, emi) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; t.anisotropy = R.capabilities.getMaxAnisotropy();
  if (rep) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rep[0], rep[1]); }
  t.userData = t.userData || {};
  if (emi) { const c2 = document.createElement('canvas'); c2.width = w; c2.height = h; const g2 = c2.getContext('2d'); g2.fillStyle = '#000'; g2.fillRect(0, 0, w, h); emi(g2, w, h); const e = new THREE.CanvasTexture(c2); e.encoding = THREE.sRGBEncoding; t.userData.emi = e; }
  return t;
}
const FONT = 'Commissioner, system-ui, sans-serif';
const glowTex = canvasTex(128, 128, (g, w, h) => { const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(.25, 'rgba(255,255,255,.55)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, w, h); });
const GLOWS = [];
function glow(color, size, x, y, z, p = scene, day = .5, night = .9, grow = 1.6) {
  const s = new THREE.Sprite(new THREE.SpriteMaterial({map: glowTex, color, transparent: true, opacity: day, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false}));
  s.scale.set(size, size, 1); s.position.set(x, y, z); p.add(s); GLOWS.push({s, size, day, night, grow}); return s;
}
const POOLS = [];
const poolTex = canvasTex(128, 128, (g, w, h) => { const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64); gr.addColorStop(0, 'rgba(255,214,140,.9)'); gr.addColorStop(1, 'rgba(255,214,140,0)'); g.fillStyle = gr; g.fillRect(0, 0, w, h); });
function pool(x, z, r = 3.2, y = .2) { const m = new THREE.MeshBasicMaterial({map: poolTex, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false}); const p = plane(r * 2, r * 2, m, x, y, z, scene, -Math.PI / 2); POOLS.push(m); return p; }
function rep(t, x, y) { const c = t.clone(); c.needsUpdate = true; c.repeat.set(x, y); return c; }
const texM = (t, w, d, scale, o = {}) => new THREE.MeshStandardMaterial({map: rep(t, w / scale, d / scale), roughness: o.r ?? .95, color: o.c || '#FFFFFF'});

// ================================================================ textures
const gridTex = canvasTex(512, 512, (g, w, h) => {
  g.fillStyle = '#EFE7D8'; g.fillRect(0, 0, w, h);
  g.strokeStyle = 'rgba(150,120,80,.13)'; g.lineWidth = 1;
  for (let i = 0; i <= 16; i++) { const p = i * 32 + .5; g.beginPath(); g.moveTo(p, 0); g.lineTo(p, h); g.moveTo(0, p); g.lineTo(w, p); g.stroke(); }
  g.strokeStyle = 'rgba(150,120,80,.22)'; g.lineWidth = 1.5;
  for (let i = 0; i <= 4; i++) { const p = i * 128 + .5; g.beginPath(); g.moveTo(p, 0); g.lineTo(p, h); g.moveTo(0, p); g.lineTo(w, p); g.stroke(); }
}, [25, 25]);
const lawnTex = canvasTex(256, 256, (g, w, h) => {
  g.fillStyle = '#93AE73'; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 2200; i++) { g.fillStyle = ['#88A468', '#9FB97F', '#7F9C60', '#A8C088', '#8AAB6A'][i % 5]; g.save(); g.translate(rnd() * w, rnd() * h); g.rotate(rnd() * 3); g.fillRect(0, 0, 1.6, 4); g.restore(); }
}, [1, 1]);
const tileTex = canvasTex(256, 256, (g, w, h) => {
  g.fillStyle = '#D2C6B2'; g.fillRect(0, 0, w, h);
  for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) { g.fillStyle = ['#ECE4D5', '#E6DCCB', '#EFE8DA'][(x * 7 + y * 3) % 3]; g.fillRect(x * 32 + 1.5, y * 32 + 1.5, 29, 29); }
}, [1, 1]);
const brightTex = canvasTex(256, 256, (g, w, h) => {
  g.fillStyle = '#F0A867'; g.fillRect(0, 0, w, h);
  for (let y = 0; y < 8; y++) for (let x = -1; x < 4; x++) { const o = y % 2 ? 32 : 0; g.fillStyle = ['#FFE1B8', '#FFD39C', '#FFEACB', '#FFC98A'][((x * 3 + y) % 4 + 4) % 4]; g.fillRect(x * 64 + o + 1.5, y * 32 + 1.5, 61, 29); g.fillStyle = 'rgba(255,255,255,.35)'; g.fillRect(x * 64 + o + 3, y * 32 + 3, 57, 4); }
}, [1, 1]);
const marbleTex = canvasTex(512, 512, (g, w, h) => {
  g.fillStyle = '#D8D4CC'; g.fillRect(0, 0, w, h);
  for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) {
    const X = x * 128 + 2, Y = y * 128 + 2, gr = g.createLinearGradient(X, Y, X + 124, Y + 124); gr.addColorStop(0, '#FFFFFF'); gr.addColorStop(1, ['#F3F1EC', '#F7F5F1', '#EFEDE8'][(x + y) % 3]); g.fillStyle = gr; g.fillRect(X, Y, 124, 124);
    g.save(); g.beginPath(); g.rect(X, Y, 124, 124); g.clip();
    for (let v = 0; v < 3; v++) { g.strokeStyle = `rgba(${v ? '150,150,160' : '190,160,110'},${.18 + rnd() * .2})`; g.lineWidth = .8 + rnd() * 1.6; g.beginPath(); let px = X + rnd() * 124, py = Y; g.moveTo(px, py); for (let k = 0; k < 6; k++) { px += (rnd() - .4) * 40; py += 22; g.quadraticCurveTo(px + (rnd() - .5) * 30, py - 11, px, py); } g.stroke(); }
    g.restore();
  }
}, [1, 1]);
const carpetTex = canvasTex(128, 512, (g, w, h) => {
  g.fillStyle = '#B5121B'; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 2600; i++) { g.fillStyle = rnd() > .5 ? 'rgba(255,90,90,.12)' : 'rgba(80,0,10,.14)'; g.fillRect(rnd() * w, rnd() * h, 1.5, 3); }
  g.fillStyle = '#E3B24A'; g.fillRect(6, 0, 6, h); g.fillRect(w - 12, 0, 6, h);
}, [1, 1]);
const paveTex = canvasTex(256, 256, (g, w, h) => {
  g.fillStyle = '#A8967A'; g.fillRect(0, 0, w, h);
  for (let y = 0; y < 8; y++) for (let x = -1; x < 4; x++) { const o = y % 2 ? 32 : 0; g.fillStyle = ['#E6D2B0', '#D9C29C', '#EBDABD'][((x + y) % 3 + 3) % 3]; g.fillRect(x * 64 + o + 1.5, y * 32 + 1.5, 61, 29); }
}, [1, 1]);
const asphaltTex = canvasTex(256, 256, (g, w, h) => {
  g.fillStyle = '#5F626B'; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 3200; i++) { g.fillStyle = `rgba(${rnd() > .5 ? '255,255,255' : '0,0,0'},${.05 + rnd() * .07})`; g.fillRect(rnd() * w, rnd() * h, 2, 2); }
}, [1, 1]);
const leafTex = (base, tones, blossom) => canvasTex(256, 256, (g, w, h) => {
  g.fillStyle = base; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 900; i++) { const x = rnd() * w, y = rnd() * h, r = 3 + rnd() * 5; g.fillStyle = tones[i % tones.length]; g.beginPath(); g.ellipse(x, y, r, r * .55, rnd() * 3, 0, 7); g.fill(); }
  g.fillStyle = 'rgba(255,255,255,.12)'; for (let i = 0; i < 200; i++) { g.beginPath(); g.ellipse(rnd() * w, rnd() * h, 3, 1.4, rnd() * 3, 0, 7); g.fill(); }
  if (blossom) for (let i = 0; i < 260; i++) { g.fillStyle = blossom[i % blossom.length]; g.beginPath(); g.arc(rnd() * w, rnd() * h, 2 + rnd() * 2, 0, 7); g.fill(); }
}, [2, 2]);
const LEAF = [leafTex('#3E7F52', ['#4C9461', '#5BA56E', '#356F47', '#6BB27B']), leafTex('#4A8A45', ['#5A9E52', '#6DAF5E', '#3E7A3B', '#82BD6A']), leafTex('#2F6B4A', ['#3C7E57', '#2A5E40', '#4C8F66']), leafTex('#5E9A57', ['#6FAE63', '#4F8C4A', '#86C17A'], ['#FFC2D6', '#FF9EBE', '#FFFFFF'])];
function facadeTex(cols, rows, o) {
  const k = `f${cols},${rows},${JSON.stringify(o)}`;
  if (GC[k]) return GC[k];
  const lit = []; for (let i = 0; i < cols * rows; i++) lit.push(rnd() < (o.lit ?? .35));
  const win = (r, c) => { const p = o.pad ?? 9, py = o.padY ?? 10; return [c * 64 + p, r * 64 + py, 64 - 2 * p, 64 - 2 * py]; };
  return GC[k] = canvasTex(64 * cols, 64 * rows, (g, w, h) => {
    g.fillStyle = o.base; g.fillRect(0, 0, w, h);
    if (o.bricks) { g.strokeStyle = 'rgba(0,0,0,.12)'; for (let y = 0; y < h; y += 8) { g.beginPath(); g.moveTo(0, y + .5); g.lineTo(w, y + .5); g.stroke(); for (let x = (y / 8 % 2) * 8; x < w; x += 16) { g.beginPath(); g.moveTo(x + .5, y); g.lineTo(x + .5, y + 8); g.stroke(); } } }
    if (o.peel) for (let i = 0; i < 14; i++) { g.fillStyle = `rgba(255,255,255,${.12 + rnd() * .12})`; g.beginPath(); g.ellipse(rnd() * w, rnd() * h, 6 + rnd() * 12, 3 + rnd() * 6, rnd() * 3, 0, 7); g.fill(); }
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
      if (o.ground && r === rows - 1) continue;
      const [x, y, ww, hh] = win(r, c);
      const gr = g.createLinearGradient(x, y, x + ww, y + hh);
      gr.addColorStop(0, o.glass1 || '#CFE3FF'); gr.addColorStop(1, o.glass2 || '#7E9BD6');
      g.fillStyle = o.frame || '#2A2D36'; g.fillRect(x - 3, y - 3, ww + 6, hh + 6);
      g.fillStyle = gr; g.fillRect(x, y, ww, hh);
      if (o.curtain && lit[r * cols + c]) { g.fillStyle = o.curtain; g.fillRect(x, y, ww * .3, hh); g.fillRect(x + ww * .7, y, ww * .3, hh); }
      g.fillStyle = 'rgba(255,255,255,.35)'; g.beginPath(); g.moveTo(x, y + hh * .7); g.lineTo(x + ww * .45, y); g.lineTo(x + ww * .62, y); g.lineTo(x, y + hh); g.fill();
      if (o.mullion) { g.fillStyle = o.frame || '#2A2D36'; g.fillRect(x + ww / 2 - 1.5, y, 3, hh); g.fillRect(x, y + hh / 2 - 1.5, ww, 3); }
      if (o.sill) { g.fillStyle = o.sill; g.fillRect(x - 5, y + hh + 2, ww + 10, 5); }
    }
    if (o.ground) { const y = (rows - 1) * 64; g.fillStyle = o.frame || '#2A2D36'; g.fillRect(0, y + 4, w, 60); for (let c = 0; c < cols; c++) { const gr = g.createLinearGradient(0, y, 0, y + 64); gr.addColorStop(0, '#FFF1CF'); gr.addColorStop(1, '#F3C978'); g.fillStyle = gr; g.fillRect(c * 64 + 5, y + 10, 54, 52); } }
  }, null, (g) => {
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
      const ground = o.ground && r === rows - 1;
      if (!ground && !lit[r * cols + c]) continue;
      if (ground) { g.fillStyle = '#FFD89A'; g.fillRect(c * 64 + 5, r * 64 + 10, 54, 52); continue; }
      const [x, y, ww, hh] = win(r, c); g.fillStyle = ['#FFD68A', '#FFE3AE', '#FFC56E'][(r + c) % 3]; g.fillRect(x, y, ww, hh);
    }
  });
}
function fmat(t, o = {}) { const m = new THREE.MeshStandardMaterial({map: t, roughness: o.r ?? .55, metalness: o.m ?? .05}); return m; }

// ---------------------------------------------------------------- signs with pictograms
function icon(g, kind, x, y, s, color) {
  g.save(); g.translate(x, y); g.scale(s / 100, s / 100); g.strokeStyle = color; g.fillStyle = color; g.lineWidth = 9; g.lineCap = g.lineJoin = 'round';
  if (kind === 'mega') { g.beginPath(); g.moveTo(-30, -14); g.lineTo(18, -36); g.lineTo(18, 36); g.lineTo(-30, 14); g.closePath(); g.stroke(); g.beginPath(); g.moveTo(-30, -14); g.lineTo(-40, -14); g.lineTo(-40, 14); g.lineTo(-30, 14); g.stroke(); g.beginPath(); g.moveTo(-22, 14); g.lineTo(-14, 38); g.stroke(); g.beginPath(); g.arc(22, 0, 26, -.7, .7); g.stroke(); }
  if (kind === 'bag') { g.beginPath(); g.moveTo(-32, -14); g.lineTo(32, -14); g.lineTo(38, 40); g.lineTo(-38, 40); g.closePath(); g.stroke(); g.beginPath(); g.arc(0, -16, 18, Math.PI, 0); g.stroke(); }
  if (kind === 'coin') { g.beginPath(); g.arc(0, 0, 40, 0, 7); g.stroke(); g.font = `800 56px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(TX.coin, 0, 4); }
  if (kind === 'people') { [[-22, 0], [22, 0], [0, -6]].forEach(([dx, dy], i) => { g.beginPath(); g.arc(dx, dy - 22, i === 2 ? 15 : 12, 0, 7); g.stroke(); g.beginPath(); g.arc(dx, dy + 30, i === 2 ? 26 : 20, Math.PI, 0); g.stroke(); }); }
  if (kind === 'gear') { g.beginPath(); for (let i = 0; i < 16; i++) { const a = i / 16 * Math.PI * 2, r = i % 2 ? 30 : 40; g.lineTo(Math.cos(a) * r, Math.sin(a) * r); } g.closePath(); g.stroke(); g.beginPath(); g.arc(0, 0, 12, 0, 7); g.stroke(); }
  if (kind === 'truck') { g.strokeRect(-42, -22, 50, 40); g.beginPath(); g.moveTo(8, -8); g.lineTo(30, -8); g.lineTo(42, 8); g.lineTo(42, 18); g.lineTo(8, 18); g.stroke(); g.beginPath(); g.arc(-24, 26, 9, 0, 7); g.stroke(); g.beginPath(); g.arc(26, 26, 9, 0, 7); g.stroke(); }
  g.restore();
}
const ICON = ['mega', 'bag', 'coin', 'people', 'gear', 'truck'];
function signTex(text, kind, neon, color) {
  const k = `sg${text}${kind}${neon}${color}`;
  if (GC[k]) return GC[k];
  return GC[k] = canvasTex(1024, 220, (g, w, h) => {
    if (!neon) { g.fillStyle = '#F2E6CF'; g.fillRect(0, 0, w, h); g.strokeStyle = '#8C7A5E'; g.lineWidth = 10; g.strokeRect(5, 5, w - 10, h - 10); for (let i = 0; i < 18; i++) { g.fillStyle = `rgba(120,95,60,${.05 + rnd() * .08})`; g.beginPath(); g.ellipse(rnd() * w, rnd() * h, 20 + rnd() * 50, 8 + rnd() * 20, 0, 0, 7); g.fill(); } }
    const ink = neon ? color : '#4A3E30';
    if (neon) { g.shadowColor = color; g.shadowBlur = 26; }
    icon(g, kind, 112, h / 2, 130, neon ? color : '#B0523A');
    let fs = 124; g.font = `800 ${fs}px ${FONT}`; const tw = g.measureText(text).width; if (tw > w - 250) { fs = Math.floor(fs * (w - 250) / tw); g.font = `800 ${fs}px ${FONT}`; } g.textBaseline = 'middle'; g.textAlign = 'left';
    if (neon) { g.fillStyle = color; for (let i = 0; i < 3; i++) g.fillText(text, 210, h / 2 + 6); g.shadowBlur = 6; g.fillStyle = '#FFFFFF'; g.fillText(text, 210, h / 2 + 6); g.lineWidth = 3; g.strokeStyle = '#FFFFFF'; g.shadowBlur = 0; icon(g, kind, 112, h / 2, 130, '#FFFFFF'); }
    else { g.fillStyle = ink; g.fillText(text, 210, h / 2 + 6); }
  });
}
function sign(u, neon, w, x, y, z, p, h, tilt = 0, posts = true) {
  const g = grp(x, y, z, p); g.rotation.z = tilt;
  const P = PROC[u];
  box(w, h, .16, neon ? mat('#15161B', {r: .35, m: .3}) : mat('#A8957A'), 0, 0, 0, g);
  plane(w * .97, h * .9, neon ? new THREE.MeshBasicMaterial({map: signTex(P.n.toUpperCase(), ICON[u], true, P.c === '#5B5F6E' ? '#FF8A3D' : P.c), transparent: true, toneMapped: false}) : new THREE.MeshStandardMaterial({map: signTex(P.n.toUpperCase(), ICON[u], false), roughness: .9}), 0, 0, .09, g);
  if (neon) glow(P.c === '#5B5F6E' ? '#FF8A3D' : P.c, w * .75, 0, 0, .35, g, .16, .75, 1.3);
  if (posts) { box(.09, .6, .09, mat('#3A3E48', {r: .4, m: .5}), -w / 3, -h / 2 - .3, -.02, g); box(.09, .6, .09, mat('#3A3E48', {r: .4, m: .5}), w / 3, -h / 2 - .3, -.02, g); }   // legs for a rooftop sign
  return g;
}

// ================================================================ ground, streets, furniture
const groundM = new THREE.MeshStandardMaterial({map: gridTex, roughness: 1});
const gnd = mesh(new THREE.PlaneGeometry(420, 420), groundM, 15, 0, -10, scene, false); gnd.rotation.x = -Math.PI / 2;
function slab(x0, x1, z0, z1, h, m, y0 = 0) { return box(x1 - x0, h, z1 - z0, m, (x0 + x1) / 2, y0 + h / 2, (z0 + z1) / 2, scene, false); }
const lawn = (x0, x1, z0, z1, y = .02) => slab(x0, x1, z0, z1, .04, texM(lawnTex, x1 - x0, z1 - z0, 6), y);
const curbM = mat('#F7F5F0', {r: .6});
// openings in the curbs [x0, x1, z0, z1]: wherever a path, a ramp, a driveway or a crossing meets one
const GAPS = [
  [16.0, 29.2, 10.3, 10.7], [16.0, 29.2, 12.8, 13.2],   // the finance forecourt: one curb-free area from the bank steps to the road
  [-18.7, -15.6, 10.3, 10.7], [-17.6, -13.2, 12.8, 13.2], [-22.8, -20.2, 10.3, 10.7], [-25.0, -20.8, 12.8, 13.2],   // the AI tower plaza: in and out
  [2.6, 4.1, 6.8, 7.2], [2.6, 4.1, 10.3, 10.7], [12.6, 14.4, 6.8, 7.2], [12.6, 14.4, 10.3, 10.7],   // marketing and sales: out of the door, down the carpet to the sidewalk
  [22.0, 25.0, 6.8, 7.2],   // finance: the bank steps down to the parking bay
  [27.3, 27.7, -8.2, -6.8], [30.8, 31.2, -8.2, -6.8],   // HR: a walkway from the door to the sidewalk
  [27.3, 27.7, -18.25, -16.75], [30.8, 31.2, -18.25, -16.75],   // production: the cart path runs out of the gate and on to the sidewalk
  [27.3, 27.7, -26.2, -24.7], [27.3, 27.7, -30.65, -28.5], [30.8, 31.2, -30.65, -28.5], [33.3, 33.7, -31.4, -27.75]];   // logistics: the cart path in, the van driveway from the south gate to the road
function curb(x0, x1, z0, z1, h = .22) {   // a curb, broken where a gap crosses it
  const alongX = x1 - x0 >= z1 - z0; let segs = [alongX ? [x0, x1] : [z0, z1]];
  GAPS.forEach(([gx0, gx1, gz0, gz1]) => {
    if (alongX ? (gz1 < z0 || gz0 > z1) : (gx1 < x0 || gx0 > x1)) return;
    const a = alongX ? gx0 : gz0, b = alongX ? gx1 : gz1;
    segs = segs.flatMap(([s, e]) => b <= s || a >= e ? [[s, e]] : [[s, a], [b, e]].filter(([p, q]) => q - p > .05));
  });
  segs.forEach(([s, e]) => alongX ? box(e - s, h, z1 - z0, curbM, (s + e) / 2, h / 2, (z0 + z1) / 2, scene, false) : box(x1 - x0, h, e - s, curbM, (x0 + x1) / 2, h / 2, (s + e) / 2, scene, false));
}
// a dropped stretch of sidewalk: it slopes from the sidewalk height down to the road along one axis, and its ends flare
// smoothly back up to the full sidewalk height, so there is no step to trip on where it meets the ordinary sidewalk
const dropH = (axis, x0, x1, z0, z1, flare, x, z) => {
  const d = axis === 'z' ? (z - z0) / (z1 - z0) : (x - x0) / (x1 - x0), a = axis === 'z' ? x : z, a0 = axis === 'z' ? x0 : z0, a1 = axis === 'z' ? x1 : z1;
  const q = Math.min(1, Math.max(0, Math.min(a - a0, a1 - a) / flare)), w = q * q * (3 - 2 * q);
  return .16 - .11 * Math.min(1, Math.max(0, d)) * w;
};
function dropPatch(axis, x0, x1, z0, z1, flare) {
  const W = x1 - x0, Dp = z1 - z0, nx = Math.max(2, Math.round(W / .25)), nz = Math.max(2, Math.round(Dp / .25));
  const geo = new THREE.PlaneGeometry(W, Dp, nx, nz); geo.rotateX(-Math.PI / 2); const p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i) + (x0 + x1) / 2, z = p.getZ(i) + (z0 + z1) / 2; p.setY(i, dropH(axis, x0, x1, z0, z1, flare, x, z)); }
  geo.computeVertexNormals(); mesh(geo, texM(tileTex, W, Dp, 4), (x0 + x1) / 2, 0, (z0 + z1) / 2, scene, false);
  // the low edge along the road: a skirt down to the ground, so nothing shows underneath
  const n = axis === 'z' ? nx : nz, v = [];
  for (let i = 0; i < n; i++) for (const [a, b] of [[i / n, (i + 1) / n]]) {
    const P = k => axis === 'z' ? [x0 + W * k, z1] : [x1, z0 + Dp * k], [ax, az] = P(a), [bx, bz] = P(b), ha = dropH(axis, x0, x1, z0, z1, flare, ax, az), hb = dropH(axis, x0, x1, z0, z1, flare, bx, bz);
    v.push(ax, 0, az, bx, 0, bz, bx, hb, bz, ax, 0, az, bx, hb, bz, ax, ha, az);
  }
  const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); sg.computeVertexNormals();
  mesh(sg, mat('#D2C6B2', {r: .9, ds: true}), 0, 0, 0, scene, false);
}
// a sloped strip from height h0 at its start to h1 at its end, sloping along x or along z
function ramp(axis, x0, x1, z0, z1, h0, h1, m) {
  const alongX = axis === 'x', L = alongX ? x1 - x0 : z1 - z0, W = alongX ? z1 - z0 : x1 - x0, a = Math.atan2(h1 - h0, L), len = Math.hypot(L, h1 - h0);
  const g = grp((x0 + x1) / 2, (h0 + h1) / 2, (z0 + z1) / 2); if (alongX) { box(len, .12, W, m, 0, -.06, 0, g, false); g.rotation.z = a; } else { box(W, .12, len, m, 0, -.06, 0, g, false); g.rotation.x = -a; }
  g.traverse(o => { if (o.isMesh) o.receiveShadow = true; }); return g;
}
// layout: plots, a 3.5 m yard, a 2.5 m sidewalk, a 4 m road (one lane each way, right-hand traffic), a 2.5 m outer sidewalk
lawn(-12, 20, -40, 0); lawn(-12, 31, 7, 10.5); lawn(27.5, 31, -40, 7);
slab(-130, 16.0, 10.5, 13, .16, texM(tileTex, 146, 2.5, 4)); slab(29.2, 33.5, 10.5, 13, .16, texM(tileTex, 4.3, 2.5, 4));
dropPatch('z', 16.0, 29.2, 10.5, 13.0, 2.0);   // the finance forecourt: the sidewalk slopes gently down to the road, its ends flare back up
slab(-130, 39.5, 13, 19, .04, texM(asphaltTex, 169.5, 6, 6));
slab(-130, 42, 19, 21.5, .16, texM(tileTex, 172, 2.5, 4));
slab(31, 33.5, -70, -31.4, .16, texM(tileTex, 2.5, 38.6, 4)); slab(31, 33.5, -27.75, 10.5, .16, texM(tileTex, 2.5, 38.25, 4));
dropPatch('x', 31, 33.5, -31.4, -27.75, .9);   // where the logistics van crosses, the sidewalk slopes down to the road
slab(33.5, 39.5, -70, 13, .04, texM(asphaltTex, 6, 83, 6));
slab(39.5, 42, -70, 19, .16, texM(tileTex, 2.5, 89, 4));
curb(-130, 33.5, 12.92, 13.1); curb(-130, 39.5, 18.9, 19.08); curb(33.42, 33.6, -70, 13); curb(39.4, 39.58, -70, 19);
curb(-130, 30.9, 10.42, 10.6, .2); curb(30.92, 31.1, -70, 10.6, .2); curb(-130, 42.1, 21.42, 21.6, .2); curb(41.92, 42.1, -70, 21.6, .2);
const markM = mat('#FFFFFF', {r: .5});
// zebra crossings: bars run along the traffic, side by side across the carriageway; no centre dashes under them
const XW1 = [5, 30.6], XW2 = [-3];
for (let x = -128; x < 34; x += 3) if (!XW1.some(c => Math.abs(x - c) < 2.4)) box(1.6, .02, .14, markM, x, .05, 16, scene, false);
for (let z = -68; z < 12; z += 3) if (!XW2.some(c => Math.abs(z - c) < 2.4)) box(.14, .02, 1.6, markM, 36.5, .05, z, scene, false);
XW1.forEach(cx => { for (let i = 0; i < 9; i++) box(2.6, .02, .4, markM, cx, .05, 13.5 + i * .62, scene, false); });
XW2.forEach(cz => { for (let i = 0; i < 9; i++) box(.4, .02, 2.6, markM, 34.0 + i * .62, .05, cz, scene, false); });
const poleM = mat('#3A3E48', {r: .4, m: .5}), bulbM = mat('#FFE7A8', {basic: true}), dark = mat('#2A2D36', {r: .5, m: .2});
function lamp(x, z, side) {
  const g = grp(x, 0, z);
  cyl(.07, .1, 4.2, poleM, 0, 2.1, 0, g, 8); box(.9, .08, .08, poleM, side[0] * .4, 4.15, side[1] * .4, g);
  box(.36, .12, .36, poleM, side[0] * .85, 4.08, side[1] * .85, g); sph(.13, bulbM, side[0] * .85, 3.98, side[1] * .85, g, 10, false);
  glow('#FFD98A', 1.1, x + side[0] * .85, 3.95, z + side[1] * .85, scene, .3, .95, 2.6);
  pool(x + side[0] * 1.4, z + side[1] * 1.4, 3);
}
for (let x = -102; x < 34; x += 8) lamp(x, 21.85, [0, -1]);
[-46, -62, -78, -94].forEach(x => lamp(x, 10.15, [0, 1]));
for (let z = -30; z < 14; z += 8) lamp(42.35, z, [-1, 0]);
[-2, 8.6, 15.8].forEach(x => lamp(x, 10.15, [0, 1]));
// parking bay in front of the finance plot (the owner stops here)
const PARK = {old: grp(), neu: grp(), bushes: []};
{ const pm = texM(asphaltTex, 12.2, 2.3, 6); slab(17.4, 29.6, 7.55, 10.3, .08, pm, .03); [[17.4, 29.6, 7.63], [17.4, 29.6, 10.22]].forEach(([a, b, z]) => box(b - a, .02, .08, markM, (a + b) / 2, .12, z, PARK.old, false)); [20.2, 26.8].forEach(x => box(.08, .02, 2.5, markM, x, .12, 8.93, PARK.old, false));
  // after the upgrade: warm stone paving, white bays, gold-capped bollards and planters
  const N = PARK.neu, pv = texM(brightTex, 12.2, 2.75, 1.6, {r: .7}); pv.polygonOffset = true; pv.polygonOffsetFactor = -2; pv.polygonOffsetUnits = -2;
  box(12.2, .03, 2.75, pv, 23.5, .125, 8.925, N, false);
  [7.62, 10.23].forEach(z => box(12.2, .05, .1, mat('#F7F5F0', {r: .5}), 23.5, .13, z, N, false));
  [19.0, 21.5, 25.5, 28.0].forEach(x => box(.1, .02, 2.2, mat('#FFFFFF', {basic: true}), x, .15, 8.95, N, false));
  [[17.9, 8.9], [29.1, 8.9]].forEach(([x, z]) => { box(.9, .5, 2.4, mat('#FFF6E2', {r: .6}), x, .37, z, N); PARK.bushes.push([x, z]); for (let i = 0; i < 6; i++) sph(.08, mat(['#FF6B4A', '#FFC94A', '#FFFFFF'][i % 3], {r: .7}), x - .3 + (i % 2) * .6, .95, z - .9 + i * .35, N, 8); });

  const ps = grp(30.4, 0, 8.0); cyl(.05, .05, 2.2, poleM, 0, 1.1, 0, ps, 8); box(.62, .62, .06, mat('#2C5BD9', {r: .5}), 0, 2.1, .04, ps); plane(.5, .5, new THREE.MeshBasicMaterial({map: canvasTex(128, 128, (c, w, h) => { c.fillStyle = '#2C5BD9'; c.fillRect(0, 0, w, h); c.fillStyle = '#FFFFFF'; c.font = `800 96px ${FONT}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('P', 64, 70); }), toneMapped: false}), 0, 2.1, .075, ps); ps.rotation.y = Math.PI / 4; }
// traffic light at the corner crossing
const TL = (() => { const g = grp(33.15, .16, 12.7); cyl(.07, .08, 3.6, poleM, 0, 1.8, 0, g, 8); box(.36, 1, .3, dark, 0, 3.5, .2, g); const L = ['#FF3B30', '#FFC94A', '#34C759'].map((c, i) => { const m = new THREE.MeshBasicMaterial({color: c, toneMapped: false}); sph(.11, m, 0, 3.82 - i * .32, .36, g, 10, false); return m; }); return L; })();
// bus stop, benches, bins, hydrants
{ const g = grp(9, 0, 22.4); g.rotation.y = Math.PI; box(3.2, .08, 1.1, mat('#3A3E48', {r: .4, m: .4}), 0, 2.4, 0, g); box(3.1, 1.9, .05, mat('#CFE6F2', {r: .1, m: .2, t: true, o: .55}), 0, 1.4, -.5, g); [-1.5, 1.5].forEach(x => cyl(.05, .05, 2.4, poleM, x, 1.2, -.5, g, 6)); box(2.2, .1, .45, mat('#9A7B5B'), 0, .5, -.25, g); box(.9, 1.3, .06, mat('#4D6BFF'), 1.1, 1.3, -.46, g); plane(.7, 1, new THREE.MeshBasicMaterial({map: canvasTex(128, 192, (c, w, h) => { c.fillStyle = '#FFFFFF'; c.fillRect(0, 0, w, h); c.fillStyle = '#4D6BFF'; c.font = `800 40px ${FONT}`; c.fillText('MG', 20, 60); c.fillStyle = '#FF6B4A'; c.fillRect(16, 90, 96, 12); c.fillRect(16, 116, 70, 12); }), toneMapped: false}), 1.1, 1.35, -.42, g); }
[[-4, 22.2], [20, 22.2], [42.7, -12], [42.7, 4]].forEach(([x, z], i) => { const g = grp(x, 0, z); g.rotation.y = i > 1 ? -Math.PI / 2 : Math.PI; box(1.6, .1, .5, mat('#9A7B5B'), 0, .45, 0, g); box(1.6, .45, .08, mat('#9A7B5B'), 0, .75, -.22, g); [-.65, .65].forEach(x2 => box(.08, .45, .45, poleM, x2, .22, 0, g)); });
[[-1, 10.15], [16.7, 10.15], [30.7, -9], [12, 22.05]].forEach(([x, z]) => { cyl(.22, .2, .7, mat('#2FB39A', {r: .6}), x, .51, z, scene, 12); cyl(.24, .24, .06, dark, x, .88, z, scene, 12); });
[[7, 22.0], [42.5, -20]].forEach(([x, z]) => { cyl(.12, .14, .55, mat('#FF6B4A', {r: .5}), x, .44, z, scene, 10); sph(.12, mat('#FF6B4A', {r: .5}), x, .72, z, scene, 10); });

// ---------------------------------------------------------------- trees with leafy crowns that sway
const crownGeos = [0, 1, 2].map(i => { const g = new THREE.SphereGeometry(1, 18, 13); const p = g.attributes.position; for (let k = 0; k < p.count; k++) { const x = p.getX(k), y = p.getY(k), z = p.getZ(k); const s = 1 + Math.sin(x * 4.1 + i * 1.7) * Math.cos(z * 3.7 + y * 2.3 + i) * .1 + Math.sin(y * 6 + x * 3 + i * 2) * .05; p.setXYZ(k, x * s, y * s, z * s); } g.computeVertexNormals(); return g; });
const leafMats = LEAF.map(t => new THREE.MeshStandardMaterial({map: t, roughness: .88}));
const trunkM = new THREE.MeshStandardMaterial({map: canvasTex(64, 128, (g, w, h) => { g.fillStyle = '#7A5A3E'; g.fillRect(0, 0, w, h); for (let i = 0; i < 40; i++) { g.fillStyle = `rgba(40,25,15,${.2 + rnd() * .2})`; g.fillRect(rnd() * w, rnd() * h, 2, 8 + rnd() * 14); } }), roughness: .95});
const birchM = new THREE.MeshStandardMaterial({map: canvasTex(64, 128, (g, w, h) => { g.fillStyle = '#F2EFE8'; g.fillRect(0, 0, w, h); for (let i = 0; i < 26; i++) { g.fillStyle = '#2A2520'; g.fillRect(rnd() * w, rnd() * h, 6 + rnd() * 12, 2 + rnd() * 2); } }), roughness: .9});
const needleM = new THREE.MeshStandardMaterial({map: leafTex('#2F5F43', ['#3B7352', '#26503A', '#46805C']), roughness: .9});
const TREES = [];
function tree(x, z, s = 1, kind = 0, parent = scene) {
  const g = grp(x, 0, z, parent); g.scale.setScalar(s);
  const sway = grp(0, 0, 0, g);
  if (kind === 1) {
    cyl(.14, .2, 1.4, trunkM, 0, .7, 0, sway, 8);
    [[1.25, 1.6, 1.8], [1, 1.4, 2.7], [.72, 1.2, 3.5], [.45, .9, 4.2]].forEach(([r, h, y]) => mesh(G(`cone${r}`, () => new THREE.ConeGeometry(r, h, 10)), needleM, 0, y, 0, sway));
  } else {
    cyl(.12, .19, 1.9, kind === 3 ? birchM : trunkM, 0, .95, 0, sway, 9);
    [[.25, -.6], [-.3, .5]].forEach(([dx, dz]) => { const b = cyl(.05, .08, .9, kind === 3 ? birchM : trunkM, dx * .8, 1.75, dz * .8, sway, 6); b.rotation.set(dz * 1.2, 0, -dx * 1.6); });
    const lm = kind === 2 ? leafMats[3] : leafMats[(x * 7 + z * 3 & 7) % 3];
    for (let i = 0; i < 7; i++) { const r = i > 4 ? .45 + rnd() * .2 : .62 + rnd() * .42; const m = mesh(crownGeos[i % 3], lm, (rnd() - .5) * 1.2, 2.35 + rnd() * .8 + (i === 4 ? .75 : 0), (rnd() - .5) * 1.2, sway); m.scale.set(r, r * .92, r); m.rotation.set(rnd() * 3, rnd() * 3, 0); }
  }
  TREES.push({sway, ph: rnd() * 6, amp: .025 + rnd() * .02});
  return g;
}
const bushM = new THREE.MeshStandardMaterial({map: LEAF[1], roughness: .9});
function bush(x, z, s = .5, p = scene, y = 0) { const m = mesh(crownGeos[1], bushM, x, y + s * .7, z, p); m.scale.set(s * 1.3, s, s * 1.3); return m; }
PARK.bushes.forEach(([x, z]) => { bush(x, z - .6, .38, PARK.neu, .6); bush(x, z + .6, .38, PARK.neu, .6); });
for (let x = -39; x < 36; x += 5) tree(x + rnd(), 24 + rnd(), .9 + rnd() * .25, (x + 60) % 3 === 0 ? 3 : 0);
for (let z = -40; z < 16; z += 5) tree(44.5 + rnd(), z + rnd(), .9 + rnd() * .25, z % 2 === 0 ? 0 : 3);
[[0, -6], [3, -34], [-3, -18], [10, -4], [18, -19], [-8.5, -8], [2, -26], [9.5, -23], [15, -10], [-8, -30], [14, -30], [16, -25], [-10, -3], [18, -3]].forEach(([x, z], i) => tree(x, z, .95 + rnd() * .45, [1, 0, 2, 0, 3][i % 5]));
// park: pond, paths, flower beds, benches
{ const r = mesh(new THREE.CylinderGeometry(4.2, 4.4, .25, 48), mat('#E9E1D2', {r: .7}), 6, .12, -15, scene, false); r.scale.set(1.5, 1, 1);
  [[-10, 18, -15.8, -14.2], [5.2, 6.8, -38, -1]].forEach(([x0, x1, z0, z1]) => slab(x0, x1, z0, z1, .08, texM(paveTex, x1 - x0, z1 - z0, 1.6), .02));
  const fl = ['#FF6B4A', '#FFC94A', '#FFFFFF', '#B69BFF', '#FF8AB0'].map(c => mat(c, {r: .7}));
  [[-4, -10], [14, -21], [-6, -24], [13, -6]].forEach(([x, z], k) => { mesh(G('bed', () => new THREE.CylinderGeometry(1.4, 1.5, .35, 28)), mat('#8C6B4E', {r: 1}), x, .18, z, scene, false); for (let i = 0; i < 22; i++) { const a = i * 2.4, rr = .3 + (i % 3) * .35; sph(.15, fl[(i + k) % 5], x + Math.cos(a) * rr, .42, z + Math.sin(a) * rr, scene, 8); } });
  [[-.6, -12.4], [12.6, -17.6], [9, -20.6]].forEach(([x, z]) => { const b = grp(x, 0, z); box(1.6, .1, .5, mat('#9A7B5B'), 0, .55, 0, b); box(.1, .5, .5, poleM, -.7, .28, 0, b); box(.1, .5, .5, poleM, .7, .28, 0, b); box(1.6, .5, .08, mat('#9A7B5B'), 0, .85, -.22, b); }); }
// ---- the fountain in the park: a tired little basin at first, a golden fountain once every process is upgraded
const FC = new THREE.Vector3(6, 0, -15);
const FOUNT = (() => {
  const g = grp(FC.x, 0, FC.z), old = grp(0, 0, 0, g), neu = grp(0, 0, 0, g), jets = grp(0, 0, 0, g);
  const waterTex = canvasTex(256, 256, (c, w, h) => {
    c.fillStyle = '#E4EEF3'; c.fillRect(0, 0, w, h); c.lineCap = 'round';
    for (let i = 0; i < 340; i++) { const x = rnd() * w, y = rnd() * h, l = 8 + rnd() * 22; c.strokeStyle = i % 3 ? `rgba(255,255,255,${.55 + rnd() * .4})` : `rgba(60,100,130,${.18 + rnd() * .18})`; c.lineWidth = 1 + rnd() * 2.2; c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + l / 2, y - 3 - rnd() * 3, x + l, y); c.stroke(); }
  }, [3, 3]);
  const water2 = rep(waterTex, 1.7, 1.7);
  const waterM = new THREE.MeshStandardMaterial({map: waterTex, color: '#8FA078', roughness: .12, metalness: .1});
  const overM = new THREE.MeshBasicMaterial({map: water2, color: '#FFFFFF', transparent: true, opacity: .22, depthWrite: false, toneMapped: false});
  const pool = mesh(new THREE.CircleGeometry(3.8, 64), waterM, 0, .27, 0, g, false); pool.rotation.x = -Math.PI / 2; pool.scale.set(1.5, 1, 1);
  const over = mesh(new THREE.CircleGeometry(3.8, 64), overM, 0, .275, 0, g, false); over.rotation.x = -Math.PI / 2; over.scale.set(1.5, 1, 1);
  // old: a small stone basin with a moss rim and a dribbling pipe, algae on the water
  const stone = mat('#A29C90', {r: .95}), moss = mat('#6F8A4A', {r: 1});
  cyl(.32, .42, .55, stone, 0, .45, 0, old, 14);
  mesh(new THREE.LatheGeometry([[0, 0], [.35, 0], [.8, .16], [.95, .34], [.86, .36], [.7, .22], [0, .18]].map(([r, y]) => new THREE.Vector2(r, y)), 22), stone, 0, .7, 0, old);
  const pud = mesh(new THREE.CircleGeometry(.72, 22), new THREE.MeshStandardMaterial({color: '#6E7D5A', roughness: .3}), 0, .99, 0, old, false); pud.rotation.x = -Math.PI / 2;
  for (let i = 0; i < 7; i++) { const a = i * .9; sph(.09, moss, Math.cos(a) * .9, 1.04, Math.sin(a) * .9, old, 8); }
  box(.04, .3, .02, mat('#4A453C'), .55, .82, .62, old).rotation.z = .4;
  cyl(.05, .05, .9, mat('#7A766C', {r: .6, m: .3}), 0, 1.4, 0, old, 8); const noz = cyl(.045, .045, .3, mat('#7A766C', {r: .6, m: .3}), .1, 1.84, 0, old, 8); noz.rotation.z = -1.1;
  const drip = [0, 1, 2, 3].map(() => { const s2 = new THREE.Sprite(new THREE.SpriteMaterial({map: glowTex, color: '#B7D3DE', transparent: true, opacity: .8, depthWrite: false})); s2.scale.setScalar(.14); old.add(s2); return s2; });
  const algae = []; for (let i = 0; i < 9; i++) { const a = rnd() * 6.3, r = 1.6 + rnd() * 1.8; const pad = mesh(G('alg', () => new THREE.CircleGeometry(.32, 10)), mat('#5E7A3E', {r: 1}), Math.cos(a) * r * 1.4, .285, Math.sin(a) * r, g, false); pad.rotation.x = -Math.PI / 2; pad.scale.setScalar(.6 + rnd() * .7); algae.push(pad); }
  // new: a golden three-tier fountain with water curtains, jets, ripples and lights
  const gold = mat('#E8B648', {r: .28, m: .45, e: '#6A4A10', ei: .35}), goldD = mat('#C8922E', {r: .35, m: .45, e: '#4A3008', ei: .3});
  const lathe = (pts, m2, y) => mesh(new THREE.LatheGeometry(pts.map(([r, yy]) => new THREE.Vector2(r, yy)), 40), m2, 0, y, 0, neu);
  lathe([[0, 0], [.95, 0], [.85, .18], [.5, .35], [.38, .6], [0, .6]], goldD, 0);
  cyl(.2, .26, 2.7, gold, 0, 1.55, 0, neu, 20);
  const bowl = R => [[0, 0], [R * .3, 0], [R * .85, .12 * R], [R, .3 * R], [R * .94, .33 * R], [R * .8, .21 * R], [R * .3, .13 * R], [0, .13 * R]];
  const TIERS = [[2.1, .55], [1.25, 1.75], [.65, 2.65]], wIn = [];
  TIERS.forEach(([R, y], i) => { lathe(bowl(R), i % 2 ? goldD : gold, y); const d = mesh(new THREE.CircleGeometry(R * .82, 40), waterM, 0, y + .29 * R, 0, neu, false); d.rotation.x = -Math.PI / 2; wIn.push(y + .29 * R); for (let k = 0; k < 10 + i * 4; k++) { const a = k / (10 + i * 4) * Math.PI * 2; sph(.05 + R * .02, goldD, Math.cos(a) * R * .97, y + .31 * R, Math.sin(a) * R * .97, neu, 8); } });
  sph(.24, gold, 0, 3.12, 0, neu, 20); const star = mesh(new THREE.OctahedronGeometry(.2), mat('#FFE08A', {r: .2, m: .5, e: '#A87A20', ei: .6}), 0, 3.55, 0, neu);
  const curtTex = canvasTex(128, 128, (c, w, h) => { c.fillStyle = 'rgba(255,255,255,.25)'; c.fillRect(0, 0, w, h); for (let i = 0; i < 60; i++) { c.fillStyle = `rgba(255,255,255,${.4 + rnd() * .5})`; c.fillRect(rnd() * w, rnd() * h, 1.5 + rnd() * 2, 10 + rnd() * 30); } }, [6, 1]);
  const curtM = new THREE.MeshBasicMaterial({map: curtTex, color: '#BFEFFF', transparent: true, opacity: .55, side: THREE.DoubleSide, depthWrite: false, toneMapped: false});
  const curtains = TIERS.map(([R, y], i) => { const top = y + .3 * R, bot = i ? wIn[i - 1] : .27, hh = top - bot; return mesh(new THREE.CylinderGeometry(R * 1.0, R * 1.07, hh, 40, 1, true), curtM, 0, bot + hh / 2, 0, neu, false); });
  [[0, 0], [1, 2.1], [2, 4.2], [3, 6.3]].forEach(([k, a]) => glow(k % 2 ? '#FFD27A' : '#7FE6FF', 3.2, Math.cos(a) * 3.6, .4, Math.sin(a) * 2.6, neu, 0, .7, 1.2));
  glow('#FFD27A', 2.2, 0, 3.4, 0, neu, .2, .8, 1.3);
  const dropM = new THREE.SpriteMaterial({map: glowTex, color: '#9FE4FF', transparent: true, opacity: 1, depthWrite: false});
  const JETS = []; for (let j = 0; j < 8; j++) { const a = j / 8 * Math.PI * 2 + Math.PI / 8, S = new THREE.Vector3(Math.cos(a) * 5.0, .35, Math.sin(a) * 3.3), E = new THREE.Vector3(Math.cos(a) * 1.7, wIn[0], Math.sin(a) * 1.7); const ps = []; for (let i = 0; i < 9; i++) { const sp = new THREE.Sprite(dropM); jets.add(sp); ps.push(sp); } JETS.push({S, E, ps}); }
  const PLUME = []; for (let i = 0; i < 18; i++) { const sp = new THREE.Sprite(dropM); jets.add(sp); PLUME.push({sp, a: i * 2.4}); }
  const ringM = () => new THREE.MeshBasicMaterial({color: '#FFFFFF', transparent: true, opacity: 0, depthWrite: false, toneMapped: false});
  const RINGS = [...Array(6)].map(() => { const r2 = mesh(G('ripple', () => new THREE.RingGeometry(.94, 1, 48)), ringM(), 0, .29, 0, g, false); r2.rotation.x = -Math.PI / 2; return r2; });
  const burst = (() => { const b = grp(0, 2.2, 0, g); const parts = []; for (let i = 0; i < 28; i++) { const sp = glow(i % 3 ? '#FFD27A' : '#FFFFFF', .7, 0, 0, 0, b, 0, 0, 1); sp.userData.v = new THREE.Vector3(rnd() - .5, rnd() * .9 + .3, rnd() - .5).normalize().multiplyScalar(3 + rnd() * 2.5); parts.push(sp); } b.visible = false; return {b, parts}; })();
  neu.visible = false; jets.visible = false;
  return {g, old, neu, jets, waterM, waterTex, water2, curtTex, drip, algae, JETS, PLUME, RINGS, burst, star, wIn};
})();
const OLD_C = new THREE.Color('#8FA078'), NEW_C = new THREE.Color('#6CCBEA');
const bgColors = ['#D9CFC0', '#CFC6D6', '#C9D6D0', '#DCD2C2', '#D1D8E2'];
// more city to the west, so the street does not just end: a row of towers behind the north sidewalk, lower houses across the road
function block(x, z, w, d, h, i) {
  const m = fmat(facadeTex(Math.max(2, Math.round(w / 2.2)), Math.max(2, Math.round(h / 3)), {base: bgColors[i % 5], glass1: '#E8EEF6', glass2: '#B8C6DA', frame: '#9AA3B2', lit: .35}), {r: .9});
  const top = mat(bgColors[i % 5], {r: .9});
  mesh(G(`blk${w},${d},${h}`, () => new THREE.BoxGeometry(w, h, d)), [m, m, top, top, m, m], x, h / 2, z);
}
[[-44, 3.5, 9, 9, 16], [-56, 3, 8, 10, 22], [-68, 3.5, 10, 9, 13], [-80, 3, 8, 10, 19], [-92, 3.5, 9, 9, 15], [-104, 3, 10, 10, 24], [-116, 3.5, 8, 9, 17],
 [-50, 28, 9, 8, 8], [-62, 28.5, 8, 9, 10], [-74, 28, 10, 8, 7], [-86, 28.5, 8, 9, 11], [-98, 28, 9, 8, 9], [-110, 28.5, 10, 9, 12]].forEach(([x, z, w, d, h], i) => block(x, z, w, d, h, i + 2));
[-41, -55, -69, -83, -97, -111].forEach((x, i) => tree(x + 1.5, 24 + (i % 2) * .6, 1 + (i % 3) * .1, i % 2 ? 0 : 3));
[[-24, -50, 8, 14], [-12, -54, 7, 20], [0, -52, 9, 12], [12, -55, 8, 17], [24, -58, 7, 11], [-30, -30, 8, 9], [-32, -14, 7, 15], [-20, -42, 6, 8]].forEach(([x, z, w, h], i) => {
  const m = fmat(facadeTex(4, Math.max(2, h / 3 | 0), {base: bgColors[i % 5], glass1: '#E8EEF6', glass2: '#B8C6DA', frame: '#9AA3B2', lit: .3}), {r: .9});
  const top = mat(bgColors[i % 5], {r: .9});
  mesh(G(`bgb${w},${h}`, () => new THREE.BoxGeometry(w, h, w)), [m, m, top, top, m, m], x, h / 2, z);
});

// ================================================================ plots and buildings
const LEG1 = [[0, 0], [10, 0], [20, 0]], LEG2 = [[20.5, -11], [20.5, -21], [20.5, -31]];
const PLOT = [LEG1[0], LEG1[1], LEG1[2], LEG2[0], LEG2[1], LEG2[2]];
const ROT = [0, 0, 0, Math.PI / 2, Math.PI / 2, Math.PI / 2];
const CEN = PLOT.map(([x, z]) => new THREE.Vector3(x + 3.5, 0, z + 3.5));
const plotTopM = new THREE.MeshStandardMaterial({map: rep(lawnTex, 1.2, 1.2), roughness: .95});
const plotSideM = mat('#D9CCB5', {r: .9});
PLOT.forEach(([x, z]) => {
  mesh(G('plot', () => new THREE.BoxGeometry(7, .3, 7)), [plotSideM, plotSideM, plotTopM, plotSideM, plotSideM, plotSideM], x + 3.5, .15, z + 3.5, scene, false);
  curb(x - .08, x + 7.08, z - .08, z + .08, .36); curb(x - .08, x + 7.08, z + 6.92, z + 7.08, .36); curb(x - .08, x + .08, z, z + 7, .36); curb(x + 6.92, x + 7.08, z, z + 7, .36);
});
const aoTex = canvasTex(256, 256, (g, w, h) => { const gr = g.createRadialGradient(128, 128, 30, 128, 128, 128); gr.addColorStop(0, 'rgba(40,30,20,.42)'); gr.addColorStop(1, 'rgba(40,30,20,0)'); g.fillStyle = gr; g.fillRect(0, 0, w, h); });
const aoM = new THREE.MeshBasicMaterial({map: aoTex, transparent: true, depthWrite: false});
CEN.forEach(c => { const a = plane(8.6, 8.6, aoM, c.x, .33, c.z, scene, -Math.PI / 2); a.renderOrder = 1; });
function sideGeo(pts, width, bevel, taper) {
  const sh = new THREE.Shape(); pts.forEach(([x, y], i) => i ? sh.lineTo(x, y) : sh.moveTo(x, y));
  const geo = new THREE.ExtrudeGeometry(sh, {depth: width, bevelEnabled: bevel > 0, bevelThickness: bevel, bevelSize: bevel, bevelSegments: 1, curveSegments: 4}); geo.translate(0, 0, -width / 2);
  if (taper) { const p = geo.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, p.getZ(i) * taper(p.getX(i), p.getY(i))); }
  geo.computeVertexNormals(); return geo;
}
function panelGeo(pts) { const geo = new THREE.BufferGeometry(); const v = []; for (let i = 1; i < pts.length - 1; i++) v.push(...pts[0], ...pts[i], ...pts[i + 1]); geo.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); geo.computeVertexNormals(); return geo; }
function place(u) { const g = grp(CEN[u].x, .3, CEN[u].z); g.rotation.y = ROT[u]; return g; }
function fbox(w, h, d, front, side, top, x, y, z, p) { return mesh(G(`fb${w},${h},${d}`, () => new THREE.BoxGeometry(w, h, d)), [side, side, top, top, front, side], x, y, z, p); }
function roofEdge(w, d, y, z0, color, p) { box(w + .2, .18, .2, mat(color), 0, y, z0 + d / 2 + .05, p); box(w + .2, .18, .2, mat(color), 0, y, z0 - d / 2 - .05, p); box(.2, .18, d + .3, mat(color), w / 2 + .05, y, z0, p); box(.2, .18, d + .3, mat(color), -w / 2 - .05, y, z0, p); }
const BUILD = [];
const smokeOld = [], smokeNew = [];
function sprite(color, op, parent, at) { const s = new THREE.Sprite(new THREE.SpriteMaterial({map: glowTex, color, transparent: true, opacity: op, depthWrite: false})); s.position.set(...at); s.userData.at = at; parent.add(s); return s; }

// --- marketing: a modest two-storey office becomes a tower
{ const u = 0; const old = place(u);
  const f = fmat(facadeTex(3, 2, {base: '#E8D7C3', frame: '#7A5E48', glass1: '#E9F1F8', glass2: '#AFC2D6', lit: .4, sill: '#C9B49A', peel: true, curtain: '#E58A6E'}), {r: .9});
  fbox(3.6, 3.6, 3.2, f, f, mat('#B8774E', {r: .8}), 0, 1.8, .2, old); roofEdge(3.6, 3.2, 3.6, .2, '#9C6A4A', old);
  box(1.1, 1.6, .1, mat('#6E4E3A'), .9, .8, 1.82, old); plane(.8, 1.2, mat('#F3D9A4', {basic: true}), .9, .85, 1.88, old);
  const stand = grp(-1.9, 0, 2.6, old); const a = box(.9, 1.1, .06, mat('#FFFFFF'), 0, .6, .15, stand); a.rotation.x = -.2; const b2 = box(.9, 1.1, .06, mat('#FFFFFF'), 0, .6, -.15, stand); b2.rotation.x = .2; plane(.7, .5, mat('#FF6B4A', {r: .8}), 0, .7, .2, stand, -.2);
  sign(u, false, 3.2, 0, 4.25, .6, old, .7);
  const neu = place(u);
  const mm = fmat(facadeTex(4, 10, {base: '#FF6B4A', frame: '#B8402A', glass1: '#D9EBFF', glass2: '#8AA6E0', lit: .35, sill: '#FFB39F'}), {r: .45, m: .1});
  fbox(4.4, 11, 4.4, mm, mm, mat('#FF8A70', {r: .6}), 0, 5.5, -.3, neu);
  fbox(3.4, 1.4, 3.4, mat('#E0553A', {r: .5}), mat('#C9472E'), mat('#FF8A70'), 0, 11.7, -.3, neu);
  box(3.5, .12, 3.5, mat('#FFFFFF', {basic: true}), 0, 12.45, -.3, neu);
  cyl(.06, .08, 3, poleM, .6, 13.9, -.6, neu, 8); const blink = sph(.16, mat('#FF3B30', {basic: true}), .6, 15.45, -.6, neu, 10, false); const bl = glow('#FF5A40', 1.6, .6, 15.45, -.6, neu, .8, 1, 1.6);
  const led = document.createElement('canvas'); led.width = 512; led.height = 320; const ledT = new THREE.CanvasTexture(led); ledT.encoding = THREE.sRGBEncoding;
  box(3.9, 2.5, .3, dark, 0, 5.4, 2.1, neu); plane(3.6, 2.2, new THREE.MeshBasicMaterial({map: ledT, toneMapped: false}), 0, 5.4, 2.27, neu); glow('#FF9A7A', 4.5, 0, 5.4, 2.6, neu, .12, .6, 1.3);
  box(2.2, .14, 1.1, mat('#FFFFFF', {r: .4}), 0, 2.7, 2.35, neu); plane(1.4, 2.3, mat('#FFE7B0', {basic: true}), 0, 1.15, 1.92, neu);
  sign(u, true, 4.3, 0, 11.75, 1.5, neu, 1.1);
  bush(-2.6, 2.6, .45, neu); bush(2.6, 2.6, .45, neu);
  BUILD.push({u, old, neu, extra: {blink, bl, led, ledT}}); }
// --- sales: a small corner shop becomes a big store
{ const u = 1; const old = place(u);
  const shop = canvasTex(512, 256, (g, w, h) => { g.fillStyle = '#C9D2EA'; g.fillRect(0, 0, w, h); for (let i = 0; i < 10; i++) { g.fillStyle = `rgba(255,255,255,${.12 + rnd() * .1})`; g.beginPath(); g.ellipse(rnd() * w, rnd() * 80, 10 + rnd() * 20, 4 + rnd() * 6, 0, 0, 7); g.fill(); } g.fillStyle = '#5E6A8E'; g.fillRect(40, 90, 260, 166); g.fillRect(340, 90, 120, 166); const gr = g.createLinearGradient(0, 90, 0, 250); gr.addColorStop(0, '#EEF3FA'); gr.addColorStop(1, '#BFCBE0'); g.fillStyle = gr; g.fillRect(48, 98, 244, 150); g.fillStyle = '#F6E7C4'; g.fillRect(348, 98, 104, 158); g.fillStyle = '#C0563A'; for (let i = 0; i < 5; i++) g.fillRect(70 + i * 42, 190, 26, 40); g.fillStyle = '#4D6BFF'; g.font = `800 30px ${FONT}`; g.fillText(TX.open, 356, 140); }, null, (g) => { g.fillStyle = '#FFE0A0'; g.fillRect(48, 98, 244, 150); g.fillRect(348, 98, 104, 158); });
  const side = fmat(facadeTex(3, 1, {base: '#C9D2EA', frame: '#5E6A8E', lit: .5, peel: true}), {r: .9});
  fbox(5, 3, 3.8, fmat(shop, {r: .8}), side, mat('#8E97B5', {r: .8}), 0, 1.5, -.2, old); roofEdge(5, 3.8, 3, -.2, '#7C86A6', old);
  const stripeO = canvasTex(256, 32, (g, w, h) => { for (let i = 0; i < 16; i++) { g.fillStyle = i % 2 ? '#F2E9DA' : '#C9876E'; g.fillRect(i * 16, 0, 16, h); } });
  const aw = box(5.2, .08, 1.1, new THREE.MeshStandardMaterial({map: stripeO, roughness: .9}), 0, 2.45, 2.15, old); aw.rotation.x = .32;
  sign(u, false, 3.4, 0, 3.55, .6, old, .74);
  const neu = place(u);
  const store = canvasTex(512, 256, (g, w, h) => { g.fillStyle = '#2C43C4'; g.fillRect(0, 0, w, h); const gr = g.createLinearGradient(0, 40, 0, 250); gr.addColorStop(0, '#E6F0FF'); gr.addColorStop(1, '#9DB6F0'); g.fillStyle = '#1E2E8F'; g.fillRect(14, 60, 484, 190); g.fillStyle = gr; g.fillRect(20, 66, 140, 180); g.fillRect(352, 66, 140, 180); g.fillStyle = '#FFE7B0'; g.fillRect(186, 66, 140, 180); g.fillStyle = 'rgba(77,107,255,.55)'; for (let i = 0; i < 3; i++) { g.fillRect(30, 120 + i * 40, 120, 8); g.fillRect(362, 120 + i * 40, 120, 8); } g.fillStyle = '#FF6B4A'; for (let i = 0; i < 6; i++) g.fillRect(40 + i * 18, 100 + (i % 2) * 40, 12, 18); }, null, (g) => { g.fillStyle = '#FFE7B0'; g.fillRect(20, 66, 472, 180); });
  const sideN = fmat(facadeTex(4, 2, {base: '#4D6BFF', frame: '#2338A8', lit: .5}), {r: .5});
  fbox(6, 4.2, 4.6, fmat(store, {r: .4}), sideN, mat('#6F88FF', {r: .6}), 0, 2.1, -.4, neu);
  const stripe = canvasTex(256, 32, (g, w, h) => { for (let i = 0; i < 16; i++) { g.fillStyle = i % 2 ? '#FFFFFF' : '#FF6B4A'; g.fillRect(i * 16, 0, 16, h); } });
  const awn = box(6.2, .1, 1.5, new THREE.MeshStandardMaterial({map: stripe, roughness: .8}), 0, 3.1, 2.45, neu); awn.rotation.x = .28; box(6.2, .3, .06, mat('#FF6B4A'), 0, 2.86, 3.15, neu);
  sign(u, true, 4.9, .2, 5.0, 1.55, neu, 1.15);
  box(1, .6, .8, mat('#C9CED8', {r: .4, m: .4}), -1.8, 4.5, -1.6, neu); box(.8, .5, .7, mat('#C9CED8', {r: .4, m: .4}), .5, 4.45, -1.9, neu);
  [[-2.7, 2.6], [2.7, 2.6]].forEach(([x, z]) => { box(.7, .45, .7, mat('#FFFFFF', {r: .5}), x, .22, z, neu); bush(x, z, .38, neu, .45); });
  BUILD.push({u, old, neu}); }
// --- finance: a tiny cash kiosk with a cashier counting coins becomes a bank
let cashier = null;
{ const u = 2; const old = place(u);
  const km = mat('#BFAE86', {r: .9}), kd = mat('#9C8B62', {r: .9});
  box(2.8, .25, 2.6, mat('#A99A7A'), 0, .12, .4, old);
  box(.15, 2.6, 2.4, km, -1.3, 1.55, .4, old); box(.15, 2.6, 2.4, km, 1.3, 1.55, .4, old); box(2.75, 2.6, .15, kd, 0, 1.55, -.75, old);
  box(2.75, .9, .15, km, 0, .7, 1.55, old); box(2.75, .5, .15, km, 0, 2.6, 1.55, old); box(3.1, .15, 2.9, mat('#8C7D58'), 0, 2.93, .4, old);
  [-1.37, 1.37].forEach(x => box(.06, 1.2, .06, mat('#7A6A4A'), x * .99, 1.75, 1.6, old));
  box(2.4, .08, .5, mat('#7A6A4A'), 0, 1.2, 1.4, old);
  const cs = [[-.6, 1.28, 1.35], [-.45, 1.28, 1.42], [-.55, 1.36, 1.38], [.55, 1.28, 1.4]]; cs.forEach(([x, y, z]) => { const c = cyl(.08, .08, .05, mat('#E3B54A', {r: .3, m: .7}), x, y, z, old, 12); });
  box(.5, .06, .35, mat('#F2E6CF'), .1, 1.27, 1.32, old);
  const lampG = grp(.9, 1.25, 1.2, old); cyl(.02, .02, .4, poleM, 0, .2, 0, lampG, 6); const sh = mesh(G('lshade', () => new THREE.ConeGeometry(.14, .16, 12, 1, true)), mat('#4D6B3A', {ds: true}), 0, .42, .05, lampG); glow('#FFD98A', .7, 0, .36, .05, lampG, .4, .9, 1.4);
  sign(u, false, 2.9, 0, 3.45, .6, old, .66);
  cashier = {grp: old};
  const neu = place(u);
  const cream = mat('#FFF6E2', {r: .6}), gold = mat('#E3A93F', {r: .35, m: .45});
  box(6.6, .5, 5.8, cream, 0, .25, 0, neu);
  for (let i = 0; i < 3; i++) { const top = .375 - i * .125; box(3.4, top, .2, cream, 0, top / 2, 3.0 + i * .2, neu); }   // the steps lead down from the colonnade
  // the front: windows at the sides and a tall bronze portal with a double glass door in the middle, lit at night
  const bankFront = canvasTex(560, 360, (g, w, h) => {
    g.fillStyle = '#E9C47A'; g.fillRect(0, 0, w, h); g.strokeStyle = 'rgba(150,100,30,.22)'; g.lineWidth = 2;
    for (let y = 204; y < h; y += 32) { g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); }   // a rusticated ground floor
    g.fillStyle = '#F6DEA6'; g.fillRect(0, 176, w, 10);
    const win = (x, y, ww, hh) => { g.fillStyle = '#A8762A'; g.fillRect(x - 5, y - 5, ww + 10, hh + 10); const gr = g.createLinearGradient(x, y, x + ww, y + hh); gr.addColorStop(0, '#FFF2D6'); gr.addColorStop(1, '#D6B57A'); g.fillStyle = gr; g.fillRect(x, y, ww, hh); g.fillStyle = 'rgba(255,255,255,.35)'; g.beginPath(); g.moveTo(x, y + hh * .7); g.lineTo(x + ww * .45, y); g.lineTo(x + ww * .62, y); g.lineTo(x, y + hh); g.fill(); g.fillStyle = '#A8762A'; g.fillRect(x + ww / 2 - 2, y, 4, hh); };
    [25, 445].forEach(x => { win(x, 40, 90, 100); win(x, 214, 90, 112); });
    g.fillStyle = '#C8922E'; g.beginPath(); g.arc(280, 58, 30, 0, 7); g.fill(); g.strokeStyle = '#F6DEA6'; g.lineWidth = 4; g.beginPath(); g.arc(280, 58, 20, 0, 7); g.stroke();   // a gold medallion above the door
    g.fillStyle = '#7A5418'; g.fillRect(186, 104, 188, 256);
    g.fillStyle = '#FFE7B0'; g.fillRect(198, 116, 164, 34); g.fillRect(198, 158, 80, 202); g.fillRect(282, 158, 80, 202);
    g.fillStyle = '#7A5418'; [236, 320].forEach(x => g.fillRect(x, 158, 4, 202)); g.fillRect(198, 252, 164, 5);
    g.fillStyle = '#E3B24A'; g.fillRect(268, 240, 6, 34); g.fillRect(286, 240, 6, 34);
  }, null, g => { g.fillStyle = '#FFD68A'; g.fillRect(198, 116, 164, 34); g.fillRect(198, 158, 80, 202); g.fillRect(282, 158, 80, 202); g.fillStyle = '#FFE3AE'; g.fillRect(25, 214, 90, 112); g.fillRect(445, 40, 90, 100); });
  const fr = fmat(bankFront, {r: .6}), sd = fmat(facadeTex(3, 2, {base: '#E9C47A', frame: '#A8762A', glass1: '#FFF2D6', glass2: '#D6B57A', lit: .5}), {r: .6});
  fbox(5.6, 3.6, 4.2, fr, sd, mat('#E3A93F'), 0, 2.3, -.5, neu);
  [-2.35, -1.25, 1.25, 2.35].forEach(x => { cyl(.22, .26, 3.6, cream, x, 2.3, 2.15, neu, 18); box(.6, .16, .6, cream, x, 4.15, 2.15, neu); });   // four columns, the door between the middle two
  { const bronze = mat('#7A5418', {r: .4, m: .5}); box(2.1, .16, .16, bronze, 0, 3.14, 1.66, neu); [-.98, .98].forEach(x => box(.14, 2.6, .14, bronze, x, 1.8, 1.66, neu)); }   // the door frame stands out of the wall
  box(6.2, .55, 5.2, cream, 0, 4.48, -.1, neu);
  const tri = new THREE.Shape(); tri.moveTo(-3.1, 0); tri.lineTo(3.1, 0); tri.lineTo(0, 1.3); tri.lineTo(-3.1, 0);
  mesh(new THREE.ExtrudeGeometry(tri, {depth: .5, bevelEnabled: false}), gold, 0, 4.75, 2.0, neu);
  const ce = cyl(.42, .42, .1, mat('#FFD36B', {r: .3, m: .6}), 0, 5.25, 2.55, neu, 24); ce.rotation.x = Math.PI / 2;
  sign(u, true, 4.6, 0, 4.48, 2.74, neu, .66, 0, false);   // fixed to the entablature: no legs over the columns
  mesh(new THREE.SphereGeometry(1.2, 28, 14, 0, Math.PI * 2, 0, Math.PI / 2), gold, 0, 4.75, -1.2, neu);
  BUILD.push({u, old, neu}); }
// --- personnel: an absurd top-heavy tower swaying in the wind becomes a compact office
let wobble = null;
{ const u = 3; const old = place(u);
  wobble = grp(0, 0, 0, old);
  const floors = [[1.3, 1.25], [1.9, 1.25], [2.6, 1.25], [3.3, 1.25], [4.1, 1.25], [5.0, 1.25], [6.0, 1.7]];
  let y = 0;
  floors.forEach(([s, h], i) => { const f = fmat(facadeTex(Math.max(2, Math.round(s)), 1, {base: ['#BDB5CE', '#B7AFC9', '#ADA4C2', '#A59BBB', '#9C92B4', '#958AAD', '#8E84A8'][i], frame: '#5E5478', glass1: '#EEF0FA', glass2: '#AEB3D0', lit: .5, peel: true}), {r: .85}); const m = fbox(s, h, s, f, f, mat('#8A7FA6'), (i % 2 ? .12 : -.1), y + h / 2, (i % 2 ? -.1 : .1), wobble); m.rotation.y = (i % 2 ? .04 : -.03); y += h; });
  box(6.3, .2, 6.3, mat('#6E6488'), 0, y + .1, 0, wobble);
  const big = grp(0, y - .85, 3.22, wobble); box(5.4, 1.2, .12, mat('#F2E6CF'), 0, 0, 0, big); plane(5.2, 1.1, new THREE.MeshStandardMaterial({map: canvasTex(1024, 220, (g, w, h) => { g.fillStyle = '#F2E6CF'; g.fillRect(0, 0, w, h); icon(g, 'people', 110, h / 2, 130, '#7E5FB0'); g.fillStyle = '#5E3F92'; g.font = `800 140px ${FONT}`; g.textBaseline = 'middle'; g.fillText(TX.names[3].toUpperCase(), 210, h / 2 + 8); }), roughness: .9}), 0, 0, .07, big);
  [[-2.5, 1], [2.5, -1]].forEach(([x, s]) => { const p = box(.16, 6.6, .16, mat('#9A7B5B'), x, 3.1, 2.5 * s * .1, old); p.rotation.z = -s * .3; });
  const tape = canvasTex(128, 16, (g, w, h) => { for (let i = 0; i < 8; i++) { g.fillStyle = i % 2 ? '#1A1A1A' : '#FFC94A'; g.beginPath(); g.moveTo(i * 16, 0); g.lineTo(i * 16 + 12, 0); g.lineTo(i * 16 + 4, h); g.lineTo(i * 16 - 8, h); g.fill(); } });
  [[0, 1.6], [1.6, 0], [0, -1.6], [-1.6, 0]].forEach(([x, z], i) => { const t = box(i % 2 ? .04 : 3.2, .16, i % 2 ? 3.2 : .04, new THREE.MeshStandardMaterial({map: tape}), x, .8, z, old); cyl(.04, .04, .9, mat('#FF6B4A'), x + (i % 2 ? 0 : 1.6), .45, z + (i % 2 ? 1.6 : 0), old, 6); });
  const neu = place(u);
  const ft = fmat(facadeTex(4, 3, {base: '#8FA2FF', frame: '#5466C9', glass1: '#E8EEFF', glass2: '#9EB0F0', lit: .5, mullion: true, ground: true}), {r: .4, m: .1});
  fbox(4.4, 4.2, 3.8, ft, ft, mat('#A9B7FF'), 0, 2.1, -.4, neu);
  box(4.5, .35, 3.9, mat('#6F84F0'), 0, 4.38, -.4, neu); box(3.8, .3, 3.2, mat('#86C497', {r: .9}), 0, 4.65, -.4, neu);
  [[-1.2, -1.2], [1.2, -1.1]].forEach(([x, z]) => { const t = tree(0, 0, .38, 0, neu); t.position.set(x, 4.7, z); });
  sign(u, true, 4.2, 0, 5.3, 1.6, neu, 1.0);
  bush(-1.9, 2.4, .42, neu); bush(1.9, 2.4, .42, neu); box(1.3, .08, .6, mat('#9A7B5B'), 0, .5, 2.5, neu);
  BUILD.push({u, old, neu, shrink: true}); }
// --- production: a brick workshop becomes a modern plant
let PROD_GATE = null;
{ const u = 4; const old = place(u);
  const bf = fmat(facadeTex(4, 2, {base: '#B0634A', frame: '#5A3A2E', glass1: '#F2E6D8', glass2: '#C9B4A0', lit: .4, bricks: true, sill: '#D9C2A8'}), {r: .95});
  fbox(5.2, 3.2, 4.2, bf, bf, mat('#6E625A'), 0, 1.6, 0, old);
  const sr = new THREE.Shape(); sr.moveTo(-2.7, 0); sr.lineTo(2.7, 0); sr.lineTo(0, 1.2); sr.lineTo(-2.7, 0);
  const roof = mesh(new THREE.ExtrudeGeometry(sr, {depth: 4.4, bevelEnabled: false}), mat('#7E6E60'), 0, 3.2, -2.2, old);
  cyl(.3, .36, 2.6, mat('#8C5A44'), 1.6, 4.1, -1.2, old, 12);
  sign(u, false, 3.9, 0, 2.75, 2.2, old, .7);
  const neu = place(u);
  const door = canvasTex(512, 256, (g, w, h) => { g.fillStyle = '#4A4E5C'; g.fillRect(0, 0, w, h); g.fillStyle = '#2A2D36'; g.fillRect(150, 70, 212, 186); for (let i = 0; i < 12; i++) { g.fillStyle = i % 2 ? '#7A7E8C' : '#6A6E7C'; g.fillRect(156, 76 + i * 15, 200, 13); } g.fillStyle = '#FFC94A'; for (let i = 0; i < 10; i++) g.fillRect(150 + i * 22, 62, 11, 8); g.fillStyle = '#2A2D36'; g.fillRect(28, 86, 96, 76); g.fillRect(388, 86, 96, 76); g.fillStyle = '#F2A98A'; g.fillRect(34, 92, 84, 64); g.fillRect(394, 92, 84, 64); }, null, (g) => { g.fillStyle = '#FFC48A'; g.fillRect(34, 92, 84, 64); g.fillRect(394, 92, 84, 64); });
  const side = fmat(facadeTex(5, 2, {base: '#5B5F6E', frame: '#2A2D36', glass1: '#FFE0C8', glass2: '#E79C7A', lit: .6}), {r: .6});
  fbox(6.4, 4, 5, fmat(door, {r: .6}), side, mat('#7A7E8C'), 0, 2, 0, neu);
  // the gate rolls up when logistics is upgraded, and the delivery carts come out of it
  plane(2.65, 2.9, new THREE.MeshBasicMaterial({color: '#010403', toneMapped: false}), 0, 1.45, 2.506, neu); plane(2.2, .07, mat('#FFE3AE', {basic: true}), 0, 2.75, 2.508, neu);
  const pslats = canvasTex(128, 192, (g, w, h) => { g.fillStyle = '#2A2D36'; g.fillRect(0, 0, w, h); for (let i = 0; i < 12; i++) { g.fillStyle = i % 2 ? '#7A7E8C' : '#6A6E7C'; g.fillRect(4, i * 16 + 1, w - 8, 14); } });
  PROD_GATE = grp(0, 2.9, 2.512, neu); plane(2.65, 2.9, new THREE.MeshStandardMaterial({map: pslats, roughness: .6}), 0, -1.45, 0, PROD_GATE);
  box(6.5, .22, 5.1, mat('#6A6E7C', {r: .7}), 0, 4.06, 0, neu);
  const solarT = canvasTex(256, 128, (c, w, h) => { const gr = c.createLinearGradient(0, 0, w, h); gr.addColorStop(0, '#2A4D8F'); gr.addColorStop(.5, '#1B3366'); gr.addColorStop(1, '#2C5AA8'); c.fillStyle = gr; c.fillRect(0, 0, w, h); c.strokeStyle = 'rgba(210,225,255,.55)'; c.lineWidth = 2; for (let x = 0; x <= w; x += w / 8) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x, h); c.stroke(); } for (let y = 0; y <= h; y += h / 4) { c.beginPath(); c.moveTo(0, y); c.lineTo(w, y); c.stroke(); } c.fillStyle = 'rgba(255,255,255,.18)'; c.beginPath(); c.moveTo(0, h * .7); c.lineTo(w * .3, 0); c.lineTo(w * .45, 0); c.lineTo(0, h); c.fill(); });
  const solarM = new THREE.MeshStandardMaterial({map: solarT, roughness: .25, metalness: .4}), frameM = mat('#C9CED8', {r: .3, m: .7});
  [-.95, .25, 1.45].forEach(z => [-1.5, 1.5].forEach(x => { const pg = grp(x, 4.42, z, neu); pg.rotation.x = -.42; box(2.8, .06, 1.0, frameM, 0, 0, 0, pg); plane(2.7, .92, solarM, 0, .035, 0, pg, -Math.PI / 2); box(.06, .3, .06, frameM, -1.2, -.2, -.35, pg); box(.06, .3, .06, frameM, 1.2, -.2, -.35, pg); }));
  [[3.6, 1.4], [3.6, -.6]].forEach(([x, z]) => { cyl(.6, .6, 2.6, mat('#C9CED8', {r: .3, m: .6}), x, 1.3, z, neu, 18); sph(.6, mat('#C9CED8', {r: .3, m: .6}), x, 2.6, z, neu, 18); });
  sign(u, true, 5.9, .3, 5.7, 2.15, neu, 1.05);
  BUILD.push({u, old, neu});
  for (let i = 0; i < 7; i++) smokeOld.push(sprite('#6A625A', .5, old, [1.6, 5.4, -1.2])); }
// --- logistics: a small garage with an old van becomes a warehouse
let VAN_GATE = null;
{ const u = 5; const old = place(u);
  const gf = canvasTex(512, 256, (g, w, h) => { g.fillStyle = '#A7C2B8'; g.fillRect(0, 0, w, h); g.fillStyle = '#5E7A70'; g.fillRect(287, 70, 215, 186); for (let i = 0; i < 11; i++) { g.fillStyle = i % 2 ? '#C9D8D2' : '#B8CBC3'; g.fillRect(293, 76 + i * 16, 203, 14); } g.fillStyle = '#5E7A70'; g.fillRect(40, 100, 60, 60); g.fillStyle = '#E9F1EE'; g.fillRect(46, 106, 48, 48); for (let i = 0; i < 10; i++) { g.fillStyle = `rgba(255,255,255,${.1 + rnd() * .1})`; g.beginPath(); g.ellipse(rnd() * w, rnd() * 60, 14, 5, 0, 0, 7); g.fill(); } }, null, (g) => { g.fillStyle = '#FFE0A0'; g.fillRect(46, 106, 48, 48); });
  fbox(5, 2.8, 4, fmat(gf, {r: .9}), mat('#8FAAA0', {r: .9}), mat('#7C948B'), 0, 1.4, -.4, old); roofEdge(5, 4, 2.8, -.4, '#6E867D', old);
  sign(u, false, 3.2, 0, 3.4, .6, old, .7);
  const neu = place(u);
  const doors = canvasTex(512, 256, (g, w, h) => { g.fillStyle = '#2FB39A'; g.fillRect(0, 0, w, h); for (let d = 0; d < 3; d++) { const x = 20 + d * 164; g.fillStyle = '#1C6F60'; g.fillRect(x, 70, 144, 186); for (let i = 0; i < 11; i++) { g.fillStyle = i % 2 ? '#DCF5EF' : '#C2ECE2'; g.fillRect(x + 6, 76 + i * 16, 132, 14); } g.fillStyle = '#FFC94A'; g.fillRect(x, 60, 144, 8); } });
  const side = fmat(facadeTex(5, 2, {base: '#2FB39A', frame: '#1C6F60', glass1: '#E9FBF6', glass2: '#9ED9CB', lit: .5}), {r: .6});
  fbox(6.4, 3.6, 5.2, fmat(doors, {r: .6}), side, mat('#4CC6AE'), 0, 1.8, -.6, neu);
  box(1.9, .02, 1.5, mat('#CFC8BB', {r: .9}), 0, .01, 2.75, neu);   // the middle gate stays shut: just an empty concrete pad in front of it
  // the north gate stands open: the delivery carts from production drive in here off the cart path
  plane(1.8, 2.62, new THREE.MeshBasicMaterial({color: '#010403', toneMapped: false}), -2.05, 1.31, 2.006, neu); plane(1.5, .07, mat('#FFE3AE', {basic: true}), -2.05, 2.48, 2.008, neu);
  box(1.95, .22, .3, mat('#1C6F60', {r: .5}), -2.05, 2.73, 2.12, neu); box(1.9, .02, 1.5, texM(brightTex, 1.9, 1.5, 1.4, {r: .75}), -2.05, .01, 2.75, neu);
  // the van's gate (south): a roller shutter in front of a dark opening, a roll box above, an asphalt apron in front
  plane(1.8, 2.62, new THREE.MeshBasicMaterial({color: '#010403', toneMapped: false}), 2.05, 1.31, 2.006, neu);
  const slats = canvasTex(128, 192, (g, w, h) => { for (let i = 0; i < 12; i++) { g.fillStyle = i % 2 ? '#DCF5EF' : '#C2ECE2'; g.fillRect(0, i * 16, w, 16); g.fillStyle = 'rgba(28,111,96,.35)'; g.fillRect(0, i * 16 + 14, w, 2); } });
  VAN_GATE = grp(2.05, 2.62, 2.012, neu); plane(1.8, 2.62, new THREE.MeshStandardMaterial({map: slats, roughness: .6}), 0, -1.31, 0, VAN_GATE);
  box(1.95, .22, .3, mat('#1C6F60', {r: .5}), 2.05, 2.73, 2.12, neu); box(1.9, .02, 1.5, texM(asphaltTex, 1.9, 1.5, 6), 2.05, .01, 2.75, neu);
  sign(u, true, 5.3, 0, 4.45, 1.9, neu, 1.05);
  BUILD.push({u, old, neu}); }

// ---- the AI-automation tower: its door and signs face the city; the signs wake up when the owner drives by
const TW = {x: -30, z: 2, w: 8, h: 14};
const MG = new THREE.Vector3(TW.x, 0, TW.z);
const MGFX = (() => {
  const g = grp(TW.x, 0, TW.z), E = TW.w / 2;   // east face at x = +E (towards the city), south face at z = +E (towards the road)
  const fit = (c, text, w, max) => { let fs = max; c.font = `800 ${fs}px ${FONT}`; const tw = c.measureText(text).width; if (tw > w) { fs = Math.floor(fs * w / tw); c.font = `800 ${fs}px ${FONT}`; } return fs; };
  const fac = fmat(facadeTex(4, 5, {base: '#D6DEE8', frame: '#6F7B8C', glass1: '#EAF0F8', glass2: '#9DB0CC', lit: .5, ground: true}), {r: .45, m: .15});
  const top = mat('#B9C3D0', {r: .7});
  mesh(new THREE.BoxGeometry(TW.w, TW.h, TW.w), [fac, fac, top, top, fac, fac], 0, TW.h / 2, 0, g);
  box(TW.w + .3, .4, TW.w + .3, mat('#FF6B4A', {r: .5}), 0, TW.h + .2, 0, g); cyl(.07, .1, 3.2, poleM, 1.5, TW.h + 1.9, -1.5, g, 8); sph(.15, mat('#FF3B30', {basic: true}), 1.5, TW.h + 3.5, -1.5, g, 8, false);
  // two-line neon sign, on the city side and on the road side
  const signT = canvasTex(1024, 380, (c, w, h) => {
    c.fillStyle = '#15161B'; c.fillRect(0, 0, w, h); c.textAlign = 'center'; c.textBaseline = 'middle';
    const lines = [[TX.tower[0], h * .33, 150], [TX.tower[1], h * .72, 128]];
    lines.forEach(([t2, y, max]) => { fit(c, t2, w - 70, max); c.shadowColor = '#FF6B4A'; c.shadowBlur = 28; c.fillStyle = '#FF6B4A'; for (let i = 0; i < 3; i++) c.fillText(t2, w / 2, y); c.shadowBlur = 6; c.fillStyle = '#FFFFFF'; c.fillText(t2, w / 2, y); });
  });
  const signMat = new THREE.MeshBasicMaterial({map: signT, toneMapped: false}), backM = mat('#15161B', {r: .35, m: .3});
  const SW = 7.4, SH2 = 2.75, SY = TW.h - 1.9;
  box(.16, SH2 + .1, SW + .1, backM, E + .1, SY, 0, g); plane(SW, SH2, signMat, E + .19, SY, 0, g, 0, Math.PI / 2);
  box(SW + .1, SH2 + .1, .16, backM, 0, SY, E + .1, g); plane(SW, SH2, signMat, 0, SY, E + .19, g);
  // the "services" band over the entrance on the city side
  const bandT = canvasTex(1024, 110, (c, w, h) => { c.fillStyle = '#FF6B4A'; c.fillRect(0, 0, w, h); fit(c, TX.band, w - 60, 70); c.fillStyle = '#FFFFFF'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(TX.band, w / 2, h / 2 + 3); });
  const bandMat = new THREE.MeshBasicMaterial({map: bandT, toneMapped: false});
  box(.1, .66, 5.4, mat('#FF6B4A', {r: .5}), E + .05, 4.7, 1.0, g); plane(5.3, .6, bandMat, E + .11, 4.7, 1.0, g, 0, Math.PI / 2);
  // running line around the tower
  const parts = [['www.marketgame.biz', '#5BE7FF'], ['   •   ', '#FFC94A']], BAND = 2.1, PER = 4 * (TW.w + .16);
  const meas = document.createElement('canvas').getContext('2d'); meas.font = `800 92px ${FONT}`; const blockW = Math.ceil(parts.reduce((a, [txt]) => a + meas.measureText(txt).width, 0));
  const tickT = canvasTex(blockW, 128, (c, w, h) => { c.fillStyle = '#07080B'; c.fillRect(0, 0, w, h); c.font = `800 92px ${FONT}`; c.textBaseline = 'middle'; let x = 0; parts.forEach(([txt, col]) => { c.fillStyle = col; c.fillText(txt, x, h / 2 + 4); x += c.measureText(txt).width; }); c.fillStyle = 'rgba(0,0,0,.25)'; for (let y = 0; y < h; y += 7) c.fillRect(0, y, w, 2); });
  tickT.wrapS = THREE.RepeatWrapping; tickT.repeat.x = Math.max(1, Math.round(PER / (blockW * BAND / 128)));
  const tickMat = new THREE.MeshBasicMaterial({map: tickT, toneMapped: false, side: THREE.DoubleSide});
  mesh(new THREE.CylinderGeometry((TW.w + .16) / Math.SQRT2, (TW.w + .16) / Math.SQRT2, BAND, 4, 1, true, Math.PI / 4), tickMat, 0, 6.5, 0, g, false);
  // entrance: lit door, canopy, step, planters
  plane(1.7, 3.1, mat('#FFE7B0', {basic: true}), E + .03, 1.55, 1.0, g, 0, Math.PI / 2);
  box(1.5, .14, 2.2, mat('#FFFFFF', {r: .4}), E + .75, 3.95, 1.0, g); [-.95, .95].forEach(zz => cyl(.05, .05, 3.95, poleM, E + 1.45, 1.97, 1.0 + zz, g, 8));
  box(1.6, .1, 3.0, mat('#E6E1D8', {r: .8}), E + .8, .05, 1.0, g);
  [[E + .6, -1.4], [E + .6, 3.2]].forEach(([xx, zz]) => { box(.7, .45, .7, mat('#FFFFFF', {r: .5}), xx, .22, zz, g); bush(xx, zz, .38, g, .45); });
  const halo = (size, x, y, z) => { const s2 = new THREE.Sprite(new THREE.SpriteMaterial({map: glowTex, color: '#FF6B4A', transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false})); s2.scale.set(size, size, 1); s2.position.set(x, y, z); g.add(s2); return s2; };
  return {signMat, bandMat, tickMat, tickT, halos: [halo(10, E + .8, SY, 0), halo(10, 0, SY, E + .8), halo(5, E + .8, SY, -2.4), halo(5, E + .8, SY, 2.4), halo(6, E + .6, 4.7, 1.0)]};
})();
// night lights for every textured facade
const NIGHT_MATS = [];
scene.traverse(o => { if (!o.isMesh) return; (Array.isArray(o.material) ? o.material : [o.material]).forEach(m => { if (m && m.map && m.map.userData && m.map.userData.emi && !m.emissiveMap) { m.emissiveMap = m.map.userData.emi; m.emissive = new THREE.Color('#FFFFFF'); m.emissiveIntensity = 0; m.needsUpdate = true; NIGHT_MATS.push(m); } }); });

// ================================================================ connections (paths and wires)
const CONN = [{u: 2, neu: PARK.neu, old: PARK.old}];
function inRects(rs, x, z, skip) { return rs.some((r, i) => i !== skip && x > r[0] + .01 && x < r[1] - .01 && z > r[2] + .01 && z < r[3] - .01); }
// tired old asphalt with cracks and patches, for the paths before the upgrade
const crackTex = canvasTex(256, 256, (g, w, h) => {   // worn concrete slabs: big soft shapes only, so nothing shimmers when the camera moves
  g.fillStyle = '#8F8572'; g.fillRect(0, 0, w, h);
  const T = ['#B7AE9C', '#ADA391', '#C0B8A7', '#A79D8B'];
  for (let y = 0; y < 2; y++) for (let x = 0; x < 2; x++) {
    const X = x * 128 + 4, Y = y * 128 + 4, S = 120, c = T[(x + y * 2) % 4];
    g.fillStyle = c; g.beginPath(); g.moveTo(X, Y); g.lineTo(X + S, Y);
    if ((x + y) % 2) { g.lineTo(X + S, Y + S * .62); g.lineTo(X + S * .7, Y + S); } else g.lineTo(X + S, Y + S);   // a broken corner
    g.lineTo(X, Y + S); g.closePath(); g.fill();
    const gr = g.createRadialGradient(X + S * .4, Y + S * .45, 8, X + S * .5, Y + S * .5, S * .8); gr.addColorStop(0, 'rgba(255,255,255,.10)'); gr.addColorStop(1, 'rgba(70,60,45,.16)'); g.fillStyle = gr; g.fillRect(X, Y, S, S);
  }
  g.strokeStyle = 'rgba(90,80,64,.75)'; g.lineWidth = 4; g.lineCap = 'round'; g.lineJoin = 'round';   // two wide cracks
  g.beginPath(); g.moveTo(20, 30); g.lineTo(60, 58); g.lineTo(78, 96); g.lineTo(112, 118); g.stroke();
  g.beginPath(); g.moveTo(150, 160); g.lineTo(186, 200); g.lineTo(230, 214); g.stroke();
  [[128, 64], [64, 128], [192, 128], [128, 192], [230, 40]].forEach(([x, y], i) => { g.fillStyle = ['#7E9152', '#8EA25E'][i % 2]; g.beginPath(); g.ellipse(x, y, 10, 6, i, 0, 7); g.fill(); });   // grass in the seams
}, [1, 1]);
const pathCurbM = mat('#CBD0DA', {r: .5}), goldM = mat('#E3B24A', {r: .3, m: .7}), velvetM = mat('#8E0F1A', {r: .8});
function buildPath(u, rs, extra = [], style = 'marble') {
  const neu = grp(), old = grp(), all = rs.concat(extra);
  rs.forEach(([x0, x1, z0, z1], ri) => box(x1 - x0, .1 + ri * .012, z1 - z0, style === 'warm' ? texM(brightTex, x1 - x0, z1 - z0, 1.4, {r: .75}) : texM(marbleTex, x1 - x0, z1 - z0, 2.4, {r: .35}), (x0 + x1) / 2, .07 + ri * .006, (z0 + z1) / 2, neu, false));
  if (style === 'carpet') {
    // red carpet with gold stanchions and velvet ropes
    rs.forEach(([x0, x1, z0, z1], ri) => {
      const along = z1 - z0 > x1 - x0, len = along ? z1 - z0 : x1 - x0, wid = (along ? x1 - x0 : z1 - z0) - .36, near = all.filter((_, j) => j !== ri);
      const cm = new THREE.MeshStandardMaterial({map: rep(carpetTex, 1, len / 2.2), roughness: .95}); if (!along) cm.map.rotation = Math.PI / 2;
      box(along ? wid : len, .03, along ? len : wid, cm, (x0 + x1) / 2, .135 + ri * .005, (z0 + z1) / 2, neu, false);
      const posts = [];
      [-1, 1].forEach(sd => { const side = []; for (let k = along ? 1.0 : .35; k <= len - .3; k += 1.15) { const px = along ? (sd < 0 ? x0 + .1 : x1 - .1) : x0 + k, pz = along ? z0 + k : (sd < 0 ? z0 + .1 : z1 - .1); if (inRects(near, px + (along ? sd * .3 : 0), pz + (along ? 0 : sd * .3), -1)) { side.push(null); continue; } cyl(.035, .05, .75, goldM, px, .5, pz, neu, 10); sph(.065, goldM, px, .9, pz, neu, 10); cyl(.12, .12, .04, goldM, px, .14, pz, neu, 14); side.push(new THREE.Vector3(px, .82, pz)); } posts.push(side); });
      posts.forEach(side => side.forEach((a, i) => { const b = side[i + 1]; if (!a || !b) return; mesh(new THREE.TubeGeometry(qcurve(a, b, .18), 12, .025, 6, false), velvetM, 0, 0, 0, neu, false); }));
    });
  } else rs.forEach(([x0, x1, z0, z1], ri) => {
    [[x0, z0, x1, z0], [x0, z1, x1, z1], [x0, z0, x0, z1], [x1, z0, x1, z1]].forEach(([ax, az, bx, bz]) => {
      const n = Math.max(1, Math.round(Math.hypot(bx - ax, bz - az) / .25)); let run = null;
      const flush = () => { if (!run) return; const [sx, sz, ex, ez] = run; const len = Math.hypot(ex - sx, ez - sz); const hz = Math.abs(ez - sz) < .01; box(hz ? len + .14 : .14, .2, hz ? .14 : len + .14, style === 'warm' ? curbM : pathCurbM, (sx + ex) / 2, .1, (sz + ez) / 2, neu, false); run = null; };
      for (let i = 0; i < n; i++) { const t0 = i / n, t1 = (i + 1) / n, mx = ax + (bx - ax) * (t0 + t1) / 2, mz = az + (bz - az) * (t0 + t1) / 2; if (inRects(all, mx, mz, ri)) { flush(); continue; } const p0 = [ax + (bx - ax) * t0, az + (bz - az) * t0], p1 = [ax + (bx - ax) * t1, az + (bz - az) * t1]; run = run ? [run[0], run[1], p1[0], p1[1]] : [p0[0], p0[1], p1[0], p1[1]]; }
      flush();
    });
    [[x0, z0], [x1, z1]].forEach(([x, z]) => { if (inRects(all, x, z, -1)) return; cyl(.07, .07, .5, poleM, x, .25, z, neu, 6); sph(.09, bulbM, x, .55, z, neu, 8, false); glow('#FFD98A', .9, x, .58, z, neu, .4, 1, 1.8); });
  });
  rs.forEach(([x0, x1, z0, z1], ri) => { const m = texM(crackTex, x1 - x0, z1 - z0, 2.6, {r: 1}); m.polygonOffset = true; m.polygonOffsetFactor = -2; m.polygonOffsetUnits = -2; const b2 = box(x1 - x0, .06 + ri * .012, z1 - z0, m, (x0 + x1) / 2, .07 + ri * .006, (z0 + z1) / 2, old, false); b2.receiveShadow = false; });
  neu.visible = false; CONN.push({u, neu, old});
}
const WALK = [-50, 50, 10.4, 13.2];
buildPath(0, [[2.6, 4.1, 6.2, 10.5]], [[4.1, 14.4, 7.1, 9.7], WALK], 'carpet');
buildPath(1, [[4.1, 14.4, 7.1, 9.7], [12.6, 14.4, 5.4, 10.5]], [[2.6, 4.1, 6.2, 10.5], WALK], 'carpet');
buildPath(5, [[26.4, 31.0, -18.25, -16.75], [28, 29.5, -26.2, -16.75], [26.3, 29.5, -26.2, -24.7]], [[30.95, 33.5, -70, 13]], 'warm');
// ---- the openings: steps for people, ramps for carts and cars
{ const stoneM = curbM, rampM = mat('#CFC6B6', {r: .85}), tileM = (w, d) => texM(tileTex, w, d, 4), asphM = (w, d) => texM(asphaltTex, w, d, 6);
  const step = (x0, x1, z0, z1, top) => box(x1 - x0, top, z1 - z0, stoneM, (x0 + x1) / 2, top / 2, (z0 + z1) / 2, scene, false);
  // out of the marketing and sales doors onto the carpet, out of the bank onto the parking bay
  step(2.6, 4.1, 7.0, 7.32, .22); step(12.6, 14.4, 7.0, 7.32, .22); step(22.0, 25.0, 7.0, 7.56, .22);
  // HR: a step down off the plot and a tiled walkway to the sidewalk
  step(27.5, 27.86, -8.2, -6.8, .23); box(3.14, .16, 1.4, tileM(3.14, 1.4), 29.43, .08, -7.5, scene, false);
  // production and logistics: the carts roll down ramps off the plots
  ramp('x', 27.36, 28.4, -18.25, -16.75, .31, .14, rampM); ramp('x', 27.36, 28.4, -26.2, -24.7, .31, .14, rampM);
  // logistics: the van rolls down a ramp off the plot from its gate; the driveway itself is below (old and new)
  ramp('x', 27.36, 28.3, -30.65, -28.5, .31, .15, rampM);
  // finance: the parking bay runs straight on to the sloping sidewalk, no curb in between
  box(13.2, .15, .32, tileM(13.2, .32), 22.6, .075, 10.42, scene, false);
  // the tower plaza: the car in and out over ramps down into the road
  [[-17.6, -13.2], [-25.0, -20.8]].forEach(([x0, x1]) => ramp('z', x0, x1, 13.0, 13.65, .165, .045, asphM(x1 - x0, .65)));
  [[-18.7, -15.6], [-22.8, -20.2]].forEach(([x0, x1]) => ramp('z', x0, x1, 9.85, 10.5, .03, .165, tileM(x1 - x0, .65)));
}
// ---- the logistics van's driveway, from the south gate to the sidewalk: a cracked old one before the upgrade, asphalt after
let OLD_VAN = null;
{ const neu = grp(), old = grp(), z0 = -30.65, z1 = -28.5, zc = (z0 + z1) / 2, w = z1 - z0;
  box(2.7, .15, w, texM(asphaltTex, 2.7, w, 6), 29.65, .075, zc, neu, false);
  box(2.7, .15, w, texM(crackTex, 2.7, w, 2.6, {r: 1}), 29.65, .075, zc, old, false); box(1.85, .02, w, texM(crackTex, 1.85, w, 2.6, {r: 1}), 26.5, .31, zc, old, false);
  // the old van, as big as the new one: parked on the driveway with its nose over the sidewalk, in everybody's way
  const ov = grp(31.0, .15, zc + .05, old); ov.scale.setScalar(1.25); OLD_VAN = ov;
  box(2.2, 1.5, 1.3, mat('#D9D1BF', {r: .9}), -.4, 1.05, 0, ov); box(1.1, 1.1, 1.3, mat('#A79E8A', {r: .9}), 1.25, .85, 0, ov); box(.06, .6, 1.1, mat('#9FB0B8', {r: .3}), 1.81, 1.05, 0, ov);
  box(.7, .4, .02, mat('#9C7A52', {r: 1}), -1.0, .75, .656, ov); box(.4, .3, .02, mat('#9C7A52', {r: 1}), .2, 1.4, -.656, ov);   // rust patches
  [[-1.1, .66], [-1.1, -.66], [1.2, .66], [1.2, -.66]].forEach(([x, z]) => { const wh = cyl(.3, .3, .2, dark, x, .3, z, ov, 14); wh.rotation.x = Math.PI / 2; });
  neu.visible = false; CONN.push({u: 5, neu, old}); }
const cableM = mat('#262A3A', {r: .4, m: .3}), woodM = mat('#8B6A4A', {r: 1});
function qcurve(a, b, sag) { const m = a.clone().lerp(b, .5); m.y -= sag; return new THREE.QuadraticBezierCurve3(a, m, b); }
function at(group, lx, ly, lz) { const o = new THREE.Object3D(); group.add(o); o.position.set(lx, ly, lz); group.updateMatrixWorld(true); return o.getWorldPosition(new THREE.Vector3()); }
const WIRES = [];
const POLES = new Set();
function buildWire(u, A0, B0, OA, OB, color, icon3, period, nIcons) {
  const neu = grp(), old = grp();
  [A0, B0].forEach(p => { const key = p.toArray().map(v => v.toFixed(2)).join(); if (POLES.has(key)) return; POLES.add(key);   // a building's antenna is built once, with the first wire that reaches it
    cyl(.07, .09, 1.6, mat('#F4F6FA', {r: .3, m: .2}), p.x, p.y + .8, p.z, neu, 10); box(.35, .2, .35, dark, p.x, p.y + 1.65, p.z, neu); sph(.1, mat('#5BE7FF', {basic: true}), p.x, p.y + 1.8, p.z, neu, 10, false); glow('#5BE7FF', 1.1, p.x, p.y + 1.8, p.z, neu, .6, 1, 1.6); });
  const A = A0.clone(); A.y += 1.7; const B = B0.clone(); B.y += 1.7; const curve = qcurve(A, B, .8);
  mesh(new THREE.TubeGeometry(curve, 40, .08, 8, false), cableM, 0, 0, 0, neu, true);
  const pulses = []; for (let i = 0; i < 5; i++) { const s = sph(.14, mat(color, {basic: true}), 0, 0, 0, neu, 8, false); pulses.push([s, glow(color, .7, 0, 0, 0, neu, .7, 1, 1.5)]); }
  const icons = []; for (let i = 0; i < nIcons; i++) { const ic = icon3(); neu.add(ic); icons.push(ic); }
  [[OA, .2], [OB, -.18]].forEach(([q, lean]) => { const p = cyl(.06, .08, 2, woodM, q.x, q.y + 1, q.z, old, 6); p.rotation.z = lean; const cb = box(.7, .08, .08, woodM, q.x + lean * .9, q.y + 1.7, q.z, old); cb.rotation.z = lean; });
  const oa = OA.clone().add(new THREE.Vector3(.4, 1.8, 0)), ob = OB.clone().add(new THREE.Vector3(-.35, 1.8, 0));
  mesh(new THREE.TubeGeometry(qcurve(oa, ob, 1.6), 30, .035, 5, false), mat('#4A3B2E'), 0, 0, 0, old, true);
  neu.visible = false; CONN.push({u, neu, old}); WIRES.push({u, curve, pulses, icons, period});
}
const coin3 = () => { const g = new THREE.Group(); const c = cyl(.32, .32, .08, mat('#FFC94A', {r: .3, m: .7, e: '#7A5A10', ei: .4}), 0, 0, 0, g, 20, false); c.rotation.x = Math.PI / 2; return g; };
const doc3 = () => { const g = new THREE.Group(); box(.42, .55, .04, mat('#FFFFFF', {r: .6}), 0, 0, 0, g); for (let i = 0; i < 3; i++) box(.28, .04, .02, mat('#8FA2FF'), 0, .12 - i * .12, .03, g); return g; };
const task3 = () => { const g = new THREE.Group(); box(.5, .4, .05, mat('#FFFFFF', {r: .6}), 0, 0, 0, g); const a = box(.12, .04, .02, mat('#2FB39A'), -.06, -.02, .035, g); a.rotation.z = -.8; const b = box(.24, .04, .02, mat('#2FB39A'), .06, .02, .035, g); b.rotation.z = .8; return g; };
scene.updateMatrixWorld(true);
// leads from marketing to sales, orders from production to logistics: now every neighbour pair is wired
const lead3 = () => { const g = new THREE.Group(); box(.5, .36, .04, mat('#FFFFFF', {r: .6}), 0, 0, 0, g, false); sph(.07, mat('#FF6B4A'), -.12, .05, .03, g, 8, false); box(.13, .08, .02, mat('#FF6B4A'), -.12, -.08, .03, g, false); box(.18, .04, .02, mat('#C9CED8'), .1, .06, .03, g, false); box(.14, .04, .02, mat('#C9CED8'), .08, -.04, .03, g, false); return g; };
const box3 = () => { const g = new THREE.Group(); box(.42, .36, .42, mat('#D9A35B', {r: .8}), 0, 0, 0, g, false); box(.43, .06, .12, mat('#F2E6CF'), 0, .16, 0, g, false); return g; };
box(.5, .14, .3, dark, 2.42, 4.62, -1.0, BUILD[0].neu);
// one antenna on each upgraded building (local points on the roof); the old buildings keep their tangle of wooden poles
const ANT = [[2.55, 4.69, -1.0], [-.5, 4.2, -.6], [-1.7, 4.76, -1.4], [1.4, 4.8, -1.6], [0, 4.17, -2.15], [-2.2, 3.6, -1.6]].map((p, i) => at(BUILD[i].neu, ...p));
buildWire(1, ANT[0], ANT[1], at(BUILD[0].old, 1.2, 3.6, -.8), at(BUILD[1].old, -1.6, 3.0, -1.2), '#FF8A70', lead3, 2.2, 3);
buildWire(2, ANT[1], ANT[2], at(BUILD[1].old, 1.2, 3.0, -1), at(BUILD[2].old, -1, 3.0, -.4), '#FFC94A', coin3, 2.4, 3);
buildWire(3, ANT[2], ANT[3], at(BUILD[2].old, -1, 3.0, -.4), at(BUILD[3].old, 1.5, 1.5, -1.6), '#B69BFF', doc3, 2.8, 2);
buildWire(4, ANT[3], ANT[4], at(BUILD[3].old, 1.5, 1.5, -1.6), at(BUILD[4].old, 1.2, 3.2, -1), '#5BE7FF', task3, 2.4, 2);
buildWire(5, ANT[4], ANT[5], at(BUILD[4].old, 2.2, 3.2, 1.0), at(BUILD[5].old, -1.8, 2.8, -1.4), '#2FB39A', box3, 2.6, 3);
BUILD.forEach(b => { b.neu.visible = false; b.neu.scale.set(1, .01, 1); });

// ================================================================ characters: clothes, faces, smooth motion
const SKIN = ['#F6CBA5', '#E8B48A', '#C98E62', '#8D5A3B'];
const torsoGeo = G('torso', () => new THREE.LatheGeometry([[0, 0], [.24, .01], [.28, .1], [.29, .3], [.31, .48], [.3, .56], [.22, .64], [.12, .68], [0, .69]].map(([r, y]) => new THREE.Vector2(r, y)), 22));
const jacketGeo = G('jacket', () => new THREE.LatheGeometry([[.26, 0], [.3, .1], [.31, .3], [.33, .48], [.32, .56], [.24, .64], [.14, .68]].map(([r, y]) => new THREE.Vector2(r, y)), 22, .42, Math.PI * 2 - .84));
const skirtGeo = G('skirt', () => new THREE.LatheGeometry([[.25, .12], [.3, 0], [.4, -.42]].map(([r, y]) => new THREE.Vector2(r, y)), 22));
const lidGeo = G('lid', () => new THREE.SphereGeometry(.07, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2));
const capGeo = G('hcap', () => new THREE.SphereGeometry(.335, 22, 12, 0, Math.PI * 2, 0, Math.PI * .56));
const smileGeo = G('smile', () => new THREE.TorusGeometry(.055, .014, 6, 14, Math.PI));
const eyeW = mat('#FFFFFF', {r: .25}), pupilM = mat('#141414', {r: .2}), shineM = mat('#FFFFFF', {basic: true}), lipM = mat('#B8463A', {r: .5}), blushM = mat('#FF9C8A', {r: .9, t: true, o: .55});
function face(head, skinM, o) {
  const eyes = [];
  [-1, 1].forEach(s => {
    const e = grp(s * .115, .03, .265, head);
    const scl = sph(.068, eyeW, 0, 0, 0, e, 14, false); scl.scale.set(1, 1.18, .55);
    const ir = sph(.047, mat(o.iris || '#5B3A29', {r: .3}), 0, -.005, .03, e, 12, false); ir.scale.set(1, 1.12, .45);
    sph(.025, pupilM, 0, -.005, .048, e, 10, false).scale.set(1, 1, .4);
    sph(.013, shineM, .018, .022, .056, e, 6, false);
    const lid = mesh(lidGeo, skinM, 0, 0, .005, e, false); lid.scale.set(1.04, .25, .62);
    const brow = box(.11, .024, .03, mat(o.hair || '#3B2A20', {r: .8}), s * .005, .12, .02, e, false); brow.rotation.z = -s * .14;
    eyes.push({e, lid});
  });
  sph(.036, mat(o.nose || '#E7A985', {r: .6}), 0, -.045, .31, head, 10, false);
  const sm = mesh(smileGeo, lipM, 0, -.135, .275, head, false); sm.rotation.z = Math.PI; sm.scale.set(1, .8, 1);
  [-1, 1].forEach(s => { const c = sph(.055, blushM, s * .19, -.075, .24, head, 10, false); c.scale.set(1, .6, .4); });
  [-1, 1].forEach(s => { const ear = sph(.07, skinM, s * .315, -.02, 0, head, 10); ear.scale.set(.5, 1, .8); });
  return eyes;
}
function limb(parent, x, y, r1, r2, len, m, jointM) { const j = grp(x, y, 0, parent); cyl(r1, r2, len, m, 0, -len / 2, 0, j, 12); const knee = grp(0, -len, 0, j); sph(r2 * (jointM ? 1.2 : 1.02), jointM || m, 0, 0, 0, knee, 12); return [j, knee]; }
function human(o) {
  const g = new THREE.Group(); scene.add(g);
  const skin = mat(o.skin || SKIN[0], {r: .55}), top = mat(o.top, {r: .72}), sleeve = mat(o.jacket || o.top, {r: .7}), pants = mat(o.pants || '#39425A', {r: .85}), shoe = mat(o.shoe || '#2A2D36', {r: .45}), sole = mat('#F2EFE8', {r: .6});
  const body = grp(0, 0, 0, g), pelvis = grp(0, .98, 0, body);
  const legs = [-1, 1].map(s => { const [hip, knee] = limb(pelvis, s * .13, 0, .115, .095, .45, pants); cyl(.095, .08, .42, pants, 0, -.21, 0, knee, 12); const foot = grp(0, -.44, 0, knee); box(.18, .13, .32, shoe, 0, -.02, .06, foot); box(.19, .04, .33, sole, 0, -.08, .06, foot); return {hip, knee, foot}; });
  const chest = grp(0, .92, 0, body);
  const torso = mesh(torsoGeo, top, 0, 0, 0, chest); torso.scale.set(1, 1, .72);
  if (o.jacket) { const j = mesh(jacketGeo, sleeve, 0, 0, 0, chest); j.scale.set(1.02, 1, .76); box(.02, .5, .02, mat('#C9CED8', {m: .6, r: .3}), 0, .32, .23, chest); }
  if (o.skirt) mesh(skirtGeo, mat(o.skirt, {r: .8}), 0, .06, 0, chest).scale.set(1, 1, .8);
  const belt = mesh(G('belt', () => new THREE.TorusGeometry(.27, .03, 6, 22)), mat('#2E2117', {r: .5}), 0, .06, 0, chest); belt.rotation.x = Math.PI / 2; belt.scale.set(1, .72, 1);
  const collar = mesh(G('collar', () => new THREE.TorusGeometry(.13, .035, 6, 18)), sleeve, 0, .66, 0, chest); collar.rotation.x = Math.PI / 2;
  if (o.stripes) { box(.6, .05, .44, mat('#FF6B4A'), 0, .45, 0, chest); box(.6, .04, .44, mat('#E8ECF2', {r: .3}), 0, .22, 0, chest); }
  if (o.pocket) box(.12, .1, .02, mat(o.pocket), .12, .45, .215, chest);
  const arms = [-1, 1].map(s => { const [sh, el] = limb(chest, s * .34, .58, .078, .066, .33, sleeve); const short = o.short; cyl(.064, .055, .3, short ? skin : sleeve, 0, -.15, 0, el, 12); if (!short) { const cuff = cyl(.068, .068, .05, mat('#FFFFFF', {r: .6}), 0, -.28, 0, el, 12); } const hand = grp(0, -.33, 0, el); sph(.078, skin, 0, -.02, 0, hand, 12); sph(.035, skin, .05 * s, .01, .04, hand, 8); return {sh, el, hand}; });
  cyl(.07, .08, .12, skin, 0, 1.62, 0, body, 10);
  const head = grp(0, 1.9, 0, body);
  const skull = sph(.32, skin, 0, 0, 0, head, 24); skull.scale.set(1, 1.03, .98);
  const eyes = face(head, skin, o);
  const hairM = mat(o.hair || '#3B2A20', {r: .75});
  let tail = null;
  if (o.helmet) {
    mesh(G('helmet', () => new THREE.SphereGeometry(.36, 26, 13, 0, Math.PI * 2, 0, Math.PI / 2)), mat(o.helmet, {r: .25, m: .05}), 0, .07, -.01, head);
    const br = cyl(.44, .44, .045, mat(o.helmet, {r: .3}), 0, .07, .05, head, 26); br.scale.set(1, 1, 1.06);
    const st = mesh(G('stripe', () => new THREE.TorusGeometry(.358, .032, 6, 26, Math.PI)), mat('#4D6BFF', {r: .4}), 0, .07, -.01, head); st.rotation.y = Math.PI / 2;
    box(.46, .1, .07, mat('#1C2230', {r: .15, m: .5}), 0, .2, .31, head); box(.4, .05, .02, mat('#7CF3FF', {basic: true, t: true, o: .6}), 0, .21, .35, head);
    box(.14, .09, .02, mat('#FF6B4A'), -.22, .25, .27, head).rotation.y = -.5;
  } else if (o.style === 'cap') { mesh(capGeo, hairM, 0, .02, -.01, head).rotation.x = -.15; box(.36, .04, .3, hairM, 0, .08, .32, head); }
  else { const c = mesh(capGeo, hairM, 0, .03, -.04, head); c.rotation.x = -.22; for (let i = 0; i < 4; i++) sph(.09, hairM, -.16 + i * .1, .2 - Math.abs(i - 1.5) * .03, .22, head, 10); }
  if (o.style === 'long') { const b = sph(.3, hairM, 0, -.16, -.12, head, 16); b.scale.set(1.05, 1.2, .75); }
  if (o.style === 'bun') sph(.13, hairM, 0, .34, -.18, head, 12);
  if (o.style === 'curly') for (let i = 0; i < 10; i++) sph(.12, hairM, Math.cos(i * .7) * .25, .16 + (i % 3) * .06, -.08 + Math.sin(i * .7) * .2, head, 8);
  if (o.pony || o.style === 'pony') { tail = grp(0, .02, -.3, head); const a = sph(.12, hairM, 0, -.1, -.05, tail, 12); a.scale.set(.9, 1.4, .9); const b = sph(.09, hairM, 0, -.32, -.08, tail, 10); b.scale.set(.8, 1.5, .8); sph(.05, mat('#FF6B4A'), 0, .02, 0, tail, 8); }
  let shades = null;
  if (o.sunglasses) { shades = grp(0, 0, 0, head); const sg = mat('#0E0F12', {r: .1, m: .6}); [-1, 1].forEach(s => box(.17, .09, .03, sg, s * .115, .035, .325, shades, false)); box(.08, .02, .02, sg, 0, .05, .33, shades, false); }
  if (o.tie) { box(.075, .3, .02, mat(o.tie, {r: .5}), 0, .43, .222, chest, false); box(.09, .06, .03, mat(o.tie, {r: .5}), 0, .6, .222, chest, false); }
  if (o.glasses) { [-1, 1].forEach(s => { const r = mesh(G('rim', () => new THREE.TorusGeometry(.075, .012, 6, 16)), mat('#1C1F26'), s * .115, .03, .3, head, false); }); box(.08, .014, .01, mat('#1C1F26'), 0, .05, .31, head, false); }
  if (o.backpack) { box(.42, .5, .22, mat(o.backpack, {r: .7}), 0, .4, -.3, chest); box(.32, .2, .05, mat(o.backpack, {r: .7}), 0, .3, -.42, chest); }
  if (o.bag) { const h = arms[1].hand; box(.32, .34, .12, mat(o.bag, {r: .7}), 0, -.24, .06, h); box(.2, .14, .01, mat('#FFFFFF', {basic: true}), 0, -.2, .125, h); }
  if (o.gift) { const h = arms[1].hand; box(.34, .3, .3, mat('#FF6B4A'), 0, -.22, .12, h); box(.36, .06, .32, mat('#FFC94A'), 0, -.13, .12, h); box(.06, .31, .32, mat('#FFC94A'), 0, -.22, .12, h); }
  if (o.tablet) { const tb = grp(.02, -.08, .2, arms[0].hand); tb.rotation.x = -.6; box(.34, .44, .05, mat('#16171C', {r: .3}), 0, 0, 0, tb); plane(.28, .36, mat('#6F8BFF', {basic: true}), 0, 0, .03, tb); const holo = grp(0, .45, .1, tb); plane(.7, .45, new THREE.MeshBasicMaterial({color: '#5BE7FF', transparent: true, opacity: .22, side: THREE.DoubleSide, depthWrite: false, toneMapped: false}), 0, 0, 0, holo); const bars = [0, 1, 2, 3].map(i => box(.08, .1, .01, mat('#E4FBFF', {basic: true}), -.2 + i * .13, -.1, .01, holo, false)); o._holo = bars; o._tb = tb; }
  g.scale.setScalar(o.scale || 1.42);
  return {g, body, pelvis, chest, legs, arms, head, eyes, tail, shades, tb: o._tb, holo: o._holo, phase: rnd() * 6, blink: rnd() * 3, look: 0, sp: 0};
}
function animate(h, dt, speed, t, extra = {}) {
  h.sp += (speed - h.sp) * Math.min(1, dt * 8);
  const s = h.sp;
  if (s > .05) h.phase += dt * s * 2.3;
  const p = h.phase, amp = Math.min(1, s / 2.2);
  const sw = Math.sin(p);
  h.legs.forEach((L, i) => { const ph = p + (i ? Math.PI : 0); L.hip.rotation.x = Math.sin(ph) * .6 * amp; L.knee.rotation.x = Math.max(0, Math.sin(ph - .9)) * 1.0 * amp; L.foot.rotation.x = -L.knee.rotation.x * .35 + Math.max(0, -Math.sin(ph)) * .2 * amp; });
  if (!extra.arms) h.arms.forEach((A, i) => { const ph = p + (i ? 0 : Math.PI); A.sh.rotation.x = Math.sin(ph) * .5 * amp; A.sh.rotation.z = (i ? -1 : 1) * .06; A.el.rotation.x = -.25 - Math.max(0, Math.sin(ph)) * .35 * amp; });
  h.pelvis.rotation.y = sw * .1 * amp; h.chest.rotation.y = -sw * .08 * amp;
  h.body.position.y = Math.abs(Math.cos(p)) * .05 * amp + (1 - amp) * Math.sin(t * 2.2) * .008;
  h.chest.scale.y = 1 + (1 - amp) * Math.sin(t * 2.2) * .012;
  h.head.rotation.x = Math.sin(p * 2) * .03 * amp;
  h.head.rotation.y += ((extra.look || 0) - h.head.rotation.y) * Math.min(1, dt * 4);
  if (h.tail) { h.tail.rotation.x = -.2 - sw * .25 * amp - s * .05; h.tail.rotation.z = Math.sin(p) * .15 * amp; }
  h.blink -= dt; const bl = h.blink < .12 ? .25 + (1 - Math.abs(h.blink - .06) / .06) * .9 : .25; if (h.blink < 0) h.blink = 2.5 + rnd() * 3;
  h.eyes.forEach(E => E.lid.scale.y = Math.min(1.15, bl));
  if (h.holo) h.holo.forEach((b, i) => { const v = .4 + .6 * Math.abs(Math.sin(t * 2 + i)); b.scale.y = v * 2; b.position.y = -.15 + v * .1; });
}
function turn(h, dx, dz, dt) { if (Math.abs(dx) + Math.abs(dz) < 1e-4) return; const tg = Math.atan2(dx, dz); let d = tg - h.g.rotation.y; d = Math.atan2(Math.sin(d), Math.cos(d)); h.g.rotation.y += d * Math.min(1, dt * 9); }

function android(u) {
  const g = new THREE.Group(); scene.add(g);
  const W = mat('#F4F6FA', {r: .18, m: .12}), K = mat('#121317', {r: .16, m: .45}), C = mat('#5BE7FF', {basic: true});
  const body = grp(0, 0, 0, g), pelvis = grp(0, .8, 0, body);
  const legs = [-1, 1].map(s => { const [hip, knee] = limb(pelvis, s * .13, 0, .1, .085, .36, W, K); cyl(.085, .07, .36, W, 0, -.18, 0, knee, 12); const foot = grp(0, -.38, 0, knee); box(.2, .11, .3, K, 0, -.03, .05, foot); return {hip, knee, foot}; });
  box(.36, .14, .26, K, 0, .86, 0, body);
  const chest = grp(0, .9, 0, body);
  const t = mesh(G('atorso', () => new THREE.LatheGeometry([[0, 0], [.22, .02], [.27, .14], [.29, .32], [.26, .46], [.16, .52], [0, .53]].map(([r, y]) => new THREE.Vector2(r, y)), 24)), W, 0, 0, 0, chest); t.scale.set(1, 1, .8);
  box(.26, .2, .05, K, 0, .3, .21, chest); const core = sph(.055, C, 0, .3, .24, chest, 10, false); const ring = mesh(G('aring', () => new THREE.TorusGeometry(.09, .015, 6, 20)), C, 0, .3, .24, chest, false);
  glow('#5BE7FF', .5, 0, .3, .3, chest, .6, 1, 1.4);
  const arms = [-1, 1].map(s => { const [sh, el] = limb(chest, s * .33, .42, .065, .058, .28, W, K); cyl(.058, .052, .25, W, 0, -.125, 0, el, 12); const hand = grp(0, -.28, 0, el); sph(.07, K, 0, -.02, 0, hand, 10); return {sh, el, hand}; });
  cyl(.06, .06, .12, K, 0, 1.47, 0, body, 8);
  const head = grp(0, 1.78, 0, body);
  const hd = sph(.36, W, 0, 0, 0, head, 26); hd.scale.set(1.12, .92, 1);
  const vis = mesh(G('visor', () => new THREE.SphereGeometry(.372, 36, 18, Math.PI * .08, Math.PI * .84, Math.PI * .28, Math.PI * .42)), K, 0, 0, 0, head); vis.scale.set(1.12, .93, 1);
  const eyes = grp(0, .02, .392, head); [-1, 1].forEach(s => box(.075, .12, .02, C, s * .11, 0, 0, eyes, false));
  const happy = grp(0, .02, .398, head); [-1, 1].forEach(s => mesh(G('arc', () => new THREE.TorusGeometry(.058, .02, 6, 12, Math.PI)), C, s * .11, -.02, 0, happy, false)); happy.visible = false;
  [-1, 1].forEach(s => { const e = cyl(.09, .09, .06, K, s * .4, 0, 0, head, 14); e.rotation.z = Math.PI / 2; sph(.03, C, s * .44, 0, 0, head, 8, false); });
  cyl(.015, .015, .25, K, 0, .42, 0, head, 6); sph(.05, mat('#FF6B4A', {basic: true}), 0, .56, 0, head, 8, false);
  const wand = grp(0, -.06, .02, arms[1].hand);
  const wr = cyl(.02, .02, .7, mat('#2A2B31', {r: .3}), 0, -.3, .1, wand, 6); wr.rotation.x = .3;
  const star = mesh(G('star', () => new THREE.OctahedronGeometry(.11)), mat('#FFC94A', {basic: true}), 0, -.64, .2, wand, false);
  const sg = glow('#FFC94A', .8, 0, -.64, .2, wand, .85, 1, 1.4);
  const tool = grp(0, -.06, .1, arms[0].hand); tool.visible = false;
  g.scale.setScalar(1.25);
  return {g, body, pelvis, chest, legs, arms, head, eyes: [], eyeG: eyes, happy, wand, star, sg, tool, core, ring, tail: null, phase: rnd() * 6, blink: rnd() * 3, sp: 0};
}
function megaphone(p) { const m = mesh(G('mega', () => new THREE.ConeGeometry(.2, .45, 18, 1, true)), mat('#FFFFFF', {r: .4, ds: true}), 0, 0, .22, p); m.rotation.x = -Math.PI / 2; const r = cyl(.205, .205, .06, mat('#FF6B4A'), 0, 0, .44, p, 18); r.rotation.x = Math.PI / 2; }
const TOOLS = [megaphone, p => box(.3, .22, .2, mat('#4D6BFF'), 0, -.1, .12, p), p => { box(.28, .36, .06, mat('#121317'), 0, 0, .12, p); plane(.22, .1, mat('#5BE7FF', {basic: true}), 0, .1, .155, p); }, p => { box(.3, .4, .04, mat('#FFFFFF'), 0, 0, .12, p); box(.14, .06, .05, mat('#8FA2FF'), 0, .2, .12, p); }, p => { p.userData.gear = mesh(G('gear', () => new THREE.TorusGeometry(.14, .05, 6, 8)), mat('#7A7E8C', {m: .6, r: .3}), 0, 0, .14, p); }, p => box(.34, .3, .34, mat('#E3A93F'), 0, -.1, .14, p)];
// the bubble is as wide as its text, so a phrase never sticks out of it
function bubble(text, color, h = 1.25) {
  const c = document.createElement('canvas'), m = c.getContext('2d'); m.font = `800 64px ${FONT}`;
  const tw = Math.ceil(m.measureText(text).width); c.width = tw + 96; c.height = 160; const g = c.getContext('2d');
  g.fillStyle = color; g.beginPath(); if (g.roundRect) g.roundRect(4, 10, c.width - 8, 110, 55); else g.rect(4, 10, c.width - 8, 110); g.fill();
  const cx = c.width / 2; g.beginPath(); g.moveTo(cx - 20, 118); g.lineTo(cx, 152); g.lineTo(cx + 20, 118); g.fill();
  g.font = `800 64px ${FONT}`; g.fillStyle = '#FFFFFF'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, cx, 68);
  const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; t.minFilter = THREE.LinearFilter; t.generateMipmaps = false;
  const s = new THREE.Sprite(new THREE.SpriteMaterial({map: t, transparent: true, depthTest: false, toneMapped: false}));
  s.scale.set(h * c.width / 160, h, 1); s.renderOrder = 10; s.visible = false; scene.add(s); SPEECH.push(s); return s;
}
const SPEECH = [];
// the cashier inside the old kiosk, counting coins
const kiosk = human({top: '#7F93A8', pants: '#5A5E6A', style: 'short', hair: '#8E8E8E', glasses: true, skin: SKIN[1], scale: 1.05});
scene.remove(kiosk.g); BUILD[2].old.add(kiosk.g); kiosk.g.position.set(0, -.28, .78); kiosk.g.scale.setScalar(1.1);
kiosk.legs.forEach(L => { L.hip.rotation.x = -1.45; L.knee.rotation.x = 1.4; });
cyl(.22, .22, .5, mat('#5A4A3A'), 0, .5, .72, BUILD[2].old, 10);
const kCoin = cyl(.08, .08, .04, mat('#FFC94A', {r: .3, m: .7}), 0, 0, 0, BUILD[2].old, 12, false);

// ================================================================ the story
function groundY(x, z) {
  if (PLOT.some(([px, pz]) => x > px - .05 && x < px + 7.05 && z > pz - .05 && z < pz + 7.05)) return .3;
  if (x < -12 && z < 10.5) return .02;
  if (x > 16 && x < 29.2 && z > 10.5 && z < 13) return dropH('z', 16.0, 29.2, 10.5, 13.0, 2.0, x, z);   // the finance forecourt slopes to the road
  if (x > 31 && x < 33.5 && z > -31.4 && z < -27.75) return dropH('x', 31, 33.5, -31.4, -27.75, .9, x, z);   // so does the van crossing
  if ((z > 10.5 && z < 13 && x < 33.5) || (x > 31 && x < 33.5 && z < 13) || (z > 19 && z < 21.5) || (x > 39.5 && x < 42)) return .16;
  return .11;
}
const ENG_PATH = [new THREE.Vector3(-25.4, 0, 3.0), new THREE.Vector3(-19.8, 0, 11.75), new THREE.Vector3(32.25, 0, 11.75), new THREE.Vector3(32.25, 0, -60)];
const segLen = ENG_PATH.slice(1).map((p2, i) => p2.distanceTo(ENG_PATH[i])), CORNER = segLen[0] + segLen[1];
function pathAt(s) { if (s <= 0) return ENG_PATH[0].clone().addScaledVector(ENG_PATH[1].clone().sub(ENG_PATH[0]).normalize(), s); let acc = 0; for (let i = 0; i < segLen.length; i++) { if (s <= acc + segLen[i]) return ENG_PATH[i].clone().lerp(ENG_PATH[i + 1], (s - acc) / segLen[i]); acc += segLen[i]; } return ENG_PATH[ENG_PATH.length - 1].clone(); }
const sOfX = x => segLen[0] + (x - ENG_PATH[1].x), sOfZ = z => CORNER + (ENG_PATH[2].z - z);
const STOP_S = [sOfX(1.5), sOfX(11.5), sOfX(21.5), sOfZ(-5.5), sOfZ(-15.5), sOfZ(-27.8)];
const WALKS = [[ARR[0] - 9.5, ARR[0], -1.2, STOP_S[0]]];
for (let u = 1; u < 6; u++) WALKS.push([ARR[u - 1] + 2.2, ARR[u], STOP_S[u - 1], STOP_S[u]]);
WALKS.push([ARR[5] + 2.2, ARR[5] + 11, STOP_S[5], STOP_S[5] + 34]);
const smooth = k => k * k * (3 - 2 * k);
function engS(t) { let s = WALKS[0][2]; for (const [t0, t1, s0, s1] of WALKS) { if (t >= t1) s = s1; else if (t >= t0) { const k = (t - t0) / (t1 - t0); return s0 + (s1 - s0) * (k * .55 + smooth(k) * .45); } } return s; }
const ZAP_PT = new THREE.Vector3(30.4, .16, -27.4);   // where the logistics android stands to zap the old van
const SPOT = [[3.35, 6.55], [15.3, 7.0], [21.0, 6.75], [28.6, -6.2], [28.7, -15.2], [28.9, -31.7]].map(([x, z]) => new THREE.Vector3(x, .3, z));
const engineer = human({top: '#3A4870', jacket: '#34405E', pants: '#5A6375', helmet: '#FFFFFF', pony: true, hair: '#4A3122', tablet: true, stripes: true, skin: SKIN[0], iris: '#3E6E9A', scale: 1.42});
const andr = PROC.map((_, u) => { const a = android(u); TOOLS[u](a.tool); return a; });
// every android reports what got better (illustrative numbers, same example business as the cards)
const BUBS = TX.bubs
  .map((list, u) => list.map(txt => bubble(txt, ['#FF6B4A', '#4D6BFF', '#E3A93F', '#7F93F5', '#5B5F6E', '#2FB39A'][u])));
scene.remove(BUBS[2][0]); BUBS[2][0] = richBubble(TX.profitTwo, '#E3A93F', 1.25, 'happy');
const POOF = (() => { const g = grp(); const parts = []; for (let i = 0; i < 22; i++) { const s = glow(i % 3 ? '#FFC94A' : '#FFFFFF', .6, 0, 0, 0, g, 0, 0, 1); s.userData.v = new THREE.Vector3(rnd() - .5, rnd() * .9 + .2, rnd() - .5).normalize().multiplyScalar(1.8 + rnd() * 2); parts.push(s); } const ring = mesh(new THREE.TorusGeometry(1, .07, 8, 40), mat('#FFC94A', {basic: true, t: true, o: .8}), 0, 0, 0, g, false); ring.rotation.x = Math.PI / 2; g.visible = false; return {g, parts, ring}; })();   // the old van vanishing
const BURST = PROC.map(() => { const g = grp(); const parts = []; for (let i = 0; i < 30; i++) { const s = glow(i % 3 ? '#FFC94A' : '#FFFFFF', .7, 0, 0, 0, g, 0, 0, 1); s.userData.v = new THREE.Vector3(rnd() - .5, rnd() * .9 + .2, rnd() - .5).normalize().multiplyScalar(3 + rnd() * 3); parts.push(s); } const ring = mesh(new THREE.TorusGeometry(1, .08, 8, 48), mat('#FFC94A', {basic: true, t: true, o: .8}), 0, 0, 0, g, false); ring.rotation.x = Math.PI / 2; g.visible = false; return {g, parts, ring}; });
const LOOKS = [
  {style: 'short', top: '#FF8A70', jacket: null, hair: '#3B2A20', pants: '#3A4256'}, {style: 'long', top: '#FFFFFF', jacket: '#6FBF8B', hair: '#8A5A2B', pants: '#2C43C4', iris: '#3A7A4A'},
  {style: 'cap', top: '#8FA2FF', hair: '#E3A93F', backpack: '#4D6BFF', skin: SKIN[2], short: true}, {style: 'bun', top: '#FFC94A', hair: '#2A1C14', skirt: '#5B5F6E', pants: '#F2C6A0'},
  {style: 'curly', top: '#FF6B4A', jacket: '#2A2D36', hair: '#1E1A18', skin: SKIN[3], iris: '#2A1A10'}, {style: 'short', top: '#E9ECF2', jacket: '#5B5F6E', hair: '#6E4A33', skin: SKIN[1], glasses: true},
  {style: 'cap', top: '#2FB39A', hair: '#2B2D36', short: true}, {style: 'long', top: '#B69BFF', hair: '#3B2A20', skin: SKIN[1], skirt: '#3A4256', pants: '#E8B48A'},
  {style: 'pony', top: '#FF9EBE', jacket: '#FFFFFF', hair: '#C77A3A', pants: '#4D6BFF'}];
// walkers keep to their own side of the outer sidewalk, at one pace per direction, so nobody bumps into anybody
const ROUTE_A = [[-110, 19.65], [40.15, 19.65], [40.15, -72]], ROUTE_B = [[41.35, -72], [41.35, 20.85], [-110, 20.85]];
const routeLen = r => { let L = 0; for (let i = 1; i < r.length; i++) L += Math.hypot(r[i][0] - r[i - 1][0], r[i][1] - r[i - 1][1]); return L; };
function routeAt(r, s) { for (let i = 1; i < r.length; i++) { const L = Math.hypot(r[i][0] - r[i - 1][0], r[i][1] - r[i - 1][1]); if (s <= L) { const k = s / L; return [r[i - 1][0] + (r[i][0] - r[i - 1][0]) * k, r[i - 1][1] + (r[i][1] - r[i - 1][1]) * k]; } s -= L; } return r[r.length - 1]; }
const crowd = [];
for (let i = 0; i < 18; i++) crowd.push({h: human(LOOKS[i % LOOKS.length]), r: i % 2 ? ROUTE_B : ROUTE_A, speed: i % 2 ? 1.95 : 1.85, off: (i >> 1) / 9 + (i % 2) * .05});
const divs = [0, 1, 2, 3].map(i => human(LOOKS[i % 2 ? 3 : 1]));
const exits = [0, 1, 2, 3].map(i => human({...LOOKS[i % 2 ? 3 : 1], gift: i % 2 === 0, bag: i % 2 ? '#4D6BFF' : null}));
const CUST = [[-15.7, -55, 11.1], [5.1, 3.35, 11.1], [5.8, 3.35, 9.0], [6.8, 3.35, 9.0], [10.2, 13.5, 9.0], [10.9, 13.5, 6.75], [11.3, 13.5, 6.05]];
const EXITR = [[0, 13.5, 6.1], [2.0, 13.5, 12.4], [23.0, -55, 12.4]];
// which loop's walker a body plays now: two sets take turns, so tracks longer than a loop never clash
function loopTime(t, base, par, lo, hi) { const tc = t - base, L0 = Math.floor(tc / P); for (const L of [L0 - 1, L0, L0 + 1]) { if (L < 0 || L % 2 !== par) continue; const ll = tc - L * P; if (ll >= lo && ll <= hi) return ll; } return null; }
function track(tr, t) { if (t <= tr[0][0]) return [tr[0][1], tr[0][2], 0, 0]; for (let i = 1; i < tr.length; i++) if (t <= tr[i][0]) { const k = (t - tr[i - 1][0]) / (tr[i][0] - tr[i - 1][0]); const dt = tr[i][0] - tr[i - 1][0]; return [tr[i - 1][1] + (tr[i][1] - tr[i - 1][1]) * k, tr[i - 1][2] + (tr[i][2] - tr[i - 1][2]) * k, (tr[i][1] - tr[i - 1][1]) / dt, (tr[i][2] - tr[i - 1][2]) / dt]; } const l = tr[tr.length - 1]; return [l[1], l[2], 0, 0]; }
const ESC_M = [[6.0, 3.35, 6.55], [6.5, 3.6, 7.8], [6.8, 3.6, 7.8], [8.6, 9.0, 7.8], [9.0, 9.0, 7.8], [10.8, 3.6, 7.8], [11.2, 3.35, 6.55]];
const ESC_S = [[9.4, 15.3, 7.0], [10.1, 14.9, 6.0], [10.8, 14.0, 5.75], [15.7, 14.0, 5.75], [16.1, 14.9, 6.0], [16.5, 15.3, 7.0]];
function car(color) { const g = grp(); const b = mat(color, {r: .3, m: .4}); box(2.4, .55, 1.15, b, 0, .5, 0, g); box(1.3, .5, 1.05, b, -.15, 1.0, 0, g); box(1.32, .38, 1.07, mat('#BFD6EA', {r: .1, m: .4}), -.15, 1.0, 0, g); [[-.8, .52], [-.8, -.52], [.8, .52], [.8, -.52]].forEach(([x, z]) => { const w = cyl(.25, .25, .16, dark, x, .25, z, g, 14); w.rotation.x = Math.PI / 2; }); const hl = [-.38, .38].map(z => { sph(.07, mat('#FFF6D8', {basic: true}), 1.2, .55, z, g, 8, false); return glow('#FFE7A8', 1.2, 1.45, .55, z, g, 0, .9, 1.8); }); [-.38, .38].forEach(z => sph(.06, mat('#FF3B30', {basic: true}), -1.2, .55, z, g, 8, false)); g.scale.setScalar(1.5); g.visible = false; return {g, hl}; }
const CARS = [0, 1].map(ri => [...Array(6)].map((_, k) => car(['#FF6B4A', '#4D6BFF', '#E9ECF2', '#2FB39A', '#FFC94A', '#8FA2FF', '#5B5F6E'][(k * 2 + ri * 3) % 7])));
const VAN = grp(); { const Wm = mat('#FFFFFF', {r: .5}); box(2.2, 1.5, 1.3, Wm, -.4, 1.05, 0, VAN); box(1.1, 1.1, 1.3, mat('#2FB39A'), 1.25, .85, 0, VAN); box(.06, .6, 1.1, mat('#DCF5EF', {basic: true}), 1.81, 1.05, 0, VAN); box(2.24, .4, 1.32, mat('#2FB39A'), -.4, 1.2, 0, VAN); [[-1.1, .66], [-1.1, -.66], [1.2, .66], [1.2, -.66]].forEach(([x, z]) => { const w = cyl(.3, .3, .2, dark, x, .3, z, VAN, 14); w.rotation.x = Math.PI / 2; }); glow('#FFE7A8', 1.3, 2, .7, .4, VAN, 0, .9, 1.8); glow('#FFE7A8', 1.3, 2, .7, -.4, VAN, 0, .9, 1.8); VAN.scale.setScalar(1.25); VAN.visible = false; }
// turn signals: amber lamps at the corners; the left ones (the van's -z side) blink before it turns left on to the road
const VAN_BLINK = (() => { const on = new THREE.MeshBasicMaterial({color: '#FF9A1A', toneMapped: false}), off = mat('#8A5A1E', {r: .5}), lamps = [];
  [[1.82, .62, -.55], [-1.52, .7, -.6], [1.82, .62, .55], [-1.52, .7, .6]].forEach(([x, y, z], i) => { const m = box(.05, .12, .16, off, x, y, z, VAN, false); if (i < 2) lamps.push(m); });
  const glows = [[1.95, .62, -.55], [-1.62, .7, -.6]].map(([x, y, z]) => { const s = new THREE.Sprite(new THREE.SpriteMaterial({map: glowTex, color: '#FFA83A', transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false})); s.scale.setScalar(.7); s.position.set(x, y, z); VAN.add(s); return s; });
  return lit => { lamps.forEach(m => m.material = lit ? on : off); glows.forEach(s => s.material.opacity = lit ? .9 : 0); }; })();
const CARTS = [0, 1].map(i => { const g = grp(); box(1, .12, .7, poleM, 0, .32, 0, g); [[-.35, .3], [-.35, -.3], [.35, .3], [.35, -.3]].forEach(([x, z]) => { const w = cyl(.12, .12, .08, dark, x, .14, z, g, 10); w.rotation.x = Math.PI / 2; }); if (i) { box(.9, .3, .55, mat('#FF6B4A'), 0, .55, 0, g); box(.9, .35, .14, mat('#FF8A70'), 0, .85, -.2, g); } else box(.6, .5, .5, mat('#E3A93F'), 0, .64, 0, g); g.visible = false; return g; });
const CART_PATH = [[24.6, -17.5], [28.75, -17.5], [28.75, -25.45], [24.6, -25.45]];   // out of production, into the open north gate of logistics
const cartY = x => x < 27.36 ? .32 : x < 28.4 ? .31 - (x - 27.36) / 1.04 * .18 : .13;   // on the plots, down the ramps, along the path

// ---------------------------------------------------------------- the owner: first an empty till, then a big stack of money
const OW1 = 0, OW2 = ARR[5] + 8.2;
const V3 = (x, z) => new THREE.Vector3(x, 0, z);
const CAR_IN = new THREE.CatmullRomCurve3([V3(35, -2), V3(35, 8), V3(34.4, 12.9), V3(31.6, 14.5), V3(28.8, 13.7), V3(26.8, 11.6), V3(25.3, 9.3), V3(23.6, 8.95)]);
const CAR_MG = new THREE.CatmullRomCurve3([V3(23.6, 8.95), V3(21.2, 8.95), V3(19.0, 10.0), V3(17.4, 13.0), V3(14.5, 14.5), V3(-13.0, 14.5), V3(-15.8, 13.0), V3(-17.3, 10.2), V3(-18.6, 6.4), V3(-19.8, 3.9), V3(-21.2, 4.4), V3(-21.2, 6.6)]);
const CAR_OUT = new THREE.CatmullRomCurve3([V3(-21.2, 6.6), V3(-21.3, 9.6), V3(-22.6, 13.2), V3(-25.5, 14.5), V3(-128, 14.5)]);
function placeCar(g, curve, u) { u = Math.min(1, Math.max(0, u)); const p = curve.getPointAt(u), tn = curve.getTangentAt(u); g.position.set(p.x, .08, p.z); g.rotation.y = Math.atan2(-tn.z, tn.x); }
const SEDAN = (() => {
  const g = grp(); const b = mat('#D8C8A6', {r: .4, m: .25}), gl = mat('#2A3442', {r: .1, m: .5}), tr = mat('#8E8A82', {r: .6});
  box(4.0, .55, 1.72, b, 0, .62, 0, g); box(2.1, .55, 1.56, gl, -.25, 1.16, 0, g); box(1.95, .08, 1.5, b, -.3, 1.46, 0, g);
  box(.9, .44, .02, mat('#C7B48E', {r: .5}), .25, .62, .87, g); box(.9, .44, .02, mat('#C7B48E', {r: .5}), .25, .62, -.87, g);
  box(.14, .26, 1.74, tr, 2.04, .5, 0, g); box(.14, .26, 1.74, tr, -2.04, .5, 0, g);
  [[-1.3, .8], [-1.3, -.8], [1.3, .8], [1.3, -.8]].forEach(([x, z]) => { const w = cyl(.36, .36, .22, dark, x, .36, z, g, 16); w.rotation.x = Math.PI / 2; const r = cyl(.18, .18, .24, mat('#B8B8B8', {m: .5, r: .4}), x, .36, z, g, 12); r.rotation.x = Math.PI / 2; });
  [-.6, .6].forEach(z => { sph(.1, mat('#FFF6D8', {basic: true}), 2.02, .7, z, g, 8, false); glow('#FFE7A8', 1.2, 2.3, .7, z, g, 0, .9, 1.8); sph(.08, mat('#FF3B30', {basic: true}), -2.02, .7, z, g, 8, false); });
  g.scale.setScalar(1.2); g.visible = false; return g;
})();
const SCAR = 1.25;   // the owner's new car, in scale with the people
const SUPER = (() => {
  // concept 10 «Клинок Спидстер» in red: faceted panels, no roof, low windscreen, two humps; the wheels fold and it takes off
  const g = grp();
  const red = new THREE.MeshStandardMaterial({color: '#D4202B', metalness: .45, roughness: .3, flatShading: true});
  const blk = new THREE.MeshStandardMaterial({color: '#17181C', roughness: .85, flatShading: true});
  const cyan = mat('#5BE7FF', {basic: true}), W = .88;
  const lean = (x, y) => (1 - .1 * Math.max(0, (y - .6) / .7)) * (x > 2.3 ? .95 : 1);
  mesh(sideGeo([[-2.7, .5], [2.4, .5], [2.8, .62], [2.76, .9], [.9, 1.2], [-2.55, 1.12], [-2.76, .92]], 1.96, .025, lean), red, 0, 0, 0, g);
  mesh(sideGeo([[-2.76, .3], [2.56, .3], [2.84, .48], [2.82, .6], [-2.8, .6]], 2.02, .02), blk, 0, 0, 0, g);
  [-1.75, 1.65].forEach(x => [-1, 1].forEach(s2 => mesh(sideGeo([[-.85, 0], [.85, 0], [.62, .62], [-.62, .62]], .08, 0), blk, x, .34, s2 * 1.02, g)));
  box(2.7, .07, 1.62, blk, -.6, 1.15, 0, g);
  [[-.1, .45], [-.1, -.45], [-1.25, .45], [-1.25, -.45]].forEach(([x, z]) => box(.18, .5, .6, mat('#1C1D22', {r: .6}), x, 1.42, z, g));
  mesh(panelGeo([[.9, 1.2, -W], [.9, 1.2, W], [.6, 1.44, W - .05], [.6, 1.44, -W + .05]]), mat('#B9D6E6', {r: .05, m: .3, t: true, o: .45, ds: true}), 0, 0, 0, g, false);
  [-1, 1].forEach(s2 => { mesh(sideGeo([[-2.6, 0], [-1.75, 0], [-2.05, .32], [-2.45, .3]], .55, .02), red, 0, 1.12, s2 * .45, g); box(4.6, .025, .02, cyan, -.1, .64, s2 * 1.02, g, false); });
  box(.04, .05, 1.9, mat('#FFFFFF', {basic: true}), 2.79, .9, 0, g, false); const hl = [-.7, 0, .7].map(z => glow('#FFFFFF', .9, 2.95, .9, z, g, .25, .9, 1.6));
  box(.04, .06, 1.9, mat('#FF2A2A', {basic: true}), -2.78, 1.04, 0, g, false); glow('#FF3B30', 1.4, -2.9, 1.04, 0, g, .1, .7, 1.5);
  const thr = [-.5, .5].map(z => { const r2 = cyl(.15, .15, .1, mat('#C9CED8', {m: .8, r: .2}), -2.8, .72, z, g, 16); r2.rotation.z = Math.PI / 2; cyl(.1, .1, .02, cyan, -2.86, .72, z, g, 14, false).rotation.z = Math.PI / 2; return glow('#5BE7FF', 1.2, -2.95, .72, z, g, 0, 0, 1); });
  const wheels = [[-1.75, 1.0], [-1.75, -1.0], [1.65, 1.0], [1.65, -1.0]].map(([x, z]) => {
    const w = grp(x, .5, z, g); const tire = cyl(.48, .48, .38, mat('#141518', {r: .9}), 0, 0, 0, w, 24); tire.rotation.x = Math.PI / 2;
    const cov = mesh(G('oct', () => new THREE.CylinderGeometry(.37, .37, .41, 8)), new THREE.MeshStandardMaterial({color: '#2A2C31', metalness: .4, roughness: .5, flatShading: true}), 0, 0, 0, w); cov.rotation.x = Math.PI / 2;
    const pad = mesh(G('pad', () => new THREE.CircleGeometry(.3, 20)), cyan, 0, .2, 0, w, false); pad.rotation.x = Math.PI / 2; pad.visible = false;
    const pg = glow('#5BE7FF', 1.6, 0, 0, 0, w, 0, 0, 1); return {w, pad, pg}; });
  glow('#FF3B4A', 5, 0, .12, 0, g, 0, .45, 1.1);
  g.userData = {wheels, thr, hl}; g.scale.setScalar(SCAR); g.visible = false; return g;
})();
const TRAIL = [...Array(14)].map((_, i) => { const s = glow(i % 2 ? '#5BE7FF' : '#FFFFFF', 1, 0, 0, 0, scene, 0, 0, 1); s.visible = false; return s; });
const FLASH = glow('#FFFFFF', 1, 0, 0, 0, scene, 0, 0, 1); FLASH.visible = false;
const FLY0 = new THREE.Vector3();
const FLY_B = 10.0, FLY_END = 13.0, FLY_PIV = new THREE.Vector3(2.85, .45, 0), FLY_BW = new THREE.Vector3(), FLY_Q = new THREE.Quaternion(), FLY_Q0 = new THREE.Quaternion(), FLY_F = new THREE.Vector3(), FLY_H = new THREE.Vector3(); let FLY_CURVE = null, FLY_KEY = '';
function flyPrep() {   // forward and up out of the parking bay, one level banked U-turn above the shops, then straight at the viewer
  const key = FLY0.x.toFixed(2) + FLY0.z.toFixed(2) + P0.x.toFixed(2) + P0.z.toFixed(2); if (key === FLY_KEY) return; FLY_KEY = key;
  FLY_H.copy(CAR_IN2.getTangentAt(1)).setY(0).normalize();
  FLY_F.copy(DIR);   // the last stretch runs straight at the viewer: the car hits the glass nose first
  const L = new THREE.Vector3(FLY0.x, .08, FLY0.z), H = FLY_H, V = (x, y, z) => new THREE.Vector3(x, y, z);
  // one continuous line from the parking bay: lifting while it rolls forward, west over the street, round the towers, a wide arc behind the fountain
  const pts = [L, L.clone().addScaledVector(H, 2.5).add(V(0, 1.3, 0)), L.clone().addScaledVector(H, 6).add(V(0, 2.8, 0)), V(8, 5.4, 11.3), V(-7, 6.2, 8.8), V(-16, 6.6, 1)];
  for (let j = 0; j <= 10; j++) { const a = Math.PI * (1 + j / 12); pts.push(V(FC.x + 2 + Math.cos(a) * 22, 6.6 + 5.6 * smooth(Math.min(1, Math.max(0, (j - 3) / 7))), -11 + Math.sin(a) * 14)); }
  const Q = P0.clone().addScaledVector(DIR, 26);
  const E = pts[pts.length - 1].clone(); pts.push(E.clone().addScaledVector(FLY_F, 3), E.clone().addScaledVector(FLY_F, 6));   // one gentle turn out of the arc, then nose first at the viewer
  FLY_CURVE = new THREE.CatmullRomCurve3(pts, false, 'centripetal'); FLY_CURVE.arcLengthDivisions = 4000;   // a fine arc-length table: even speed, no micro-stutter
  // the pose at the end of the curve, level and nose on: the approach grows the car around its front bumper from here
  const Te = FLY_CURVE.getTangentAt(.999).clone(); Te.y *= .3; Te.normalize(); const up = new THREE.Vector3(0, 1, 0).addScaledVector(Te, -Te.y).normalize();   // the nose climbs only a little
  FLY_Q0.setFromRotationMatrix(new THREE.Matrix4().makeBasis(Te, up, Te.clone().cross(up))); FLY_Q.copy(FLY_Q0);
  { const f2 = DIR.clone(), u2 = new THREE.Vector3(0, 1, 0).addScaledVector(f2, -f2.y).normalize(); FLY_Q.setFromRotationMatrix(new THREE.Matrix4().makeBasis(f2, u2, f2.clone().cross(u2))); }   // the dive: front face square to the viewer — bumper and headlights first
  FLY_BW.copy(FLY_PIV).multiplyScalar(SCAR).applyQuaternion(FLY_Q0).add(FLY_CURVE.getPointAt(1));
}
const flyU = f => { const k = Math.min(1, Math.max(0, f / FLY_B)); return k * k * (1.5 - .5 * k); };   // from rest, gathering speed, fast into the dive
const flyA = f => Math.min(1, Math.max(0, (f - FLY_B) / (FLY_END - FLY_B)));   // the last stretch: hovering nose-on, coming at the viewer
const flyS = a => SCAR / (1 - .975 * a);   // apparent size grows like a real approach: slowly, then faster and faster
function flyPos(f, out) { // f: seconds since take-off started
  if (!FLY_CURVE) return out.set(FLY0.x, .08, FLY0.z);
  return FLY_CURVE.getPointAt(flyU(f), out);
}
const qA = new THREE.Quaternion(), qB = new THREE.Quaternion(), mB = new THREE.Matrix4();
// in the last moments the black front bumper grows until it covers the whole frame
let HIT = [.5, .5];
const BUMP = [2.84].flatMap(x => [.3, .46].flatMap(y => [-1.03, 1.03].map(z => new THREE.Vector3(x, y, z))));
function bumperCover(fly) {
  const el = $('#c3-bumper'), a = flyA(fly), e = (a - .95) / .05;   // the black bumper is traced from the moment it is big, then spreads over the glass
  if (e <= 0 || !SUPER.parent) { if (!el.hidden && !crashed) el.hidden = true; return; }
  const w = stage.clientWidth, h = stage.clientHeight; SUPER.updateMatrixWorld(true); cam.updateMatrixWorld();
  let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
  BUMP.forEach(p => { const v = p.clone().applyMatrix4(SUPER.matrixWorld).project(cam); const px = (v.x + 1) / 2 * w, py = (1 - v.y) / 2 * h; x0 = Math.min(x0, px); x1 = Math.max(x1, px); y0 = Math.min(y0, py); y1 = Math.max(y1, py); });
  HIT = [(x0 + x1) / 2 / w, (y0 + y1) / 2 / h];
  const k = Math.pow(Math.min(1, Math.max(0, e)), 1.5), L = x0 + (-40 - x0) * k, R = x1 + (w + 40 - x1) * k, T = y0 + (-40 - y0) * k, B = y1 + (h + 40 - y1) * k;
  Object.assign(el.style, {left: L + 'px', top: T + 'px', width: Math.max(0, R - L) + 'px', height: Math.max(0, B - T) + 'px'}); el.hidden = false;
}
const SUPER_GLOWS = []; SUPER.traverse(o => { if (o.isSprite) SUPER_GLOWS.push(o); });
const FLY_CUR = new THREE.Quaternion(); let FLY_LAST = -1;
function seatIn(h, carG, x, z) { scene.remove(h.g); carG.add(h.g); h.g.position.set(x, -.4, z); h.g.rotation.y = Math.PI / 2; h.g.scale.setScalar(.95); h.legs.forEach(L => L.hip.visible = false); return h; }
const OWNER_LOOK = {top: '#FFFFFF', jacket: '#2E3A55', pants: '#2E3A55', style: 'short', hair: '#3A2A22', tie: '#C8343A', skin: SKIN[0], shoe: '#3A2418', iris: '#4A3020', sunglasses: true};
const owner = human({...OWNER_LOOK, scale: 1.42});
const ownerSeat = seatIn(human(OWNER_LOOK), SUPER, -.1, .45);
const girls = [seatIn(human({style: 'long', hair: '#E9C46A', top: '#FF6B9A', skin: SKIN[0], iris: '#3A7A9A', sunglasses: true}), SUPER, -1.25, .45),
  seatIn(human({style: 'pony', hair: '#2A1C14', top: '#5BE7FF', skin: SKIN[1], iris: '#2A1A10'}), SUPER, -1.25, -.45)];
function cash(n) { const g = new THREE.Group(); for (let i = 0; i < n; i++) { const b = box(.62, .085, .34, mat('#86C98A', {r: .75}), (rnd() - .5) * .05, i * .09, (rnd() - .5) * .04, g, false); b.rotation.y = (rnd() - .5) * .08; box(.13, .087, .345, mat('#F2E6CF', {r: .6}), b.position.x, i * .09, b.position.z, g, false); } return g; }
const STACK = cash(8); owner.chest.add(STACK); STACK.position.set(0, .1, .5); STACK.visible = false;
const STACK_CAR = cash(8); SUPER.add(STACK_CAR); STACK_CAR.position.set(-.05, 1.2, -.45); STACK_CAR.scale.setScalar(.85); STACK_CAR.visible = false;
function tag(text, h = .82) {
  const c = document.createElement('canvas'), m = c.getContext('2d'); m.font = `800 56px ${FONT}`;
  const tw = Math.ceil(m.measureText(text).width); c.width = tw + 120; c.height = 128; const g = c.getContext('2d');
  g.fillStyle = '#1C2230'; g.beginPath(); if (g.roundRect) g.roundRect(4, 18, c.width - 8, 92, 46); else g.rect(4, 18, c.width - 8, 92); g.fill();
  g.fillStyle = '#FFC94A'; g.beginPath(); g.arc(44, 64, 12, 0, 7); g.fill();
  g.font = `800 56px ${FONT}`; g.fillStyle = '#FFFFFF'; g.textAlign = 'left'; g.textBaseline = 'middle'; g.fillText(text, 72, 66);
  const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; t.minFilter = THREE.LinearFilter; t.generateMipmaps = false;
  const s = new THREE.Sprite(new THREE.SpriteMaterial({map: t, transparent: true, depthTest: false, toneMapped: false}));
  s.scale.set(h * c.width / 128, h, 1); s.renderOrder = 11; s.visible = false; scene.add(s); SPEECH.push(s); return s;
}
const ownerTag = tag(TX.owner, .9);
// hand-drawn emoji, so they look the same on every device
function heartPath(g, x, y, r) { g.beginPath(); g.moveTo(x, y + r * .9); g.bezierCurveTo(x - r * 1.6, y - r * .1, x - r * .8, y - r * 1.25, x, y - r * .45); g.bezierCurveTo(x + r * .8, y - r * 1.25, x + r * 1.6, y - r * .1, x, y + r * .9); g.closePath(); }
function emojiFace(g, cx, cy, r, kind) {
  const gr = g.createRadialGradient(cx - r * .3, cy - r * .35, r * .1, cx, cy, r); gr.addColorStop(0, '#FFE680'); gr.addColorStop(1, '#F7B500');
  g.fillStyle = gr; g.beginPath(); g.arc(cx, cy, r, 0, 7); g.fill(); g.lineWidth = r * .05; g.strokeStyle = '#D98E00'; g.stroke();
  const ink = '#4A2C12'; g.strokeStyle = ink; g.fillStyle = ink; g.lineCap = 'round'; g.lineWidth = r * .09;
  if (kind === 'sad') {
    [-1, 1].forEach(s => { g.beginPath(); g.ellipse(cx + s * r * .34, cy - r * .08, r * .09, r * .13, 0, 0, 7); g.fill(); g.beginPath(); g.moveTo(cx + s * r * .52, cy - r * .3); g.lineTo(cx + s * r * .18, cy - r * .44); g.stroke(); });
    g.beginPath(); g.arc(cx, cy + r * .62, r * .34, Math.PI * 1.15, Math.PI * 1.85); g.stroke();
    g.fillStyle = '#5BB8FF'; g.beginPath(); g.moveTo(cx + r * .36, cy + r * .06); g.quadraticCurveTo(cx + r * .2, cy + r * .34, cx + r * .36, cy + r * .4); g.quadraticCurveTo(cx + r * .52, cy + r * .34, cx + r * .36, cy + r * .06); g.fill();
  }
  if (kind === 'money') {
    g.fillStyle = '#1F9D55'; g.font = `800 ${r * .62}px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle';
    [-1, 1].forEach(s => g.fillText(TX.coin, cx + s * r * .36, cy - r * .16));
    g.fillStyle = ink; g.beginPath(); g.moveTo(cx - r * .56, cy + r * .2); g.quadraticCurveTo(cx, cy + r * .95, cx + r * .56, cy + r * .2); g.closePath(); g.fill();
    g.fillStyle = '#7FD18B'; g.fillRect(cx - r * .2, cy + r * .36, r * .4, r * .44); g.strokeStyle = '#1F9D55'; g.lineWidth = r * .04; g.strokeRect(cx - r * .2, cy + r * .36, r * .4, r * .44);
  }
  if (kind === 'happy') {
    [-1, 1].forEach(s => { g.beginPath(); g.arc(cx + s * r * .34, cy - r * .05, r * .14, Math.PI * 1.1, Math.PI * 1.9); g.stroke(); });
    g.beginPath(); g.moveTo(cx - r * .56, cy + r * .16); g.quadraticCurveTo(cx, cy + r * .98, cx + r * .56, cy + r * .16); g.closePath(); g.fill();
    g.fillStyle = '#FF7A8A'; g.beginPath(); g.ellipse(cx, cy + r * .58, r * .22, r * .11, 0, 0, 7); g.fill();
    g.fillStyle = 'rgba(255,120,120,.45)'; [-1, 1].forEach(s => { g.beginPath(); g.ellipse(cx + s * r * .6, cy + r * .2, r * .14, r * .08, 0, 0, 7); g.fill(); });
  }
  if (kind === 'hearts') {
    g.fillStyle = '#FF3B5C'; [-1, 1].forEach(s => { heartPath(g, cx + s * r * .36, cy - r * .12, r * .2); g.fill(); });
    g.fillStyle = ink; g.beginPath(); g.moveTo(cx - r * .5, cy + r * .24); g.quadraticCurveTo(cx, cy + r * .9, cx + r * .5, cy + r * .24); g.closePath(); g.fill();
    g.fillStyle = '#FF7A8A'; g.beginPath(); g.ellipse(cx, cy + r * .58, r * .2, r * .1, 0, 0, 7); g.fill();
  }
}
// a two-line bubble that ends with a drawn emoji
function richBubble(lines, color, h, face) {
  const m = document.createElement('canvas').getContext('2d'); m.font = `800 64px ${FONT}`;
  const lw = lines.map(l => Math.ceil(m.measureText(l).width)), FW = 112, last = lines.length - 1;
  const W = Math.max(...lw.map((w, i) => w + (i === last ? FW + 18 : 0))) + 110, H = 84 + 80 * lines.length;
  const c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d');
  g.fillStyle = color; g.beginPath(); if (g.roundRect) g.roundRect(4, 10, W - 8, H - 50, 50); else g.rect(4, 10, W - 8, H - 50); g.fill();
  g.beginPath(); g.moveTo(W / 2 - 20, H - 42); g.lineTo(W / 2, H - 8); g.lineTo(W / 2 + 20, H - 42); g.fill();
  g.font = `800 64px ${FONT}`; g.fillStyle = '#FFFFFF'; g.textBaseline = 'middle'; g.textAlign = 'left';
  lines.forEach((l, i) => { const lineW = lw[i] + (i === last ? FW + 18 : 0); const x0 = (W - lineW) / 2; g.fillStyle = '#FFFFFF'; g.fillText(l, x0, 52 + i * 80); if (i === last) emojiFace(g, x0 + lw[i] + 18 + FW / 2, 50 + i * 80, 50, face); });
  const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; t.minFilter = THREE.LinearFilter; t.generateMipmaps = false;
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({map: t, transparent: true, depthTest: false, toneMapped: false}));
  sp.scale.set(W * h / 160, H * h / 160, 1); sp.renderOrder = 10; sp.visible = false; scene.add(sp); SPEECH.push(sp); return sp;
}
function emojiBubble(kinds, w) {
  const n = kinds.length, c = document.createElement('canvas'); c.width = 160 + 200 * n; c.height = 260; const g = c.getContext('2d');
  g.fillStyle = '#FFFFFF'; g.beginPath(); if (g.roundRect) g.roundRect(8, 8, c.width - 16, 210, 105); else g.rect(8, 8, c.width - 16, 210); g.fill();
  g.beginPath(); g.moveTo(c.width / 2 - 24, 214); g.lineTo(c.width / 2, 254); g.lineTo(c.width / 2 + 24, 214); g.fill();
  kinds.forEach((k, i) => emojiFace(g, 180 + i * 200, 113, 82, k));
  const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding;
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({map: t, transparent: true, depthTest: false, toneMapped: false}));
  sp.scale.set(w, w * 260 / c.width, 1); sp.renderOrder = 10; sp.visible = false; scene.add(sp); SPEECH.push(sp); return sp;
}
const heartTex = canvasTex(128, 128, (g) => { g.fillStyle = '#FF3B5C'; heartPath(g, 64, 66, 44); g.fill(); g.fillStyle = 'rgba(255,255,255,.5)'; g.beginPath(); g.ellipse(46, 50, 10, 6, -.6, 0, 7); g.fill(); });
const HEARTS = [...Array(8)].map(() => { const s = new THREE.Sprite(new THREE.SpriteMaterial({map: heartTex, transparent: true, depthWrite: false, toneMapped: false})); s.visible = false; SUPER.add(s); return s; });
const OB = {help: bubble(TX.help, '#E0392B', 1.4), price: bubble(TX.price, '#4D6BFF', 1.3), contract: bubble(TX.deal, '#1FA35C', 1.4), noMoney: bubble(TX.noMoney, '#E0392B', 1.4), sigh: emojiBubble(['sad'], 2.2), profit: bubble(TX.yourProfit, '#E3A93F', 1.4), wow: emojiBubble(['money', 'hearts'], 3.6)};
const SPARK = (() => { const g = grp(); const parts = []; for (let i = 0; i < 18; i++) { const s = glow(i % 2 ? '#FFE27A' : '#9CF0A6', .5, 0, 0, 0, g, 0, 0, 1); s.userData.v = new THREE.Vector3(rnd() - .5, rnd() * .8 + .3, rnd() - .5).normalize().multiplyScalar(1.4 + rnd() * 1.4); parts.push(s); } g.visible = false; return {g, parts}; })();
const STAND = V3(23.5, 6.7), KIOSK_WIN = V3(23.5, 5.8), BANK_MEET = V3(22.9, 6.75);
const CONTRACT = grp(); CONTRACT.scale.setScalar(2.4); CONTRACT.visible = false;
box(.46, .6, .02, mat('#FFFFFF', {basic: true}), 0, 0, 0, CONTRACT, false); box(.3, .05, .022, mat('#FF6B4A', {basic: true}), 0, .21, 0, CONTRACT, false);
for (let i = 0; i < 4; i++) box(.34, .022, .022, mat('#9AA3B6', {basic: true}), 0, .1 - i * .07, 0, CONTRACT, false);
glow('#FFE7B0', 1.1, 0, 0, -.05, CONTRACT, .5, .8, 1.2);
const SIGNATURE = box(.3, .035, .024, mat('#2C43C4', {basic: true}), -.02, -.21, 0, CONTRACT, false);
const SPARK2 = (() => { const g = grp(); const parts = []; for (let i = 0; i < 18; i++) { const s = glow(i % 2 ? '#FFE27A' : '#FF9C80', .5, 0, 0, 0, g, 0, 0, 1); s.userData.v = new THREE.Vector3(rnd() - .5, rnd() * .8 + .3, rnd() - .5).normalize().multiplyScalar(1.4 + rnd() * 1.4); parts.push(s); } g.visible = false; return {g, parts}; })();
[CAR_IN, CAR_MG, CAR_OUT].forEach(c => c.arcLengthDivisions = 1500);
const L_IN = CAR_IN.getLength(), L_OUT = CAR_OUT.getLength(), VC = 6.5, AC = 3.25;
const CAR_IN2 = new THREE.CatmullRomCurve3([V3(35, -46), V3(35, 8), V3(34.4, 12.9), V3(31.6, 14.5), V3(28.8, 13.7), V3(26.8, 11.6), V3(25.3, 9.3), V3(23.6, 8.95)]);
CAR_IN2.arcLengthDivisions = 1500;
const L_IN2 = CAR_IN2.getLength(), VC2 = 10, AC2 = 5, AR2 = (L_IN2 - VC2 * VC2 / (2 * AC2)) / VC2 + VC2 / AC2, SH2 = AR2 - 4;
const inU2 = τ => { const tb = AR2 - VC2 / AC2; return Math.min(1, (τ < tb ? VC2 * τ : L_IN2 - .5 * AC2 * Math.pow(Math.max(0, AR2 - τ), 2)) / L_IN2); };
const AR = (L_IN - VC * VC / (2 * AC)) / VC + VC / AC, SH = AR - 4;   // arrival time; the on-foot timeline is measured from it
const inU = τ => { const tb = AR - VC / AC; return Math.min(1, (τ < tb ? VC * τ : L_IN - .5 * AC * Math.pow(Math.max(0, AR - τ), 2)) / L_IN); };
const outD = τ => τ < VC / AC ? .5 * AC * τ * τ : VC * VC / (2 * AC) + VC * (τ - VC / AC);
function trip(τ, L, v, a) { const ta = v / a, da = .5 * a * ta * ta; if (L < 2 * da) { const h = Math.sqrt(L / a); return τ < h ? .5 * a * τ * τ : τ < 2 * h ? L - .5 * a * (2 * h - τ) ** 2 : L; } const tc = (L - 2 * da) / v; if (τ < ta) return .5 * a * τ * τ; if (τ < ta + tc) return da + v * (τ - ta); return τ < 2 * ta + tc ? L - .5 * a * (2 * ta + tc - τ) ** 2 : L; }
const tripT = (L, v, a) => { const ta = v / a, da = .5 * a * ta * ta; return L < 2 * da ? 2 * Math.sqrt(L / a) : 2 * ta + (L - 2 * da) / v; };
const L_MG = CAR_MG.getLength(), VMG = 9, TLEAVE1 = 10.2 + SH, TMG = tripT(L_MG, VMG, AC), TMGA = OW1 + TLEAVE1 + TMG;   // arrival at the office
const STAND_MG = V3(-22.6, 6.0), MG_DOOR = V3(-25.6, 3.0), OWN_MEET = V3(-22.0, 1.54), ENG_MEET = V3(-23.75, 1.06);
// a right-hand handshake: arms[0] is a figure's right arm (local -x when it faces +z). The two stand half a shoulder apart sideways,
// each right arm reaches forward to the midpoint and a little inwards, so the two right palms meet on the line between them
const SH_LAT = (OWN_MEET.z - ENG_MEET.z) / 2, SH_ARM = .68 * 1.42, SH_FWD = (OWN_MEET.x - ENG_MEET.x) / 2, SH_IN = .34 * 1.42 - SH_LAT;
const SH_DOWN = Math.sqrt(Math.max(.01, SH_ARM * SH_ARM - SH_FWD * SH_FWD - SH_IN * SH_IN));
const SH_RZ = Math.asin(SH_IN / SH_ARM), SH_RX = -Math.atan2(SH_FWD, SH_DOWN);   // rotation (x, 0, z) that points the hanging arm at the meeting point
// the moment the owner drives past and the sign lights up
const SIGN_T = (() => { const v = new THREE.Vector3(); for (let tt = OW1 + TLEAVE1; tt < TMGA; tt += .05) { const p = sedanPose(tt); if (p) { p[0].getPointAt(p[1], v); if (v.x < -10) return tt; } } return TMGA - 2; })();
function signUpdate(t) {
  const sOn = t - SIGN_T; let lv = 0, blink = 1;
  if (sOn > 0) lv = sOn < .9 ? (Math.sin(sOn * 38) > 0 ? 1 : .12) : 1;
  if (sOn > .9 && sOn < 6) blink = Math.sin(sOn * 8) > 0 ? 1 : .35;
  const v = .1 + .9 * lv * blink;
  MGFX.signMat.color.setRGB(v, v, v); MGFX.bandMat.color.setRGB(.25 + .75 * lv * blink, .25 + .75 * lv * blink, .25 + .75 * lv * blink);
  const tk = lv ? 1 : .07; MGFX.tickMat.color.setRGB(tk, tk, tk); MGFX.tickT.offset.x = lv ? (t * .06) % 1 : 0;
  MGFX.halos.forEach((h, i) => h.material.opacity = lv * blink * (i === 4 ? .6 : i < 2 ? .42 : .3) * (.6 + .4 * NIGHT));
}
function meetEngineer(t, dt) {   // the engineer comes out to meet the owner and sign the contract
  const m = t - TMGA; if (engineer.tb) engineer.tb.visible = !(m > .3 && m < 9.5); if (m < .4 || m > 9.4) return;
  const D = MG_DOOR, E = ENG_MEET; let x = E.x, z = E.z; const out = m < 1.3, back = m >= 8.5;
  if (out) { const k = smooth((m - .4) / .9); x = D.x + (E.x - D.x) * k; z = D.z + (E.z - D.z) * k; }
  if (back) { const k = smooth(Math.min(1, (m - 8.5) / .85)); x = E.x + (D.x - E.x) * k; z = E.z + (D.z - E.z) * k; }
  engineer.g.visible = true; engineer.g.position.set(x, groundY(x, z), z);
  if (out) turn(engineer, E.x - D.x, E.z - D.z, dt); else if (back) turn(engineer, D.x - E.x, D.z - E.z, dt); else turn(engineer, 1, 0, dt);
  const shake = m > 5.8 && m < 8.3, talk = m > 3.3 && m < 5.5;
  animate(engineer, dt, out || back ? 1.6 : 0, t, {arms: shake || talk});
  if (talk) { const g2 = Math.sin(t * 3.2); engineer.arms.forEach(A2 => { A2.sh.rotation.set(-.7 - .15 * g2, 0, 0); A2.el.rotation.x = -.9 + .2 * g2; }); engineer.head.rotation.y = .15 * Math.sin(t * 2); }   // explaining the price with both hands
  if (shake) { engineer.g.rotation.y = Math.PI / 2; engineer.arms[1].sh.rotation.set(0, 0, 0); engineer.arms[1].el.rotation.x = 0; const a2 = engineer.arms[0]; a2.sh.rotation.set(SH_RX + Math.sin(t * 9) * .08, 0, SH_RZ); a2.el.rotation.x = 0; }   // right hand to right hand
}
function sedanPose(t) { const v = t - OW1; if (v < 0) return null; if (v < AR) return [CAR_IN, inU(v)]; if (v < TLEAVE1) return [CAR_IN, 1]; if (v < TLEAVE1 + TMG) return [CAR_MG, trip(v - TLEAVE1, L_MG, VMG, AC) / L_MG]; const m = t - TMGA; if (m < 9.6) return [CAR_MG, 1]; const τ = m - 9.6, d = τ < 2 ? 2.5 * τ * τ : 10 + 10 * (τ - 2); return d < L_OUT ? [CAR_OUT, d / L_OUT] : null; }
// the story clock: evening, the contract at night, the night flies by, the working day, the flight into the sunset
function storyHour(t) {
  const tSign = TMGA + 1.6, tGo = TMGA + 9.6, tEng = ARR[0] - 9.5, tFly = OW2 + SH2 + 10.2;
  const seg = (a, b, h0, h1) => h0 + (h1 - h0) * Math.min(1, Math.max(0, (t - a) / (b - a)));
  if (t < tSign) return seg(0, tSign, 17.3, 21.4);
  if (t < tGo) return seg(tSign, tGo, 21.4, 22.6);
  if (t < tEng) return seg(tGo, tEng, 22.6, 30.6);
  if (t < OW2) return seg(tEng, OW2, 6.6, 17.6);
  if (t < tFly) return seg(OW2, tFly, 17.6, 18.85);
  return seg(tFly, T, 18.85, 19.9);
}
function superPose(t) { const v = t - OW2; if (v < 0 || v > 10.2 + FLY_END + .3 + SH2) return null; return [CAR_IN2, v < AR2 ? inU2(v) : 1]; }
let ownerPrev = new THREE.Vector3();
function ownerUpdate(t, dt) {
  const cl = v => Math.min(1, Math.max(0, v)), v1 = t - OW1 - SH, v2 = t - OW2 - SH2;   // v = 4 is the moment the car stops
  const showB = (b, on, x, y, z, a) => { b.visible = on; if (on) { b.position.set(x, y, z); b.material.opacity = Math.min(1, a / .2); } };
  // cars
  const sp = sedanPose(t); SEDAN.visible = !!sp; if (sp) placeCar(SEDAN, sp[0], sp[1]);
  const pp = superPose(t); SUPER.visible = !!pp;
  const fly = v2 - 10.2;
  if (SUPER.visible) {
    placeCar(SUPER, pp[0], pp[1]);
    const ud = SUPER.userData, fold = smooth(cl(fly / .9)), nose = smooth(cl((fly - .7) / .9));
    SUPER.rotation.order = 'YXZ';
    if (fly > 0) {
      FLY0.set(SUPER.position.x, 0, SUPER.position.z); flyPrep(); flyPos(fly, SUPER.position);
      const yaw0 = Math.atan2(-FLY_H.z, FLY_H.x); qA.setFromEuler(new THREE.Euler(0, yaw0, 0, 'YXZ'));
      {   // nose along the flight, banking into the turn, growing as it comes at the viewer
        const u = flyU(fly), T1 = FLY_CURVE.getTangentAt(Math.min(.999, u)), T0 = FLY_CURVE.getTangentAt(Math.max(0, u - .05)), T2 = FLY_CURVE.getTangentAt(Math.min(1, u + .05));
        T1.y *= .3; T1.normalize(); T0.y *= .3; T0.normalize(); T2.y *= .3; T2.normalize();
        const bank = .35 * Math.tanh(-new THREE.Vector3().crossVectors(T0, T2).y * 10) * smooth(Math.min(1, (1 - u) / .15)) * smooth(Math.min(1, fly / 1.5));   // a gentle bank that eases out before the dive
        const up = new THREE.Vector3(0, 1, 0).addScaledVector(T1, -T1.y).normalize().applyAxisAngle(T1, bank);
        mB.makeBasis(T1, up, T1.clone().cross(up)); qB.setFromRotationMatrix(mB);
        const tgt = qA.clone().slerp(qB, smooth(Math.min(1, fly / .9)));
        const a = flyA(fly); if (a > 0) tgt.copy(FLY_Q0).slerp(FLY_Q, smooth(Math.min(1, a * 3)));
        // the body follows its target orientation with a little lag, so no turn ever snaps
        const df = fly - FLY_LAST; if (FLY_LAST < 0 || df < 0 || df > .5) FLY_CUR.copy(tgt); else FLY_CUR.slerp(tgt, 1 - Math.exp(-df * 2.2)); FLY_LAST = fly;
        SUPER.quaternion.copy(FLY_CUR);
        if (a <= 0) SUPER.scale.setScalar(SCAR);
        else {   // grow around the front bumper, so the nose stays put on screen and swells towards the viewer
          const sc = flyS(a); SUPER.scale.setScalar(sc);
          SUPER.userData.wheels.forEach(W => W.w.visible = a < .25);   // the folded wheels tuck away for the dive
          // the bumper slides from where the turn ended to just below the middle of the frame, so the whole diving car stays in view
          const E2 = FLY_CURVE.getPointAt(1), BWn = FLY_PIV.clone().multiplyScalar(SCAR).applyQuaternion(SUPER.quaternion).add(E2);   // the bumper, wherever the turning body has put it
          cam.updateMatrixWorld(); const v = BWn.clone().project(cam), hw = (cam.right - cam.left) / 2 / cam.zoom, hh = (cam.top - cam.bottom) / 2 / cam.zoom, m = smooth(Math.min(1, a * 1.3));
          const shift = new THREE.Vector3().setFromMatrixColumn(cam.matrixWorld, 0).multiplyScalar(-v.x * hw * m).add(new THREE.Vector3().setFromMatrixColumn(cam.matrixWorld, 1).multiplyScalar((-.42 - v.y) * hh * m));
          SUPER.position.copy(BWn).add(shift).sub(FLY_PIV.clone().multiplyScalar(sc).applyQuaternion(SUPER.quaternion)).addScaledVector(DIR, 80 * smooth(Math.min(1, a * 5)));
        }
        // the headlights are off for the whole flight; in the dive the other glows tuck away and the car casts no shadow
        SUPER_GLOWS.forEach(sp2 => sp2.visible = a < .3 && !SUPER.userData.hl.includes(sp2)); if (SUPER.userData.sh !== a > 0) { SUPER.userData.sh = a > 0; SUPER.traverse(o => { if (o.isMesh) o.castShadow = !(a > 0); }); }
        if (fly > FLY_END) SUPER.visible = false;
      }
    } else { SUPER.rotation.set(0, SUPER.rotation.y, 0); SUPER.scale.setScalar(SCAR); SUPER.userData.wheels.forEach(W => W.w.visible = true); }
    if (fly <= 1.0) SUPER_GLOWS.forEach(sp2 => sp2.visible = !(fly > .3 && SUPER.userData.hl.includes(sp2)));   // the headlights go off just after take-off
    bumperCover(fly);
    ud.wheels.forEach(W => { W.w.rotation.x = fold * Math.PI / 2; W.pad.visible = fold > .3; W.pg.material.opacity = fold * (.7 + .3 * Math.sin(t * 20)); W.pg.scale.setScalar(1.6 * fold); });
    ud.thr.forEach(g2 => { g2.material.opacity = nose * (.8 + .2 * Math.sin(t * 30)); g2.scale.setScalar(1.2 + nose * 1.6); });
  }
  TRAIL.forEach((s2, i) => { const f = fly - .05 * (i + 1); s2.visible = SUPER.visible && f > .6 && fly < FLY_B - .3; if (!s2.visible) return; flyPos(f, s2.position); s2.position.y -= .2; s2.material.opacity = (1 - i / TRAIL.length) * .8; s2.scale.setScalar(2.4 * (1 - i / TRAIL.length) + .5); });
  FLASH.visible = false;
  const inCar2 = SUPER.visible && (v2 < 4.2 || v2 >= 10);
  ownerSeat.g.visible = inCar2; STACK_CAR.visible = SUPER.visible && v2 >= 10;
  if (SUPER.visible) {
    animate(ownerSeat, dt, 0, t, {arms: true}); ownerSeat.arms.forEach(A => { A.sh.rotation.x = -1.0; A.el.rotation.x = -.5; });
    if (v2 > 10.4) { ownerSeat.arms[0].sh.rotation.x = -2.7 + Math.sin(t * 7) * .2; ownerSeat.arms[0].sh.rotation.z = .3; }
    girls.forEach((h, i) => { animate(h, dt, 0, t, {arms: true, look: Math.sin(t * 1.3 + i) * .3}); const w = Math.sin(t * 8 + i * 1.7); h.arms[i].sh.rotation.x = -2.8 + w * .15; h.arms[i].sh.rotation.z = (i ? 1 : -1) * (.25 + w * .2); h.arms[i].el.rotation.x = -.3; h.arms[1 - i].sh.rotation.x = -.4; h.body.position.y = Math.abs(Math.sin(t * 4 + i)) * .04; });
  }
  // the owner on foot
  let on = false, x = STAND.x, z = STAND.z, mood = 0, carry = false, face = null;
  if (v1 >= 4.2 && v1 < 10) { on = true; mood = -1;
    if (v1 < 5) { const k = smooth(cl((v1 - 4.2) / .8)); x = STAND.x + (KIOSK_WIN.x - STAND.x) * k; z = STAND.z + (KIOSK_WIN.z - STAND.z) * k; }
    else if (v1 < 9.2) { x = KIOSK_WIN.x; z = KIOSK_WIN.z; face = [0, -1]; }
    else { const k = smooth(cl((v1 - 9.2) / .7)); x = KIOSK_WIN.x + (STAND.x - KIOSK_WIN.x) * k; z = KIOSK_WIN.z + (STAND.z - KIOSK_WIN.z) * k; } }
  if (v2 >= 4.2 && v2 < 10) { on = true; mood = 1; carry = v2 > 6;
    if (v2 < 5.2) { const k = smooth(cl((v2 - 4.2) / 1)); x = STAND.x + (BANK_MEET.x - STAND.x) * k; z = STAND.z + (BANK_MEET.z - STAND.z) * k; }
    else if (v2 < 8.8) { x = BANK_MEET.x; z = BANK_MEET.z; face = [-1, 0]; }
    else { const k = smooth(cl((v2 - 8.8) / 1)); x = BANK_MEET.x + (STAND.x - BANK_MEET.x) * k; z = BANK_MEET.z + (STAND.z - BANK_MEET.z) * k; } }
  { const m = t - TMGA;   // at the Market Game office
    if (m >= .2 && m < 1.1) { on = true; const k = smooth(cl((m - .2) / .9)); x = STAND_MG.x + (OWN_MEET.x - STAND_MG.x) * k; z = STAND_MG.z + (OWN_MEET.z - STAND_MG.z) * k; }
    if (m >= 1.1 && m < 8.4) { on = true; x = OWN_MEET.x; z = OWN_MEET.z; face = [-1, 0]; }
    if (m >= 8.4 && m < 9.3) { on = true; mood = 1; const k = smooth(cl((m - 8.4) / .9)); x = OWN_MEET.x + (STAND_MG.x - OWN_MEET.x) * k; z = OWN_MEET.z + (STAND_MG.z - OWN_MEET.z) * k; }
    CONTRACT.visible = false; const showC = false;
    if (showC) { CONTRACT.position.set((OWN_MEET.x + ENG_MEET.x) / 2, 3.3 + Math.sin(t * 2) * .08, OWN_MEET.z); CONTRACT.rotation.y = Math.PI / 4 + Math.sin(t * 1.5) * .15; SIGNATURE.scale.x = Math.max(.01, cl((m - 1.8) / .8)); SIGNATURE.position.x = -.17 + .15 * SIGNATURE.scale.x; }
    showB(OB.help, m > 1.3 && m < 3.1, OWN_MEET.x + .3, 4.7, OWN_MEET.z, m - 1.3);
    showB(OB.price, m > 3.2 && m < 5.6, ENG_MEET.x - .3, 4.7, ENG_MEET.z, m - 3.2);
    showB(OB.contract, m > 5.7 && m < 8.3, OWN_MEET.x + .3, 4.7, OWN_MEET.z, m - 5.7);
    const sk2 = m - 6.0; SPARK2.g.visible = sk2 > 0 && sk2 < 1.2;
    if (SPARK2.g.visible) { SPARK2.g.position.set((OWN_MEET.x + ENG_MEET.x) / 2, 2.0, OWN_MEET.z + .5); SPARK2.parts.forEach(s2 => { s2.position.copy(s2.userData.v).multiplyScalar(ease(sk2 / .9)); s2.position.y -= sk2 * sk2; s2.material.opacity = Math.max(0, 1 - sk2 / 1.1); }); }
    if (on && mood > 0 && m >= 8.4 && m < 8.8) owner.body.position.y += Math.abs(Math.sin((m - 8.4) * Math.PI * 2.5)) * .3;
  }
  owner.g.visible = on; STACK.visible = carry;
  if (owner.shades) owner.shades.visible = v2 > 0;
  if (on) {
    owner.g.position.set(x, groundY(x, z), z);
    const dx = x - ownerPrev.x, dz = z - ownerPrev.z, spd = Math.hypot(dx, dz) / Math.max(dt, 1e-3);
    if (face) turn(owner, face[0], face[1], dt); else if (spd > .1) turn(owner, dx, dz, dt);
    let arms = carry;
    animate(owner, dt, Math.min(spd, 3), t, {arms: true, look: 0});
    if (carry) owner.arms.forEach(A => { A.sh.rotation.x = -1.15; A.sh.rotation.z = 0; A.el.rotation.x = -.45; });
    else if (mood < 0 && v1 > 7 && v1 < 9.2) { const k = Math.sin(cl((v1 - 7) / 2.2) * Math.PI); owner.arms.forEach((A, i) => { A.sh.rotation.x = -.35 * k; A.sh.rotation.z = (i ? -1 : 1) * .55 * k; A.el.rotation.x = -1.1 * k; }); owner.head.rotation.y = Math.sin(t * 7) * .25 * k; }
    else owner.arms.forEach((A, i) => { const ph = owner.phase + (i ? 0 : Math.PI); A.sh.rotation.x = Math.sin(ph) * .4 * Math.min(1, spd / 2.2); A.sh.rotation.z = (i ? -1 : 1) * .06; A.el.rotation.x = -.25; });
    if (mood < 0) { owner.head.rotation.x = .32; owner.chest.rotation.x = .12; } else { owner.head.rotation.x = -.05; owner.chest.rotation.x = 0; }
    if (mood > 0 && v2 > 6 && v2 < 6.8) { owner.body.position.y += Math.abs(Math.sin((v2 - 6) * Math.PI * 2.5)) * .35; }
    { const m2 = t - TMGA;
      if (m2 > 1.35 && m2 < 3.05) { const w2 = Math.sin(t * 11); owner.arms.forEach((A2, i) => { A2.sh.rotation.set(0, 0, (i ? 1 : -1) * (2.45 + .3 * w2)); A2.el.rotation.x = -.35; }); owner.body.position.y += Math.abs(Math.sin(t * 7)) * .12; owner.head.rotation.x = -.15; }   // «Помогите!»: both arms up
      if (m2 > 5.8 && m2 < 8.3) { owner.g.rotation.y = -Math.PI / 2; owner.arms[1].sh.rotation.set(0, 0, .06); owner.arms[1].el.rotation.x = -.2; const a2 = owner.arms[0]; a2.sh.rotation.set(SH_RX + Math.sin(t * 9) * .08, 0, SH_RZ); a2.el.rotation.x = 0; } }
  }
  ownerPrev.set(x, 0, z);
  // name tag above the owner or his car
  const carG = SEDAN.visible && !on ? SEDAN : SUPER.visible && !on ? SUPER : null;
  ownerTag.visible = on || !!carG;
  if (on) ownerTag.position.set(x, 3.7, z); else if (carG) ownerTag.position.set(carG.position.x, carG.position.y + 2.7, carG.position.z);
  if (carG === SUPER && v2 > 13.6) ownerTag.visible = false;
  if (carG === SEDAN && t > TMGA + 9.6) ownerTag.visible = false;
  if (t > TMGA + 1.1 && t < TMGA + 8.4) ownerTag.visible = false;   // the handshake and «Договорились!» need the space
  // speech
  showB(OB.noMoney, v1 > 5.2 && v1 < 7.4, 23.5, 5.4, 4.1, v1 - 5.2);
  showB(OB.sigh, v1 > 7.4 && v1 < 9.6, x, 5.0, z, v1 - 7.4);
  showB(OB.profit, v2 > 5.0 && v2 < 6.9, 21.0, 4.6, 6.75, v2 - 5.0);
  showB(OB.wow, v2 > 7.0 && v2 < 9.4, x, 5.0, z, v2 - 7.0);
  HEARTS.forEach((h, i) => { h.visible = SUPER.visible && v2 > 8.6 && v2 < 12.6; if (!h.visible) return; const ph = (t * .55 + i / HEARTS.length) % 1; h.position.set(-1.25 + Math.sin(ph * 6 + i) * .25, 2.4 + ph * 2.4, (i % 2 ? .45 : -.45)); h.material.opacity = Math.sin(ph * Math.PI); h.scale.setScalar(.35 + ph * .25); });
  // sparkle when the money is handed over
  const sk = v2 - 6; SPARK.g.visible = sk > 0 && sk < 1.2;
  if (SPARK.g.visible) { SPARK.g.position.set((BANK_MEET.x + SPOT[2].x) / 2, 2.0, BANK_MEET.z); SPARK.parts.forEach(s => { s.position.copy(s.userData.v).multiplyScalar(ease(sk / .9)); s.position.y -= sk * sk; s.material.opacity = Math.max(0, 1 - sk / 1.1); }); }
}

// ---------------------------------------------------------------- traffic schedule
// the delivery van lives in the logistics warehouse: once the engineer has walked on, the south gate rolls up, the van drives
// out down the driveway and away along the road, comes back, drives in, and the gate rolls down (one round every 24 s)
// the first time it waits at the sidewalk edge until the owner's new car has gone by on the road
const VAN_Z = -29.55, VAN_IN = 23.4, VAN_PEEK = 25.3, VAN_T = 30, vanT0 = () => POP[5] + 1.5;   // VAN_PEEK: just its nose out of the gate
const VAN_OUT = new THREE.CatmullRomCurve3([V3(VAN_PEEK, VAN_Z), V3(28.5, VAN_Z), V3(31, VAN_Z), V3(33.4, VAN_Z), V3(36.2, -30.7), V3(38, -33.6), V3(38, -40), V3(38, -76)]);
let VAN_GO0 = -1;
function vanGo(cycle) {   // seconds into the round when the van pulls out on to the road
  if (cycle > 0) return 4.0;
  if (VAN_GO0 < 0) { let tp = OW2; const p = new THREE.Vector3(); for (; tp < OW2 + 40; tp += .05) { const sp = superPose(tp); if (sp) { sp[0].getPointAt(sp[1], p); if (p.z > -22) break; } }
    VAN_GO0 = Math.min(9, Math.max(4.0, tp + .2 - vanT0())); }
  return VAN_GO0;
}
const VAN_BACK = new THREE.CatmullRomCurve3([V3(35, -76), V3(35, -40), V3(35, -33.2), V3(34.3, -30.4), V3(32.6, VAN_Z), V3(28.5, VAN_Z), V3(VAN_IN, VAN_Z)]);
const vanEase = k => (k < .25 ? 2 * k * k : k - .125) / .875;   // gathers speed, then steady
const vanS = t => t > vanT0() && t < END ? (t - vanT0()) % VAN_T : -1;
const vanY = x => x < 27.36 ? .32 : x < 28.3 ? .31 - (x - 27.36) / .94 * .16 : x < 31 ? .15 : x < 33.5 ? .16 - (x - 31) / 2.5 * .11 : .045;   // plot, ramp, driveway, sloping sidewalk, road
function vanPose(t) {
  const s = vanS(t); if (s < 0) return null;
  const go = vanGo(Math.floor((t - vanT0()) / VAN_T)), at = x => [x, VAN_Z, 0, vanY(x)];
  if (s < 1.2) return at(VAN_IN);   // inside, while the gate rolls up
  if (s < 3.2) return at(VAN_IN + (VAN_PEEK - VAN_IN) * smooth((s - 1.2) / 2));   // noses slowly out of the gate
  if (s < go) return at(VAN_PEEK);   // waits there, blinking left, until the road is clear
  if (s >= go + 8 && s < 17.5) return null;   // away down the road
  let c = VAN_OUT, u;
  if (s < go + 8) u = vanEase((s - go) / 8);
  else { c = VAN_BACK; u = s < 25 ? 1 - vanEase(1 - (s - 17.5) / 7.5) : 1; }
  const p = c.getPointAt(u), tg = c.getTangentAt(Math.min(.999, Math.max(.001, u)));
  return [p.x, p.z, Math.atan2(-tg.z, tg.x), vanY(p.x)];
}
function vanGate(t) {   // how far the south gate is rolled up: open for the way out, closed behind it, open again for the way in
  const s = vanS(t), cl = v => Math.min(1, Math.max(0, v)); if (s < 0) return 0; const go = vanGo(Math.floor((t - vanT0()) / VAN_T));
  return cl(s / 1.2) * (1 - cl((s - go - 1.8) / 1.2)) + cl((s - 21.9) / 1.2) * (1 - cl((s - 25.3) / 1.2));
}
function vanBlink(t) {   // the left turn signal: from when the van has nosed out until it has turned on to the road
  const s = vanS(t); if (s < 0) return false; const go = vanGo(Math.floor((t - vanT0()) / VAN_T));
  return s > 2.6 && s < go + 2.8 && Math.sin(t * Math.PI * 3) > 0;
}
const TRAFFIC_V = 6.5, ROADS = [[[-128, 17.5], [38, 17.5], [38, -72]], [[35, -72], [35, 14.5], [-128, 14.5]]];
const TRIPS = [];
{
  const others = tt => { const out = [], tmp = new THREE.Vector3(); [sedanPose(tt), superPose(tt)].forEach(p => { if (p && p[1] < .999) { p[0].getPointAt(p[1], tmp); out.push([tmp.x, tmp.z]); } }); const vp = vanPose(tt); if (vp && vp[0] > 33) out.push([vp[0], vp[1]]); return out; };
  ROADS.forEach((R, ri) => { const L = routeLen(R), dur = L / TRAFFIC_V; let k = 0;
    for (let ts = -dur + ri * 2.9; ts < T; ts += 5.8) { let ok = true;
      for (let tt = Math.max(0, ts); tt < Math.min(T, ts + dur) && ok; tt += .1) { const [x, z] = routeAt(R, (tt - ts) * TRAFFIC_V); if (others(tt).some(([ox, oz]) => Math.hypot(ox - x, oz - z) < 7)) ok = false; }
      if (ok) TRIPS.push({ri, ts, L, k: k++}); } });
}

// ================================================================ camera fit
const P0 = new THREE.Vector3(), FOC = new THREE.Vector3(); let ZOOM = 1.5;
function fit() {
  const w = stage.clientWidth, h = stage.clientHeight; R.setSize(w, h, false);
  cam.position.copy(TARGET).addScaledVector(DIR, 160); cam.zoom = 1; cam.lookAt(TARGET);
  const pts = [[-9, 0, 21], [41, 0, 21], [41, 0, -32], [-9, 0, -32], [3.5, 15.5, 3.5], [24, 9, -7.5]];
  cam.updateMatrixWorld(); const inv = cam.matrixWorldInverse;
  let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
  pts.forEach(p => { const v = new THREE.Vector3(...p).applyMatrix4(inv); x0 = Math.min(x0, v.x); x1 = Math.max(x1, v.x); y0 = Math.min(y0, v.y); y1 = Math.max(y1, v.y); });
  const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2; let vw = x1 - x0, vh = (y1 - y0) * 1.02;
  if (vw / vh > w / h) vh = vw * h / w; else vw = vh * w / h;
  if (w < 600) { vw *= .74; vh *= .74; }
  Object.assign(cam, {left: cx - vw / 2, right: cx + vw / 2, top: cy + vh / 2, bottom: cy - vh / 2}); cam.updateProjectionMatrix();
  // the ground point in the middle of the full view: the follow camera pans relative to it
  const rt = new THREE.Vector3().setFromMatrixColumn(cam.matrixWorld, 0), up = new THREE.Vector3().setFromMatrixColumn(cam.matrixWorld, 1);
  const c = cam.position.clone().addScaledVector(rt, cx).addScaledVector(up, cy); P0.copy(c).addScaledVector(DIR, -c.y / DIR.y);
  ZOOM = w < 600 ? 1.35 : 1.5;
}
new ResizeObserver(fit).observe(stage); fit();

// ================================================================ per-frame update
const ease = k => k < 0 ? 0 : k > 1 ? 1 : 1 - Math.pow(1 - k, 3);
const back = k => { k = Math.max(0, Math.min(1, k)); const c = 1.9; return 1 + (c + 1) * Math.pow(k - 1, 3) + c * Math.pow(k - 1, 2); };
let ledPhase = -1;
function drawLed(t, on) {
  const ph = on ? Math.floor(t / 2.2) % 3 : 9; if (ph === ledPhase) return; ledPhase = ph;
  const m = BUILD[0].extra, g = m.led.getContext('2d');
  const msg = TX.ads[ph] || ['', ''];
  const gr = g.createLinearGradient(0, 0, 512, 320); gr.addColorStop(0, '#FF6B4A'); gr.addColorStop(1, '#7A2BFF'); g.fillStyle = gr; g.fillRect(0, 0, 512, 320);
  g.fillStyle = '#FFFFFF'; g.font = `800 64px ${FONT}`; g.textAlign = 'center'; g.fillText(msg[0], 256, 140); g.font = `800 54px ${FONT}`; g.fillText(msg[1], 256, 215);
  g.fillStyle = 'rgba(0,0,0,.18)'; for (let y = 0; y < 320; y += 6) g.fillRect(0, y, 512, 2);
  m.ledT.needsUpdate = true;
}
function fountUpdate(t, dt) {
  const F = FOUNT, k = (t - (ARR[5] + 7.0)) / 1.3, cl = v => Math.min(1, Math.max(0, v));
  F.waterTex.offset.set((t * .025) % 1, (t * .017) % 1); F.water2.offset.set((-t * .02) % 1, (t * .028) % 1);
  F.waterM.color.copy(OLD_C).lerp(NEW_C, smooth(cl(k)));
  F.old.visible = k < .5; if (F.old.visible) F.old.scale.setScalar(Math.max(.01, 1 - cl(k * 2)));
  F.algae.forEach(a => a.visible = k < .8);
  F.neu.visible = k > 0; if (F.neu.visible) F.neu.scale.set(1, Math.max(.01, back(k)), 1);
  F.drip.forEach((d, i) => { const s2 = ((t * .45 + i / 4) % 1); d.position.set(.22, 1.78 - s2 * .8, 0); d.material.opacity = .8 * (1 - s2 * .6); });
  const flow = smooth(cl((k - .7) / 1.0)); F.jets.visible = flow > 0;
  if (F.jets.visible) {
    F.JETS.forEach(J => J.ps.forEach((sp, i) => { const s2 = (t * .75 + i / J.ps.length) % 1; sp.position.lerpVectors(J.S, J.E, s2); sp.position.y += 4 * 1.7 * flow * s2 * (1 - s2); sp.scale.setScalar((.22 + .12 * Math.sin(i)) * flow); }));
    F.PLUME.forEach((P, i) => { const s2 = (t * .6 + i / F.PLUME.length) % 1, r = .75 * s2; P.sp.position.set(Math.cos(P.a) * r, 3.6 + 2.2 * flow * 4 * s2 * (1 - s2) - s2 * .7, Math.sin(P.a) * r); P.sp.scale.setScalar((.26 + .1 * Math.sin(i * 1.7)) * flow); });
    F.curtTex.offset.y = (-t * .9) % 1;
  }
  F.star.rotation.y = t * 1.5;
  // ripples: wide golden-fountain rings, or one lazy ring from the drip
  F.RINGS.forEach((r2, i) => {
    if (k > .7) { const s2 = (t * .35 + i / F.RINGS.length) % 1, R = 2.2 + 2.6 * s2; r2.scale.set(R * 1.3, R, 1); r2.material.opacity = .55 * (1 - s2) * flow; r2.position.y = .29; }
    else if (i === 0 && k < .5) { const s2 = (t * .4) % 1, R = .1 + .7 * s2; r2.scale.set(R, R, 1); r2.position.set(0, .3, 0); r2.material.opacity = .4 * (1 - s2); }
    else r2.material.opacity = 0;
  });
  const bk = (t - (ARR[5] + 7.0)) + .1; F.burst.b.visible = bk > 0 && bk < 1.6;
  if (F.burst.b.visible) F.burst.parts.forEach(sp => { sp.position.copy(sp.userData.v).multiplyScalar(ease(bk / 1.2)); sp.position.y -= bk * bk * 1.2; sp.material.opacity = Math.max(0, 1 - bk / 1.5); });
}
function camera(t) {
  // whole city at the start and the end; in between the camera walks along with the engineer
  const cl = v => Math.min(1, Math.max(0, v));
  const r = (a, b) => smooth(cl((t - a) / (b - a)));
  const fs = engS(t), fe = pathAt(fs), cb = smooth(cl((fs - CORNER + 4) / 8));
  const ex = Math.max(-23, fe.x) - 4.4 * cb, ez = fs < segLen[0] ? 5.0 + (7.55 - 5.0) * cl(fs / segLen[0]) : Math.max(-26, fe.z) - 4.2 * (1 - cb), FX = 23.2, FZ = 8.3, MX = -21.8, MZ = 3.8;
  const tL = OW1 + TLEAVE1, k = r(ARR[0] - 8.6, ARR[0] - 6.2), kM = r(tL + 2, TMGA) * (1 - k);
  let fx = FX, fz = FZ;
  if (t >= TMGA) { fx = MX; fz = MZ; }
  else if (t > tL) { const p = sedanPose(t), v = new THREE.Vector3(); p[0].getPointAt(p[1], v); const k0 = r(tL, tL + 1.5); fx = FX + (Math.max(MX, Math.min(FX, v.x - 4)) - FX) * k0; fz = FZ + (MZ - FZ) * r(tL + 2, TMGA); }
  let zin = r(1.4, 4.0) * (1 - r(ARR[5] + 3.6, ARR[5] + 7.6));
  fx += (ex - fx) * k; fz += (ez - fz) * k;
  const z2 = r(OW2 + SH2 - 2.2, OW2 + SH2 + .6) * (1 - r(OW2 + SH2 + 10.6, OW2 + SH2 + 14));
  let zm = ZOOM * (1 + .3 * (1 - k)) * (1 - .3 * kM);
  if (z2 > 0) { zin = z2; fx = FX; fz = FZ; zm = ZOOM * 1.3; }
  // close up on the owner and the engineer while they talk and shake hands
  const kD = r(TMGA + .5, TMGA + 1.9) * (1 - r(TMGA + 8.6, TMGA + 10.4));
  if (kD > 0) { fx += (-22.9 - fx) * kD; fz += (2.2 - fz) * kD; zm += (ZOOM * 2.1 - zm) * kD; }
  FOC.set(fx, (3.4 + 3.2 * (z2 > 0 ? 0 : kM)) * (1 - kD) + 2.4 * kD, fz);
  cam.position.set(TARGET.x + (FOC.x - P0.x) * zin, TARGET.y + FOC.y * zin, TARGET.z + (FOC.z - P0.z) * zin).addScaledVector(DIR, 160);
  cam.zoom = 1 + (zm - 1) * zin; cam.updateProjectionMatrix();
}
function update(t, dt, G0) {
  camera(t);
  ownerUpdate(t, dt);
  // day and night: two loops make one day, from 7:00 to 7:00
  const hour = storyHour(t) % 24;
  sky(hour);
  { const s = String(Math.floor(hour)).padStart(2, '0') + String(Math.floor(hour % 1 * 60)).padStart(2, '0'); const ck = $('#c3-clock').children;   // four fixed digit cells around the colon
    [0, 1, 3, 4].forEach((c, i) => { if (ck[c].textContent !== s[i]) ck[c].textContent = s[i]; }); }
  { const ring = t > ARR[0] - 11 && t < ARR[0] - 8.2; const ck = $('.c3-clock'); if (ck.classList.contains('ring') !== ring) ck.classList.toggle('ring', ring); }   // the alarm rings at 7:00, when the engineer sets off
  NIGHT_MATS.forEach(m => m.emissiveIntensity = NIGHT * .95);
  GLOWS.forEach(({s, size, day, night, grow}) => { s.material.opacity = day + (night - day) * NIGHT; const k = 1 + (grow - 1) * NIGHT; s.scale.set(size * k, size * k, 1); });
  POOLS.forEach(m => m.opacity = NIGHT * .55);
  const ph = (t % 12); TL.forEach((m, i) => m.color.set(i === (ph < 5 ? 2 : ph < 6.5 ? 1 : 0) ? ['#FF3B30', '#FFC94A', '#34C759'][i] : '#3A2E2E'));
  fountUpdate(t, dt);
  TREES.forEach(T2 => T2.sway.rotation.z = Math.sin(t * 1.3 + T2.ph) * T2.amp);
  const step = POP.filter(p => t >= p + .4).length; setStep(step);
  BUILD.forEach((b, u) => {
    const k = (t - POP[u]) / .9;
    if (k < 0) { b.old.visible = true; b.old.scale.set(1, 1, 1); b.neu.visible = false; }
    else { b.neu.visible = true; b.neu.scale.set(1, Math.max(.01, back(k)), 1); b.old.visible = k < .5; const sh = Math.max(.01, 1 - k * 2); b.old.scale.set(b.shrink ? sh : 1, sh, b.shrink ? sh : 1); }
    const bs = BURST[u], bk = t - (POP[u] - .15);
    bs.g.visible = bk > 0 && bk < 1.6;
    if (bs.g.visible) { bs.g.position.set(CEN[u].x, 3, CEN[u].z); bs.parts.forEach(s => { s.position.copy(s.userData.v).multiplyScalar(ease(bk / 1.2)); s.position.y -= bk * bk * 1.2; s.material.opacity = Math.max(0, 1 - bk / 1.5); }); bs.ring.scale.setScalar(.5 + bk * 5); bs.ring.material.opacity = Math.max(0, .8 - bk / 1.6); }
  });
  if (wobble) { wobble.rotation.z = Math.sin(t * 1.7) * .03 + .02; wobble.rotation.x = Math.sin(t * 1.3 + 1) * .02; }
  { const ct = t * 2.5; kiosk.arms[1].sh.rotation.x = -1.1 + Math.sin(ct * 2) * .15; kiosk.arms[0].sh.rotation.x = -1.0 + Math.cos(ct * 2) * .12; kiosk.arms.forEach(A => A.el.rotation.x = -.8); kiosk.head.rotation.x = .35; animate(kiosk, dt, 0, t, {arms: true}); const k = (ct % 1); kCoin.position.set(.35 - k * .6, 1.32 + Math.sin(k * Math.PI) * .25, 1.38); }
  CONN.forEach(c => { const k = t - POP[c.u]; c.neu.visible = k > .25; c.old.visible = k < .45; c.neu.position.y = 0; });
  {   // the logistics android's wand: the old van spins, shrinks and is gone in a burst of sparks
    const zk = t - (ARR[5] + 1.1), k = Math.min(1, Math.max(0, zk) / .35);
    OLD_VAN.visible = zk < .35; OLD_VAN.scale.setScalar(1.25 * (1 - smooth(k))); OLD_VAN.rotation.y = k * 1.4; OLD_VAN.position.y = .15 + k * .5;
    POOF.g.visible = zk > 0 && zk < 1.4;
    if (POOF.g.visible) { POOF.g.position.set(OLD_VAN.position.x, 1.3, OLD_VAN.position.z); POOF.parts.forEach(s => { s.position.copy(s.userData.v).multiplyScalar(ease(zk / 1.1)); s.position.y -= zk * zk; s.material.opacity = Math.max(0, 1 - zk / 1.3); }); POOF.ring.scale.setScalar(.4 + zk * 3.5); POOF.ring.material.opacity = Math.max(0, .8 - zk / 1.4); }
  }
  const m = BUILD[0].extra; m.blink.visible = m.bl.visible = Math.sin(t * 4) > 0; drawLed(t, t > POP[0]);
  smokeOld.forEach((s, i) => { const k = ((t * .35 + i / 7) % 1); s.position.set(s.userData.at[0] + k * .8, s.userData.at[1] + k * 2.2, s.userData.at[2]); s.scale.setScalar(.6 + k * 1.4); s.material.opacity = .45 * (1 - k); });
  smokeNew.forEach((s, i) => { const k = ((t * .3 + i / 7) % 1); s.position.set(s.userData.at[0] + k * 1.2, s.userData.at[1] + k * 3, s.userData.at[2] - k * .4); s.scale.setScalar(.8 + k * 2.2); s.material.opacity = .85 * (1 - k); });
  WIRES.forEach(w => { if (t < POP[w.u]) return; w.pulses.forEach(([s, gl], i) => { const k = (t * .55 + i / 5) % 1; w.curve.getPoint(k, s.position); gl.position.copy(s.position); }); w.icons.forEach((ic, i) => { const k = (t / w.period + i / w.icons.length) % 1; w.curve.getPoint(k, ic.position); ic.position.y += .32; ic.rotation.y = t * 3; ic.visible = k > .04 && k < .96; }); });
  // engineer
  const es = engS(t), ep = pathAt(es), epp = pathAt(engS(t - .05));
  engineer.g.position.set(ep.x, groundY(ep.x, ep.z), ep.z);
  const v = ep.distanceTo(epp) / .05;
  const stopU = ARR.findIndex(a => t >= a && t < a + 2.2);
  if (v > .2) turn(engineer, ep.x - epp.x, ep.z - epp.z, dt);
  else if (stopU >= 0) { const c = CEN[stopU]; turn(engineer, c.x - ep.x, c.z - ep.z, dt); }
  let pointing = false;
  if (stopU >= 0) { const k = t - ARR[stopU]; const raise = k < .35 ? smooth(k / .35) : k < 1.7 ? 1 : Math.max(0, 1 - smooth((k - 1.7) / .35)); if (raise > 0) { pointing = true; engineer.arms[1].sh.rotation.x = -2.55 * raise + Math.sin(k * 9) * .06 * raise; engineer.arms[1].sh.rotation.z = -.15 * raise; engineer.arms[1].el.rotation.x = -.1; engineer.arms[0].sh.rotation.x = -.6 * raise; engineer.arms[0].el.rotation.x = -.9 * raise; } }
  animate(engineer, dt, v, t, {arms: pointing, look: 0});
  engineer.g.visible = es > -.25 && t < ARR[5] + 10.5;
  meetEngineer(t, dt); signUpdate(t);
  // androids
  andr.forEach((a, u) => {
    const disp = ARR[u] + .1, arrive = disp + 1.1;
    let x, z, dx = 0, dz = 0, mv = 0, inside = false, face = null;
    if (t < disp) { const ahead = ARR.reduce((n, A, j) => n + (j < u ? smooth(Math.min(1, Math.max(0, (t - A - .1) / 1.1))) : 0), 0); const off = 1.8 + 1.4 * (u - ahead); const q = pathAt(es - off), q2 = pathAt(engS(t - .05) - off); x = q.x; z = q.z; inside = es - off < -.25; dx = (q.x - q2.x) / .05; dz = (q.z - q2.z) / .05; mv = Math.hypot(dx, dz); }
    else if (u === 5 && t < ARR[5] + 3.8) {   // logistics: first up to the old van, zap it away with the wand, then on to its place
      const q = pathAt(STOP_S[u] - 1.8), k1 = smooth(Math.min(1, (t - disp) / .7)), k2 = smooth(Math.max(0, (t - ARR[5] - 2.6) / 1.2));
      x = q.x + (ZAP_PT.x - q.x) * k1 + (SPOT[u].x - ZAP_PT.x) * k2; z = q.z + (ZAP_PT.z - q.z) * k1 + (SPOT[u].z - ZAP_PT.z) * k2;
      if (k1 < 1) { dx = ZAP_PT.x - q.x; dz = ZAP_PT.z - q.z; mv = 2.4; } else if (k2 > 0 && k2 < 1) { dx = SPOT[u].x - ZAP_PT.x; dz = SPOT[u].z - ZAP_PT.z; mv = 2.4; } else if (k2 === 0) face = [.6, -2.1];
    }
    else if (t < arrive) { const k = smooth((t - disp) / 1.1); const q = pathAt(STOP_S[u] - 1.8); x = q.x + (SPOT[u].x - q.x) * k; z = q.z + (SPOT[u].z - q.z) * k; dx = SPOT[u].x - q.x; dz = SPOT[u].z - q.z; mv = 2.4; }
    else { x = SPOT[u].x; z = SPOT[u].z; }
    a.g.visible = !inside;
    const tc = t - ARR[0] - 1.7, loop = Math.floor(tc / P), lt = tc - loop * P;
    if (t >= arrive && loop >= 0 && u < 2) {
      const tr = u === 0 ? ESC_M : ESC_S, tEnd = tr[tr.length - 1][0];
      let l2 = lt, lp2 = loop; if (lt < tr[0][0] && lt + P <= tEnd && loop >= 1) { l2 = lt + P; lp2 = loop - 1; }
      if (l2 >= tr[0][0] && l2 <= tEnd && ARR[0] + 1.7 + lp2 * P + tr[0][0] > POP[u] + .3) { const [px, pz, vx, vz] = track(tr, l2); x = px; z = pz; dx = vx; dz = vz; mv = Math.hypot(vx, vz); if (u === 1) a.g.visible = !(l2 > 10.85 && l2 < 15.7); }
    }
    a.g.position.set(x, groundY(x, z), z);
    const meet = u === 2 && t > OW2 + SH2 + 4.6 && t < OW2 + SH2 + 9.2; if (mv > .1) turn(a, dx, dz, dt); else if (face) turn(a, face[0], face[1], dt); else if (meet) turn(a, 1, 0, dt); else turn(a, u < 3 ? 0 : 1, u < 3 ? 1 : 0, dt);
    const wk = t - ARR[u] - .8; const up = wk > 0 && wk < 1.6 ? smooth(Math.min(1, wk / .3)) * (wk > 1.3 ? 1 - smooth((wk - 1.3) / .3) : 1) : 0;
    const flick = up > 0;
    if (flick) { a.arms[1].sh.rotation.x = -2.6 * up + Math.sin(wk * 14) * .15 * up; a.arms[1].sh.rotation.z = -.2 * up; a.arms[1].el.rotation.x = -.15; }
    animate(a, dt, mv, t, {arms: flick});
    a.wand.visible = t < POP[u] + 1.2; a.sg.material.opacity = .6 + .3 * Math.sin(t * 8);
    const up2 = t > POP[u]; a.tool.visible = up2; a.happy.visible = up2; a.eyeG.visible = !up2 && Math.sin(t * 1.7 + u) < .97;
    if (up2 && !flick) { a.arms[0].sh.rotation.x = -.9; a.arms[0].el.rotation.x = -.6; }
    if (u === 2 && t > OW2 + SH2 + 5.4 && t < OW2 + SH2 + 6.2) { const k = Math.sin((t - OW2 - SH2 - 5.4) / .8 * Math.PI); a.arms.forEach(A => { A.sh.rotation.x = -1.3 * k; A.el.rotation.x = -.3; }); }
    if (a.tool.userData.gear) a.tool.userData.gear.rotation.z = t * 3;
    a.ring.scale.setScalar(1 + Math.sin(t * 4) * .15);
    const jk = t - POP[u] - .4; if (jk > 0 && jk < 1.2) { const hop = Math.abs(Math.sin(jk * Math.PI * 2.5)); a.body.position.y += hop * .5; a.chest.scale.y = 1 + (hop < .1 ? -.08 : .04); }
    a.g.visible = a.g.visible && t < END + .5 && !(u === 0 && HIDE_A0);
    const tt2 = t - POP[u] - .4, cyc = Math.max(0, Math.floor(tt2 / 4.2)), bp = ((tt2 % 4.2) + 4.2) % 4.2, list = BUBS[u], bb = list[cyc % list.length];
    list.forEach(b => b.visible = false);
    // the androids fall silent before the owner takes off, so no phrase covers the flying car
    const hush = OW2 + SH2 + 9.4 - t;
    bb.visible = up2 && tt2 > 0 && bp > 1.2 && bp < 3.4 && a.g.visible && hush > 0 && !(u === 2 && t > OW2 + SH2 + 1 && t < OW2 + SH2 + 10); if (bb.visible) { bb.position.set(x, 3.9, z); bb.material.opacity = Math.min(1, (bp - 1.2) / .2, hush / .4); }
  });
  // citizens, customers, traffic
  crowd.forEach(c => { const L = routeLen(c.r); const s = ((t * c.speed + c.off * L) % L); const [x, z] = routeAt(c.r, s); const [x2, z2] = routeAt(c.r, Math.max(0, s - .1)); c.h.g.position.set(x, .16, z); turn(c.h, x - x2, z - z2, dt); animate(c.h, dt, c.speed, t); });
  const tc = t - ARR[0] - 1.7, loop = Math.floor(tc / P), lt = tc - loop * P;
  divs.forEach((h, i) => { const ll = loopTime(t, ARR[0] + 1.7 + (i % 2) * 1.6, i >> 1, -15.7, 11.3); const on = ll !== null && t < END; h.g.visible = on; if (!on) return; const [x, z, vx, vz] = track(CUST, ll); h.g.position.set(x, groundY(x, z), z); const sp = Math.hypot(vx, vz); if (sp > .05) turn(h, vx, vz, dt); animate(h, dt, sp, t, {look: ll > 5.6 && ll < 7 ? .4 : 0}); });
  exits.forEach((h, i) => { const ll = loopTime(t, ARR[0] + 1.7 + 13.4 + (i % 2) * 1.6, i >> 1, 0, 23.0); const on = ll !== null && t > POP[1] + 1 && t < END; h.g.visible = on; if (!on) return; const [x, z, vx, vz] = track(EXITR, ll); h.g.position.set(x, groundY(x, z), z); const sp = Math.hypot(vx, vz); turn(h, vx, vz, dt); animate(h, dt, sp, t); });
  CARS.forEach(pool => pool.forEach(c => c.g.visible = false));
  TRIPS.forEach(tr => { const s = (t - tr.ts) * TRAFFIC_V; if (s < 0 || s > tr.L) return; const c = CARS[tr.ri][tr.k % 6]; const R = ROADS[tr.ri]; const [x, z] = routeAt(R, s), [xa, za] = routeAt(R, Math.max(0, s - 1.4)), [xb, zb] = routeAt(R, Math.min(tr.L, s + 1.4)); c.g.visible = true; c.g.position.set(x, .06, z); c.g.rotation.y = Math.atan2(-(zb - za), xb - xa); });
  CARTS.forEach((c, i) => { const on = t > POP[5] + .5 && t < END; c.visible = on; if (!on) return; const k = ((t / 7) + i / 2) % 1; const segs = CART_PATH.length - 1; const f = k * segs, j = Math.min(segs - 1, Math.floor(f)), r = f - j; const a = CART_PATH[j], b = CART_PATH[j + 1]; const cx = a[0] + (b[0] - a[0]) * r; c.position.set(cx, cartY(cx), a[1] + (b[1] - a[1]) * r); c.rotation.y = Math.atan2(b[0] - a[0], b[1] - a[1]) - Math.PI / 2; });
  { const vp = vanPose(t); VAN.visible = !!vp; if (vp) { VAN.position.set(vp[0], vp[3], vp[1]); VAN.rotation.y = vp[2]; } VAN_GATE.scale.y = 1 - .96 * vanGate(t); VAN_BLINK(vanBlink(t)); }
  PROD_GATE.scale.y = 1 - .96 * Math.min(1, Math.max(0, (t - POP[5] + .4) / 1.0));   // production opens its gate for the carts as logistics is upgraded
  // speech bubbles never leave the frame
  cam.updateMatrixWorld();
  const hw = (cam.right - cam.left) / 2 / cam.zoom, hh = (cam.top - cam.bottom) / 2 / cam.zoom;
  SPEECH.forEach(sp2 => { if (!sp2.visible) return; const v = sp2.position.clone().project(cam); if (Math.abs(v.x) > 1.0 || Math.abs(v.y) > 1.0) { sp2.visible = false; return; } const mx = 1 - sp2.scale.x / 2 / hw - .02, my = 1 - sp2.scale.y / 2 / hh - .03; const cx = Math.max(-mx, Math.min(mx, v.x)), cy = Math.max(-my, Math.min(my, v.y)); if (cx !== v.x || cy !== v.y) { v.x = cx; v.y = cy; sp2.position.copy(v.unproject(cam)); } });
  const veil = t > END ? Math.min(1, (t - END) / .9) : t < .7 ? 1 - t / .7 : 0;
  $('#c3-veil').style.opacity = veil.toFixed(3);
}

// ================================================================ loop
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
let clockT = 0, visible = true, seen = 1, prev = performance.now(), frozen = false, ended = false;
// visits for the portal: the same anonymous browser number as site.js, no cookies
const sent = {};
const sendEvent = (kind, once) => { if (once && sent[kind]) return; sent[kind] = 1; let vid = ''; try { vid = localStorage.getItem('mg_vid') || ''; } catch {} if (!vid) return; fetch('/api/event', {method: 'POST', headers: {'content-type': 'application/json'}, body: JSON.stringify({kind, vid})}).catch(() => {}); };
const botOpen = () => { const b = document.getElementById('bot'); return !!b && !b.hidden; };   // while the consultant is open, the city waits
new IntersectionObserver(es => { visible = es[0].isIntersecting; seen = es[0].intersectionRatio; }, {threshold: [0, .25, .45, .7, 1]}).observe(stage);
const T_IMP = OW2 + SH2 + 10.2 + FLY_END, HOLD = T_IMP + .45;   // the car hits the screen
// the end: the glass cracks, the shards fall away, a full panel opens from the impact point,
// and the marketing android climbs out of the city into the panel next to the button
let crashed = false, endT = 0, stepDone = {}, IMPACT = [.5, .5];
function crash(on) {
  crashed = on; endT = 0; stepDone = {}; const el = $('#c3-crash'); el.hidden = !on; stage.classList.remove('shake');
  if (!on) { el.innerHTML = ''; $('#c3-bumper').hidden = true; return; }
  const W = 1000, H = 600, cx = Math.min(850, Math.max(150, HIT[0] * W)), cy = Math.min(480, Math.max(120, HIT[1] * H)); IMPACT = [cx / W, cy / H];
  // glass hit by a car: an empty black hole, a white ring of crushed crumbs, then finer-to-larger shards and long cracks to the edges
  const R0 = Math.random, sy = .6 * stage.clientWidth / Math.max(1, stage.clientHeight), TAU = Math.PI * 2;
  const pt = (a, r) => [cx + Math.cos(a) * r, cy + Math.sin(a) * r * sy];
  const S = pts => pts.map(q => q[0].toFixed(1) + ',' + q[1].toFixed(1)).join(' ');
  const NB = 48, a0 = R0() * TAU, ANG = [...Array(NB)].map((_, i) => a0 + i * TAU / NB + (R0() - .5) * .07);
  // zones: rays used (every n-th base ray) and ring radii; each zone starts on the last ring of the one before
  const ZONES = [{step: 1, rings: [40, 47, 55, 64, 74, 86, 100, 116]}, {step: 2, rings: [116, 138, 164, 194, 230]}, {step: 4, rings: [230, 290, 370, 480, 640, 1400]}];
  const RAD = ZONES.map(z => ANG.map(() => z.rings.map((r, k) => r * (k ? .84 + R0() * .32 : 1)))), BEND = ZONES.map(z => ANG.map(() => z.rings.map(() => (R0() - .5) * .1 * z.step)));
  const VZ = (zi, i, k) => { const z = ZONES[zi], ii = ((i % NB) + NB) % NB; if (k === 0 && zi > 0) return VZ(zi - 1, ii, ZONES[zi - 1].rings.length - 1); return pt(ANG[ii] + BEND[zi][ii][k], k === 0 ? z.rings[0] * (.9 + .2 * ((ii * 7) % 5) / 4) : RAD[zi][ii][k]); };
  let polys = '', defs = '';
  ['#262a33', '#15161b', '#2c303b', '#101115', '#20232b'].forEach((c, i) => { defs += `<linearGradient id="c3gs${i}" x1="0" y1="0" x2="${R0() > .5 ? 1 : 0}" y2="1"><stop offset="0" stop-color="${c}"/><stop offset=".5" stop-color="#07080a"/><stop offset="1" stop-color="${c}"/></linearGradient>`; });
  defs += `<radialGradient id="c3core"><stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset=".28" stop-color="#fff" stop-opacity=".0"/><stop offset=".42" stop-color="#eef3fb" stop-opacity=".75"/><stop offset=".7" stop-color="#dfe7f3" stop-opacity=".25"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient>`;
  const shard = (pts, k, zi) => {
    const p2 = S(pts);
    if (zi === 0) { const L = 150 + Math.floor(R0() * 95); polys += `<polygon class="c3-shard" data-k="${k}" points="${p2}" fill="rgb(${L},${L + 3},${L + 9})" stroke="rgba(255,255,255,.9)" stroke-width=".7" stroke-linejoin="miter"/>`; return; }   // crumbs: tiny, bright
    const L2 = 34 + Math.floor(R0() * 46), fill = zi === 1 && R0() < .5 ? `rgb(${L2},${L2 + 3},${L2 + 9})` : `url(#c3gs${Math.floor(R0() * 5)})`;
    polys += `<g class="c3-shard" data-k="${k}"><polygon points="${p2}" fill="none" stroke="rgba(220,235,255,.16)" stroke-width="5" stroke-linejoin="round"/><polygon points="${p2}" fill="${fill}" stroke="rgba(255,255,255,${(.6 + R0() * .35).toFixed(2)})" stroke-width="${(zi === 1 ? .9 : 1.1 + R0() * 1.1).toFixed(1)}" stroke-linejoin="miter"/></g>`;
  };
  ZONES.forEach((z, zi) => {
    for (let i = 0; i < NB; i += z.step) {
      let k = 0;
      while (k < z.rings.length - 1) {
        let k2 = k + 1; if (zi === 2 && k > 0 && k2 < z.rings.length - 1 && R0() < .3) k2++;
        const inner = []; if (k === 0) { const ps = zi ? ZONES[zi - 1].step : z.step; for (let q = 0; q <= z.step; q += ps) inner.push(VZ(zi, i + q, 0)); } else inner.push(VZ(zi, i, k), VZ(zi, i + z.step, k));
        const outerR = [VZ(zi, i + z.step, k2), VZ(zi, i, k2)], midR = k2 > k + 1 ? [VZ(zi, i + z.step, k + 1)] : [], midL = k2 > k + 1 ? [VZ(zi, i, k + 1)] : [];
        const poly = [...inner, ...midR, ...outerR, ...midL];
        if (poly.length === 4 && R0() < (zi === 0 ? .5 : .6)) { const [a, b, c, d] = poly; if (R0() < .5) { shard([a, b, c], k, zi); shard([a, c, d], k, zi); } else { shard([a, b, d], k, zi); shard([b, c, d], k, zi); } }
        else shard(poly, k + zi * 10, zi);
        k = k2;
      }
    }
  });
  // the hole: empty and black, with a ragged rim
  const hole = [...Array(28)].map((_, i) => pt(i / 28 * TAU, 40 * (.82 + R0() * .3)));
  polys += `<polygon class="c3-shard" data-k="0" points="${S(hole)}" fill="#000" stroke="rgba(255,255,255,.95)" stroke-width="1.4" stroke-linejoin="miter"/>`;
  for (let i = 0; i < 22; i++) {   // long cracks streaming out of the crushed ring, some with a branch
    const a = R0() * TAU; let r = 100 + R0() * 30, aa = a, d = `M${S([pt(aa, r)])}`, br = '';
    for (let q = 0; q < 6; q++) { r += 50 + R0() * 120; aa += (R0() - .5) * .12; d += ` L${S([pt(aa, r)])}`; if (q === 2 && R0() < .6) { const ab = aa + (R0() < .5 ? 1 : -1) * (.15 + R0() * .25); br = `M${S([pt(aa, r)])} L${S([pt(ab, r + 90 + R0() * 120)])} L${S([pt(ab + (R0() - .5) * .2, r + 220 + R0() * 160)])}`; } }
    polys += `<g class="c3-shard" data-k="20"><path d="${d} ${br}" fill="none" stroke="rgba(220,235,255,.2)" stroke-width="4"/><path d="${d} ${br}" fill="none" stroke="rgba(255,255,255,.9)" stroke-width="${(.7 + R0() * .7).toFixed(1)}"/></g>`;
  }
  polys += `<ellipse class="c3-coreglow" cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" rx="150" ry="${(150 * sy).toFixed(1)}" fill="url(#c3core)"/>`;
  el.innerHTML = `<svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="none"><defs>${defs}</defs>${polys}</svg>`; $('#c3-bumper').hidden = true;
  void stage.offsetWidth; stage.classList.add('shake');
}
function shatter() {   // one or two shards come loose first, then more and more; each falls with gravity and fades at the bottom
  const cg = $('#c3-crash').querySelector('.c3-coreglow'); if (cg) { cg.style.transition = 'opacity 1.4s ease .8s'; cg.style.opacity = '0'; }
  const P = [...$('#c3-crash').querySelectorAll('.c3-shard')], N = P.length, TOTAL = 4.6;
  const key = new Map(P.map(p => [p, Math.random() + (+p.dataset.k < 7 ? -.35 : 0)])); P.sort((x, y) => key.get(x) - key.get(y));   // the crushed core tends to crumble first
  P.forEach((p, i) => { const d = (TOTAL * Math.pow(i / N, .4)).toFixed(2), dur = (1.6 + Math.random() * .5).toFixed(2);
    p.style.transition = `transform ${dur}s cubic-bezier(.45,0,.85,.4) ${d}s, opacity .7s ease-in ${(+d + +dur - .6).toFixed(2)}s`;
    p.style.transform = `translate(${((Math.random() - .5) * 140).toFixed(0)}px, ${(700 + Math.random() * 250).toFixed(0)}px) rotate(${((Math.random() - .5) * 110).toFixed(0)}deg)`; p.style.opacity = '0'; });
}
const AT = () => `${(IMPACT[0] * 100).toFixed(1)}% ${(IMPACT[1] * 100).toFixed(1)}%`;
function preparePanel() { const e = $('#c3-end'); e.classList.remove('reveal'); e.style.clipPath = `circle(0% at ${AT()})`; e.hidden = false; }   // laid out but fully clipped
function revealPanel(animated) {
  const e = $('#c3-end'); e.hidden = false;
  if (!animated) { e.classList.remove('reveal'); e.style.clipPath = 'none'; return; }
  void e.offsetWidth; e.classList.add('reveal'); e.style.clipPath = `circle(150% at ${AT()})`;
}
function resetEnd() {
  crash(false); ended = false; HIDE_A0 = false; idleT = 0; stage.classList.remove('done'); Object.keys(DP).forEach(key => delete DP[key]); walkPh = 0;
  const e = $('#c3-end'); e.hidden = true; e.classList.remove('reveal'); e.style.clipPath = '';
  $('#c3-autoN').textContent = '20'; $('#c3-endbox').classList.remove('on', 'gag'); const f = $('#c3-fly'); f.hidden = true; f.classList.remove('landed', 'gag');
  gagT = -1; SHADES.visible = STICK.visible = false; TIPG.material.opacity = 0; DANCER.eyeG.visible = false; DANCER.happy.visible = true;
  if (WASH.mode === 1) { WASH.mode = 2; WASH.t = 0; }
}
function showEnd(on) { if (on) { stage.classList.add('done'); revealPanel(false); $('#c3-endbox').classList.add('on'); ended = true; $('#c3-fly').hidden = false; finPlace(99); $('#c3-fly').classList.add('landed'); } else resetEnd(); }
$('#c3-again').addEventListener('click', () => { clockT = 0; resetEnd(); sendEvent('replay'); });
$('#c3-restart').addEventListener('click', () => { clockT = 0; resetEnd(); sendEvent('replay'); });
// the dancing android
const R2 = new THREE.WebGLRenderer({canvas: $('#c3-dancer'), antialias: true, alpha: true}); R2.setPixelRatio(Math.min(devicePixelRatio || 1, 2)); R2.outputEncoding = THREE.sRGBEncoding; R2.setClearColor(0x000000, 0);
const dScene = new THREE.Scene(); dScene.add(new THREE.HemisphereLight('#FFF6EA', '#8C7A6A', .95)); { const k2 = new THREE.DirectionalLight('#FFFFFF', .9); k2.position.set(2, 5, 6); dScene.add(k2); }
const DANCER = android(0); scene.remove(DANCER.g); dScene.add(DANCER.g); DANCER.g.position.set(0, 0, 0); DANCER.g.scale.setScalar(1); DANCER.wand.visible = false; DANCER.happy.visible = true; DANCER.eyeG.visible = false;
// the finale gag: black sunglasses and a small silver flash stick (hidden until the countdown runs out)
const GAG = {eyes: .3, reach: .3, glass: .75, show: .85, carry: 1.35, on: 1.8, down: 1.95, pocket: 2.4, stick: 2.8, raise: 3.3, glint: 3.6, flash: 3.75, white: 4.15, restart: 4.55};
const SHADES = grp(0, 0, 0, DANCER.g); SHADES.visible = false;
{ const L = mat('#08090C', {r: .1, m: .6}), F = mat('#040405', {r: .35}), S = mat('#FFFFFF', {basic: true, t: true, o: .6});
  box(.66, .055, .06, F, 0, .09, 0, SHADES);   // the top bar
  [-1, 1].forEach(s => { box(.27, .17, .045, L, s * .155, .02, 0, SHADES); const gl = plane(.035, .19, S, s * .155 - .05, .025, .024, SHADES); gl.rotation.z = -.6;   // a lens with a glint
    const tg = grp(s * .32, .08, 0, SHADES); tg.rotation.y = s * .22; box(.03, .035, .42, F, 0, 0, -.21, tg); }); }
const STICK = grp(0, -.02, 0, DANCER.arms[1].hand); STICK.visible = false;
{ const Sv = mat('#E8ECF2', {r: .25, m: .3, e: '#3A3F48'}); cyl(.022, .022, .46, Sv, 0, .16, 0, STICK, 12); cyl(.03, .03, .16, mat('#16171C', {r: .4}), 0, -.01, 0, STICK, 12); cyl(.036, .026, .05, Sv, 0, .41, 0, STICK, 12); sph(.03, mat('#EAF6FF', {basic: true}), 0, .44, 0, STICK, 12); }
const TIPG = new THREE.Sprite(new THREE.SpriteMaterial({map: glowTex, color: '#FFFFFF', transparent: true, opacity: 0, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending, toneMapped: false})); TIPG.position.set(0, .45, 0); STICK.add(TIPG);
// arm angles for the gag (shoulder x, z and elbow), found once with a small reach search and written down
const GAGP = {breast: {x: -.51, z: -.96, e: -1.11}, show: {x: -1.8, z: -.39, e: -.24}, temple: {x: -2.1, z: .23, e: -.78}, pocket: {x: 1.17, z: .1, e: -1.52}, raise: {x: -1.27, z: .18, e: -1.14}, raise2: {x: -2.2, z: .16, e: -.16}};   // the right hand: into the breast pocket, out in front, at the temple, behind the hip, raised, a bit higher
let gagT = -1;
const WASH = {mode: 0, t: 0, x: 0, y: 0};   // 0 off, 1 the flash grows to full white, 2 the white fades and the film shows through
const dCam = new THREE.PerspectiveCamera(30, 1, .1, 50); let dW = 0, dH = 0, FOOT = [.5, .9], BODY_H = .6, HAND = [.5, .1];
function sizeDancer() {
  const sl = $('#c3-slot'), w = sl.offsetWidth, h = sl.offsetHeight; if (!w || !h) return false;
  if (w !== dW || h !== dH) {
    dW = w; dH = h; const f = $('#c3-fly'); f.style.width = w + 'px'; f.style.height = h + 'px'; R2.setSize(w, h, false); dCam.aspect = w / h; dCam.updateProjectionMatrix();
    dCam.position.set(0, 1.45, 7.6); dCam.lookAt(0, 1.15, 0); dCam.updateMatrixWorld();
    const pf = new THREE.Vector3(0, 0, 0).project(dCam), ph = new THREE.Vector3(0, 2.2, 0).project(dCam);
    FOOT = [(pf.x + 1) / 2, (1 - pf.y) / 2]; BODY_H = (ph.y - pf.y) / 2; const pk = new THREE.Vector3(0, 2.36, 0).project(dCam); HAND = [(pk.x + 1) / 2, (1 - pk.y) / 2];
  }
  return true;
}
function slotRect() { const s1 = stage.getBoundingClientRect(), r = $('#c3-slot').getBoundingClientRect(); return [r.left - s1.left, r.top - s1.top]; }
// the finale android climbed over the top edge of the panel like over a fence: it hangs, drops, walks to the button
const FIN = {drop: 6.3, hang: 6.85, fall: 8.7, land: 9.25, walk: 9.7, present: 11.2};
function finPlace(e) {   // returns the pose name and its progress, and moves the android box
  if (!sizeDancer()) return null;
  const [sx, sy] = slotRect(), f = $('#c3-fly'), hangX = Math.max(10, sx - dW * 1.05), hangY = 7 - HAND[1] * dH;
  const walkD = sx - hangX, walkT = walkD > 20 ? Math.min(2.4, walkD / 150) : 0, endWalk = FIN.walk + walkT;
  const set = (x, y) => { f.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)`; };
  const cl = v => Math.min(1, Math.max(0, v));
  if (e < FIN.hang) { const k = cl((e - FIN.drop) / (FIN.hang - FIN.drop)); set(hangX, hangY - dH * (1 - back(k)) * .9); return ['hang', k]; }
  if (e < FIN.fall) { set(hangX, hangY); return ['hang', 1]; }
  if (e < FIN.land) { const k = cl((e - FIN.fall) / (FIN.land - FIN.fall)); set(hangX, hangY + (sy - hangY) * k * k); return ['fall', k]; }
  if (e < FIN.walk) { set(hangX, sy); return ['land', cl((e - FIN.land) / (FIN.walk - FIN.land))]; }
  if (e < endWalk) { const k = cl((e - FIN.walk) / walkT); set(hangX + walkD * k, sy); return ['walk', k]; }
  set(sx, sy); return ['dance', e - endWalk];
}
const DP = {}; let walkPh = 0;
function dance(t, dt, mode, k) {
  if (!sizeDancer()) return;
  const col = getComputedStyle($('#c3-end')).flexDirection === 'column', A = DANCER, ph = t % 8, beat = t * Math.PI * 2.2, cl = v => Math.min(1, Math.max(0, v));
  const T = {gx: 0, gy: 0, gz: 0, by: 0, cs: 1, py: 0, cy: 0, hx: 0, hy: 0, hz: 0, a0x: 0, a0z: -.06, a0s: 1, e0: -.1, a1x: 0, a1z: .06, a1s: 1, e1: -.1, l0h: 0, l0k: 0, l1h: 0, l1k: 0};
  if (mode === 'hang') {   // stretchy cartoon arms holding the fence, legs dangling and kicking
    T.a0z = -(Math.PI - .3); T.a1z = Math.PI - .3; T.a0s = T.a1s = 1.75;
    T.gz = Math.sin(t * 2.6) * .07 * k; T.hx = .25; T.hz = Math.sin(t * 2.6 + .6) * .1;
    [0, 1].forEach(i => { const sw = Math.sin(t * 5 + i * Math.PI); T['l' + i + 'h'] = .35 * sw * k; T['l' + i + 'k'] = .3 + .35 * Math.max(0, sw) * k; });
    const wv = k >= 1 ? smooth(cl((Math.sin(t * 1.2) - .35) / .4)) : 0;   // now and then a wave with one hand
    T.a1z = (Math.PI - .3) * (1 - wv) + (1.9 + Math.sin(t * 10) * .35) * wv; T.a1s = 1.75 * (1 - wv) + wv; T.e1 = -.4 * wv;
  } else if (mode === 'fall') { T.a0z = -(2.3 + Math.sin(t * 16) * .15); T.a1z = 2.3 + Math.sin(t * 16 + 1) * .15; T.l0h = T.l1h = -.7; T.l0k = T.l1k = 1.1; T.hx = -.2; }
  else if (mode === 'land') { const q = Math.sin(cl(k) * Math.PI); T.cs = 1 - .16 * q; T.by = -.1 * q; T.a0z = -1.3 * q; T.a1z = 1.3 * q; T.l0h = T.l1h = -.5 * q; T.l0k = T.l1k = 1.0 * q; }
  else if (mode === 'walk') {
    walkPh += dt * 2.4 * 2.3; const p = walkPh; T.gy = Math.PI / 2 * cl(k * 5) * cl((1 - k) * 5);
    T.l0h = Math.sin(p) * .55; T.l1h = Math.sin(p + Math.PI) * .55; T.l0k = Math.max(0, Math.sin(p - .9)) * .9; T.l1k = Math.max(0, Math.sin(p + Math.PI - .9)) * .9;
    T.a0x = Math.sin(p + Math.PI) * .5; T.a1x = Math.sin(p) * .5; T.by = Math.abs(Math.cos(p)) * .05;
  } else if (mode === 'gag') {   // the countdown ran out: sunglasses on, the stick out, raise it, flash
    const g = k, arm = (i, p) => { T['a' + i + 'x'] = p.x; T['a' + i + 'z'] = p.z; T['e' + i] = p.e; };
    if (g >= GAG.reach && g < GAG.down) arm(1, GAGP[g < GAG.show ? 'breast' : g < GAG.carry ? 'show' : 'temple']);   // one hand: the glasses come out of the breast pocket, are shown, go on
    if (g >= GAG.on && g < GAG.on + .5) T.hx = .16 * Math.sin((g - GAG.on) / .5 * Math.PI);   // a cool little nod
    if (g >= GAG.pocket) arm(1, GAGP[g < GAG.stick ? 'pocket' : g < GAG.raise ? 'raise' : 'raise2']);
  } else {
    const point = () => { if (col) { T.a1x = -.9; T.a1z = .45; T.hx = .35; } else { T.a1z = 1.45; T.hy = .45; } };
    if (ph < 2) { point(); T.e1 = Math.sin(beat * 2) * .08; T.a0x = -.35 + Math.sin(beat) * .25; T.a0z = -.15; T.by = Math.abs(Math.sin(beat)) * .06; }
    else if (ph < 4) { T.a0z = -(2.5 + Math.sin(beat * 2) * .35); T.a1z = 2.5 + Math.sin(beat * 2 + 1) * .35; T.e0 = T.e1 = -.3; const b = Math.abs(Math.sin(beat)); T.by = b * .18; T.l0h = T.l1h = -.3 * (1 - b); T.l0k = T.l1k = .55 * (1 - b); }
    else if (ph < 6) { T.py = Math.sin(beat) * .35; T.cy = -Math.sin(beat) * .3; T.hz = Math.sin(beat) * .15; T.a0x = -1.2 + Math.sin(beat) * .6; T.a1x = -1.2 + Math.sin(beat + Math.PI) * .6; T.a0z = -.3; T.a1z = .3; T.e0 = T.e1 = -1.2; T.by = Math.abs(Math.sin(beat)) * .1; }
    else { T.gy = smooth(cl((ph - 6) / 1.0)) * Math.PI * 2; point(); T.e1 = -.6 + Math.max(0, Math.sin(beat * 2)) * .6; T.a0z = -.4; }
  }
  // ease every joint towards its target (the spin is eased the short way round, so it never unwinds)
  const a = 1 - Math.exp(-dt * (mode === 'fall' ? 18 : 13));
  Object.keys(T).forEach(key => { if (DP[key] === undefined) { DP[key] = T[key]; return; } let d = T[key] - DP[key]; if (key === 'gy') d = Math.atan2(Math.sin(d), Math.cos(d)); DP[key] += d * a; });
  A.g.rotation.set(DP.gx, DP.gy, DP.gz); A.body.position.y = DP.by; A.chest.scale.y = DP.cs; A.pelvis.rotation.y = DP.py; A.chest.rotation.y = DP.cy; A.head.rotation.set(DP.hx, DP.hy, DP.hz);
  A.arms.forEach((Ar, i) => { Ar.sh.rotation.set(DP['a' + i + 'x'], 0, DP['a' + i + 'z']); Ar.sh.scale.y = DP['a' + i + 's']; Ar.el.rotation.x = DP['e' + i]; });
  A.legs.forEach((L, i) => { L.hip.rotation.x = DP['l' + i + 'h']; L.knee.rotation.x = DP['l' + i + 'k']; L.foot.rotation.x = -DP['l' + i + 'k'] * .35; });
  A.ring.scale.setScalar(1 + Math.sin(t * 4) * .15);
  if (mode === 'gag') gagProps(k);
  R2.render(dScene, dCam);
}
const _v = new THREE.Vector3(), _w = new THREE.Vector3(), _q = new THREE.Quaternion(), _q2 = new THREE.Quaternion(), _q3 = new THREE.Quaternion(), Q0 = new THREE.Quaternion(), TILT_Q = new THREE.Quaternion().setFromEuler(new THREE.Euler(.38, 0, -.12));
function gagProps(g) {
  const A = DANCER, cl = v => Math.min(1, Math.max(0, v)); A.g.updateMatrixWorld(true); A.g.getWorldQuaternion(_q2);
  if (g >= GAG.eyes && g < GAG.on && !A.eyeG.visible) { A.eyeG.visible = true; A.happy.visible = false; }   // a serious look first
  if (g >= GAG.on && A.eyeG.visible) A.eyeG.visible = false;   // then only the dark lenses
  // the glasses: taken out of the breast pocket by one hand (held by the right end of the frame), shown, carried onto the face
  SHADES.visible = g >= GAG.glass;
  if (SHADES.visible) {
    A.arms[1].hand.getWorldPosition(_v); A.g.worldToLocal(_v); _v.x -= .2; _v.y += .03; _v.z += .07;
    A.head.localToWorld(_w.set(0, .005, .425)); A.g.worldToLocal(_w);
    A.head.getWorldQuaternion(_q); _q.premultiply(_q3.copy(_q2).invert());
    const c = smooth(cl((g - GAG.carry - .05) / (GAG.on - GAG.carry - .05)));
    SHADES.position.lerpVectors(_v, _w, c); SHADES.quaternion.slerpQuaternions(Q0, _q, c); SHADES.scale.setScalar(back(cl((g - GAG.glass) / .18)));
  }
  // the stick: pulled from behind the hip, held up and tilted towards the viewer
  STICK.visible = g >= GAG.stick;
  if (STICK.visible) {
    A.arms[1].hand.getWorldQuaternion(_q); STICK.quaternion.copy(_q.invert()).multiply(_q2).multiply(TILT_Q); STICK.scale.setScalar(back(cl((g - GAG.stick) / .2)));
    const gl = g >= GAG.glint ? (g < GAG.flash ? Math.sin((g - GAG.glint) / (GAG.flash - GAG.glint) * Math.PI) * .9 : 1) : 0;
    TIPG.material.opacity = gl; TIPG.scale.setScalar(g < GAG.flash ? .3 : .3 + Math.pow(cl((g - GAG.flash) / (GAG.white - GAG.flash)), 1.6) * 7);
    if (g >= GAG.flash && !WASH.mode) {   // the flash starts at the tip, on the page
      TIPG.getWorldPosition(_v).project(dCam); const r = $('#c3-fly').getBoundingClientRect();
      WASH.x = r.left + (_v.x + 1) / 2 * r.width; WASH.y = r.top + (1 - _v.y) / 2 * r.height; WASH.mode = 1; const w = $('#c3-wash'); w.hidden = false; w.style.opacity = '1';
    }
  }
}
function washStep(dt) {   // the white: a circle of light grows from the stick to the whole screen, holds, then fades as the film starts
  if (!WASH.mode) return; const w = $('#c3-wash');
  if (WASH.mode === 1) {
    const k = Math.min(1, Math.max(0, (gagT - GAG.flash) / (GAG.white - GAG.flash)));
    if (k >= 1) { if (w.style.background !== 'rgb(255, 255, 255)') w.style.background = '#fff'; return; }
    const D = Math.hypot(innerWidth, innerHeight), r = 14 + Math.pow(k, 2.2) * D * 1.15;
    w.style.background = `radial-gradient(circle at ${WASH.x.toFixed(0)}px ${WASH.y.toFixed(0)}px, #fff ${(r * .5).toFixed(0)}px, rgba(255,255,255,.8) ${(r * .75).toFixed(0)}px, rgba(255,255,255,0) ${r.toFixed(0)}px)`;
    return;
  }
  WASH.t += dt; const HOLDW = .35, FADE = 1.6, o = 1 - smooth(Math.min(1, Math.max(0, (WASH.t - HOLDW) / FADE)));
  w.style.background = '#fff'; w.style.opacity = o.toFixed(3);
  if (WASH.t >= HOLDW + FADE) { WASH.mode = 0; w.hidden = true; w.style.opacity = '0'; }
}
function endSeq(dt, now) {
  const once = (key, at, fn) => { if (endT >= at && !stepDone[key]) { stepDone[key] = 1; fn(); } };
  once('panel', 0, () => { revealPanel(false); HIDE_A0 = true; stage.classList.add('done'); });   // the end panel waits under the black glass
  once('fall', 1.0, shatter);
  once('text', 1.2, () => $('#c3-endbox').classList.add('on'));
  once('clear', 8.6, () => { $('#c3-crash').hidden = true; });
  once('show', FIN.drop, () => { $('#c3-fly').hidden = false; });
  if (endT >= FIN.drop) { const r = finPlace(endT); if (r) { if (r[0] === 'dance') { if (!stepDone.say) { stepDone.say = 1; $('#c3-fly').classList.add('landed'); ended = true; } if (gagT >= 0) dance(gagT, dt, 'gag', gagT); else dance(r[1], dt, 'dance', 0); } else dance(endT, dt, r[0], r[1]); } }
}
let HIDE_A0 = false, idleT = 0, overBox = false;
stage.addEventListener('pointerdown', () => { idleT = 0; });
$('#c3-endbox').addEventListener('pointerenter', () => { overBox = true; }); $('#c3-endbox').addEventListener('pointerleave', () => { overBox = false; });
function frame(now) {
  requestAnimationFrame(frame);
  if (!visible || frozen || botOpen()) { if (!frozen && gagT >= 0) { clockT = 0; resetEnd(); } if (WASH.mode) washStep(9); prev = now; return; }   // scrolled away mid-gag: skip to the new start
  const dt = Math.min(.05, (now - prev) / 1000); prev = now;
  washStep(dt);
  if (reduce) { if (!ended) { clockT = HOLD; update(HOLD, dt, HOLD); R.render(scene, cam); showEnd(true); } dance(0, dt, 'dance', 0); return; }
  if (!crashed) { clockT += dt; if (clockT >= T_IMP) { update(clockT, dt, clockT); R.render(scene, cam); crash(true); sendEvent('city_end', true); } }
  else { endT += dt; clockT = Math.min(HOLD, clockT + dt);
    // nobody pressed anything for 20 seconds on the end panel: play the story again (paused while the pointer rests on the text and buttons).
    // The countdown is part of the panel from the start, so nothing moves when it begins.
    if (endT > 1.2) {
      if (gagT >= 0) { gagT += dt; if (gagT >= GAG.restart) { clockT = 0; resetEnd(); return; } }   // the gag plays out, then the film starts under the white
      else {
        if (!overBox) idleT += dt;
        if (idleT >= 20) {
          if (seen >= .45 && stepDone.say) { gagT = 0; $('#c3-fly').classList.add('gag'); $('#c3-endbox').classList.add('gag'); }
          else { clockT = 0; resetEnd(); return; }
        }
        const left = String(Math.max(1, Math.ceil(20 - idleT))), an = $('#c3-autoN');   // the countdown to the replay
        if (an.textContent !== left) an.textContent = left;
      }
    } }
  if (!crashed) { update(clockT, dt, clockT); R.render(scene, cam); }
  if (crashed) endSeq(dt, now);
}
document.body.appendChild($('#c3-wash'));
update(0, .016, 0); R.render(scene, cam); $('#c3-load').hidden = true;
window.__city = {cam, dancer: DANCER, gag: () => { idleT = 20; }, gagT: () => gagT, wash: () => WASH.mode, step: t => { frozen = true; update(t, 1 / 60, t); const v = SUPER.position.clone().project(cam); return [...SUPER.quaternion.toArray(), v.x, v.y, SUPER.scale.x]; }, seek: v => { clockT = v; resetEnd(); frozen = false; }, speech: () => SPEECH.map(s => [s.visible, +s.position.x.toFixed(1), +s.position.y.toFixed(1), +s.position.z.toFixed(1), +s.scale.x.toFixed(2), s.material.opacity]), bump: () => { const el = $('#c3-bumper'); return [el.hidden, el.style.left, el.style.top, el.style.width, el.style.height, SUPER.scale.x, stage.clientWidth, stage.clientHeight, (cam.right - cam.left) / cam.zoom, (cam.top - cam.bottom) / cam.zoom]; }, info: () => ({AR, SH, AR2, SH2, L_IN2, L_IN, L_OUT, L_MG, TMG, TMGA, tEng: ARR[0] - 9.5, gap: ARR[0] - 9.5 - (TMGA + 9.6), SIGN_T, T, OW2}), render: () => R.render(scene, cam),
  probe: (t, day) => { frozen = true; update(t, .05, (day ? 0 : T) + t); const P2 = []; const add = (name, o, kind) => { if (!o.visible) return; let v = o; while (v) { if (!v.visible) return; v = v.parent; } const w = o.getWorldPosition(new THREE.Vector3()); P2.push([name, kind, +w.x.toFixed(2), +w.z.toFixed(2), +w.y.toFixed(2)]); };
    add('engineer', engineer.g, 'h'); andr.forEach((a, i) => add('android' + i, a.g, 'h')); crowd.forEach((c, i) => add('walker' + i, c.h.g, 'h')); divs.forEach((h, i) => add('customer' + i, h.g, 'h')); exits.forEach((h, i) => add('exit' + i, h.g, 'h')); add('owner', owner.g, 'h');
    CARS.forEach((pool, ri) => pool.forEach((c, k) => add('car' + ri + '_' + k, c.g, 'c'))); add('sedan', SEDAN, 'c'); add('super', SUPER, 'c'); add('van', VAN, 'c'); CARTS.forEach((c, i) => add('cart' + i, c, 'c'));
    return P2; },
  look: t => { frozen = true; update(t, .05, t); cam.updateMatrixWorld(); const out = []; const add = (name, o) => { let v = o, vis = true; while (v) { if (!v.visible) { vis = false; break; } v = v.parent; } const w = o.getWorldPosition(new THREE.Vector3()), n = w.clone().project(cam); out.push([name, vis, +w.x.toFixed(2), +w.z.toFixed(2), +n.x.toFixed(3), +n.y.toFixed(3)]); };
    add('engineer', engineer.g); andr.forEach((a, i) => add('android' + i, a.g)); crowd.forEach((c, i) => add('walker' + i, c.h.g)); divs.forEach((h, i) => add('customer' + i, h.g)); exits.forEach((h, i) => add('exit' + i, h.g)); add('owner', owner.g); add('super', SUPER); out.push(['q', SUPER.quaternion.toArray().map(v => +v.toFixed(3)), SUPER.scale.x, SUPER.position.y]); return out; },
  update: (t, day) => { frozen = true; const G0 = (day ? 0 : T) + t; for (let i = 0; i < 10; i++) update(t - .016 * (9 - i), .016, G0 - .016 * (9 - i)); R.render(scene, cam); }, T};
requestAnimationFrame(frame);
};
const fontReady = document.fonts && document.fonts.load ? Promise.race([document.fonts.load(`800 40px Commissioner`), new Promise(r => setTimeout(r, 1500))]) : Promise.resolve();
fontReady.then(boot, boot);
}
