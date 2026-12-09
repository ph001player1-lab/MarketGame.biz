// Охранник: замечает разговоры, похожие на ботов, ставит их на паузу и срочно
// сообщает владельцу в Telegram. Решает владелец: «это человек — продолжить»
// или «заблокировать».
//
// Правила (пороги меняются в портале: «Настройка ботов» → «Охранник»):
//   long   — больше N сообщений клиента в одном разговоре;
//   hour   — больше N сообщений за час от одного браузера или адреса, во всех разговорах;
//   minute — больше N сообщений за минуту от одного браузера или адреса;
//   chats  — больше N новых разговоров за час с одного браузера или адреса;
//   topic  — N сообщений подряд не про бизнес клиента (отмечает сам консультант);
//   probe  — попытка выведать инструкции консультанта, сразу.
// Что делать: pause — консультант молчит, посетитель видит нейтральную фразу;
// notify — только сообщить; block — заблокировать на сутки.
//
// Блокировка — по браузеру (случайный номер из localStorage) и по адресу (IP).
// Адрес блокируется не дольше недели: через него может выходить целый офис.

import { now, parseJson, getSetting, setSetting } from './db.js';
import { HttpError } from './http.js';
import { escapeHtml } from './telegram.js';

const MIN = 60_000, HOUR = 3600_000, DAY = 86400_000;
const VID = /^[A-Za-z0-9_-]{8,40}$/;
const ALERTS_PER_HOUR = 5;      // отдельных сообщений в час; остальное — одной сводкой
const HELD_MAX = 200;           // сообщений, которые ещё записываем в разговор на паузе

export const GUARD_DEFAULTS = {
  on: true,
  rules: {
    long: { on: true, n: 30 },
    hour: { on: true, n: 40 },
    minute: { on: true, n: 6 },
    chats: { on: true, n: 5 },
    topic: { on: true, n: 3 },
    probe: { on: true }
  },
  action: 'pause',
  pauseText: 'Спасибо! Подключаю менеджера — он ответит здесь чуть позже.',
  pauseTextEn: 'Thank you! I’m bringing in a manager — they will reply here a little later.'
};
// длиннее 40 сообщений консультант разговор и так не ведёт (MAX_TURNS), поэтому порог «long» не выше 40
const LIMITS = { long: [5, 40], hour: [5, 2000], minute: [2, 200], chats: [2, 200], topic: [1, 20] };
const ACTIONS = ['pause', 'notify', 'block'];
const BLOCKED_TEXT = { ru: 'Консультант сейчас недоступен.', en: 'The consultant is not available right now.' };
const TITLE = {
  paused: 'Похоже на бота — разговор на паузе',
  flagged: 'Похоже на бота — консультант пока отвечает',
  blocked: 'Похоже на бота — заблокирован на сутки'
};

const clean = (v, n) => String(v ?? '').replace(/\s+/g, ' ').trim().slice(0, n);
const iso = (ms) => new Date(ms).toISOString();

export function createGuard({ db, bot, staffUrl = '', log = console }) {
  /* ---------- настройки ---------- */
  function settings() {
    const saved = parseJson(getSetting(db, 'guard'), {}) || {};
    const rules = {};
    for (const [k, def] of Object.entries(GUARD_DEFAULTS.rules)) rules[k] = { ...def, ...(saved.rules?.[k] || {}) };
    return {
      on: saved.on ?? GUARD_DEFAULTS.on,
      rules,
      action: ACTIONS.includes(saved.action) ? saved.action : GUARD_DEFAULTS.action,
      pauseText: saved.pauseText || GUARD_DEFAULTS.pauseText,
      pauseTextEn: saved.pauseTextEn || GUARD_DEFAULTS.pauseTextEn
    };
  }

  function setSettings(input = {}) {
    const cur = settings();
    const next = { on: input.on === undefined ? cur.on : Boolean(input.on), rules: {}, action: cur.action, pauseText: cur.pauseText, pauseTextEn: cur.pauseTextEn };
    for (const [k, def] of Object.entries(cur.rules)) {
      const r = input.rules?.[k] || {};
      const rule = { on: r.on === undefined ? def.on : Boolean(r.on) };
      if (LIMITS[k]) {
        const n = r.n === undefined ? def.n : Number(r.n);
        const [lo, hi] = LIMITS[k];
        if (!Number.isInteger(n) || n < lo || n > hi) throw new HttpError(400, 'bad_guard', `Порог «${k}»: целое число от ${lo} до ${hi}`);
        rule.n = n;
      }
      next.rules[k] = rule;
    }
    if (input.action !== undefined) {
      if (!ACTIONS.includes(input.action)) throw new HttpError(400, 'bad_guard', 'Неизвестное действие');
      next.action = input.action;
    }
    if (input.pauseText !== undefined) next.pauseText = clean(input.pauseText, 300) || GUARD_DEFAULTS.pauseText;
    if (input.pauseTextEn !== undefined) next.pauseTextEn = clean(input.pauseTextEn, 300) || GUARD_DEFAULTS.pauseTextEn;
    setSetting(db, 'guard', JSON.stringify(next));
    return settings();
  }

  /* ---------- кто перед нами ---------- */
  const cleanVid = (v) => (VID.test(String(v || '')) ? String(v) : null);
  const stateOf = (chat) => parseJson(chat?.guard, null);
  const trusted = (vid) => Boolean(vid && db.prepare('select 1 from guard_trust where vid = ?').get(vid));

  function blockOf({ vid, ip }) {
    return db.prepare(`select * from guard_blocks where ((kind = 'vid' and value = ?) or (kind = 'ip' and value = ?))
      and (until is null or until > ?) order by id desc limit 1`).get(vid || '-', ip || '-', Date.now()) || null;
  }

  const isPaused = (chat) => stateOf(chat)?.state === 'paused';
  const pauseText = (lang) => (lang === 'en' ? settings().pauseTextEn : settings().pauseText);
  const blockedText = (lang) => BLOCKED_TEXT[lang === 'en' ? 'en' : 'ru'];

  /**
   * Перед ответом консультанта: записывает сообщение в счётчики и проверяет правила.
   * Возвращает список причин или null. carry — посетитель уже на паузе в другом разговоре.
   */
  function check({ chat, vid, ip, isNew }) {
    const t = Date.now();
    db.prepare('insert into guard_hits (at, vid, ip) values (?, ?, ?)').run(t, vid || null, ip || null);
    db.prepare('delete from guard_hits where at < ?').run(t - 2 * HOUR);
    const s = settings();
    const st = stateOf(chat)?.state;
    // разобран владельцем или уже отмечен (владелец знает) — не дёргаем повторно
    if (!s.on || trusted(vid) || st === 'cleared' || st === 'flagged') return null;
    const R = s.rules, reasons = [];
    const who = [vid || '-', ip || '-'];
    const hits = (ms) => db.prepare('select count(*) as n from guard_hits where at > ? and (vid = ? or ip = ?)').get(t - ms, ...who).n;
    if (R.long.on && chat.turns + 1 > R.long.n) reasons.push(`${chat.turns + 1} сообщений в одном разговоре (порог ${R.long.n})`);
    if (R.minute.on) { const k = hits(MIN); if (k > R.minute.n) reasons.push(`${k} сообщений за минуту (порог ${R.minute.n})`); }
    if (R.hour.on) { const k = hits(HOUR); if (k > R.hour.n) reasons.push(`${k} сообщений за час с одного браузера или адреса (порог ${R.hour.n})`); }
    if (R.chats.on && isNew) {
      const k = db.prepare('select count(*) as n from chats where created_at > ? and (vid = ? or ip = ?)').get(iso(t - HOUR), ...who).n;
      if (k > R.chats.n) reasons.push(`${k} новых разговоров за час с одного браузера или адреса (порог ${R.chats.n})`);
    }
    if (reasons.length) return reasons;
    // посетитель уже на паузе в другом разговоре: новый разговор тоже на паузе, без нового сообщения владельцу
    if (vid) {
      const other = db.prepare(`select id from chats where vid = ? and id != ? and updated_at > ? and guard like '%"state":"paused"%' limit 1`).get(vid, chat.id, iso(t - DAY));
      if (other) return Object.assign(['этот посетитель уже на паузе в другом разговоре'], { carry: true });
    }
    return null;
  }

  /** После ответа консультанта: его собственная отметка «не по теме» или «выведывает инструкции». */
  function afterReply(chat, flag) {
    const s = settings();
    const st = stateOf(chat)?.state;
    if (!s.on || trusted(chat.vid) || st === 'cleared' || st === 'flagged') { chat.offtopic = 0; return null; }
    if (flag?.kind === 'probe' && s.rules.probe.on) return [`попытка выведать инструкции консультанта${flag.note ? `: ${clean(flag.note, 80)}` : ''}`];
    chat.offtopic = flag?.kind === 'offtopic' ? (chat.offtopic || 0) + 1 : 0;
    if (s.rules.topic.on && chat.offtopic >= s.rules.topic.n) {
      return [`${chat.offtopic} сообщения подряд не по теме${flag?.note ? ` (последнее: ${clean(flag.note, 80)})` : ''}`];
    }
    return null;
  }

  /** Ставит отметку на разговор, при необходимости блокирует и сообщает владельцу. */
  async function raise(chat, reasons, { lastText = '' } = {}) {
    const action = settings().action;
    const state = action === 'notify' ? 'flagged' : action === 'block' ? 'blocked' : 'paused';
    const g = { state, at: Date.now(), reasons: [...reasons] };
    chat.guard = JSON.stringify(g);
    db.prepare('update chats set guard = ? where id = ?').run(chat.guard, chat.id);
    if (state === 'blocked') addBlocks(chat, 1, 'охранник');
    await alert(chat, g, lastText, Boolean(reasons.carry)).catch((err) => log.warn('[guard] сообщение не ушло:', err.message));
    return g;
  }

  /** Записать сообщение в разговор на паузе (без ответа консультанта). */
  function hold(chat, message) {
    if (chat.turns >= HELD_MAX) return;
    chat.transcript.push({ who: 'client', text: message, at: now() });
    chat.turns += 1;
    db.prepare('update chats set transcript = ?, turns = ?, updated_at = ? where id = ?').run(JSON.stringify(chat.transcript), chat.turns, now(), chat.id);
  }

  /* ---------- сообщения владельцу ---------- */
  async function alert(chat, g, lastText, quiet) {
    const t = Date.now();
    const key = chat.vid || chat.ip || chat.id;
    const recent = parseJson(getSetting(db, 'guard_alerts'), {}) || {};
    for (const k of Object.keys(recent)) if (t - recent[k] > HOUR) delete recent[k];
    setSetting(db, 'guard_alerts', JSON.stringify(recent));
    // про этого посетителя владелец за последний час уже знает — ни сообщения, ни строки в сводке
    if (quiet || recent[key]) return false;
    // лимит сообщений в час: остальных посчитаем и пришлём одной сводкой
    if (Object.keys(recent).length >= ALERTS_PER_HOUR) {
      setSetting(db, 'guard_held', Number(getSetting(db, 'guard_held') || 0) + 1);
      return false;
    }
    recent[key] = t;
    setSetting(db, 'guard_alerts', JSON.stringify(recent));
    const lines = [`🛡 <b>${TITLE[g.state]}</b>`, '', ...g.reasons.map((r) => `• ${escapeHtml(r)}`)];
    if (lastText) lines.push('', `Последнее сообщение: «${escapeHtml(clean(lastText, 160))}»`);
    lines.push('', `Браузер: ${chat.vid ? '…' + escapeHtml(chat.vid.slice(-6)) : 'неизвестен'} · адрес: ${escapeHtml(chat.ip || '—')}`);
    lines.push('', `Открыть: ${staffUrl}/#dialog-${chat.id}`);
    const buttons = g.state === 'blocked'
      ? [[{ text: '✅ Это человек — разблокировать', data: `g:ok:${chat.id}` }]]
      : [[{ text: '✅ Это человек — продолжить', data: `g:ok:${chat.id}` }, { text: '⛔ Заблокировать на сутки', data: `g:b1:${chat.id}` }]];
    return bot.notify(lines.join('\n'), { buttons });
  }

  /** Раз в 10 минут: одна сводка вместо сообщений, которые придержали. */
  async function tick() {
    const n = Number(getSetting(db, 'guard_held') || 0);
    if (!n || Date.now() - Number(getSetting(db, 'guard_summary_at') || 0) < HOUR) return false;
    setSetting(db, 'guard_held', 0);
    setSetting(db, 'guard_summary_at', Date.now());
    return bot.notify(`🛡 <b>Охранник: ещё ${n} подозрительных за час</b>\nРешения — в «Диалогах», фильтр «Подозрение на бота».\n\nОткрыть: ${staffUrl}/#dialogs`);
  }

  /* ---------- решения владельца ---------- */
  function row(chatId) {
    const r = db.prepare('select id, vid, ip, guard from chats where id = ?').get(chatId);
    if (!r) throw new HttpError(404, 'not_found');
    return r;
  }

  function addBlocks(r, days, by) {
    const t = Date.now();
    const ins = db.prepare('insert into guard_blocks (kind, value, until, created_at, chat_id, reason) values (?, ?, ?, ?, ?, ?)');
    if (r.vid) ins.run('vid', r.vid, days ? t + days * DAY : null, now(), r.id, by);
    if (r.ip) ins.run('ip', r.ip, t + Math.min(days || 7, 7) * DAY, now(), r.id, by);
  }

  /** «Это человек»: разговор продолжается, этот браузер охранник больше не трогает, блокировки снимаются. */
  function trust(chatId) {
    const r = row(chatId);
    const g = { ...(parseJson(r.guard, {}) || {}), state: 'cleared', cleared_at: Date.now() };
    db.prepare('update chats set guard = ?, offtopic = 0 where id = ?').run(JSON.stringify(g), r.id);
    if (r.vid) db.prepare('insert or ignore into guard_trust (vid, created_at) values (?, ?)').run(r.vid, now());
    db.prepare(`delete from guard_blocks where chat_id = ? or (kind = 'vid' and value = ?) or (kind = 'ip' and value = ?)`).run(r.id, r.vid || '-', r.ip || '-');
  }

  /** Заблокировать: на 1 или 7 дней или навсегда (0). Адрес — не дольше недели. */
  function block(chatId, days = 1) {
    const d = [0, 1, 7].includes(Number(days)) ? Number(days) : 1;
    const r = row(chatId);
    const prev = parseJson(r.guard, {}) || {};
    const g = { ...prev, state: 'blocked', reasons: prev.reasons?.length ? prev.reasons : ['заблокирован владельцем'], blocked_at: Date.now(), days: d };
    db.prepare('update chats set guard = ? where id = ?').run(JSON.stringify(g), r.id);
    db.prepare('delete from guard_blocks where chat_id = ?').run(r.id);
    addBlocks(r, d, 'владелец');
  }

  /** Снять блокировку из списка: разговор считается разобранным, как «это человек». */
  function unblock(chatId) { trust(chatId); }

  function blocks() {
    const rows = db.prepare('select * from guard_blocks where until is null or until > ? order by id desc limit 200').all(Date.now());
    const by = new Map();
    for (const b of rows) {
      const k = b.chat_id || `#${b.id}`;
      const x = by.get(k) || { chat_id: b.chat_id, created_at: b.created_at, vid: null, ip: null, vid_until: null, ip_until: null, reason: b.reason };
      if (b.kind === 'vid') { x.vid = '…' + b.value.slice(-6); x.vid_until = b.until; }
      else { x.ip = b.value; x.ip_until = b.until; }
      by.set(k, x);
    }
    return [...by.values()];
  }

  /** Кнопки под сообщением в Telegram. */
  async function onCallback(data) {
    const m = /^g:(ok|b1):([\w-]{8,40})$/.exec(String(data || ''));
    if (!m) return null;
    try {
      if (m[1] === 'ok') { trust(m[2]); return '✅ Продолжено: консультант снова отвечает, этого посетителя охранник больше не трогает.'; }
      block(m[2], 1);
      return '⛔ Заблокирован на сутки: и браузер, и адрес.';
    } catch (err) {
      return err.status === 404 ? 'Разговор не найден.' : `Не получилось: ${err.message}`;
    }
  }

  return {
    settings, setSettings, cleanVid, stateOf, blockOf, isPaused, pauseText, blockedText,
    check, afterReply, raise, hold, tick, trust, block, unblock, blocks, onCallback,
    view: () => ({ settings: settings(), defaults: GUARD_DEFAULTS, blocks: blocks() })
  };
}
