// Заявки: создание, список, карточка, статусы, заметки.
// Новая заявка сразу уходит владельцу в Telegram.

import { now, parseJson } from './db.js';
import { escapeHtml } from './telegram.js';

export const STATUSES = [
  ['new', 'Новая'],
  ['talk', 'Разговор'],
  ['audit', 'Аудит'],
  ['mockup', 'Макет'],
  ['contract', 'Договор'],
  ['launch', 'Запуск'],
  ['lost', 'Отказ']
];
const STATUS_KEYS = STATUSES.map((s) => s[0]);
// Отказ — только с причиной (как в рабочем портале проката)
export const LOST_REASONS = ['Дорого', 'Не сейчас', 'Не отвечает', 'Сделает сам', 'Другое'];

const money = (n) => `$${Number(n).toLocaleString('en-US')}`;

const clean = (v, max = 300) => (v == null ? '' : String(v).replace(/\s+/g, ' ').trim().slice(0, max));
const list = (v) => (Array.isArray(v) ? v.map((x) => clean(x, 60)).filter(Boolean).slice(0, 10) : []);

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
      quote: input.quote && Number.isFinite(input.quote.launch) ? input.quote : null
    };
    if (!lead.name || !lead.contact) throw new Error('name and contact are required');
    const t = now();
    const r = db.prepare(`insert into leads (created_at, updated_at, chat_id, name, via, contact, comment, industry, size,
      processes, pains, recommendation, source, quote) values (?,?,?,?,?,?,?,?,?,?,?,?,?,?)`).run(
      t, t, lead.chat_id, lead.name, lead.via, lead.contact, lead.comment, lead.industry, lead.size,
      JSON.stringify(lead.processes), JSON.stringify(lead.pains), lead.recommendation, lead.source,
      lead.quote ? JSON.stringify(lead.quote) : null);
    const id = Number(r.lastInsertRowid);
    if (lead.chat_id) db.prepare('update chats set lead_id = ? where id = ?').run(id, lead.chat_id);

    const from = lead.source === 'form' ? 'с формы на сайте' : 'от консультанта';
    const lines = [`<b>Новая заявка ${from} · № ${id}</b>`, '', escapeHtml(lead.name),
      `${escapeHtml(lead.via || 'Контакт')}: ${escapeHtml(lead.contact)}`];
    if (lead.industry) lines.push(`Бизнес: ${escapeHtml(lead.industry)}${lead.size ? `, ${escapeHtml(lead.size)} сотр.` : ''}`);
    if (lead.processes.length) lines.push(`Процессы: ${escapeHtml(lead.processes.join(', '))}`);
    if (lead.pains.length) lines.push(`Красные зоны: ${escapeHtml(lead.pains.join(', '))}`);
    if (lead.quote && lead.quote.launch) lines.push(`Набор: ${money(lead.quote.launch)} запуск + ${money(lead.quote.monthly)} в месяц${lead.quote.bonusGame ? ' · игра в подарок' : ''}`);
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
