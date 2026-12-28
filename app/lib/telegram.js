// Служебный Telegram-бот: заявки, коды входа в портал, напоминания о
// платежах. Пишет только владельцу.
//
// Как бот узнаёт владельца: в app/.env задан OWNER_LINK_CODE. Владелец
// пишет боту «/start <код>», и бот запоминает его чат. Любой другой, кто
// напишет боту, получит короткий ответ и ничего больше.

import dns from 'node:dns';
import { getSetting, setSetting, parseJson } from './db.js';

export const escapeHtml = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

// Сбои связи с Telegram. Короткий обрыв (меньше LONG_OUTAGE) только пишется в
// журнал и попадает в итог дня; о долгом владелец узнаёт сообщением, когда связь
// вернётся: пока её нет, сообщение всё равно не дойдёт.
export const LONG_OUTAGE = 5 * 60_000;
const POLL_WAIT = 25;                       // сколько Telegram держит запрос getUpdates, с
const PROBE_EVERY = 2 * 60_000, PROBE_MAX = 5;
// что пропало во время сбоя — по проверкам сети (см. probeNet)
export const VERDICTS = {
  net: 'на сервере пропадал интернет',
  dns: 'сервер не находил адрес Telegram (DNS)',
  tg: 'не отвечал только Telegram',
  conn: 'Telegram отвечал, зависало только соединение опроса',
  api: 'Telegram отвечал ошибкой',
  none: 'проверка сети не успела'
};

/** Понятная причина ошибки запроса: тайм-аут, код из сети (ECONNRESET, ENOTFOUND…) или текст Telegram. */
export function errText(err, ms) {
  if (!err) return '';
  if (err.name === 'TimeoutError' || err.name === 'AbortError') return ms ? `нет ответа за ${Math.round(ms / 1000)} с` : 'нет ответа';
  const c = err.cause;
  const code = c && (c.code || c.name);
  return code && code !== 'Error' ? `${err.message} (${code})` : err.message;
}

/** Проверка сети в момент сбоя: находит ли сервер адрес Telegram, отвечает ли Telegram, есть ли интернет вообще. */
export async function probeNet() {
  const t = async (fn) => {
    const t0 = Date.now();
    try { await fn(); return { ok: true, ms: Date.now() - t0 }; } catch (err) { return { ok: false, ms: Date.now() - t0, err: errText(err, 8000) }; }
  };
  const head = (url) => fetch(url, { method: 'HEAD', redirect: 'manual', signal: AbortSignal.timeout(8000) });
  const [dnsR, tg, cf, an] = await Promise.all([
    t(() => dns.promises.lookup('api.telegram.org', { all: true })),
    t(() => head('https://api.telegram.org/')),
    t(() => head('https://1.1.1.1/')),               // без DNS: Cloudflare по адресу
    t(() => head('https://api.anthropic.com/'))
  ]);
  const net = cf.ok || an.ok ? { ok: true, ms: Math.min(...[cf, an].filter((x) => x.ok).map((x) => x.ms)) } : { ok: false, ms: Math.max(cf.ms, an.ms), err: cf.err || an.err };
  return { at: Date.now(), dns: dnsR, tg, net };
}

/** Итог по проверкам: если хоть раз пропадал интернет — net, иначе DNS, иначе Telegram; если сеть в порядке —
 *  Telegram отвечал ошибкой (api) или зависало соединение опроса (conn). */
export function verdictOf(probes, lastErr = '') {
  if (!probes?.length) return /^telegram /.test(lastErr) ? 'api' : 'none';
  if (probes.some((p) => !p.net.ok)) return 'net';
  if (probes.some((p) => !p.dns.ok)) return 'dns';
  if (probes.some((p) => !p.tg.ok)) return 'tg';
  return /^telegram /.test(lastErr) ? 'api' : 'conn';
}

export function outageDur(ms) {
  const s = Math.max(1, Math.round(ms / 1000));
  if (s < 60) return `${s} с`;
  const m = Math.floor(s / 60), r = s % 60;
  if (m < 60) return r ? `${m} мин ${r} с` : `${m} мин`;
  return `${Math.floor(m / 60)} ч ${m % 60} мин`;
}

/** Запрос к Telegram от имени бота с этим токеном. */
const apiOf = (token) => async (method, body, ms = 20_000) => {
  const res = await fetch(`https://api.telegram.org/bot${token}/${method}`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(body || {}),
    signal: AbortSignal.timeout(ms)
  });
  const data = await res.json().catch(() => ({}));
  if (!data.ok) throw new Error(`telegram ${method}: ${data.description || res.status}`);
  return data.result;
};
const markupOf = (buttons) => buttons?.length ? { reply_markup: { inline_keyboard: buttons.map((r) => r.map((b) => ({ text: b.text, callback_data: b.data }))) } } : {};

/**
 * Биржа /vykup пользуется ботом для всех: вход на сайт, уведомления, кнопки.
 * guest — { onMessage(msg, reply), onCallback(data, from) } из lib/vykup.js.
 */
function guestDesk(api, log) {
  let guest = null;
  const send = (chat, html, buttons) => api('sendMessage', { chat_id: chat, text: html, parse_mode: 'HTML', disable_web_page_preview: true, ...markupOf(buttons) });
  return {
    send,
    setGuest(g) { guest = g; },
    /** true — обновление относилось к бирже и обработано */
    async take(update) {
      const cq = update.callback_query;
      if (cq) {
        if (!guest || !String(cq.data || '').startsWith('vy:')) return false;
        const text = guest.onCallback(cq.data, cq.from || {}), chat = cq.message?.chat?.id;
        await api('answerCallbackQuery', { callback_query_id: cq.id, text: text ? 'Готово' : 'Недоступно' }).catch(() => {});
        if (!text || chat == null) return true;
        await api('editMessageReplyMarkup', { chat_id: chat, message_id: cq.message.message_id, reply_markup: { inline_keyboard: [] } }).catch(() => {});
        await api('sendMessage', { chat_id: chat, text }).catch((err) => log.error('[vykup] ответ на кнопку не ушёл:', err.message));
        return true;
      }
      const msg = update.message;
      if (!guest || !msg?.text || !msg.chat) return false;
      return guest.onMessage(msg, (html, buttons) => send(msg.chat.id, html, buttons));
    }
  };
}

/** Отдельный бот биржи (VYKUP_BOT_TOKEN): только вход, уведомления и кнопки. */
export function createSideBot({ token, log = console }) {
  const api = apiOf(token), desk = guestDesk(api, log);
  let stopped = false, name = '', lastOk = 0, offset = 0;
  async function loop() {
    let pause = 1000;
    await api('deleteWebhook', { drop_pending_updates: false }).catch(() => {});
    while (!stopped) {
      try {
        if (!name) name = (await api('getMe')).username || '';
        const updates = await api('getUpdates', { offset, timeout: POLL_WAIT, allowed_updates: ['message', 'callback_query'] }, (POLL_WAIT + 10) * 1000);
        lastOk = Date.now(); pause = 1000;
        for (const u of updates) {
          offset = u.update_id + 1;
          const done = await desk.take(u).catch((err) => { log.error('[vykup-bot] ошибка ответа:', err.message); return true; });
          if (!done && u.message?.text) await desk.send(u.message.chat.id, 'Это бот биржи «Заявка на выкуп души». Войти и взять заказ: https://marketgame.biz/vykup/').catch(() => {});
        }
      } catch (err) {
        if (stopped) break;
        log.error('[vykup-bot] ошибка опроса:', errText(err));
        await new Promise((r) => setTimeout(r, pause));
        pause = Math.min(pause * 2, 15_000);
      }
    }
  }
  return { send: desk.send, setGuest: desk.setGuest, username: () => name, polling: () => Date.now() - lastOk < 90_000, start() { loop(); }, stop() { stopped = true; }, _take: desk.take };
}

export function createBot({ token, ownerCode, db, log = console, timeZone = 'UTC', staffUrl = '', probe = probeNet, clock = Date.now }) {
  const enabled = Boolean(token);
  let offset = 0;
  let stopped = false;
  // Для проверки состояния: когда опрос последний раз прошёл и чем кончилась ошибка
  let lastOk = 0;
  let lastError = null;

  const api = apiOf(token);
  const desk = guestDesk(api, log);         // биржа /vykup, пока у неё нет своего бота
  let myName = '';

  const ownerChat = () => getSetting(db, 'owner_chat_id');

  // Кнопки под сообщениями владельцу: нажатие отдаём этому обработчику, он возвращает текст ответа
  let onCallback = null;

  /** Сообщение владельцу; buttons — ряды кнопок [{ text, data }]. Возвращает true, если ушло. Никогда не бросает. */
  async function notify(html, { buttons } = {}) {
    const chat = ownerChat();
    if (!enabled || !chat) return false;
    try {
      await api('sendMessage', { chat_id: chat, text: html, parse_mode: 'HTML', disable_web_page_preview: true, ...markupOf(buttons) });
      return true;
    } catch (err) {
      log.error('[bot] не отправлено:', err.message);
      return false;
    }
  }

  /** Нажатие кнопки: принимаем только от владельца, кнопки убираем, ответ пишем под сообщением. */
  async function handleCallback(cq) {
    const chatId = cq.message?.chat?.id;
    const own = chatId != null && String(chatId) === String(ownerChat());
    const text = own && onCallback ? await onCallback(cq.data) : null;
    await api('answerCallbackQuery', { callback_query_id: cq.id, text: text ? 'Готово' : 'Недоступно' }).catch(() => {});
    if (!text) return;
    await api('editMessageReplyMarkup', { chat_id: chatId, message_id: cq.message.message_id, reply_markup: { inline_keyboard: [] } }).catch(() => {});
    await api('sendMessage', { chat_id: chatId, text, reply_to_message_id: cq.message.message_id }).catch((err) => log.error('[bot] ответ на кнопку не ушёл:', err.message));
  }

  async function handle(update) {
    if (await desk.take(update)) return;
    if (update.callback_query) return handleCallback(update.callback_query);
    const msg = update.message;
    if (!msg || !msg.text || !msg.chat) return;
    const [cmd, arg] = msg.text.trim().split(/\s+/, 2);
    const reply = (text) => api('sendMessage', { chat_id: msg.chat.id, text, parse_mode: 'HTML' })
      .catch((err) => { lastError = err.message; log.error('[bot] ответ не ушёл:', err.message); });

    if (cmd === '/start' && ownerCode && arg === ownerCode) {
      setSetting(db, 'owner_chat_id', msg.chat.id);
      setSetting(db, 'owner_name', [msg.from?.first_name, msg.from?.last_name].filter(Boolean).join(' '));
      log.info('[bot] владелец привязан');
      return reply('Готово. Сюда будут приходить заявки с сайта, коды входа в портал staff.marketgame.biz и напоминания о платежах.');
    }
    if (String(msg.chat.id) === String(ownerChat())) {
      if (cmd === '/start' || cmd === '/help') return reply('Это служебный бот Market Game. Заявки и напоминания приходят сюда сами. Портал: staff.marketgame.biz');
      return;
    }
    return reply('Это служебный бот Market Game. Чтобы поговорить с консультантом, откройте marketgame.biz.');
  }

  // Если у бота остался вебхук (бота раньше подключали к другому сервису),
  // Telegram не отдаёт сообщения через getUpdates. Снимаем его.
  async function dropWebhook() {
    try { await api('deleteWebhook', { drop_pending_updates: false }); } catch (err) { log.warn('[bot] deleteWebhook:', err.message); }
  }

  /* ---------- журнал сбоев связи ---------- */
  let outage = null;            // { id, since, errors, first, last, probes, probing, lastProbe }
  const hhmm = (ms) => new Intl.DateTimeFormat('ru-RU', { timeZone, hour: '2-digit', minute: '2-digit' }).format(ms);
  const saveOutage = (o) => db.prepare('update tg_outages set errors = ?, last_error = ?, probe = ?, verdict = ?, updated_at = ? where id = ?')
    .run(o.errors, o.last, JSON.stringify(o.probes), verdictOf(o.probes, o.last), clock(), o.id);

  function runProbe(o) {
    if (o.probing || o.probes.length >= PROBE_MAX || clock() - o.lastProbe < PROBE_EVERY) return o.probing || null;
    o.lastProbe = clock();
    o.probing = probe().then((p) => { o.probes.push(p); if (o.id) saveOutage(o); })
      .catch((err) => log.warn('[bot] проверка сети:', err.message))
      .finally(() => { o.probing = null; });
    return o.probing;
  }

  /** Опрос не удался: открываем сбой (с момента, когда ушёл неудачный запрос) и проверяем сеть. */
  function pollFailed(err, sentAt, ms) {
    lastError = errText(err, ms);
    if (!outage) {
      const since = Math.min(sentAt, clock());
      const r = db.prepare('insert into tg_outages (started_at, updated_at, errors, first_error, last_error, probe) values (?, ?, 1, ?, ?, ?)').run(since, clock(), lastError, lastError, '[]');
      outage = { id: Number(r.lastInsertRowid), since, errors: 1, first: lastError, last: lastError, probes: [], probing: null, lastProbe: 0 };
      log.warn('[bot] связь с Telegram прервалась:', lastError);
    } else {
      outage.errors += 1; outage.last = lastError;
      saveOutage(outage);
    }
    return runProbe(outage);
  }

  /** Опрос прошёл: если был сбой — закрываем его; долгий — сообщаем владельцу. */
  async function pollOk() {
    lastOk = clock();
    lastError = null;
    if (!outage) return null;
    const o = outage; outage = null;
    if (o.probing) await o.probing;
    const end = clock(), v = verdictOf(o.probes, o.last);
    db.prepare('update tg_outages set ended_at = ?, errors = ?, last_error = ?, probe = ?, verdict = ? where id = ?')
      .run(end, o.errors, o.last, JSON.stringify(o.probes), v, o.id);
    log.info(`[bot] связь с Telegram вернулась через ${outageDur(end - o.since)} · ${VERDICTS[v]}`);
    if (end - o.since >= LONG_OUTAGE) {
      await notify(`<b>🟡 Связь с Telegram восстановлена</b>\nСвязи не было с ${hhmm(o.since)} до ${hhmm(end)} (${outageDur(end - o.since)}).\nЧто было: ${VERDICTS[v]}.\nПоследняя ошибка: ${escapeHtml(o.last)}\n\nЖурнал сбоев: ${staffUrl}/#server`);
    }
    return { since: o.since, end, verdict: v };
  }

  /** Сбои за период, новые сверху. */
  function outages({ since = 0, limit = 50 } = {}) {
    return db.prepare('select * from tg_outages where coalesce(ended_at, ?) >= ? order by started_at desc limit ?').all(clock(), since, limit)
      .map((r) => ({ id: r.id, since: r.started_at, end: r.ended_at, ms: (r.ended_at || clock()) - r.started_at, errors: r.errors,
        first: r.first_error, last: r.last_error, verdict: r.ended_at ? r.verdict || verdictOf(parseJson(r.probe, []), r.last_error || '') : verdictOf(outage?.id === r.id ? outage.probes : parseJson(r.probe, []), r.last_error || ''),
        probes: parseJson(r.probe, []), open: !r.ended_at }));
  }

  async function loop() {
    let pause = 1000;
    await dropWebhook();
    while (!stopped) {
      const sentAt = clock(), ms = (POLL_WAIT + 10) * 1000;
      try {
        const updates = await api('getUpdates', { offset, timeout: POLL_WAIT, allowed_updates: ['message', 'callback_query'] }, ms);
        if (!myName) api('getMe').then((m) => { myName = m.username || ''; }).catch(() => {});
        await pollOk().catch((err) => log.error('[bot] журнал сбоев:', err.message));
        for (const u of updates) {
          offset = u.update_id + 1;
          const t = u.message?.text || '';
          if (u.callback_query) log.info('[bot] кнопка из чата', u.callback_query.message?.chat?.id);
          else log.info('[bot] сообщение из чата', u.message?.chat?.id, t.split(/\s+/)[0] || '(не текст)');
          await handle(u).catch((err) => log.error('[bot] ошибка ответа:', err.message));
        }
        pause = 1000;
      } catch (err) {
        if (stopped) break;
        try { pollFailed(err, sentAt, ms); } catch (e) { lastError = errText(err, ms); log.error('[bot] журнал сбоев:', e.message); }
        log.error('[bot] ошибка опроса:', lastError);
        if (/webhook/i.test(err.message)) await dropWebhook();
        // запрос висел до тайм-аута — время уже прошло, пробуем сразу по новому соединению;
        // быстрые ошибки — с паузой, но не дольше 15 с, чтобы заметить, что связь вернулась
        const hung = err.name === 'TimeoutError' || err.name === 'AbortError';
        await new Promise((r) => setTimeout(r, hung ? 500 : pause));
        pause = hung ? 1000 : Math.min(pause * 2, 15_000);
      }
    }
  }

  return {
    enabled,
    linked: () => Boolean(ownerChat()),
    health: () => ({ polling: Boolean(lastOk) && clock() - lastOk < 90_000, error: lastError,
      outage: outage ? { since: outage.since, ms: clock() - outage.since, errors: outage.errors, last: outage.last, verdict: verdictOf(outage.probes, outage.last) } : null }),
    outages,
    notify,
    send: desk.send,
    setGuest: desk.setGuest,
    username: () => myName || getSetting(db, 'bot_username') || '',
    setCallback(fn) { onCallback = fn; },
    start() {
      if (!enabled) { log.warn('[bot] TELEGRAM_BOT_TOKEN не задан — бот выключен'); return; }
      // сбой, который не закрылся из-за перезапуска, закрываем временем последней записи о нём
      db.prepare("update tg_outages set ended_at = coalesce(updated_at, started_at), last_error = coalesce(last_error, '') || ' · прервано перезапуском' where ended_at is null").run();
      loop();
    },
    stop() { stopped = true; },
    _handle: handle,
    _pollFailed: pollFailed,
    _pollOk: pollOk
  };
}
