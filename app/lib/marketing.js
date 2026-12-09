// Маркетинг: откуда приходят посетители и во что превращаются.
// Главная цифра раздела — заходы на сайт. Источник браузера запоминается при
// первом заходе: метки ссылки (utm_source…) или сайт, с которого перешли
// (Google, Instagram…). Дальше по номеру браузера (vid) тот же источник
// получают его разговор, заявка, договор (проект) и оплаты.
// Сквозная воронка по каждому источнику: посетители → диалоги → заявки → договоры,
// и рядом деньги: сколько потрачено на канал и сколько он принёс.

import { now } from './db.js';
import { localNow, addDays, addMonths, startOfDayIso } from './expenses.js';
import { convertRows } from './finance.js';
import { HttpError } from './http.js';

const VID = /^[A-Za-z0-9_-]{8,40}$/;
export const NO_SOURCE = 'Без источника';
export const DIRECT = 'Прямые заходы';
const clean = (v, n = 80) => String(v ?? '').replace(/\s+/g, ' ').trim().slice(0, n);
// Метка в ссылке — латиницей: «шапка профиля» → shapka-profilya (русские буквы в адресе превращаются в %D1%88…)
const LAT = { а: 'a', б: 'b', в: 'v', г: 'g', д: 'd', е: 'e', ё: 'e', ж: 'zh', з: 'z', и: 'i', й: 'y', к: 'k', л: 'l', м: 'm', н: 'n', о: 'o',
  п: 'p', р: 'r', с: 's', т: 't', у: 'u', ф: 'f', х: 'h', ц: 'ts', ч: 'ch', ш: 'sh', щ: 'sch', ъ: '', ы: 'y', ь: '', э: 'e', ю: 'yu', я: 'ya' };
const slug = (v) => clean(v, 60).toLowerCase().replace(/[а-яё]/g, (c) => LAT[c] ?? '').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 50);

// Каналы для ссылок с метками: метка utm_source → название в отчётах
export const CHANNELS = {
  instagram: 'Instagram', telegram: 'Telegram', whatsapp: 'WhatsApp', youtube: 'YouTube', vk: 'ВКонтакте',
  facebook: 'Facebook', tiktok: 'TikTok', yandex: 'Яндекс', google: 'Google', email: 'Почта', qr: 'Визитка и QR', partner: 'Партнёры'
};
const ALIAS = { ig: 'instagram', insta: 'instagram', tg: 'telegram', wa: 'whatsapp', yt: 'youtube', vkontakte: 'vk', fb: 'facebook',
  ya: 'yandex', direct: 'yandex', 'yandex-direct': 'yandex', mail: 'email', card: 'qr', vizitka: 'qr' };
// Сайты, с которых переходят: часть адреса → название
const REFERRERS = [
  [/(^|\.)google\./, 'Google'], [/(^|\.)(yandex\.|ya\.ru$)/, 'Яндекс'], [/(^|\.)instagram\.com$/, 'Instagram'],
  [/(^|\.)(t\.me|telegram\.(org|me))$/, 'Telegram'], [/(^|\.)(wa\.me|whatsapp\.com)$/, 'WhatsApp'],
  [/(^|\.)(youtube\.com|youtu\.be)$/, 'YouTube'], [/(^|\.)(vk\.com|vk\.ru)$/, 'ВКонтакте'], [/(^|\.)facebook\.com$/, 'Facebook'],
  [/(^|\.)tiktok\.com$/, 'TikTok'], [/(^|\.)bing\.com$/, 'Bing'], [/(^|\.)duckduckgo\.com$/, 'DuckDuckGo'], [/(^|\.)(mail\.ru|go\.mail\.ru)$/, 'Mail.ru']
];

/** Источник по меткам и адресу, с которого перешли. ownHosts — свои сайты: переход с них источником не считается. */
export function sourceOf({ utm_source, utm_medium, utm_campaign, ref } = {}, ownHosts = []) {
  const medium = clean(utm_medium, 60) || null;
  const campaign = clean(utm_campaign, 80) || null;
  let host = '';
  try { host = ref ? new URL(String(ref)).hostname.toLowerCase().replace(/^www\./, '') : ''; } catch { host = ''; }
  if (host && ownHosts.some((h) => host === h || host.endsWith('.' + h))) host = '';
  const tag = clean(utm_source, 60).toLowerCase();
  if (tag) {
    const key = ALIAS[tag] || tag;
    return { source: CHANNELS[key] || clean(utm_source, 40), medium, campaign, ref: host || null };
  }
  if (host) {
    const hit = REFERRERS.find(([re]) => re.test(host));
    return { source: hit ? hit[1] : host, medium: medium || 'referral', campaign, ref: host };
  }
  return { source: DIRECT, medium, campaign, ref: null };
}

export function createMarketing({ db, timeZone, siteUrl = 'https://marketgame.biz', staffUrl = '' }) {
  const ownHosts = [siteUrl, staffUrl].map((u) => { try { return new URL(u).hostname.replace(/^www\./, ''); } catch { return ''; } }).filter(Boolean);
  const today = () => localNow(timeZone).date;

  /** Первый заход браузера: запоминаем источник. Повторные заходы источник не меняют. */
  function recordVisit(vid, src = {}) {
    if (!VID.test(String(vid || ''))) return false;
    const s = sourceOf(src, ownHosts);
    const landing = clean(src.page, 120) || null;
    return db.prepare('insert or ignore into visitors (vid, first_at, day, source, medium, campaign, ref, landing) values (?,?,?,?,?,?,?,?)')
      .run(vid, now(), today(), s.source, s.medium, s.campaign, s.ref, landing).changes > 0;
  }

  /** Источник по номеру браузера, для разговоров и заявок. */
  const sourceOfVid = (vid) => (vid && db.prepare('select source from visitors where vid = ?').get(vid)?.source) || NO_SOURCE;

  // Источник для заявки: её браузер или браузер разговора, из которого она пришла
  const LEAD_SRC = `coalesce((select source from visitors where vid = coalesce(l.vid, (select vid from chats where id = l.chat_id))), '${NO_SOURCE}')`;

  /**
   * Отчёт за период: воронка целиком и по источникам, деньги по каналам.
   * days: 1, 7, 30 — последние дни; month: 'ГГГГ-ММ' — календарный месяц (для «Финансов»).
   */
  function report({ days = 7, month } = {}) {
    const d = [1, 7, 30].includes(Number(days)) ? Number(days) : 7;
    const byMonth = typeof month === 'string' && /^\d{4}-(0[1-9]|1[0-2])$/.test(month);
    const fromDay = byMonth ? `${month}-01` : addDays(today(), -(d - 1));
    const toDay = byMonth ? addMonths(fromDay, 1, 1) : addDays(today(), 1);
    const from = startOfDayIso(fromDay, timeZone), to = startOfDayIso(toDay, timeZone);
    const one = (sql, ...a) => db.prepare(sql).get(...a).n;
    const funnel = {
      visits: one("select count(*) as n from visits where kind = 'visit' and day >= ? and day < ?", fromDay, toDay),
      visitors: one("select count(distinct vid) as n from visits where kind = 'visit' and day >= ? and day < ?", fromDay, toDay),
      watched: one("select count(distinct vid) as n from visits where kind = 'city_end' and day >= ? and day < ?", fromDay, toDay),
      opens: one("select count(distinct vid) as n from visits where kind = 'open' and day >= ? and day < ?", fromDay, toDay),
      chats: one('select count(*) as n from chats where created_at >= ? and created_at < ? and turns > 0', from, to),
      leads: one('select count(*) as n from leads where created_at >= ? and created_at < ?', from, to),
      contracts: one('select count(*) as n from projects where created_at >= ? and created_at < ?', from, to)
    };
    const by = new Map();
    const row = (s) => { if (!by.has(s)) by.set(s, { source: s, visitors: 0, chats: 0, leads: 0, contracts: 0, spend: 0, revenue: 0 }); return by.get(s); };
    const put = (field, rows) => { for (const r of rows) row(r.source)[field] += r.n; };
    put('visitors', db.prepare(`select coalesce(v.source, '${NO_SOURCE}') as source, count(distinct s.vid) as n
      from visits s left join visitors v on v.vid = s.vid where s.kind = 'visit' and s.day >= ? and s.day < ? group by 1`).all(fromDay, toDay));
    put('chats', db.prepare(`select coalesce(v.source, '${NO_SOURCE}') as source, count(*) as n
      from chats c left join visitors v on v.vid = c.vid where c.created_at >= ? and c.created_at < ? and c.turns > 0 group by 1`).all(from, to));
    put('leads', db.prepare(`select ${LEAD_SRC} as source, count(*) as n from leads l where l.created_at >= ? and l.created_at < ? group by 1`).all(from, to));
    put('contracts', db.prepare(`select ${LEAD_SRC} as source, count(*) as n
      from projects p join leads l on l.id = p.lead_id where p.created_at >= ? and p.created_at < ? group by 1`).all(from, to));
    const spend = convertRows(db.prepare("select coalesce(source, '') as source, amount, currency from spend where category = 'Маркетинг' and spent_on >= ? and spent_on < ?").all(fromDay, toDay));
    for (const r of spend.rows) row(r.source || 'Маркетинг без канала').spend += r.value ?? 0;
    const revenue = convertRows(db.prepare(`select ${LEAD_SRC} as source, y.amount, y.currency from payments y
      join projects p on p.id = y.project_id join leads l on l.id = p.lead_id where y.paid_on >= ? and y.paid_on < ?`).all(fromDay, toDay));
    for (const r of revenue.rows) row(r.source).revenue += r.value ?? 0;
    const sources = [...by.values()]
      .map((r) => ({ ...r, spend: Math.round(r.spend), revenue: Math.round(r.revenue),
        perLead: r.spend && r.leads ? Math.round(r.spend / r.leads) : null,
        payback: r.spend ? Math.round(r.revenue / r.spend * 10) / 10 : null }))
      .sort((a, b) => (a.source === NO_SOURCE) - (b.source === NO_SOURCE) || b.visitors - a.visitors || b.leads - a.leads);
    return { days: byMonth ? null : d, month: byMonth ? month : null, from: fromDay, funnel, sources, currency: spend.currency,
      unconverted: [...spend.skipped, ...revenue.skipped], links: links(fromDay) };
  }

  /* ---------- ссылки с метками ---------- */
  function links(fromDay = addDays(today(), -29)) {
    return db.prepare(`select m.*, (select count(*) from visitors v where v.campaign = m.campaign and v.day >= ?) as visitors
      from mlinks m where m.active = 1 order by m.id desc`).all(fromDay);
  }

  function addLink({ title, source, medium, lang } = {}) {
    const key = ALIAS[String(source || '').toLowerCase()] || String(source || '').toLowerCase();
    if (!CHANNELS[key]) throw new HttpError(400, 'bad_channel', 'Выберите канал');
    const name = clean(title, 80);
    if (!name) throw new HttpError(400, 'bad_title', 'Напишите, где будет ссылка: например «шапка профиля»');
    const base = slug(`${key}-${name}`) || key;
    let campaign = base;
    for (let i = 2; db.prepare('select 1 from mlinks where campaign = ?').get(campaign); i += 1) campaign = `${base}-${i}`;
    const med = slug(medium) || 'social';
    const u = new URL(lang === 'en' ? '/en/' : '/', siteUrl);
    u.searchParams.set('utm_source', key);
    u.searchParams.set('utm_medium', med);
    u.searchParams.set('utm_campaign', campaign);
    const r = db.prepare('insert into mlinks (created_at, title, source, medium, campaign, url) values (?,?,?,?,?,?)')
      .run(now(), `${CHANNELS[key]} · ${name}`, CHANNELS[key], med, campaign, u.toString());
    return Number(r.lastInsertRowid);
  }

  function archiveLink(id) {
    return db.prepare('update mlinks set active = 0 where id = ?').run(id).changes > 0;
  }

  return { recordVisit, sourceOfVid, report, links, addLink, archiveLink, channels: CHANNELS };
}
