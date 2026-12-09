// Заявки: создание, список, карточка, статусы, заметки.
// Новая заявка сразу уходит владельцу в Telegram.

import { now, parseJson } from './db.js';
import { escapeHtml } from './telegram.js';
import { money } from './catalog.js';

export const STATUSES = [
  ['new', 'Новая'],
  ['talk', 'Разговор'],
  ['audit', 'Аудит'],
  ['mockup', 'Макет'],
  ['contract', 'Договор'],
  ['lost', 'Отказ']
];
// Продажа заканчивается «Договором»: дальше заявка становится проектом в «Производстве»
// (lib/production.js). Этап «Запуск» был здесь до 9 декабря 2026 и переехал туда.
const STATUS_KEYS = STATUSES.map((s) => s[0]);
// Отказ — только с причиной (как в рабочем портале проката)
export const LOST_REASONS = ['Дорого', 'Не сейчас', 'Не отвечает', 'Сделает сам', 'Другое'];


const clean = (v, max = 300) => (v == null ? '' : String(v).replace(/\s+/g, ' ').trim().slice(0, max));
const list = (v) => (Array.isArray(v) ? v.map((x) => clean(x, 60)).filter(Boolean).slice(0, 10) : []);

// Заявка на консультацию: имя, контакт (телефон, WhatsApp или Telegram) и
// сколько сотрудников. С мессенджером MAX не работаем. Те же правила — в
// форме на сайте (site.js) и в инструкции консультанта.
export const ORDER_VIAS = ['WhatsApp', 'Telegram', 'Телефон'];
const isMax = (t) => /(^|[^a-zа-яё0-9_@])(max|макс)([^a-zа-яё0-9_]|$)/i.test(String(t || ''));

const ORDER_ERRORS = {
  ru: { name: 'Укажите, как к вам обращаться.', max: 'С мессенджером MAX мы не работаем. Укажите телефон, WhatsApp или Telegram.',
    via: 'Выберите, как связаться: WhatsApp, Telegram или телефон.', tg: 'Укажите ник в Telegram (@имя) или номер телефона.',
    phone: 'Укажите номер полностью, с кодом страны.', size: 'Укажите, сколько сотрудников в бизнесе.' },
  en: { name: 'Please tell us your name.', max: 'We don’t work with the MAX messenger. Please give a phone number, WhatsApp or Telegram.',
    via: 'Choose how to reach you: WhatsApp, Telegram or phone.', tg: 'Give your Telegram username (@name) or a phone number.',
    phone: 'Give the full number with the country code.', size: 'Please tell us how many people work in the business.' }
};

/** Текст ошибки для клиента или '' — если заявку можно принимать. lang: 'ru' или 'en' (английская версия сайта). */
export function checkOrder({ name, via, contact, size }, lang = 'ru') {
  const E = ORDER_ERRORS[lang] || ORDER_ERRORS.ru;
  const c = String(contact || '').trim();
  if (!String(name || '').trim()) return E.name;
  if (isMax(via) || isMax(c)) return E.max;
  if (!ORDER_VIAS.includes(via)) return E.via;
  const digits = c.replace(/\D/g, '');
  if (via === 'Telegram') {
    if (!/^@?[A-Za-z0-9_]{4,32}$/.test(c.replace(/^https?:\/\/t\.me\//, '')) && digits.length < 10) return E.tg;
  } else if (digits.length < 10 || digits.length > 15) return E.phone;
  if (!String(size || '').trim()) return E.size;
  return '';
}

export function createLeads({ db, bot, staffUrl }) {
  function rowToLead(r) {
    if (!r) return null;
    return { ...r, processes: parseJson(r.processes, []), pains: parseJson(r.pains, []), quote: parseJson(r.quote, null) };
  }

  async function create(input) {
    const lead = {
      name: clean(input.name, 100),
      via: clean(input.via, 20),
      contact: clean(input.contact, 120),
      comment: clean(input.comment, 1000),
      industry: clean(input.industry, 80),
      size: clean(input.size, 40),
      processes: list(input.processes),
      pains: list(input.pains),
      recommendation: clean(input.recommendation, 300),
      chat_id: input.chatId || null,
      source: input.source === 'form' ? 'form' : 'consultant',
      quote: input.quote && Number.isFinite(input.quote.launch) ? input.quote : null,
      vid: /^[A-Za-z0-9_-]{8,40}$/.test(String(input.vid || '')) ? String(input.vid) : null
    };
    if (!lead.name || !lead.contact) throw new Error('name and contact are required');
    const t = now();
    const r = db.prepare(`insert into leads (created_at, updated_at, chat_id, name, via, contact, comment, industry, size,
      processes, pains, recommendation, source, quote, vid) values (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`).run(
      t, t, lead.chat_id, lead.name, lead.via, lead.contact, lead.comment, lead.industry, lead.size,
      JSON.stringify(lead.processes), JSON.stringify(lead.pains), lead.recommendation, lead.source,
      lead.quote ? JSON.stringify(lead.quote) : null, lead.vid);
    const id = Number(r.lastInsertRowid);
    if (lead.chat_id) db.prepare('update chats set lead_id = ? where id = ?').run(id, lead.chat_id);

    const from = lead.source === 'form' ? 'с формы на сайте' : 'от консультанта';
    const lines = [`<b>Новая заявка на консультацию ${from} · № ${id}</b>`, '', escapeHtml(lead.name),
      `${escapeHtml(lead.via || 'Контакт')}: ${escapeHtml(lead.contact)}`];
    if (lead.industry) lines.push(`Бизнес: ${escapeHtml(lead.industry)}${lead.size ? `, ${escapeHtml(lead.size)} сотр.` : ''}`);
    else if (lead.size) lines.push(`Сотрудников: ${escapeHtml(lead.size)}`);
    if (lead.processes.length) lines.push(`Процессы: ${escapeHtml(lead.processes.join(', '))}`);
    if (lead.pains.length) lines.push(`Красные зоны: ${escapeHtml(lead.pains.join(', '))}`);
    if (lead.quote && lead.quote.launch) {
      const b = lead.quote.base;
      lines.push(`Набор: ${money(lead.quote.launch, lead.quote.currency)} запуск + ${money(lead.quote.monthly, lead.quote.currency)} в месяц${b ? ` (${money(b.launch, b.currency)} + ${money(b.monthly, b.currency)})` : ''}`);
    }
    if (lead.recommendation) lines.push(`Рекомендация: ${escapeHtml(lead.recommendation)}`);
    if (lead.comment) lines.push('', escapeHtml(lead.comment));
    lines.push('', `Открыть в портале: ${staffUrl}/#lead-${id}`);
    await bot.notify(lines.join('\n'));
    return id;
  }

  function all() {
    return db.prepare('select * from leads order by id desc limit 500').all().map(rowToLead);
  }

  function one(id) {
    const lead = rowToLead(db.prepare('select * from leads where id = ?').get(id));
    if (!lead) return null;
    lead.notes = db.prepare('select * from lead_notes where lead_id = ? order by id').all(id);
    const chat = lead.chat_id ? db.prepare('select transcript, map from chats where id = ?').get(lead.chat_id) : null;
    lead.transcript = chat ? parseJson(chat.transcript, []) : [];
    lead.map = chat ? parseJson(chat.map, {}) : {};
    return lead;
  }

  function setStatus(id, status, reason) {
    if (!STATUS_KEYS.includes(status)) throw new Error('bad status');
    const why = clean(reason, 300);
    if (status === 'lost' && !why) throw new Error('lost needs a reason');
    const ok = db.prepare('update leads set status = ?, lost_reason = ?, updated_at = ? where id = ?')
      .run(status, status === 'lost' ? why : null, now(), id).changes > 0;
    if (ok) {
      const label = STATUSES.find((x) => x[0] === status)[1];
      db.prepare('insert into lead_notes (lead_id, created_at, text) values (?, ?, ?)')
        .run(id, now(), `Этап: ${label}${status === 'lost' ? ` — ${why}` : ''}`);
    }
    return ok;
  }

  function addNote(id, text) {
    const t = clean(text, 2000);
    if (!t) throw new Error('empty note');
    db.prepare('insert into lead_notes (lead_id, created_at, text) values (?, ?, ?)').run(id, now(), t);
    db.prepare('update leads set updated_at = ? where id = ?').run(now(), id);
  }

  return { create, all, one, setStatus, addNote };
}
