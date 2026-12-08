// Приборы для вкладки «Сервер» в портале: сервер (процессор, память,
// нагрузка, диск), сам процесс приложения («двигатель»), запросы к Claude и
// связь. Раз в 10 секунд снимаем показания (история — час), по ним горят
// лампы табло. Красная лампа — сообщение владельцу в Telegram, не чаще раза
// в час на каждую лампу.

import os from 'node:os';
import fs from 'node:fs';
import path from 'node:path';
import tls from 'node:tls';
import { execFileSync } from 'node:child_process';
import { monitorEventLoopDelay } from 'node:perf_hooks';
import { getSetting, setSetting, parseJson } from './db.js';
import { escapeHtml } from './telegram.js';

const SAMPLE_MS = 10_000;
const HISTORY = 360;              // час по 10 секунд
const WINDOW = 5 * 60 * 1000;     // запросы за 5 минут
const ALERT_EVERY = 3600 * 1000;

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

export function createMetrics({ db, dataDir, repoDir, siteUrl, staffUrl, bot, usage, consultant, dailyChats, log = console }) {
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

  function sample() {
    const t = Date.now();
    const c = cpuTimes();
    const dt = c.total - lastCpu.total;
    const cpu = dt > 0 ? Math.max(0, Math.min(100, (1 - (c.idle - lastCpu.idle) / dt) * 100)) : 0;
    const p = process.cpuUsage();
    const procUs = (p.user - lastProc.user) + (p.system - lastProc.system);
    const proc = Math.max(0, Math.min(100, procUs / 1000 / Math.max(1, t - lastT) / os.cpus().length * 100));
    lastCpu = c; lastProc = p; lastT = t;
    hist.push({ t, cpu: Math.round(cpu * 10) / 10, mem: memory().pct, proc: Math.round(proc * 100) / 100, rss: process.memoryUsage().rss });
    while (hist.length > HISTORY) hist.shift();
  }

  /** Каждый HTTP-ответ: время, код, был ли это ответ ИИ (он заведомо долгий). */
  function request(ms, status, pathname) {
    const t = Date.now();
    reqs.push({ t, ms, status, ai: pathname === '/api/chat' });
    while (reqs.length && t - reqs[0].t > WINDOW) reqs.shift();
    if (reqs.length > 20_000) reqs.splice(0, reqs.length - 20_000);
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
    const engine = {
      cpu: Math.round(avg(minute, 'proc') * 100) / 100, rss: pm.rss, heap: pm.heapUsed, uptime: process.uptime(), version,
      rpm: Math.round(recent.length / (WINDOW / 60_000) * 10) / 10, resp, err5xx, lag: lagMs, db: dbSize(), node: process.version
    };
    const aiBlock = { enabled: consultant.enabled(), model: consultant.model(), today: ai.today, recent: ai.recent, chats, limit: dailyChats };
    const link = { tg: { enabled: bot.enabled, linked: bot.linked(), polling: h.polling ?? null, error: h.error || null }, certDays: cert.days };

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
    // разовый сбой опроса — жёлтая; красная, если связи нет дольше полутора минут
    lamp('tg', 'НЕТ TELEGRAM', !bot.enabled ? 'warning' : h.error ? (h.polling ? 'caution' : 'warning') : !link.tg.linked ? 'caution' : 'off',
      !bot.enabled ? 'нет токена бота' : h.error ? `Telegram: ${h.error}` : !link.tg.linked ? 'бот не привязан к владельцу' : '');
    lamp('cert', 'СЕРТИФИКАТ', cert.days == null ? 'off' : cert.days < 7 ? 'warning' : cert.days < 20 ? 'caution' : 'off', cert.days == null ? '' : `HTTPS-сертификат истекает через ${cert.days} дн.`);
    lamp('engine', 'ДВИГ РАБОТАЕТ', 'ok', `приложение отвечает, задержка цикла ${lagMs} мс`);
    const warnings = L.filter((x) => x.level === 'warning');
    const cautions = L.filter((x) => x.level === 'caution');

    return {
      at: new Date().toISOString(), host, engine, ai: aiBlock, link, lamps: L,
      master: { warning: warnings.length > 0, caution: cautions.length > 0 },
      message: warnings.length || cautions.length ? [...warnings, ...cautions].map((x) => x.detail || x.label).join(' · ') : 'Все системы в норме',
      hist: { cpu: hist.map((x) => x.cpu), mem: hist.map((x) => x.mem), proc: hist.map((x) => x.proc), rss: hist.map((x) => x.rss) }
    };
  }

  async function alerts() {
    if (!bot.linked()) return 0;
    const snap = snapshot();
    const sent = parseJson(getSetting(db, 'server_alerts'), null) || {};
    let n = 0;
    for (const l of snap.lamps.filter((x) => x.level === 'warning')) {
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
    request, snapshot, alerts, sample,
    start() {
      sample();
      let ticks = 0;
      timer = setInterval(() => {
        sample();
        ticks += 1;
        if (ticks % 3 === 0) alerts().catch((err) => log.warn('[metrics] сигнал не отправлен:', err.message));
        if (Date.now() - cert.checked > 6 * 3600 * 1000) checkCert().catch(() => {});
      }, SAMPLE_MS);
      timer.unref();
      setTimeout(() => checkCert().catch(() => {}), 15_000).unref();
    },
    stop() { clearInterval(timer); loop.disable(); }
  };
}
