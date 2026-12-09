// Расходы проекта (сервер, домен, ключи) и напоминания о платежах в Telegram.
// Напоминание уходит за N дней до списания (по умолчанию за 3 и за 1 день),
// не раньше 10:00 по часовому поясу владельца. Если сервер был выключен и
// день напоминания пропущен, уйдёт одно напоминание — самое близкое к оплате.
// Когда дата оплаты прошла, а автопродление включено, следующая дата
// переносится на следующий период сама.

import fs from 'node:fs';
import { now, parseJson, getSetting, setSetting } from './db.js';
import { escapeHtml } from './telegram.js';

export const PERIODS = { monthly: 1, quarterly: 3, yearly: 12, once: 0 };
const MONTHS = ['января', 'февраля', 'марта', 'апреля', 'мая', 'июня', 'июля', 'августа', 'сентября', 'октября', 'ноября', 'декабря'];

const isDate = (s) => typeof s === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(s) && !Number.isNaN(Date.parse(s));
const clean = (v, max = 200) => (v == null ? '' : String(v).replace(/\s+/g, ' ').trim().slice(0, max));

/** Сегодняшняя дата и час в нужном часовом поясе: { date: 'YYYY-MM-DD', hour } */
export function localNow(timeZone, at = new Date()) {
  const parts = Object.fromEntries(new Intl.DateTimeFormat('en-CA', {
    timeZone, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', hourCycle: 'h23'
  }).formatToParts(at).map((p) => [p.type, p.value]));
  return { date: `${parts.year}-${parts.month}-${parts.day}`, hour: Number(parts.hour) };
}

/** Начало местного дня day (YYYY-MM-DD) в часовом поясе владельца, как ISO-время UTC. */
export function startOfDayIso(day, timeZone) {
  const noon = Date.parse(`${day}T12:00:00Z`);
  const p = Object.fromEntries(new Intl.DateTimeFormat('en-US', { timeZone, hourCycle: 'h23', year: 'numeric', month: '2-digit',
    day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit' }).formatToParts(new Date(noon)).map((x) => [x.type, x.value]));
  const offset = Date.UTC(+p.year, +p.month - 1, +p.day, +p.hour, +p.minute, +p.second) - noon;
  return new Date(Date.parse(`${day}T00:00:00Z`) - offset).toISOString();
}

export function addDays(date, days) {
  const d = new Date(`${date}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

/** Добавить месяцы, сохранив «день списания» (31 → 30/28 в коротких месяцах). */
export function addMonths(date, months, anchorDay) {
  const [y, m, d] = date.split('-').map(Number);
  const day = anchorDay || d;
  const total = (m - 1) + months;
  const ny = y + Math.floor(total / 12);
  const nm = ((total % 12) + 12) % 12;
  const last = new Date(Date.UTC(ny, nm + 1, 0)).getUTCDate();
  return `${ny}-${String(nm + 1).padStart(2, '0')}-${String(Math.min(day, last)).padStart(2, '0')}`;
}

export const daysBetween = (a, b) => Math.round((Date.parse(`${b}T00:00:00Z`) - Date.parse(`${a}T00:00:00Z`)) / 86400000);

export function humanDate(date) {
  const [y, m, d] = date.split('-').map(Number);
  return `${d} ${MONTHS[m - 1]} ${y}`;
}

export function money(amount, currency) {
  if (amount == null) return '';
  const n = Number(amount);
  const s = Number.isInteger(n) ? String(n) : n.toFixed(2);
  return currency === 'USD' ? `$${s}` : `${s} ${currency || ''}`.trim();
}

function rowToExpense(r) {
  return r && { ...r, auto_renew: Boolean(r.auto_renew), active: Boolean(r.active), remind_days: parseJson(r.remind_days, [3, 1]) };
}

function normalize(input, base = {}) {
  const e = {
    category: clean(input.category ?? base.category, 60),
    vendor: clean(input.vendor ?? base.vendor, 80),
    item: clean(input.item ?? base.item, 200),
    period: input.period ?? base.period ?? 'monthly',
    amount: input.amount === '' || input.amount == null ? (base.amount ?? null) : Number(input.amount),
    currency: clean(input.currency ?? base.currency ?? 'USD', 8).toUpperCase(),
    started_on: input.startedOn ?? input.started_on ?? base.started_on ?? null,
    next_payment: input.nextPayment ?? input.next_payment ?? base.next_payment ?? null,
    auto_renew: input.autoRenew ?? input.auto_renew ?? base.auto_renew ?? true,
    remind_days: input.remindDaysBefore ?? input.remind_days ?? base.remind_days ?? [3, 1],
    notes: clean(input.notes ?? base.notes, 1000),
    source: clean(input.source ?? base.source, 60) || null   // канал, если это маркетинг (для окупаемости в «Финансах»)
  };
  if (!e.category || !e.vendor || !e.item) throw new Error('category, vendor and item are required');
  if (!(e.period in PERIODS)) throw new Error('bad period');
  if (e.amount != null && !(Number.isFinite(e.amount) && e.amount >= 0)) throw new Error('bad amount');
  for (const k of ['started_on', 'next_payment']) if (e[k] && !isDate(e[k])) throw new Error(`bad ${k}`);
  if (!e.started_on) e.started_on = null;
  if (!e.next_payment) e.next_payment = null;
  e.remind_days = [...new Set((Array.isArray(e.remind_days) ? e.remind_days : [])
    .map(Number).filter((n) => Number.isInteger(n) && n >= 0 && n <= 60))].sort((a, b) => b - a);
  e.auto_renew = e.auto_renew ? 1 : 0;
  return e;
}

export function createExpenses({ db, bot, timeZone, staffUrl, log = console }) {
  function list() {
    return db.prepare('select * from expenses where active = 1 order by next_payment is null, next_payment, id').all().map(rowToExpense);
  }

  function one(id) {
    return rowToExpense(db.prepare('select * from expenses where id = ?').get(id));
  }

  function create(input) {
    const e = normalize(input);
    const r = db.prepare(`insert into expenses (category, vendor, item, period, amount, currency, started_on, next_payment,
      auto_renew, remind_days, notes, source) values (?,?,?,?,?,?,?,?,?,?,?,?)`).run(e.category, e.vendor, e.item, e.period,
      e.amount, e.currency, e.started_on, e.next_payment, e.auto_renew, JSON.stringify(e.remind_days), e.notes, e.source);
    return Number(r.lastInsertRowid);
  }

  function update(id, input) {
    const base = db.prepare('select * from expenses where id = ? and active = 1').get(id);
    if (!base) return false;
    const e = normalize(input, { ...base, remind_days: parseJson(base.remind_days, [3, 1]) });
    db.prepare(`update expenses set category=?, vendor=?, item=?, period=?, amount=?, currency=?, started_on=?, next_payment=?,
      auto_renew=?, remind_days=?, notes=?, source=? where id=?`).run(e.category, e.vendor, e.item, e.period, e.amount, e.currency,
      e.started_on, e.next_payment, e.auto_renew, JSON.stringify(e.remind_days), e.notes, e.source, id);
    return true;
  }

  // Ничего не удаляем: расход просто перестаёт быть активным
  function archive(id) {
    return db.prepare('update expenses set active = 0 where id = ?').run(id).changes > 0;
  }

  // Каждая оплата регулярного расхода записывается в фактические расходы («Финансы»)
  function logSpend(e, day) {
    if (e.amount == null || !(e.amount > 0)) return;
    const cat = /^\s*маркет/i.test(e.category) ? 'Маркетинг' : e.category;
    db.prepare('insert into spend (created_at, spent_on, amount, currency, category, source, note, expense_id) values (?,?,?,?,?,?,?,?)')
      .run(now(), day, e.amount, e.currency || 'USD', cat, cat === 'Маркетинг' ? e.source || null : null, `${e.vendor} · ${e.item}`, e.id);
  }

  /** Оплачено: расход записывается в «Финансы» сегодняшним днём, дата следующего платежа переезжает на период вперёд. */
  function markPaid(id) {
    const e = one(id);
    if (!e || !e.active || !e.next_payment) return false;
    logSpend(e, localNow(timeZone).date);
    const months = PERIODS[e.period];
    if (!months) { db.prepare('update expenses set next_payment = null where id = ?').run(id); return true; }
    const anchor = e.started_on ? Number(e.started_on.slice(8, 10)) : undefined;
    db.prepare('update expenses set next_payment = ? where id = ?').run(addMonths(e.next_payment, months, anchor), id);
    return true;
  }

  /** Сумма в месяц по валютам: { USD: 12 } */
  function monthlyTotals() {
    const out = {};
    for (const e of list()) {
      const months = PERIODS[e.period];
      if (!months || e.amount == null) continue;
      out[e.currency] = Math.round(((out[e.currency] || 0) + e.amount / months) * 100) / 100;
    }
    return out;
  }

  /** Первый запуск: заносим расходы из app/content/expenses.seed.json. */
  function seed(file) {
    if (getSetting(db, 'expenses_seeded')) return 0;
    let items = [];
    try { items = JSON.parse(fs.readFileSync(file, 'utf8')); } catch (err) { log.warn('[expenses] seed не прочитан:', err.message); }
    let n = 0;
    for (const item of items) { create(item); n += 1; }
    setSetting(db, 'expenses_seeded', now());
    return n;
  }

  /** Проверка платежей. Вызывается раз в час и при запуске. */
  async function tick(at = new Date()) {
    const { date: today, hour } = localNow(timeZone, at);
    const sent = [];
    for (const e of list()) {
      if (!e.next_payment) continue;
      // Дата прошла: при автопродлении считаем, что списание было, и переносим
      if (e.next_payment < today && e.auto_renew && PERIODS[e.period]) {
        let next = e.next_payment;
        const anchor = e.started_on ? Number(e.started_on.slice(8, 10)) : undefined;
        // автопродление: списание было в день оплаты — записываем его в «Финансы»
        while (next < today) { logSpend(e, next); next = addMonths(next, PERIODS[e.period], anchor); }
        db.prepare('update expenses set next_payment = ? where id = ?').run(next, e.id);
        e.next_payment = next;
      }
      if (hour < 10 || !bot.linked()) continue;
      const left = daysBetween(today, e.next_payment);
      if (left < 0) continue;
      const due = e.remind_days.filter((d) => left <= d);
      if (!due.length) continue;
      const fresh = due.filter((d) => !db.prepare('select 1 from reminders_sent where expense_id = ? and due_date = ? and days_before = ?')
        .get(e.id, e.next_payment, d));
      if (!fresh.length) continue;
      const when = left === 0 ? 'сегодня' : left === 1 ? 'завтра' : `через ${left} ${left < 5 ? 'дня' : 'дней'}`;
      const text = [
        `<b>Оплата ${when}: ${escapeHtml(e.vendor)}</b>`,
        escapeHtml(e.item),
        `${money(e.amount, e.currency)} · ${humanDate(e.next_payment)}`,
        e.auto_renew ? 'Автопродление включено — проверьте, что на карте есть деньги.' : 'Автопродления нет — оплатите вручную.',
        `Финансы: ${staffUrl}/#finance`
      ].join('\n');
      const ok = await bot.notify(text);
      if (!ok) continue;
      for (const d of due) {
        db.prepare('insert or ignore into reminders_sent (expense_id, due_date, days_before, sent_at) values (?,?,?,?)')
          .run(e.id, e.next_payment, d, now());
      }
      sent.push(e.id);
    }
    return sent;
  }

  let timer = null;
  return {
    list, one, create, update, archive, markPaid, monthlyTotals, seed, tick,
    start() {
      const run = () => tick().catch((err) => log.error('[expenses] ошибка проверки:', err.message));
      run();
      timer = setInterval(run, 3600_000);
      timer.unref();
    },
    stop() { clearInterval(timer); }
  };
}
