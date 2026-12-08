// Учёт запросов к Claude: каждый ответ API записывается с токенами и ценой
// (lib/models.js). Портал показывает расход за день, неделю и месяц, а
// панель «Сервер» — сколько запросов и ошибок сегодня.

import { now } from './db.js';
import { localNow, addDays } from './expenses.js';
import { MODELS, costOf } from './models.js';

export function createUsage({ db, timeZone }) {
  const today = () => localNow(timeZone).date;

  function record({ purpose, model, usage, ms = null, ok = true, chatId = null }) {
    const u = usage || {};
    const m = MODELS[model] ? model : String(model || 'unknown').slice(0, 60);
    db.prepare(`insert into ai_usage (at, day, purpose, model, input, output, cache_read, cache_write, cost, ms, ok, chat_id)
      values (?,?,?,?,?,?,?,?,?,?,?,?)`).run(now(), today(), purpose, m, u.input_tokens || 0, u.output_tokens || 0,
      u.cache_read_input_tokens || 0, u.cache_creation_input_tokens || 0, ok ? costOf(m, u) : 0, ms, ok ? 1 : 0, chatId);
  }

  function sum(fromDay) {
    const r = db.prepare(`select count(*) as calls, coalesce(sum(cost),0) as cost, coalesce(sum(input+cache_read+cache_write),0) as input,
      coalesce(sum(output),0) as output, coalesce(sum(1-ok),0) as errors from ai_usage where day >= ?`).get(fromDay);
    return { calls: r.calls, cost: r.cost, input: r.input, output: r.output, errors: r.errors };
  }

  function summary() {
    const d = today();
    const monthStart = d.slice(0, 8) + '01';
    const byModel = db.prepare(`select model, purpose, count(*) as calls, sum(cost) as cost, sum(input+cache_read+cache_write) as input, sum(output) as output
      from ai_usage where day >= ? group by model, purpose order by cost desc`).all(monthStart)
      .map((r) => ({ ...r, name: MODELS[r.model]?.short || r.model }));
    const chats = db.prepare("select count(distinct chat_id) as n from ai_usage where day >= ? and purpose = 'consultant' and chat_id is not null").get(monthStart).n;
    const month = sum(monthStart);
    const consultantCost = byModel.filter((r) => r.purpose === 'consultant').reduce((s, r) => s + r.cost, 0);
    const days = db.prepare('select day, sum(cost) as cost from ai_usage where day >= ? group by day').all(addDays(d, -29));
    const map = Object.fromEntries(days.map((r) => [r.day, r.cost]));
    return {
      today: sum(d), week: sum(addDays(d, -6)), month, total: sum('0000'),
      byModel, perChat: chats ? consultantCost / chats : null, chats,
      days: Array.from({ length: 30 }, (_, i) => { const day = addDays(d, i - 29); return { day, cost: map[day] || 0 }; })
    };
  }

  /** Для панели «Сервер»: сегодня и последние 15 минут. */
  function health() {
    const since = new Date(Date.now() - 15 * 60 * 1000).toISOString();
    const recent = db.prepare("select count(*) as calls, coalesce(sum(1-ok),0) as errors, avg(case when ok=1 then ms end) as ms from ai_usage where at >= ? and purpose = 'consultant'").get(since);
    return { today: sum(today()), recent: { calls: recent.calls, errors: recent.errors, ms: recent.ms ? Math.round(recent.ms) : null } };
  }

  return { record, summary, health };
}
