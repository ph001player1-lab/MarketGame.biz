// Приборы для вкладки «Сервер» в портале: сервер (процессор, память,
// нагрузка, диск), сам процесс приложения («двигатель»), запросы к Claude,
// трафик и связь. Раз в 10 секунд снимаем показания (история — час), по ним
// горят лампы табло. Красная лампа — сообщение владельцу в Telegram, не чаще
// раза в час на каждую лампу.
//
// Для истории по дням раз в минуту складываем показания в базу:
//   metrics_hours — по часам: процессор, память, нагрузка, запросы, ошибки,
//                   трафик сервера (сетевой интерфейс) и ответов приложения;
//   traffic_days  — по дням: ответы приложения по сайтам и разделам, боты.

import os from 'node:os';
import fs from 'node:fs';
import path from 'node:path';
import tls from 'node:tls';
import { execFileSync } from 'node:child_process';
import { monitorEventLoopDelay } from 'node:perf_hooks';
import { getSetting, setSetting, parseJson } from './db.js';
import { escapeHtml, LONG_OUTAGE, VERDICTS, outageDur } from './telegram.js';
import { localNow, addDays } from './expenses.js';

const SAMPLE_MS = 10_000;
const HISTORY = 360;              // час по 10 секунд
const WINDOW = 5 * 60 * 1000;     // запросы за 5 минут
const ALERT_EVERY = 3600 * 1000;
const DEFAULT_LIMIT_GB = 500;

const BOT_UA = /bot|crawl|spider|slurp|yandex|baidu|duckduck|preview|facebookexternalhit|curl|wget|python|go-http|java\/|headless|lighthouse|monitor|scan/i;
export const TRAFFIC_CATS = {
  pages: 'Страницы сайта и документы', engine: '3D-движок ролика (three.js)', scripts: 'Скрипты и стили сайта',
  media: 'Картинки и иконки', site_api: 'Консультант и события сайта', portal: 'Портал: страницы', portal_api: 'Портал: данные', other: 'Прочие запросы'
};
function category(p, staff) {
  if (staff) return p.startsWith('/api/') ? 'portal_api' : 'portal';
  if (p.startsWith('/api/')) return 'site_api';
  if (/three\.min\.js$/.test(p)) return 'engine';
  if (/\.(js|css)$/.test(p)) return 'scripts';
  if (/\.(svg|png|jpe?g|webp|gif|ico|woff2?)$/.test(p)) return 'media';
  if (!path.extname(p) || p.endsWith('.html')) return 'pages';
  return 'other';
}
const hostOf = (u) => { try { return new URL(u).hostname.toLowerCase(); } catch { return ''; } };

/** Байты сетевых интерфейсов сервера из /proc/net/dev, без loopback и виртуальных мостов. */
export function parseNetDev(text) {
  let rx = 0, tx = 0;
  for (const line of String(text).split('\n')) {
    const m = line.match(/^\s*([^:\s]+):\s*(.*)$/);
    if (!m || /^(lo|docker|veth|br-|virbr|ifb)/.test(m[1])) continue;
    const f = m[2].trim().split(/\s+/).map(Number);
    if (f.length < 9) continue;
    rx += f[0]; tx += f[8];
  }
  return { rx, tx };
}
function readNet() { try { return parseNetDev(fs.readFileSync('/proc/net/dev', 'utf8')); } catch { return null; } }

function cpuTimes() {
  let idle = 0, total = 0;
  for (const c of os.cpus()) {
    for (const v of Object.values(c.times)) total += v;
    idle += c.times.idle;
  }
  return { idle, total };
}

function memory() {
  const total = os.totalmem();
  let free = os.freemem();
  // На Linux «свободно» без учёта кэша занижено: берём MemAvailable
  try {
    const m = fs.readFileSync('/proc/meminfo', 'utf8').match(/^MemAvailable:\s+(\d+) kB/m);
    if (m) free = Number(m[1]) * 1024;
  } catch {}
  return { total, used: total - free, pct: Math.round((total - free) / total * 1000) / 10 };
}

function disk(dir) {
  try {
    const s = fs.statfsSync(dir);
    const total = s.blocks * s.bsize;
    const free = s.bavail * s.bsize;
    return { total, free, pct: total ? Math.round((total - free) / total * 1000) / 10 : 0 };
  } catch { return null; }
}

function gitVersion(dir) {
  try {
    const out = execFileSync('git', ['-C', dir, 'log', '-1', '--format=%h|%cI'], { timeout: 3000, stdio: ['ignore', 'pipe', 'ignore'] }).toString().trim();
    const [hash, date] = out.split('|');
    return hash ? { hash, date } : null;
  } catch { return null; }
}

function certDays(host) {
  return new Promise((resolve) => {
    const sock = tls.connect({ host, port: 443, servername: host, timeout: 5000 }, () => {
      const c = sock.getPeerCertificate();
      sock.end();
      resolve(c && c.valid_to ? Math.floor((Date.parse(c.valid_to) - Date.now()) / 86400000) : null);
    });
    sock.on('error', () => resolve(null));
    sock.on('timeout', () => { sock.destroy(); resolve(null); });
  });
}

export function createMetrics({ db, dataDir, repoDir, siteUrl, staffUrl, bot, usage, consultant, dailyChats, timeZone = 'UTC', log = console }) {
  const loop = monitorEventLoopDelay({ resolution: 20 });
  loop.enable();
  const version = gitVersion(repoDir);
  const hist = [];
  const reqs = [];
  let lastCpu = cpuTimes();
  let lastProc = process.cpuUsage();
  let lastT = Date.now();
  let cert = { days: null, checked: 0 };
  let timer = null;
  const siteHost = hostOf(siteUrl), staffHost = hostOf(staffUrl);
  const today = () => localNow(timeZone).date;
  const pendH = new Map();     // час → приращения, пишутся в базу раз в минуту
  const pendT = new Map();     // день|сайт|раздел → приращения
  const minutes = new Map();   // минута → запросов, ошибок (последний час, в памяти)
  let lastNet = readNet();
  function bucket() {
    const h = new Date().toISOString().slice(0, 13);
    let b = pendH.get(h);
    if (!b) {
      b = { day: today(), samples: 0, cpu_sum: 0, cpu_max: 0, mem_max: 0, load_max: 0, reqs: 0, err5xx: 0, ms_sum: 0, ms_n: 0, app_out: 0, app_in: 0, net_tx: 0, net_rx: 0 };
      pendH.set(h, b);
    }
    return b;
  }

  function sample() {
    const t = Date.now();
    const c = cpuTimes();
    const dt = c.total - lastCpu.total;
    const cpu = dt > 0 ? Math.max(0, Math.min(100, (1 - (c.idle - lastCpu.idle) / dt) * 100)) : 0;
    const p = process.cpuUsage();
    const procUs = (p.user - lastProc.user) + (p.system - lastProc.system);
    const proc = Math.max(0, Math.min(100, procUs / 1000 / Math.max(1, t - lastT) / os.cpus().length * 100));
    lastCpu = c; lastProc = p; lastT = t;
    const memPct = memory().pct;
    hist.push({ t, cpu: Math.round(cpu * 10) / 10, mem: memPct, proc: Math.round(proc * 100) / 100, rss: process.memoryUsage().rss });
    while (hist.length > HISTORY) hist.shift();
    const b = bucket();
    b.samples += 1; b.cpu_sum += cpu; b.cpu_max = Math.max(b.cpu_max, cpu); b.mem_max = Math.max(b.mem_max, memPct);
    b.load_max = Math.max(b.load_max, os.loadavg()[0]);
    const n = readNet();
    if (n && lastNet) {
      // после перезагрузки сервера счётчики начинаются с нуля
      b.net_tx += n.tx >= lastNet.tx ? n.tx - lastNet.tx : n.tx;
      b.net_rx += n.rx >= lastNet.rx ? n.rx - lastNet.rx : n.rx;
    }
    if (n) lastNet = n;
  }

  function flush() {
    try {
      if (pendH.size) {
        const up = db.prepare(`insert into metrics_hours (hour, day, samples, cpu_sum, cpu_max, mem_max, load_max, reqs, err5xx, ms_sum, ms_n, app_out, app_in, net_tx, net_rx)
          values (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?) on conflict(hour) do update set samples = samples + excluded.samples, cpu_sum = cpu_sum + excluded.cpu_sum,
          cpu_max = max(cpu_max, excluded.cpu_max), mem_max = max(mem_max, excluded.mem_max), load_max = max(load_max, excluded.load_max),
          reqs = reqs + excluded.reqs, err5xx = err5xx + excluded.err5xx, ms_sum = ms_sum + excluded.ms_sum, ms_n = ms_n + excluded.ms_n,
          app_out = app_out + excluded.app_out, app_in = app_in + excluded.app_in, net_tx = net_tx + excluded.net_tx, net_rx = net_rx + excluded.net_rx`);
        for (const [h, b] of pendH) up.run(h, b.day, b.samples, b.cpu_sum, b.cpu_max, b.mem_max, b.load_max, b.reqs, b.err5xx, b.ms_sum, b.ms_n, b.app_out, b.app_in, b.net_tx, b.net_rx);
        pendH.clear();
      }
      if (pendT.size) {
        const up = db.prepare(`insert into traffic_days (day, host, cat, reqs, out_bytes, in_bytes, bot_reqs, bot_out) values (?,?,?,?,?,?,?,?)
          on conflict(day, host, cat) do update set reqs = reqs + excluded.reqs, out_bytes = out_bytes + excluded.out_bytes,
          in_bytes = in_bytes + excluded.in_bytes, bot_reqs = bot_reqs + excluded.bot_reqs, bot_out = bot_out + excluded.bot_out`);
        for (const [k, v] of pendT) { const [day, host, cat] = k.split('|'); up.run(day, host, cat, v.reqs, v.out, v.inb, v.botReqs, v.botOut); }
        pendT.clear();
      }
    } catch (err) { log.warn('[metrics] не записано:', err.message); }
  }

  /**
   * Каждый HTTP-ответ: время, код, адрес, байты ответа и запроса, браузер.
   * Ответ ИИ (/api/chat) заведомо долгий — в среднее время отклика не идёт.
   */
  function request(a, status, pathname) {
    const r = typeof a === 'object' ? a : { ms: a, status, path: pathname };
    const t = Date.now();
    const ai = r.path === '/api/chat';
    reqs.push({ t, ms: r.ms, status: r.status, ai });
    while (reqs.length && t - reqs[0].t > WINDOW) reqs.shift();
    if (reqs.length > 20_000) reqs.splice(0, reqs.length - 20_000);
    const out = Math.max(0, Number(r.out) || 0), inb = Math.max(0, Number(r.inb) || 0);
    const b = bucket();
    b.reqs += 1; if (r.status >= 500) b.err5xx += 1;
    if (!ai) { b.ms_sum += r.ms; b.ms_n += 1; }
    b.app_out += out; b.app_in += inb;
    const raw = String(r.host || '').toLowerCase().split(':')[0];
    const host = raw && (raw === siteHost || raw === 'www.' + siteHost) ? siteHost : raw && raw === staffHost ? staffHost : 'other';
    const key = `${today()}|${host}|${category(r.path || '/', host === staffHost)}`;
    const v = pendT.get(key) || { reqs: 0, out: 0, inb: 0, botReqs: 0, botOut: 0 };
    v.reqs += 1; v.out += out; v.inb += inb;
    if (BOT_UA.test(r.ua || '')) { v.botReqs += 1; v.botOut += out; }
    pendT.set(key, v);
    const mi = Math.floor(t / 60_000);
    const mm = minutes.get(mi) || { reqs: 0, err: 0 };
    mm.reqs += 1; if (r.status >= 500) mm.err += 1;
    minutes.set(mi, mm);
    if (minutes.size > 70) for (const k of minutes.keys()) if (k < mi - 60) minutes.delete(k);
  }

  /** Трафик за месяц: сервер целиком (сетевой интерфейс) и ответы приложения по разделам. */
  function traffic() {
    const d = today();
    const month = d.slice(0, 7);
    const rows = db.prepare('select day, sum(net_tx) as tx, sum(net_rx) as rx, sum(app_out) as ao from metrics_hours where day >= ? group by day').all(addDays(d, -40));
    const byDay = Object.fromEntries(rows.map((r) => [r.day, r]));
    const get = (day) => byDay[day] || { tx: 0, rx: 0, ao: 0 };
    const dim = new Date(Date.UTC(+month.slice(0, 4), +month.slice(5, 7), 0)).getUTCDate();
    const days = Array.from({ length: dim }, (_, i) => {
      const day = `${month}-${String(i + 1).padStart(2, '0')}`;
      const r = get(day);
      return { day, tx: r.tx, rx: r.rx, future: day > d };
    });
    const out = days.reduce((s, x) => s + x.tx, 0), inb = days.reduce((s, x) => s + x.rx, 0);
    const full = [1, 2, 3, 4, 5, 6, 7].map((i) => get(addDays(d, -i))).filter((r) => r.tx || r.rx);
    const avg = full.length ? full.reduce((s, r) => s + r.tx, 0) / full.length : get(d).tx;
    const left = dim - Number(d.slice(8));
    const since = db.prepare('select min(day) as d from metrics_hours').get().d || d;
    const cats = db.prepare(`select host, cat, sum(reqs) as reqs, sum(out_bytes) as out, sum(bot_reqs) as br, sum(bot_out) as bo
      from traffic_days where day >= ? group by host, cat`).all(`${month}-01`);
    const appOut = cats.reduce((s, r) => s + r.out, 0), appReqs = cats.reduce((s, r) => s + r.reqs, 0);
    const group = (key, label) => {
      const m = new Map();
      for (const r of cats) { const k = r[key]; const g = m.get(k) || { id: k, label: label(k), out: 0, reqs: 0 }; g.out += r.out; g.reqs += r.reqs; m.set(k, g); }
      return [...m.values()].sort((a, b) => b.out - a.out).map((g) => ({ ...g, share: appOut ? g.out / appOut : 0 }));
    };
    const botReqs = cats.reduce((s, r) => s + r.br, 0), botOut = cats.reduce((s, r) => s + r.bo, 0);
    // лимит тарифа: 500 ГБ в месяц, пока владелец не поменяет его в портале (0 — без лимита)
    const savedLimit = getSetting(db, 'traffic_limit_gb');
    const limitGb = savedLimit == null ? DEFAULT_LIMIT_GB : Number(savedLimit) || 0;
    return {
      month, since, days, out, in: inb, today: get(d), yesterday: get(addDays(d, -1)), avg, forecast: out + avg * left, limitGb,
      app: { out: appOut, reqs: appReqs, byCat: group('cat', (k) => TRAFFIC_CATS[k] || k),
        byHost: group('host', (k) => (k === 'other' ? 'другие адреса и заходы по IP' : k)), bots: { reqs: botReqs, out: botOut, share: appOut ? botOut / appOut : 0 } }
    };
  }

  /** Нагрузка по дням за две недели. */
  function loadDays() {
    const d = today();
    // только дни с начала учёта, не больше двух недель
    const since = db.prepare('select min(day) as d from metrics_hours').get().d || d;
    const from = since > addDays(d, -13) ? since : addDays(d, -13);
    const count = Math.round((Date.parse(d) - Date.parse(from)) / 86400000) + 1;
    const rows = db.prepare(`select day, sum(cpu_sum) as cs, sum(samples) as n, max(cpu_max) as cpu_max, max(mem_max) as mem_max, max(load_max) as load_max,
      sum(reqs) as reqs, sum(err5xx) as err, sum(ms_sum) as ms, sum(ms_n) as msn from metrics_hours where day >= ? group by day`).all(from);
    const by = Object.fromEntries(rows.map((r) => [r.day, r]));
    return Array.from({ length: count }, (_, i) => {
      const day = addDays(from, i), r = by[day];
      return r ? { day, cpuAvg: r.n ? r.cs / r.n : null, cpuMax: r.cpu_max, memMax: r.mem_max, loadMax: r.load_max, reqs: r.reqs, err: r.err, ms: r.msn ? r.ms / r.msn : null }
        : { day, cpuAvg: null, cpuMax: null, memMax: null, loadMax: null, reqs: 0, err: 0, ms: null };
    });
  }

  function lastHour() {
    const mi = Math.floor(Date.now() / 60_000);
    return Array.from({ length: 60 }, (_, i) => (minutes.get(mi - 59 + i) || { reqs: 0 }).reqs);
  }

  function chatsToday() {
    const since = new Date(); since.setUTCHours(0, 0, 0, 0);
    return db.prepare('select count(*) as n from chats where created_at >= ?').get(since.toISOString()).n;
  }

  function dbSize() {
    let n = 0;
    for (const f of ['marketgame.db', 'marketgame.db-wal']) { try { n += fs.statSync(path.join(dataDir, f)).size; } catch {} }
    return n;
  }

  function snapshot() {
    if (!hist.length) sample();
    flush();
    const t = Date.now();
    const last = hist[hist.length - 1];
    const minute = hist.filter((h) => t - h.t <= 60_000);
    const avg = (list, k) => (list.length ? list.reduce((s, h) => s + h[k], 0) / list.length : 0);
    const cores = os.cpus().length;
    const mem = memory();
    const dsk = disk(dataDir);
    const load = os.loadavg();
    const recent = reqs.filter((r) => t - r.t <= WINDOW);
    const plain = recent.filter((r) => !r.ai);
    const err5xx = recent.filter((r) => r.status >= 500).length;
    const resp = plain.length ? { avg: Math.round(avg(plain, 'ms')), max: Math.max(...plain.map((r) => r.ms)), n: plain.length } : { avg: null, max: null, n: 0 };
    const pm = process.memoryUsage();
    const ai = usage ? usage.health() : { today: { calls: 0, errors: 0, cost: 0 }, recent: { calls: 0, errors: 0, ms: null } };
    const chats = chatsToday();
    const h = bot.health ? bot.health() : {};
    const lagMs = Math.round(loop.mean / 1e6 * 10) / 10;

    const host = {
      name: os.hostname(), uptime: os.uptime(), cores,
      cpu: Math.round(avg(minute, 'cpu') * 10) / 10,
      mem, load, disk: dsk
    };
    const tr = traffic();
    const visitors = db.prepare("select count(distinct vid) as n from visits where kind = 'visit' and day = ?").get(today()).n;
    const todayRow = db.prepare('select sum(reqs) as reqs, sum(err5xx) as err from metrics_hours where day = ?').get(today());
    const engine = {
      visitors, reqsToday: todayRow.reqs || 0, errToday: todayRow.err || 0,
      cpu: Math.round(avg(minute, 'proc') * 100) / 100, rss: pm.rss, heap: pm.heapUsed, uptime: process.uptime(), version,
      rpm: Math.round(recent.length / (WINDOW / 60_000) * 10) / 10, resp, err5xx, lag: lagMs, db: dbSize(), node: process.version
    };
    const aiBlock = { enabled: consultant.enabled(), model: consultant.model(), today: ai.today, recent: ai.recent, chats, limit: dailyChats };
    // журнал сбоев связи с Telegram: последние 10 и итог за 7 дней
    const outs = bot.outages ? bot.outages({ since: Date.now() - 30 * 86400_000, limit: 200 }) : [];
    const week = outs.filter((o) => o.since >= Date.now() - 7 * 86400_000);
    const link = { tg: { enabled: bot.enabled, linked: bot.linked(), polling: h.polling ?? null, error: h.error || null, outage: h.outage || null,
      outages: outs.slice(0, 10), week: { n: week.length, ms: week.reduce((a, o) => a + o.ms, 0) }, month: outs.length }, certDays: cert.days };

    // ---------- лампы ----------
    const L = [];
    const lamp = (id, label, level, detail) => L.push({ id, label, level, detail });
    const lvl = (v, caution, warning) => (v == null ? 'off' : v >= warning ? 'warning' : v >= caution ? 'caution' : 'off');
    const diskFree = dsk ? 100 - dsk.pct : null;
    lamp('disk', 'МАЛО МЕСТА', diskFree == null ? 'off' : diskFree < 10 ? 'warning' : diskFree < 20 ? 'caution' : 'off', dsk ? `свободно ${diskFree.toFixed(0)}% диска` : '');
    lamp('cpu', 'ПРОЦЕССОР', lvl(host.cpu, 75, 90), `процессор ${host.cpu}% за минуту`);
    lamp('mem', 'ПАМЯТЬ', lvl(mem.pct, 85, 93), `память занята на ${mem.pct}%`);
    lamp('load', 'НАГРУЗКА', lvl(load[0] / cores, 1.2, 2), `нагрузка ${load[0].toFixed(2)} на ${cores} ядра`);
    lamp('resp', 'ОТКЛИК', resp.n >= 3 ? lvl(resp.avg, 600, 1500) : 'off', resp.avg == null ? '' : `отклик сайта ${resp.avg} мс в среднем`);
    lamp('5xx', 'ОШИБКИ 5XX', err5xx >= 5 ? 'warning' : err5xx >= 1 ? 'caution' : 'off', `ошибок сервера за 5 минут: ${err5xx}`);
    const aiErr = ai.recent.errors;
    lamp('claude', 'НЕТ CLAUDE', !aiBlock.enabled ? 'caution' : aiErr >= 3 && aiErr >= ai.recent.calls / 2 ? 'warning' : aiErr >= 1 ? 'caution' : 'off',
      !aiBlock.enabled ? 'нет ключа ANTHROPIC_API_KEY — на сайте простой сценарий с формой' : `ошибок Claude за 15 минут: ${aiErr} из ${ai.recent.calls}`);
    lamp('limit', 'ЛИМИТ ДИАЛОГОВ', lvl(dailyChats ? chats / dailyChats * 100 : 0, 80, 100), `разговоров сегодня: ${chats} из ${dailyChats}`);
    // обрыв связи — жёлтая, пока бот переподключается; красная, если связи нет дольше 5 минут
    const out = h.outage, long = out && out.ms >= LONG_OUTAGE;
    lamp('tg', 'НЕТ TELEGRAM', !bot.enabled ? 'warning' : long ? 'warning' : out ? 'caution' : !link.tg.linked ? 'caution' : 'off',
      !bot.enabled ? 'нет токена бота'
        : long ? `Нет связи с Telegram ${outageDur(out.ms)}: ${VERDICTS[out.verdict] || VERDICTS.none}`
          : out ? `Связь с Telegram прервалась ${outageDur(out.ms)} назад, переподключаюсь`
            : !link.tg.linked ? 'бот не привязан к владельцу' : '');
    lamp('cert', 'СЕРТИФИКАТ', cert.days == null ? 'off' : cert.days < 7 ? 'warning' : cert.days < 20 ? 'caution' : 'off', cert.days == null ? '' : `HTTPS-сертификат истекает через ${cert.days} дн.`);
    if (tr.limitGb) {
      const lim = tr.limitGb * 1024 ** 3;
      lamp('traffic', 'ТРАФИК VPS', tr.out >= lim * .9 || tr.forecast >= lim * 1.1 ? 'warning' : tr.forecast >= lim * .85 ? 'caution' : 'off',
        `трафик ${(tr.out / 1024 ** 3).toFixed(1)} ГБ из ${tr.limitGb}, прогноз ${(tr.forecast / 1024 ** 3).toFixed(1)} ГБ`);
    }
    lamp('engine', 'ДВИГ РАБОТАЕТ', 'ok', `приложение отвечает, задержка цикла ${lagMs} мс`);
    const warnings = L.filter((x) => x.level === 'warning');
    const cautions = L.filter((x) => x.level === 'caution');

    return {
      at: new Date().toISOString(), host, engine, ai: aiBlock, link, lamps: L,
      master: { warning: warnings.length > 0, caution: cautions.length > 0 },
      message: warnings.length || cautions.length ? [...warnings, ...cautions].map((x) => x.detail || x.label).join(' · ') : 'Все системы в норме',
      hist: { cpu: hist.map((x) => x.cpu), mem: hist.map((x) => x.mem), proc: hist.map((x) => x.proc), rss: hist.map((x) => x.rss) },
      traffic: tr, load: loadDays(), lastHour: lastHour()
    };
  }

  async function alerts() {
    if (!bot.linked()) return 0;
    const snap = snapshot();
    const sent = parseJson(getSetting(db, 'server_alerts'), null) || {};
    let n = 0;
    // о Telegram через Telegram не сообщаем: пока связи нет, сообщение не дойдёт.
    // Бот сам напишет, когда связь вернётся после долгого сбоя
    for (const l of snap.lamps.filter((x) => x.level === 'warning' && x.id !== 'tg')) {
      if (Date.now() - (sent[l.id] || 0) < ALERT_EVERY) continue;
      sent[l.id] = Date.now();
      n += 1;
      await bot.notify(`<b>🔴 Сервер: ${escapeHtml(l.label)}</b>\n${escapeHtml(l.detail || '')}\n\nПанель приборов: ${staffUrl}/#server`);
    }
    if (n) setSetting(db, 'server_alerts', JSON.stringify(sent));
    return n;
  }

  async function checkCert() {
    let host = '';
    try { const u = new URL(siteUrl); if (u.protocol === 'https:') host = u.hostname; } catch {}
    if (!host || host === 'localhost' || /^[\d.]+$/.test(host)) return;
    cert = { days: await certDays(host), checked: Date.now() };
  }

  return {
    request, snapshot, alerts, sample, flush,
    setLimit(gb) {
      const n = Number(gb);
      if (!Number.isFinite(n) || n < 0 || n > 1_000_000) throw new Error('Лимит — число гигабайт, 0 — без лимита');
      setSetting(db, 'traffic_limit_gb', String(Math.round(n)));
    },
    start() {
      sample();
      let ticks = 0;
      timer = setInterval(() => {
        sample();
        ticks += 1;
        if (ticks % 3 === 0) alerts().catch((err) => log.warn('[metrics] сигнал не отправлен:', err.message));
        if (ticks % 6 === 0) flush();
        if (Date.now() - cert.checked > 6 * 3600 * 1000) checkCert().catch(() => {});
      }, SAMPLE_MS);
      timer.unref();
      setTimeout(() => checkCert().catch(() => {}), 15_000).unref();
    },
    stop() { clearInterval(timer); flush(); loop.disable(); }
  };
}
