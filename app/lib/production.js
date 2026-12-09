// Производство: проекты клиентов. Проект появляется сам, когда заявка доходит
// до этапа «Договор». Этапы проекта: Старт (договор подписан, ждём предоплату) →
// Сборка (настраиваем ИИ под процессы клиента) → Тест (клиент пробует) →
// Запуск (работает у клиента) → Сопровождение (идёт ежемесячная подписка).
// «Остановлен» — выход из работы, только с причиной (как отказ в заявках).
// В проекте: процессы клиента из заявки с отметкой «готово», суммы запуска и
// подписки, срок запуска, заметки и оплаты клиента (они же — доходы в «Финансах»).

import { now, parseJson } from './db.js';
import { localNow } from './expenses.js';
import { HttpError } from './http.js';

export const PSTAGES = [
  ['start', 'Старт'],
  ['build', 'Сборка'],
  ['test', 'Тест'],
  ['launch', 'Запуск'],
  ['support', 'Сопровождение'],
  ['stopped', 'Остановлен']
];
export const PAY_KINDS = { prepay: 'Предоплата', launch: 'Оплата запуска', monthly: 'Подписка', other: 'Другое' };
const KEYS = PSTAGES.map((s) => s[0]);
const LABEL = Object.fromEntries(PSTAGES);
const isDate = (s) => typeof s === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(s) && !Number.isNaN(Date.parse(s));
const clean = (v, n = 300) => String(v ?? '').replace(/\s+/g, ' ').trim().slice(0, n);
const amountOf = (v) => {
  if (v === '' || v == null) return null;
  const n = Number(v);
  if (!Number.isFinite(n) || n < 0 || n > 1e9) throw new HttpError(400, 'bad_amount', 'Сумма — число не меньше нуля');
  return Math.round(n * 100) / 100;
};

export function createProduction({ db, timeZone, log = console }) {
  const today = () => localNow(timeZone).date;

  function note(id, text) {
    db.prepare('insert into project_notes (project_id, created_at, text) values (?, ?, ?)').run(id, now(), text);
    db.prepare('update projects set updated_at = ? where id = ?').run(now(), id);
  }

  /** Проект по заявке; если его нет — создаётся из заявки (имя, процессы, суммы набора). */
  function ensureFromLead(leadId, stage = 'start') {
    const have = db.prepare('select id from projects where lead_id = ?').get(leadId);
    if (have) return have.id;
    const l = db.prepare('select * from leads where id = ?').get(leadId);
    if (!l) return null;
    const q = parseJson(l.quote, null);
    const procs = parseJson(l.processes, []).map((name) => ({ name: clean(name, 60), done: false })).filter((p) => p.name);
    const name = l.industry ? `${l.name} · ${l.industry}` : l.name;
    const t = now();
    const r = db.prepare(`insert into projects (lead_id, created_at, updated_at, name, stage, processes, launch, monthly, currency)
      values (?,?,?,?,?,?,?,?,?)`).run(leadId, t, t, clean(name, 120), KEYS.includes(stage) ? stage : 'start', JSON.stringify(procs),
      q?.launch ?? null, q?.monthly ?? null, q?.currency ?? null);
    const id = Number(r.lastInsertRowid);
    note(id, `Проект создан из заявки № ${leadId}: договор подписан`);
    return id;
  }

  // Заявки, которые уже на «Договоре», получают проекты; бывший этап заявок «Запуск» —
  // это проект на этапе «Запуск», а сама заявка остаётся на «Договоре».
  function migrate() {
    for (const l of db.prepare("select id, status from leads where status in ('contract', 'launch')").all()) {
      const fresh = !db.prepare('select 1 from projects where lead_id = ?').get(l.id);
      if (fresh) ensureFromLead(l.id, l.status === 'launch' ? 'launch' : 'start');
      if (l.status === 'launch') db.prepare("update leads set status = 'contract' where id = ?").run(l.id);
    }
  }

  function rowOut(r) {
    if (!r) return null;
    const paid = db.prepare('select currency, sum(amount) as sum from payments where project_id = ? group by currency').all(r.id);
    return { ...r, processes: parseJson(r.processes, []), paid };
  }

  const SELECT = `select p.*, l.via, l.contact, l.industry, l.size from projects p left join leads l on l.id = p.lead_id`;

  function list() {
    return db.prepare(`${SELECT} order by p.updated_at desc limit 500`).all().map(rowOut);
  }

  function one(id) {
    const p = rowOut(db.prepare(`${SELECT} where p.id = ?`).get(id));
    if (!p) return null;
    p.notes = db.prepare('select * from project_notes where project_id = ? order by id').all(id);
    p.payments = db.prepare('select * from payments where project_id = ? order by paid_on desc, id desc').all(id);
    return p;
  }

  const must = (id) => {
    const r = db.prepare('select * from projects where id = ?').get(id);
    if (!r) throw new HttpError(404, 'not_found');
    return r;
  };
  const idByLead = (leadId) => db.prepare('select id from projects where lead_id = ?').get(leadId)?.id || null;

  function setStage(id, stage, reason) {
    const p = must(id);
    if (!KEYS.includes(stage)) throw new HttpError(400, 'bad_stage', 'Неизвестный этап');
    const why = clean(reason, 300);
    if (stage === 'stopped' && !why) throw new HttpError(400, 'need_reason', 'Напишите, почему проект остановлен');
    if (p.stage === stage && stage !== 'stopped') return;
    db.prepare('update projects set stage = ?, stop_reason = ?, updated_at = ? where id = ?').run(stage, stage === 'stopped' ? why : null, now(), id);
    note(id, `Этап: ${LABEL[stage]}${stage === 'stopped' ? ` — ${why}` : ''}`);
  }

  function update(id, input = {}) {
    const p = must(id);
    const next = {
      name: input.name !== undefined ? clean(input.name, 120) || p.name : p.name,
      launch: input.launch !== undefined ? amountOf(input.launch) : p.launch,
      monthly: input.monthly !== undefined ? amountOf(input.monthly) : p.monthly,
      currency: input.currency !== undefined ? clean(input.currency, 8).toUpperCase() || null : p.currency,
      due_on: input.due_on !== undefined ? (input.due_on || null) : p.due_on
    };
    if (next.due_on && !isDate(next.due_on)) throw new HttpError(400, 'bad_date', 'Срок — дата');
    db.prepare('update projects set name = ?, launch = ?, monthly = ?, currency = ?, due_on = ?, updated_at = ? where id = ?')
      .run(next.name, next.launch, next.monthly, next.currency, next.due_on, now(), id);
  }

  /** Процесс клиента: отметить готовым, добавить новый или убрать. */
  function processes(id, { index, done, add, remove } = {}) {
    const p = must(id);
    const list = parseJson(p.processes, []);
    if (add) {
      const name = clean(add, 60);
      if (!name) throw new HttpError(400, 'empty', 'Напишите процесс');
      list.push({ name, done: false });
    } else if (Number.isInteger(index) && list[index]) {
      if (remove) list.splice(index, 1);
      else {
        list[index].done = Boolean(done);
        if (list[index].done) note(id, `Готово: ${list[index].name}`);
      }
    } else throw new HttpError(400, 'bad_process', 'Нет такого процесса');
    db.prepare('update projects set processes = ?, updated_at = ? where id = ?').run(JSON.stringify(list), now(), id);
  }

  function addNote(id, text) {
    must(id);
    const t = clean(text, 2000);
    if (!t) throw new HttpError(400, 'empty', 'Пустая заметка');
    note(id, t);
  }

  /** Оплата клиента по проекту. Она же — доход в «Финансах». */
  function addPayment(id, { amount, currency, kind, paid_on, note: text } = {}) {
    const p = id == null ? null : must(id);
    const a = amountOf(amount);
    if (!a) throw new HttpError(400, 'bad_amount', 'Укажите сумму оплаты');
    const cur = clean(currency || p?.currency || '', 8).toUpperCase();
    if (!cur) throw new HttpError(400, 'bad_currency', 'Укажите валюту');
    const day = paid_on || today();
    if (!isDate(day)) throw new HttpError(400, 'bad_date', 'Дата оплаты — дата');
    const k = PAY_KINDS[kind] ? kind : 'other';
    db.prepare('insert into payments (project_id, created_at, paid_on, amount, currency, kind, note) values (?,?,?,?,?,?,?)')
      .run(p ? p.id : null, now(), day, a, cur, k, clean(text, 300) || null);
    if (p) note(p.id, `Оплата: ${PAY_KINDS[k]} — ${a} ${cur}`);
  }

  try { migrate(); } catch (err) { log.error('[production] перенос заявок не удался:', err.message); }

  return { list, one, idByLead, ensureFromLead, setStage, update, processes, addNote, addPayment, migrate, stages: PSTAGES, payKinds: PAY_KINDS };
}
