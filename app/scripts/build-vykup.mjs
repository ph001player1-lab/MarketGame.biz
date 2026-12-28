// Страница биржи marketgame.biz/vykup: site/vykup/index.html собирается из
// частей в app/vykup. Сервер ничего не собирает — после правки частей запустите
//
//   node scripts/build-vykup.mjs
//
// и закоммитьте результат вместе с правкой.

import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

const APP = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const SRC = path.join(APP, 'vykup'), OUT = path.join(APP, 'site', 'vykup', 'index.html');
const PARTS = ['lib', 'people', 'world', 'models', 'econ', 'deals', 'market', 'shop', 'spec', 'help', 'live', 'work', 'feed', 'net', 'twin', 'stage', 'land', 'globe', 'ui', 'main'];
const VENDOR = [['https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js', '/vendor/three.min.js'],
  ['https://cdn.jsdelivr.net/npm/three@0.128.0/examples/js/controls/OrbitControls.js', '/vendor/OrbitControls.js'],
  ['https://cdn.jsdelivr.net/npm/three@0.128.0/examples/js/utils/BufferGeometryUtils.js', '/vendor/BufferGeometryUtils.js']];
const TITLE = 'Заявка на выкуп души', ABOUT = 'Фриланс нового уровня: заказ берёте вы, а делает его ваш двойник — ИИ-агент или робот, которого вы обучили.';

export function buildVykup() {
  const read = (f) => fs.readFileSync(path.join(SRC, f), 'utf8');
  let head = read('head.html').replace(/<meta (charset|name="viewport"|name="claude:[\w-]+")[^>]*>\n?/g, '').replace(/<title>[^<]*<\/title>\n?/, '');
  for (const [from, to] of VENDOR) { if (!head.includes(from)) throw new Error('нет скрипта ' + from); head = head.replace(from, to); }
  const cut = head.indexOf('</style>') + '</style>'.length, js = PARTS.map((p) => read(p + '.js')).join('');
  new vm.Script(js.replace(/^<script>/, '').replace(/<\/script>\s*$/, ''));   // синтаксис
  return `<!doctype html>
<!-- Собрано scripts/build-vykup.mjs из app/vykup. Не править вручную -->
<html lang="ru">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<title>${TITLE}</title>
<meta name="description" content="${ABOUT}">
<meta property="og:title" content="${TITLE}">
<meta property="og:description" content="${ABOUT}">
<meta property="og:type" content="website">
<meta property="og:url" content="https://marketgame.biz/vykup/">
<meta property="og:image" content="https://marketgame.biz/vykup/og.jpg">
<meta name="twitter:card" content="summary_large_image">
<meta name="theme-color" content="#070e20">
<link rel="canonical" href="https://marketgame.biz/vykup/">
<link rel="icon" href="/vykup/icon.svg" type="image/svg+xml">
<style>*,*::before,*::after{box-sizing:border-box}img,svg,canvas{max-width:100%}</style>
${head.slice(0, cut).trim()}
</head>
<body>
${head.slice(cut).trim()}
<script>
${read('site.js').trim()}
</script>
${js.trim()}
</body>
</html>
`;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  fs.mkdirSync(path.dirname(OUT), { recursive: true });
  fs.writeFileSync(OUT, buildVykup());
  console.log('Собрано', path.relative(APP, OUT), fs.statSync(OUT).size);
}
