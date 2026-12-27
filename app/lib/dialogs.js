// Диалоги с консультантом для портала: воронка, статусы, краткие итоги,
// «взять разговор» (владелец пишет посетителю сам, бот молчит) и итог дня
// в Telegram.
//
// Статусы считаются по факту:
//   lead       — из разговора получилась заявка;
//   human      — разговор ведёт владелец;
//   live       — посетитель писал меньше 10 минут назад;
//   abandoned  — поговорили (3+ сообщения), но ушли без заявки;
//   none       — пара сообщений и тишина;
//   suspect    — охранник заподозрил бота: разговор на паузе или отмечен;
//   blocked    — заблокирован (браузер и адрес).

import Anthropic from '@anthropic-ai/sdk';
import { now, parseJson, getSetting, setSetting } from './db.js';
import { HttpError } from './http.js';
import { escapeHtml, outageDur } from './telegram.js';
import { localNow, addDays } from './expenses.js';

export const STATUS = {
  suspect: 'Подозрение на бота',
  blocked: 'Заблокирован',
  live: 'Идёт сейчас',
  human: 'Ведёте вы',
  lead: 'Заявка',
  abandoned: 'Брошен',
  none: 'Без заявки'
};
const IDLE = 10 * 60 * 1000;
const HUMAN_PAUSE = 2 * 3600 * 1000;
const VID = /^[A-Za-z0-9_-]{8,40}$/;
const SUMMARY_MODEL = 'claude-haiku-5-5';

const SUMMARY_SCHEMA = {
  type: 'object',
  additionalProperties: false,
  properties: {
    title: { type: 'string', description: 'Бизнес собеседника в 2–5 словах, с размером, если он назван. Если не назвал — «Не назвал бизнес»' },
    summary: { type: 'string', description: 'Одно предложение: о чём говорили и на чём остановились' },
    outcome: { type: 'string', description: 'Если заявки нет — главная причина в 2–6 словах (например «ушёл на вопросе о цене», «просто смотрит»). Если заявка есть — «оставил контакт»' }
  },
  required: ['title', 'summary', 'outcome']
};

export function createDialogs({ db, bot, timeZone, staffUrl, apiKey, client: injected, usage = null, log = console }) {
  const client = injected || (apiKey ? new Anthropic({ apiKey, maxRetries: 1, timeout: 30_000 }) : null);
  const today = () => localNow(timeZone).date;
  // Начало местного дня в UTC: «сегодня» считается по часам владельца
  const tzOffset = () => {
    const p = Object.fromEntries(new Intl.DateTimeFormat('en-US', { timeZone, hourCycle: 'h23', year: 'numeric', month: '2-digit',
      day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit' }).formatToParts(new Date()).map((x) => [x.type, x.value]));
    return Date.UTC(+p.year, +p.month - 1, +p.day, +p.hour, +p.minute, +p.second) - Math.floor(Date.now() / 1000) * 1000;
  };
  const sinceIso = (days) => new Date(Date.parse(`${addDays(today(), -(days - 1))}T00:00:00Z`) - tzOffset()).toISOString();

  function recordEvent(kind, vid) {
    if (!['visit', 'open', 'city_end', 'replay'].includes(kind) || !VID.test(String(vid || ''))) return false;
    db.prepare('insert or ignore into visits (day, vid, kind) values (?, ?, ?)').run(today(), vid, kind);
    return true;
  }

  function statusOf(r, t = Date.now()) {
    const g = parseJson(r.guard, null);
    if (g?.state === 'blocked') return 'blocked';
    if (g?.state === 'paused' || g?.state === 'flagged') return 'suspect';
    if (r.lead_id) return 'lead';
    if ((r.human_until || 0) > t) return 'human';
    if (t - Date.parse(r.updated_at) < IDLE) return 'live';
    return r.turns >= 3 ? 'abandoned' : 'none';
  }

  function brief(r) {
    const map = parseJson(r.map, {});
    const transcript = parseJson(r.transcript, []);
    const first = transcript.find((m) => m.who === 'client');
    const fallbackTitle = map.industry ? `${map.industry}${map.size ? `, ${map.size}` : ''}` : 'Не назвал бизнес';
    return {
      id: r.id,
      created_at: r.created_at,
      updated_at: r.updated_at,
      turns: r.turns,
      lead_id: r.lead_id,
      status: statusOf(r),
      title: r.summary_title || fallbackTitle,
      summary: r.summary || (first ? first.text.slice(0, 160) : ''),
      outcome: r.outcome || null,
      ai: Boolean(r.summary),
      style: r.style || null,
      lang: /^\/en(\/|$)/.test(r.page || '') ? 'en' : 'ru',
      hasMap: Boolean(map.processes && Object.keys(map.processes).length),
      guard: parseJson(r.guard, null)
    };
  }

  function list({ days = 1 } = {}) {
    const d = [1, 7, 30].includes(Number(days)) ? Number(days) : 1;
    const from = sinceIso(d);
    const fromDay = addDays(today(), -(d - 1));
    const rows = db.prepare('select * from chats where created_at >= ? order by updated_at desc limit 300').all(from);
    const dialogs = rows.map(brief);
    const counts = { all: dialogs.length };
    for (const k of Object.keys(STATUS)) counts[k] = dialogs.filter((x) => x.status === k).length;
    const visits = db.prepare("select count(distinct vid) as n from visits where kind = 'visit' and day >= ?").get(fromDay).n;
    const opens = db.prepare("select count(distinct vid) as n from visits where kind = 'open' and day >= ?").get(fromDay).n;
    // the opening city film: watched to the end, and pressed «watch again»
    const watched = db.prepare("select count(distinct vid) as n from visits where kind = 'city_end' and day >= ?").get(fromDay).n;
    const replays = db.prepare("select count(distinct vid) as n from visits where kind = 'replay' and day >= ?").get(fromDay).n;
    // leads come from the leads table itself: a form sent from inside a chat is one lead, not two
    const leadsMade = db.prepare('select count(*) as n from leads where created_at >= ?').get(from).n;
    const funnel = {
      visits,
      watched,
      replays,
      opens,
      started: dialogs.filter((x) => x.turns > 0).length,
      mapped: dialogs.filter((x) => x.hasMap).length,
      leads: leadsMade
    };
    return { days: d, funnel, counts, dialogs, statuses: STATUS };
  }

  function one(id) {
    const r = db.prepare('select * from chats where id = ?').get(id);
    if (!r) return null;
    return { ...brief(r), transcript: parseJson(r.transcript, []), map: parseJson(r.map, {}), human_until: r.human_until || 0,
      visitor: r.vid ? '…' + r.vid.slice(-6) : null, ip: r.ip || null };
  }

  /** Владелец пишет посетителю сам. Бот молчит 2 часа, каждое сообщение продлевает паузу. */
  function ownerSay(id, text) {
    const t = String(text || '').trim().slice(0, 2000);
    if (!t) throw new HttpError(400, 'empty', 'Пустое сообщение');
    const r = db.prepare('select transcript from chats where id = ?').get(id);
    if (!r) throw new HttpError(404, 'not_found');
    const transcript = parseJson(r.transcript, []);
    transcript.push({ who: 'owner', text: t, at: now() });
    // История для Claude соберётся заново из переписки, когда разговор вернут боту
    db.prepare("update chats set transcript = ?, human_until = ?, messages = '{}', updated_at = ? where id = ?")
      .run(JSON.stringify(transcript), Date.now() + HUMAN_PAUSE, now(), id);
    return one(id);
  }

  function release(id) {
    if (!db.prepare('update chats set human_until = 0 where id = ?').run(id).changes) throw new HttpError(404, 'not_found');
    return one(id);
  }

  /** Для посетителя: сообщения владельца после индекса after. */
  function forVisitor(id, after = 0) {
    const r = db.prepare('select transcript, human_until from chats where id = ?').get(id);
    if (!r) throw new HttpError(404, 'not_found');
    const transcript = parseJson(r.transcript, []);
    const from = Math.max(0, Number(after) || 0);
    const messages = transcript.map((m, i) => ({ ...m, i })).slice(from).filter((m) => m.who === 'owner').map(({ i, text, at }) => ({ i, text, at }));
    return { total: transcript.length, human: (r.human_until || 0) > Date.now(), messages };
  }

  /* ---------- краткие итоги ---------- */
  async function summarizeOne(r) {
    const transcript = parseJson(r.transcript, []);
    const text = transcript.map((m) => `${m.who === 'client' ? 'Посетитель' : m.who === 'owner' ? 'Владелец' : m.who === 'event' ? 'Событие' : 'Консультант'}: ${m.text}`).join('\n').slice(-8000);
    const t = Date.now();
    const res = await client.messages.create({
      model: SUMMARY_MODEL,
      max_tokens: 1500,
      output_config: { effort: 'low', format: { type: 'json_schema', schema: SUMMARY_SCHEMA } },
      system: 'Ты помогаешь владельцу Market Game разбирать разговоры консультанта на сайте с посетителями. Пиши по-русски, коротко и по делу, без оценок посетителя. Не придумывай того, чего нет в переписке.',
      messages: [{ role: 'user', content: `${r.lead_id ? 'Заявка из разговора есть.' : 'Заявки из разговора нет.'}\n\nПереписка:\n${text}` }]
    });
    usage?.record({ purpose: 'summary', model: res.model || SUMMARY_MODEL, usage: res.usage, ms: Date.now() - t, chatId: r.id });
    if (res.stop_reason === 'refusal') return null;
    const block = res.content.find((b) => b.type === 'text');
    const data = block ? parseJson(block.text, null) : null;
    if (!data || !data.summary) return null;
    return { title: String(data.title || '').slice(0, 80), summary: String(data.summary).slice(0, 300), outcome: String(data.outcome || '').slice(0, 80) };
  }

  async function summarizePending(limit = 4) {
    if (!client) return 0;
    const cutoff = new Date(Date.now() - IDLE).toISOString();
    const rows = db.prepare(`select * from chats where turns > 0 and updated_at < ? and (summary_turns is null or summary_turns != turns)
      order by updated_at desc limit ?`).all(cutoff, limit);
    let n = 0;
    for (const r of rows) {
      try {
        const s = await summarizeOne(r);
        db.prepare('update chats set summary_title = ?, summary = ?, outcome = ?, summary_turns = ? where id = ?')
          .run(s?.title || null, s?.summary || null, s?.outcome || null, r.turns, r.id);
        if (s) n += 1;
      } catch (err) {
        log.warn('[dialogs] итог не получен:', err.message);
        // Не повторяем бесконечно: попробуем снова, когда в разговоре появятся новые сообщения
        db.prepare('update chats set summary_turns = ? where id = ?').run(r.turns, r.id);
      }
    }
    return n;
  }

  /* ---------- итог дня в Telegram ---------- */
  async function digest(at = new Date()) {
    const { date, hour } = localNow(timeZone, at);
    if (hour < 19 || getSetting(db, 'digest_day') === date || !bot.linked()) return false;
    const { funnel, counts, dialogs } = list({ days: 1 });
    setSetting(db, 'digest_day', date);
    if (!counts.all && !funnel.visits) return false;
    const reasons = {};
    for (const d of dialogs) if (!d.lead_id && d.outcome) reasons[d.outcome] = (reasons[d.outcome] || 0) + 1;
    const top = Object.entries(reasons).sort((a, b) => b[1] - a[1]).slice(0, 3).map(([k, v]) => `${escapeHtml(k)} (${v})`);
    // every figure on its own line, grouped: visitors, conversations, how they ended
    const lines = [
      '<b>Итог дня на сайте</b>',
      '',
      `Зашли на сайт: <b>${funnel.visits}</b>`,
      `Открыли чат: <b>${funnel.opens}</b>`,
      '',
      `Разговоров: <b>${funnel.started}</b>`,
      `Схема собрана: <b>${funnel.mapped}</b>`,
      `Заявок: <b>${funnel.leads}</b>`,
      '',
      `Брошены: <b>${counts.abandoned}</b>`,
      `Без заявки: <b>${counts.none}</b>`
    ];
    if (top.length) lines.push('', 'Частые причины:', ...top.map((x) => `• ${x}`));
    // короткие обрывы связи с Telegram за сутки — одной строкой; подробности в журнале на вкладке «Сервер»
    const outs = bot.outages ? bot.outages({ since: at.getTime() - 86400_000 }) : [];
    if (outs.length) lines.push('', `Связь с Telegram пропадала: <b>${outs.length}</b> ${[2, 3, 4].includes(outs.length % 10) && ![12, 13, 14].includes(outs.length % 100) ? 'раза' : 'раз'}, всего ${outageDur(outs.reduce((a, o) => a + o.ms, 0))}`, `Журнал: ${staffUrl}/#server`);
    lines.push('', `Открыть: ${staffUrl}/#dialogs`);
    await bot.notify(lines.join('\n'));
    return true;
  }

  let timer = null;
  return {
    recordEvent, statusOf, list, one, ownerSay, release, forVisitor, summarizePending, digest,
    start() {
      const run = async () => {
        try { await summarizePending(); await digest(); } catch (err) { log.error('[dialogs]', err.message); }
      };
      timer = setInterval(run, 120_000);
      timer.unref();
      setTimeout(run, 20_000).unref();
    },
    stop() { clearInterval(timer); }
  };
}
