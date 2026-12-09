// Финансы: доходы (оплаты клиентов из «Производства»), расходы (разовые траты и
// списания регулярных платежей из «Расходов») и прибыль по месяцам.
// Всё переводится в одну валюту — ту, в которой клиенты видят цены (рубли), по
// курсу из «Прайса» (ЦБ РФ или свой). Сумма в валюте без курса (например, бат)
// в итог не попадает и показывается отдельно, чтобы ничего не потерялось молча.

import { now } from './db.js';
import { localNow, addMonths } from './expenses.js';
import { PRICING, convertExact } from './catalog.js';
import { HttpError } from './http.js';

export const SPEND_CATEGORIES = ['Маркетинг', 'Сервер и сервисы', 'ИИ', 'Люди и подрядчики', 'Налоги', 'Другое'];
const clean = (v, n = 300) => String(v ?? '').replace(/\s+/g, ' ').trim().slice(0, n);
const isDate = (s) => typeof s === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(s) && !Number.isNaN(Date.parse(s));
/** «маркетинг», «Маркетинг и реклама» → «Маркетинг»: по этой категории считается окупаемость каналов. */
export const normCategory = (c) => (/^\s*маркет/i.test(String(c || '')) ? 'Маркетинг' : clean(c, 60) || 'Другое');

/** Валюта финансов: валюта цен для клиентов, если для неё есть курс, иначе валюта прайса. */
export function mainCurrency() {
  return convertExact(1, PRICING.client, PRICING.currency) != null ? PRICING.client : PRICING.currency;
}

/** Суммы в разных валютах → в валюте финансов. skipped — то, что перевести нечем. */
export function convertRows(rows) {
  const currency = mainCurrency();
  const skipped = {};
  const out = rows.map((r) => {
    const value = convertExact(r.amount, currency, r.currency);
    if (value == null) skipped[r.currency] = Math.round(((skipped[r.currency] || 0) + Number(r.amount || 0)) * 100) / 100;
    return { ...r, value };
  });
  return { currency, rows: out, skipped: Object.entries(skipped).map(([cur, amount]) => ({ currency: cur, amount })) };
}

const sum = (rows) => Math.round(rows.reduce((s, r) => s + (r.value ?? 0), 0));
const monthOk = (m) => typeof m === 'string' && /^\d{4}-(0[1-9]|1[0-2])$/.test(m);

export function createFinance({ db, timeZone }) {
  const thisMonth = () => localNow(timeZone).date.slice(0, 7);
  const range = (ym) => [`${ym}-01`, addMonths(`${ym}-01`, 1, 1)];

  function addSpend({ spent_on, amount, currency, category, source, note } = {}) {
    const a = Number(amount);
    if (!Number.isFinite(a) || a <= 0 || a > 1e9) throw new HttpError(400, 'bad_amount', 'Укажите сумму расхода');
    const cur = clean(currency, 8).toUpperCase();
    if (!cur) throw new HttpError(400, 'bad_currency', 'Укажите валюту');
    const day = spent_on || localNow(timeZone).date;
    if (!isDate(day)) throw new HttpError(400, 'bad_date', 'Дата — в формате ГГГГ-ММ-ДД');
    const cat = normCategory(category);
    db.prepare('insert into spend (created_at, spent_on, amount, currency, category, source, note) values (?,?,?,?,?,?,?)')
      .run(now(), day, Math.round(a * 100) / 100, cur, cat, cat === 'Маркетинг' ? clean(source, 60) || null : null, clean(note) || null);
  }

  // Ошибочные записи можно удалить: это ручной учёт, а не бухгалтерия
  const deleteSpend = (id) => db.prepare('delete from spend where id = ?').run(id).changes > 0;
  const deletePayment = (id) => db.prepare('delete from payments where id = ?').run(id).changes > 0;

  function totals(ym) {
    const [from, to] = range(ym);
    const income = convertRows(db.prepare('select amount, currency from payments where paid_on >= ? and paid_on < ?').all(from, to));
    const expense = convertRows(db.prepare('select amount, currency from spend where spent_on >= ? and spent_on < ?').all(from, to));
    return { month: ym, income: sum(income.rows), expense: sum(expense.rows), profit: sum(income.rows) - sum(expense.rows) };
  }

  /** Месяц целиком: итоги, оплаты, расходы, подписка в месяц и последние полгода для сравнения. */
  function month(ym = thisMonth()) {
    const m = monthOk(ym) ? ym : thisMonth();
    const [from, to] = range(m);
    const pay = convertRows(db.prepare(`select y.*, p.name as project from payments y left join projects p on p.id = y.project_id
      where y.paid_on >= ? and y.paid_on < ? order by y.paid_on desc, y.id desc`).all(from, to));
    const sp = convertRows(db.prepare('select * from spend where spent_on >= ? and spent_on < ? order by spent_on desc, id desc').all(from, to));
    const cats = {};
    for (const r of sp.rows) cats[r.category] = (cats[r.category] || 0) + (r.value ?? 0);
    // подписка в месяц: проекты на сопровождении
    const subs = convertRows(db.prepare("select monthly as amount, currency from projects where stage = 'support' and monthly > 0 and currency is not null").all());
    const history = [];
    for (let i = 5; i >= 0; i -= 1) history.push(totals(addMonths(`${m}-01`, -i, 1).slice(0, 7)));
    const skipped = {};
    for (const s of [...pay.skipped, ...sp.skipped, ...subs.skipped]) skipped[s.currency] = (skipped[s.currency] || 0) + s.amount;
    return {
      month: m, current: thisMonth(), currency: pay.currency,
      income: sum(pay.rows), expense: sum(sp.rows), profit: sum(pay.rows) - sum(sp.rows), mrr: sum(subs.rows),
      payments: pay.rows, spend: sp.rows,
      byCategory: Object.entries(cats).map(([category, value]) => ({ category, value: Math.round(value) })).sort((a, b) => b.value - a.value),
      history, unconverted: Object.entries(skipped).map(([currency, amount]) => ({ currency, amount }))
    };
  }

  return { addSpend, deleteSpend, deletePayment, month, categories: SPEND_CATEGORIES };
}
