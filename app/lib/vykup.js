// Биржа «Заявка на выкуп души» — marketgame.biz/vykup.
//
// Страница хранит всё документами, как в прототипе: orders (заказы), deals
// (сделки), goods (товары), people (профили), calls (заявки на помощь) и личная
// заявка app. Здесь — кто что видит и кто что может менять. Клиенту верим только
// в том, что он имеет право сказать: суммы оплаты, время, статусы и авторство
// сервер ставит сам.
//
// Вход — через Telegram: сайт даёт ссылку на бота и число, бот спрашивает, какое
// число на экране. Так чужая ссылка не войдёт под вашим именем. Туда же бот
// присылает отклики, сообщения, оплаты и новые заказы на ваши дела.

import crypto from 'node:crypto';
import { HttpError } from './http.js';
import { getSetting } from './db.js';
import { escapeHtml } from './telegram.js';

const DAY = 864e5, THB = 33.9, FUND = 0.02;
const LOGIN_TTL = 10 * 60_000, SESSION_TTL = 90 * DAY;
export const VYKUP_COOKIE = 'vy_s';
const COLLS = ['orders', 'deals', 'goods', 'people', 'calls'];
const ID = /^[\w:.-]{2,110}$/;

const SCHEMA = `
create table if not exists vykup_users (
  uid text primary key, tg text unique not null, name text, username text,
  no text unique not null, mute integer not null default 0, blocked integer not null default 0,
  created_at integer not null, seen_at integer not null
);
create table if not exists vykup_sessions (token_hash text primary key, uid text not null, created_at integer not null, expires_at integer not null);
create table if not exists vykup_logins (
  id text primary key, key_hash text not null, num integer not null, opts text not null,
  no text, uid text, state text not null default 'wait', created_at integer not null, expires_at integer not null
);
create table if not exists vykup_docs (
  c text not null, id text not null, by_uid text not null default '', d text not null,
  rev integer not null, at integer not null, del integer not null default 0, primary key (c, id)
);
create index if not exists vykup_docs_rev on vykup_docs (rev);
`;

/* ---------- проверка полей ---------- */
const obj = (v) => v && typeof v === 'object' && !Array.isArray(v) ? v : {};
const S = (v, n) => typeof v === 'string' ? v.replace(/[\u0000-\u0008\u000b-\u001f\u007f\u202a-\u202e\u2066-\u2069]/g, ' ').trim().slice(0, n) : '';
const N = (v, a, b, z = a) => { v = Number(v); return Number.isFinite(v) ? Math.min(b, Math.max(a, v)) : z; };
const I = (v, a, b, z = a) => Math.round(N(v, a, b, z));
const K = (v) => /^[\w-]{1,20}$/.test(v || '') ? String(v) : '';
const keys = (v, n) => [...new Set((Array.isArray(v) ? v : []).map(K).filter(Boolean))].slice(0, n);
const texts = (v, n, len) => (Array.isArray(v) ? v : []).map((s) => S(s, len)).filter(Boolean).slice(0, n);
const one = (v, L) => L.includes(v) ? v : L[0];
const stars = (r, t) => { const o = obj(r), n = I(o.n, 0, 5, 0); return n ? { n, t: S(o.t, 240), at: t } : null; };
const inUsd = (v, cur) => cur === 'THB' ? v / THB : v;
const money = (v, cur) => cur === 'THB' ? `${Math.round(v).toLocaleString('ru-RU')} ฿` : `$${(Math.round(v * 100) / 100).toLocaleString('ru-RU')}`;

export function cleanOrder(d, u, t) {
  const wk = one(d.wk, ['crm', 'chat', 'ads', 'board', 'field']), field = wk === 'field', mode = one(d.mode, ['hour', 'piece', 'part']);
  const o = {
    no: u.no, name: S(d.name, 50), post: S(d.post, 50), what: S(d.what, 70), desc: S(d.desc, 700), done: S(d.done, 160),
    sk: K(d.sk), lv: I(d.lv, 0, 2, 1), city: S(d.city, 40), wk, how: field ? 'live' : 'net', wt: field ? [] : keys(d.wt, 14),
    cab: S(d.cab, 60), cabu: /^https:\/\/[^\s"'<>]{3,190}$/.test(d.cabu || '') ? d.cabu : '', acc: S(d.acc, 260), bud: N(d.bud, 0, 1e8), addr: S(d.addr, 160),
    gear: one(d.gear, ['own', 'give']), gearn: S(d.gearn, 120), steps: texts(d.steps, 15, 260), say: S(d.say, 500), tools: S(d.tools, 200),
    dont: S(d.dont, 400), mats: S(d.mats, 300), stg: texts(d.stg, 7, 24), mode, cur: mode === 'hour' ? 'USD' : one(d.cur, ['USD', 'THB']),
    price: mode === 'hour' ? N(d.price, 0.05, 9999) : 0, pay: mode === 'piece' ? N(d.pay, 0.05, 1e7) : 0, per: S(d.per, 60), pct: mode === 'part' ? N(d.pct, 0.1, 100) : 0,
    of: S(d.of, 60), avg: mode === 'part' ? N(d.avg, 0, 1e8) : 0, many: mode === 'part' || (mode === 'piece' && !!d.many), cnt: I(d.cnt, 1, 999, 1), hours: N(d.hours, 0, 2000),
    weeks: I(d.weeks, 0, 104, 0), parts: I(d.parts, 1, 104, 1), status: 'open', at: t
  };
  if (o.what.length < 3 || !o.sk) throw new HttpError(400, 'bad_order', 'Напишите, что нужно сделать');
  if (mode !== 'hour' && !(o.hours > 0)) throw new HttpError(400, 'bad_order', 'Впишите, сколько часов уходит на работу');
  if (o.many) { o.cnt = 1; o.parts = 1; o.weeks = 0; }
  o.total = mode === 'hour' ? o.price * o.hours * Math.max(1, o.weeks) : mode === 'piece' && !o.many ? o.pay * o.cnt : 0;
  return o;
}
const partOf = (o, price) => o.mode === 'hour' ? price * o.hours * Math.max(1, o.weeks) / o.parts : o.mode === 'piece' ? (o.many ? o.pay : o.pay * o.cnt / o.parts) : 0;

/* ---------- сделка: кто что может поменять ---------- */
// st: кто → откуда → куда. T — исполнитель, B — заказчик
const MOVES = {
  T: { invite: ['work', 'no'], work: ['check', 'quit', 'paid'] },
  B: { sent: ['work', 'no'], invite: ['no'], check: ['work'] }
};
/** Новое состояние сделки после правки p от пользователя u; ev — что случилось, для уведомлений. */
export function patchDeal(cur, p, { T, B, uid, t }) {
  if (!T && !B) throw new HttpError(403, 'not_yours', 'Это чужая сделка');
  const n = structuredClone(cur), ev = [], live = ['work', 'check'].includes(cur.st);
  n.chat = obj(n.chat); n.leads = obj(n.leads);
  for (const [k, m] of Object.entries(obj(p.chat)).slice(0, 5)) {
    const text = S(obj(m).t, 500); if (!text || !ID.test(k) || n.chat[k]) continue;
    if (Object.keys(n.chat).length >= 400) throw new HttpError(400, 'full', 'Переписка заполнена. Продолжите в Telegram');
    n.chat[k] = { u: uid, t: text, at: t }; ev.push({ k: 'chat', text });
  }
  const pay = (v, gaveAt) => {
    if (!(v > 0)) throw new HttpError(400, 'bad_sum', 'Впишите сумму оплаты');
    n.paid = (n.paid || 0) + 1; n.sum = (n.sum || 0) + v; n.usd = (n.usd || 0) + inUsd(v, cur.cur); n.payAt = t;
    if (gaveAt && t - gaveAt > 7 * DAY) n.late = (n.late || 0) + 1;
    ev.push({ k: 'paid', v });
  };
  // оплата принятой работы
  if (B && 'paid' in p && cur.st === 'check' && !cur.many) {
    pay(cur.mode === 'part' ? N(p.sum, 0, 1e8) - (cur.sum || 0) : cur.part, cur.giveAt);
    n.st = n.paid >= (cur.parts || 1) ? 'paid' : 'work'; n.note = '';
  } else if ('st' in p && p.st !== cur.st) {
    const to = p.st, ok = (T && (MOVES.T[cur.st] || []).includes(to)) || (B && (MOVES.B[cur.st] || []).includes(to));
    if (!ok || (to === 'check' && cur.many) || (to === 'quit' && cur.many) || (to === 'paid' && !(cur.many && cur.paid))) throw new HttpError(409, 'moved', 'Сделка уже изменилась. Обновите страницу');
    n.st = to; ev.push({ k: 'st', from: cur.st, to });
    if (to === 'work' && cur.st !== 'check') n.pickAt = t;
    if (to === 'check') { n.giveAt = t; n.note = S(p.note, 300); }
    if (to === 'no') n.payAt = t;
  }
  // клиенты и обращения
  for (const [k, raw] of Object.entries(obj(p.leads)).slice(0, 20)) {
    if (!ID.test(k)) continue; const q = obj(raw), was = n.leads[k];
    if (!was) {
      if (!live && cur.st !== 'work') throw new HttpError(409, 'moved', 'Сделка уже закрыта');
      if (Object.keys(n.leads).length >= 1000) throw new HttpError(400, 'full', 'Слишком много клиентов в одной сделке');
      const name = S(q.n, 80); if (!name) continue;
      n.leads[k] = { n: name, c: S(q.c, 130), s: 0, at: t, tt: t, ...(B && (!T || q.src === 'in') ? { src: 'in' } : {}) };
      if (n.leads[k].src) ev.push({ k: 'lead', name }); continue;
    }
    const l = { ...was };
    if (B && q.p && was.g && !was.p) { const v = cur.mode === 'part' ? N(q.v, 0, 1e8) : cur.part; pay(v, was.g); l.p = t; l.v = v; ev[ev.length - 1].name = was.n; }
    if (q.g === 0 && was.g && !was.p) { l.g = 0; if (B && !T) ev.push({ k: 'back', name: was.n }); }
    if (T) {
      if (q.g && !was.g && cur.many) { l.g = t; n.giveAt = t; ev.push({ k: 'give', name: was.n }); }
      if ('n' in q && S(q.n, 80)) l.n = S(q.n, 80);
      if ('c' in q) l.c = S(q.c, 130); if ('nt' in q) l.nt = S(q.nt, 400); if ('nx' in q) l.nx = N(q.nx, 0, 9e15);
      if ('s' in q) l.s = I(q.s, 0, 6); if (q.off && !was.p) l.off = true; l.tt = t;
    }
    n.leads[k] = l;
  }
  if (T) {
    if ('tool' in p) n.tool = K(p.tool); if ('go' in p) n.go = K(p.go); if ('self' in p) n.self = I(p.self, 0, 9999, 0);
    if (p.chk) n.chk = { ...obj(n.chk), ...Object.fromEntries(Object.entries(obj(p.chk)).slice(0, 12).filter(([k]) => /^c\d$/.test(k)).map(([k, v]) => [k, !!v])) };
    const put = (f, max, fn) => { if (!p[f]) return; const o = obj(n[f]); for (const [k, v] of Object.entries(obj(p[f])).slice(0, 20)) if (ID.test(k) && (o[k] || Object.keys(o).length < max)) o[k] = { ...obj(o[k]), ...fn(obj(v)) }; n[f] = o; };
    put('tasks', 300, (v) => ({ ...('n' in v ? { n: S(v.n, 260) } : {}), ...('s' in v ? { s: I(v.s, 0, 3) } : {}), ...(v.off ? { off: true } : {}) }));
    put('days', 500, (v) => ({ t: N(v.t, 0, 9e15), sp: N(v.sp, 0, 1e8), cl: I(v.cl, 0, 1e8), ld: I(v.ld, 0, 1e7) }));
    put('shifts', 300, (v) => ({ ...('t' in v ? { t: N(v.t, 0, 9e15) } : {}), ...('h' in v ? { h: N(v.h, 0, 48) } : {}), ...('s' in v ? { s: v.s ? 1 : 0 } : {}) }));
  }
  if ('accOk' in p && !!p.accOk !== !!cur.accOk) { n.accOk = !!p.accOk; if (B && !T && n.accOk) ev.push({ k: 'acc' }); }
  // отзывы: только после оплаты и один раз
  if (B && p.rc && !cur.rc && n.paid) { n.rc = stars(p.rc, t); if (n.rc) ev.push({ k: 'rev', to: 'T', n: n.rc.n }); }
  if (T && p.rt && !cur.rt && n.paid) { n.rt = stars(p.rt, t); if (n.rt) ev.push({ k: 'rev', to: 'B', n: n.rt.n }); }
  return { n, ev };
}

/** Чужая сделка: только то, из чего складывается репутация. Без клиентов, переписки и сумм. */
const publicDeal = (d) => Object.fromEntries(['o', 'kind', 'what', 'sk', 'by', 'taker', 'no', 'cno', 'cname', 'st', 'mode', 'cur', 'many', 'parts', 'paid', 'late', 'rc', 'rt', 'at', 'payAt'].filter((k) => k in d).map((k) => [k, d[k]]));

export function createVykup({ db, bot, siteUrl = 'https://marketgame.biz', log = console, secret, clock = Date.now, sendTo, botName }) {
  db.exec(SCHEMA);
  const page = `${siteUrl}/vykup/`;
  const hash = (v) => crypto.createHmac('sha256', secret).update('vykup:' + v).digest('hex');
  let rev = db.prepare('select coalesce(max(rev), 0) r from vykup_docs').get().r;
  const q = {
    get: db.prepare('select * from vykup_docs where c = ? and id = ? and del = 0'),
    all: db.prepare('select id, by_uid, d from vykup_docs where c = ? and del = 0'),
    put: db.prepare(`insert into vykup_docs (c, id, by_uid, d, rev, at, del) values (?, ?, ?, ?, ?, ?, 0)
      on conflict(c, id) do update set d = excluded.d, rev = excluded.rev, at = excluded.at, del = 0`),
    del: db.prepare("update vykup_docs set del = 1, d = '{}', rev = ?, at = ? where c = ? and id = ?"),
    since: db.prepare("select c, id, by_uid, d, rev, del from vykup_docs where rev > ? and c != 'app' order by rev limit 5000"),
    user: db.prepare('select * from vykup_users where uid = ?'), byTg: db.prepare('select * from vykup_users where tg = ?')
  };
  const read = (c, id) => { const r = q.get.get(c, id); return r ? JSON.parse(r.d) : null; };
  const all = (c) => q.all.all(c).map((r) => [r.id, JSON.parse(r.d)]);
  const write = (c, id, by, d) => { q.put.run(c, id, by, JSON.stringify(d), ++rev, clock()); return d; };
  const ownerTg = () => getSetting(db, 'owner_chat_id');
  const isOwner = (u) => Boolean(u && ownerTg() && String(u.tg) === String(ownerTg()));
  const ownerBy = (by) => /^owner(:|$)/.test(by || '');
  const mine = (by, u) => Boolean(u) && (by === u.uid || (u.own && ownerBy(by)));

  /* ---------- пользователи и вход ---------- */
  const wrap = (r) => r ? { uid: r.uid, tg: r.tg, name: r.name || '', username: r.username || '', no: r.no, mute: !!r.mute, blocked: !!r.blocked, own: isOwner(r) } : null;
  function newNo(want) {   // номер, который человек уже видел в своей заявке, оставляем за ним
    if (/^[1-9]\d{2} \d{3}$/.test(want || '') && !db.prepare('select 1 from vykup_users where no = ?').get(want)) return want;
    for (;;) { const no = String(crypto.randomInt(100000, 999999)).replace(/(\d{3})(\d{3})/, '$1 $2'); if (!db.prepare('select 1 from vykup_users where no = ?').get(no)) return no; }
  }
  function ensureUser(from, no) {
    const tg = String(from.id), name = S([from.first_name, from.last_name].filter(Boolean).join(' '), 80), username = /^\w{3,40}$/.test(from.username || '') ? from.username : '', t = clock();
    const r = q.byTg.get(tg);
    if (r) { db.prepare('update vykup_users set name = ?, username = ?, seen_at = ?, mute = 0 where uid = ?').run(name, username, t, r.uid); return wrap(q.byTg.get(tg)); }
    db.prepare('insert into vykup_users (uid, tg, name, username, no, created_at, seen_at) values (?, ?, ?, ?, ?, ?, ?)').run('u_' + crypto.randomBytes(12).toString('base64url').replace(/-/g, 'x'), tg, name, username, newNo(no), t, t);
    return wrap(q.byTg.get(tg));
  }
  function userOf(token) {
    if (!token) return null; const s = db.prepare('select uid, expires_at from vykup_sessions where token_hash = ?').get(hash(token));
    if (!s || s.expires_at < clock()) return null; const u = wrap(q.user.get(s.uid)); return u && !u.blocked ? u : null;
  }
  const me = (u) => u ? { id: u.uid, own: u.own, no: u.no, name: u.name } : { id: 'me', guest: true };
  function loginStart(no) {
    const name = botName(); if (!name) throw new HttpError(503, 'no_bot', 'Вход временно недоступен. Попробуйте через несколько минут');
    const t = clock(), id = crypto.randomBytes(16).toString('base64url').replace(/-/g, 'x'), key = crypto.randomBytes(24).toString('base64url'), num = crypto.randomInt(10, 100), opts = new Set([num]);
    while (opts.size < 3) opts.add(crypto.randomInt(10, 100));
    db.prepare('delete from vykup_logins where expires_at < ?').run(t);
    db.prepare('insert into vykup_logins (id, key_hash, num, opts, no, created_at, expires_at) values (?, ?, ?, ?, ?, ?, ?)').run(id, hash(key), num, JSON.stringify([...opts].sort((a, b) => a - b)), S(no, 10) || null, t, t + LOGIN_TTL);
    return { key, num, url: `https://t.me/${name}?start=vy_${id}`, bot: name, ttl: LOGIN_TTL };
  }
  function loginCheck(key) {
    const r = db.prepare('select * from vykup_logins where key_hash = ?').get(hash(String(key || ''))), t = clock();
    if (!r || r.expires_at < t || r.state === 'used') return { state: 'old' };
    if (r.state !== 'ok') return { state: r.state };
    db.prepare("update vykup_logins set state = 'used' where id = ?").run(r.id);
    const token = crypto.randomBytes(32).toString('base64url');
    db.prepare('delete from vykup_sessions where expires_at < ?').run(t);
    db.prepare('insert into vykup_sessions (token_hash, uid, created_at, expires_at) values (?, ?, ?, ?)').run(hash(token), r.uid, t, t + SESSION_TTL);
    return { state: 'ok', token, maxAge: SESSION_TTL / 1000, me: me(wrap(q.user.get(r.uid))) };
  }
  const logout = (token) => { if (token) db.prepare('delete from vykup_sessions where token_hash = ?').run(hash(token)); };

  /* ---------- что видно ---------- */
  function view(c, d, by, u) {
    if (c === 'orders') return (d.mod || 'ok') === 'ok' || mine(d.by, u) || (u && u.own) ? d : null;
    if (c === 'deals') return u && (d.taker === u.uid || mine(d.by, u)) ? d : publicDeal(d);
    if (c === 'calls') return u && (by === u.uid || u.own) ? (u.own && by !== u.uid ? { ...d, who: whoOf(by) } : d) : null;
    return d;
  }
  const whoOf = (uid) => { const r = q.user.get(uid); return r ? (r.username ? '@' + r.username : r.name || '') : ''; };
  function sync(u, since) {
    const from = I(since, 0, Number.MAX_SAFE_INTEGER, 0), rows = q.since.all(from), docs = [];
    for (const r of rows) { const d = r.del ? null : view(r.c, JSON.parse(r.d), r.by_uid, u); if (d) docs.push({ c: r.c, id: r.id, d }); else if (from) docs.push({ c: r.c, id: r.id, x: 1 }); }
    return { rev: rows.length === 5000 ? rows[4999].rev : rev, more: rows.length === 5000, me: me(u), docs, fund: fund() };
  }
  const fund = () => Math.round(all('deals').reduce((a, [, d]) => a + (d.by === d.taker ? 0 : (d.usd || 0) * FUND), 0) * 100) / 100;

  /* ---------- записи ---------- */
  const count = (sql, ...a) => db.prepare(sql).get(...a).n;
  const forbid = (m = 'Так сделать нельзя') => { throw new HttpError(403, 'forbidden', m); };
  function apply(u, { op, c, id, d }) {
    if (!u) throw new HttpError(401, 'login', 'Войдите через Telegram');
    if (!ID.test(id || '')) throw new HttpError(400, 'bad_id'); d = obj(d);
    if (c === 'app') { if (op !== 'set') forbid(); const s = JSON.stringify(d); if (s.length > 20_000) throw new HttpError(413, 'too_large'); write('app', u.uid, u.uid, d); return { d: null }; }
    if (!COLLS.includes(c)) throw new HttpError(404, 'not_found');
    const cur = read(c, id), t = clock();
    if (op === 'delete') return remove(u, c, id, cur);
    if (op === 'update' && !cur) throw new HttpError(404, 'not_found', 'Запись уже удалена');
    if (op !== 'update' && op !== 'set') throw new HttpError(400, 'bad_op');
    if (c === 'people') return people(u, id, cur, d, t);
    if (c === 'orders') return op === 'set' ? newOrder(u, id, cur, d, t) : editOrder(u, id, cur, d);
    if (c === 'goods') { if (op !== 'set' || cur) forbid(); return newGood(u, id, d, t); }
    if (c === 'calls') return op === 'set' ? newCall(u, id, cur, d, t) : editCall(u, id, cur, d, t);
    if (op === 'set') { if (cur) throw new HttpError(409, 'exists', 'Эта сделка уже есть. Обновите страницу'); return newDeal(u, id, d, t); }
    return editDeal(u, id, cur, d, t);
  }
  function people(u, id, cur, d, t) {
    if (id !== u.uid) forbid('Это чужой профиль'); const n = { ...(cur || {}), ...d };
    const p = { no: u.no, sk: (Array.isArray(n.sk) ? n.sk : []).slice(0, 20).map((s) => ({ s: K(obj(s).s), l: I(obj(s).l, 0, 2, 1) })).filter((s) => s.s), look: (Array.isArray(n.look) ? n.look : []).slice(0, 5).map((v) => I(v, 0, 20)),
      about: S(n.about, 300), tl: keys(n.tl, 40), gr: keys(n.gr, 20), filed: !!(n.filed || (cur && cur.filed)), at: cur ? cur.at : t };
    write('people', id, u.uid, p); if (p.filed && !(cur && cur.filed)) tellOwner(`<b>Новая заявка на выкуп № ${u.no}</b>\n${escapeHtml(u.name)}${u.username ? ` @${u.username}` : ''}\n${page}`); return { d: p };
  }
  function newOrder(u, id, cur, d, t) {
    if (cur || !/^x[\w]{6,40}$/.test(id)) forbid();
    if (!u.own && count("select count(*) n from vykup_docs where c = 'orders' and by_uid = ? and at > ?", u.uid, t - DAY) >= 10) throw new HttpError(429, 'too_many', 'За сутки можно разместить до 10 заказов');
    const o = { ...cleanOrder(d, u, t), by: u.uid, mod: u.own ? 'ok' : 'wait' }; write('orders', id, u.uid, o);
    if (o.mod === 'wait') askOwner(id, o, u); else announce(id, o); return { d: o };
  }
  function editOrder(u, id, cur, d) {
    const n = { ...cur };
    if ('mod' in d) { if (!u.own) forbid(); return { d: moderate(id, one(d.mod, ['ok', 'no'])) }; }
    if (!mine(cur.by, u)) return { d: cur };   // исполнитель взялся или отказался: статус заказа сервер уже поменял сам
    if (['open', 'busy', 'closed'].includes(d.status)) n.status = d.status; write('orders', id, u.uid, n); return { d: n };
  }
  function moderate(id, mod) {
    const o = read('orders', id); if (!o || (o.mod || 'ok') === mod) return o; o.mod = mod; write('orders', id, o.by, o);
    tell(o.by, mod === 'ok' ? `<b>Заказ на бирже</b>\n${escapeHtml(o.what)}` : `<b>Заказ не прошёл проверку</b>\n${escapeHtml(o.what)}\nПоправьте описание и разместите снова`, 'deals'); if (mod === 'ok') announce(id, o); return o;
  }
  function newGood(u, id, d, t) {
    if (!/^x[\w]{6,40}$/.test(id)) forbid(); if (count("select count(*) n from vykup_docs where c = 'goods' and by_uid = ? and del = 0", u.uid) >= 30) throw new HttpError(429, 'too_many', 'В лавке можно держать до 30 товаров');
    const g = { by: u.uid, no: u.no, name: S(d.name, 60), c: K(d.c) || 'srv', price: N(d.price, 0.05, 1e6), at: t }; if (g.name.length < 2) throw new HttpError(400, 'bad_good', 'Напишите, что продаёте'); write('goods', id, u.uid, g); return { d: g };
  }
  function newCall(u, id, cur, d, t) {
    if (cur || !/^x[\w]{6,40}$/.test(id)) forbid(); if (all('calls').filter(([, c]) => c.by === u.uid && c.st === 'ask').length >= 5) throw new HttpError(429, 'too_many', 'У вас уже пять заявок. Дождитесь ответа');
    const c = { by: u.uid, no: u.no, d: ID.test(d.d || '') ? d.d : '', o: ID.test(d.o || '') ? d.o : '', what: S(d.what, 70), sk: K(d.sk), sv: one(d.sv, ['teach', 'make', 'run']), pr: N(d.pr, 0, 1e5), note: S(d.note, 400), t: N(d.t, t, t + 60 * DAY, t + DAY), st: 'ask', n: 0, at: t };
    write('calls', id, u.uid, c); const when = new Date(c.t).toLocaleString('ru-RU', { timeZone: 'Asia/Bangkok', day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' });
    tellOwner(`<b>Заявка на помощь с двойником</b>\n${{ teach: 'Научить', make: 'Сделать за клиента', run: 'Вести постоянно' }[c.sv]}, $${c.pr}\n${escapeHtml(c.what)}\nРазговор: ${when} (Бангкок)\n${escapeHtml(u.name)}${u.username ? ` @${u.username}` : ''}, № ${u.no}${c.note ? `\n\n${escapeHtml(c.note)}` : ''}\n\n${page}#help`); return { d: c };
  }
  function editCall(u, id, cur, d, t) {
    const n = { ...cur }; if (d.st === 'off' && (cur.by === u.uid || u.own)) n.st = 'off'; else if (d.st === 'done' && u.own) { n.st = 'done'; n.n = I(d.n, 0, 9999); n.doneAt = t; tell(cur.by, `<b>Двойник настроен</b>\n${escapeHtml(cur.what)}\nТеперь работает он, вы проверяете`, cur.d ? `d=${cur.d}` : 'deals'); } else forbid();
    if (n.st === 'off' && cur.by === u.uid && !u.own) tellOwner(`Заявка на помощь отменена: № ${u.no}, ${escapeHtml(cur.what)}`); write('calls', id, cur.by, n); return { d: n };
  }
  function newDeal(u, id, d, t) {
    const base = { kind: 'job', paid: 0, sum: 0, usd: 0, late: 0, leads: {}, at: t };
    if (d.kind === 'good') {
      const g = read('goods', d.g || ''); if (!g) throw new HttpError(404, 'not_found', 'Этого товара уже нет'); if (g.by === u.uid) forbid('Это ваш товар'); if (!/^x[\w]{6,40}$/.test(id)) forbid();
      const n = { ...base, kind: 'good', o: '', what: g.name, by: u.uid, cno: u.no, taker: g.by, no: g.no, st: 'work', mode: 'piece', cur: 'USD', part: g.price, parts: 1, pickAt: t }; write('deals', id, u.uid, n); tell(g.by, `<b>У вас купили</b>\n${escapeHtml(g.name)}, $${g.price}`, `d=${id}`); return { d: n };
    }
    const o = read('orders', d.o || ''); if (!o) throw new HttpError(404, 'not_found', 'Этого заказа уже нет'); const own = mine(o.by, u);
    const job = { ...base, o: d.o, what: o.what, sk: o.sk, by: o.by, cno: o.no || '000 000', cname: o.name, cur: o.cur, mode: o.mode, pct: o.pct || 0, many: !!o.many, parts: o.parts || 1 };
    if (d.taker === u.uid) {
      if (own && !u.own) forbid('Свой заказ взять нельзя'); if ((o.mod || 'ok') !== 'ok' || o.status !== 'open') throw new HttpError(409, 'closed', 'Заказ уже закрыт'); if (!(id === `${d.o}_${u.uid}` || id.startsWith(`${d.o}_${u.uid}_`))) forbid();
      const D = all('deals').filter(([, x]) => x.taker === u.uid && x.o === d.o && !['no', 'quit', 'paid'].includes(x.st)); if (D.length) throw new HttpError(409, 'exists', 'Вы уже взяли этот заказ');
      if (count("select count(*) n from vykup_docs where c = 'deals' and by_uid = ? and at > ?", u.uid, t - DAY) >= 60) throw new HttpError(429, 'too_many', 'Слишком много откликов за сутки');
      const price = o.mode === 'hour' ? N(d.price, 0.05, 9999, o.price) : 0, n = { ...job, taker: u.uid, no: u.no, st: o.many ? 'work' : 'sent', price, part: partOf(o, price), msg: S(d.msg, 500), tool: K(d.tool), pickAt: o.many ? t : 0 }; write('deals', id, u.uid, n);
      tell(o.by, `<b>${o.many ? 'Взялись за ваш заказ' : 'Новый отклик'}</b>\n${escapeHtml(o.what)}\nДуша № ${u.no}${n.msg ? `\n\n${escapeHtml(n.msg)}` : ''}`, `d=${id}`); return { d: n };
    }
    if (!own) forbid(); const p = read('people', d.taker || ''); if (!p || d.taker === u.uid || id !== `${d.o}_${d.taker}`) forbid();
    const n = { ...job, taker: d.taker, no: p.no, st: 'invite', price: o.price || 0, part: partOf(o, o.price || 0), msg: '' }; write('deals', id, u.uid, n); tell(d.taker, `<b>Вас приглашают</b>\n${escapeHtml(o.what)}\n${escapeHtml(o.name || `Душа № ${o.no}`)}`, `d=${id}`); return { d: n };
  }
  function editDeal(u, id, cur, p, t) {
    const T = cur.taker === u.uid, B = mine(cur.by, u), { n, ev } = patchDeal(cur, p, { T, B, uid: u.uid, t }), what = escapeHtml(cur.what), toT = (h) => tell(cur.taker, h, `d=${id}`), toB = (h) => tell(cur.by, h, `d=${id}`); write('deals', id, cur.by, n);
    for (const e of ev) {
      if (e.k === 'chat') { const to = T ? cur.by : cur.taker; if (T !== B) quietTell(id + (T ? ':b' : ':t'), to, `<b>Сообщение</b>\n${what}\n\n${escapeHtml(e.text)}`, `d=${id}`); }
      if (e.k === 'paid') toT(`<b>Вам оплатили ${money(e.v, cur.cur)}</b>\n${what}${e.name ? `, ${escapeHtml(e.name)}` : ''}`);
      if (e.k === 'give') toB(`<b>Сдали: ${escapeHtml(e.name)}</b>\n${what}\nПримите и оплатите`); if (e.k === 'back') toT(`<b>Вернули на доработку: ${escapeHtml(e.name)}</b>\n${what}`);
      if (e.k === 'lead') toT(`<b>Новая заявка от заказчика: ${escapeHtml(e.name)}</b>\n${what}`); if (e.k === 'acc') toT(`<b>Заказчик открыл доступ</b>\n${what}`); if (e.k === 'rev') (e.to === 'T' ? toT : toB)(`<b>Вам оставили отзыв: ${'★'.repeat(e.n)}</b>\n${what}`);
      if (e.k === 'st') {
        if (e.to === 'check') toB(`<b>Работу сдали</b>\n${what}${n.note ? `\n\n${escapeHtml(n.note)}` : ''}\nПримите и оплатите`); if (e.from === 'sent' && e.to === 'work') toT(`<b>Вас выбрали</b>\n${what}\nМожно начинать`); if (e.from === 'sent' && e.to === 'no') toT(`Заказчик выбрал другого: ${what}`);
        if (e.from === 'check' && e.to === 'work') toT(`<b>Вернули на доработку</b>\n${what}`); if (e.from === 'invite') toB(e.to === 'work' ? `<b>Приглашение приняли</b>\n${what}` : `Приглашение отклонили: ${what}`); if (e.to === 'quit') toB(`<b>Исполнитель отказался</b>\n${what}\nЗаказ снова на бирже`);
        const o = cur.o && !cur.many ? read('orders', cur.o) : null;   // заказ на одного: занят, снова открыт
        if (o && e.to === 'work' && e.from !== 'check') { o.status = 'busy'; write('orders', cur.o, o.by, o); for (const [k, x] of all('deals')) if (x.o === cur.o && k !== id && x.st === 'sent') { write('deals', k, x.by, { ...x, st: 'no', payAt: t }); tell(x.taker, `Заказчик выбрал другого: ${what}`, 'deals'); } }
        if (o && e.to === 'quit') { o.status = 'open'; write('orders', cur.o, o.by, o); }
      }
    }
    if (n.st === 'paid' && cur.st !== 'paid' && cur.o && !cur.many) { const o = read('orders', cur.o); if (o) { o.status = 'closed'; write('orders', cur.o, o.by, o); } } return { d: n };
  }
  function remove(u, c, id, cur) {
    if (!cur) return { x: 1 }; const ok = c === 'goods' ? cur.by === u.uid || u.own : c === 'deals' ? cur.taker === u.uid && (cur.st === 'sent' || (cur.many && !cur.paid)) : false; if (!ok) forbid();
    q.del.run(++rev, clock(), c, id); if (c === 'deals' && cur.st !== 'sent') tell(cur.by, `Исполнитель завершил работу: ${escapeHtml(cur.what)}`, 'deals'); return { x: 1 };
  }
  const priv = (u) => u ? read('app', u.uid) : null;

  /* ---------- уведомления ---------- */
  const link = (h) => `\n\n${page}${h ? '#' + h : ''}`;
  function tellOwner(html, buttons) { Promise.resolve(sendTo(ownerTg(), html, { buttons, owner: true })).catch((err) => log.warn('[vykup] владельцу не ушло:', err.message)); }
  function tell(uid, html, h) {
    if (ownerBy(uid)) return tellOwner(html + link(h)); const r = q.user.get(uid); if (!r || r.mute || r.blocked) return;
    Promise.resolve(sendTo(r.tg, html + link(h), {})).catch((err) => log.warn('[vykup] уведомление не ушло:', err.message));
  }
  const lastChat = new Map();   // из одной переписки не чаще раза в две минуты
  function quietTell(key, uid, html, h) { const t = clock(); if (t - (lastChat.get(key) || 0) < 120_000) return; lastChat.set(key, t); if (lastChat.size > 2000) lastChat.clear(); tell(uid, html, h); }
  const payW = (o) => { const h = o.mode === 'hour' ? o.price : o.hours > 0 ? inUsd((o.mode === 'part' ? o.avg * o.pct / 100 : o.pay) * o.cnt, o.cur) / o.hours : 0; return h ? `$${(h >= 10 ? Math.round(h) : Math.round(h * 100) / 100).toLocaleString('ru-RU')} в час` : ''; };
  function askOwner(id, o, u) {
    tellOwner(`<b>Новый заказ на проверку</b>\n${escapeHtml(o.post || '')}${o.post ? ', ' : ''}${payW(o)}\n${escapeHtml(o.what)}\n${escapeHtml(o.name || '')} ${escapeHtml(u.name)}${u.username ? ` @${u.username}` : ''}, ${escapeHtml(o.city)}${o.desc ? `\n\n${escapeHtml(o.desc)}` : ''}${link('check')}`,
      [[{ text: 'Опубликовать', data: `vy:m:ok:${id}` }, { text: 'Отклонить', data: `vy:m:no:${id}` }]]);
  }
  function announce(id, o) {   // новый заказ — тем, у кого есть такое дело
    for (const [uid, p] of all('people')) if (uid !== o.by && !(ownerBy(o.by) && isOwner(q.user.get(uid))) && (p.sk || []).some((s) => s.s === o.sk)) tell(uid, `<b>Новый заказ на ваше дело: ${payW(o)}</b>\n${escapeHtml(o.post || o.what)}${o.post ? `\n${escapeHtml(o.what)}` : ''}\n${escapeHtml(o.city)}`, `o=${id}`);
  }

  /* ---------- бот ---------- */
  /** Сообщение боту; true — это нам. reply(html, buttons) отвечает в тот же чат. */
  async function onMessage(msg, reply) {
    const [cmd, arg = ''] = (msg.text || '').trim().split(/\s+/, 2), from = msg.from || {}; if (msg.chat?.type && msg.chat.type !== 'private') return false;
    if (cmd === '/start' && arg.startsWith('vy_')) {
      const r = db.prepare('select * from vykup_logins where id = ?').get(arg.slice(3)); if (!r || r.expires_at < clock() || r.state !== 'wait') { await reply(`Ссылка для входа устарела. Откройте ${page} и нажмите «Войти» ещё раз.`); return true; }
      await reply('<b>Вход в «Заявку на выкуп души»</b>\nКакое число вы видите на экране сайта? Если вы не открывали сайт, нажмите «Это не я».', [JSON.parse(r.opts).map((n) => ({ text: String(n), data: `vy:l:${n}:${r.id}` })), [{ text: 'Это не я', data: `vy:l:0:${r.id}` }]]); return true;
    }
    if (cmd === '/stop' || cmd === '/vykup') {
      const r = q.byTg.get(String(from.id || '')); if (!r) return false; const off = cmd === '/stop'; db.prepare('update vykup_users set mute = ? where uid = ?').run(off ? 1 : 0, r.uid); await reply(off ? 'Уведомления выключены. Включить снова: /vykup' : `Уведомления включены. Биржа: ${page}`); return true;
    }
    return false;
  }
  /** Нажатие кнопки; возвращает текст ответа или null, если кнопка не наша. */
  function onCallback(data, from) {
    let m = /^vy:l:(\d{1,2}):([\w-]{10,40})$/.exec(data || '');
    if (m) {
      const r = db.prepare('select * from vykup_logins where id = ?').get(m[2]); if (!r || r.expires_at < clock() || r.state !== 'wait') return 'Ссылка для входа устарела. Начните вход на сайте заново.';
      if (Number(m[1]) !== r.num) { db.prepare("update vykup_logins set state = 'no' where id = ?").run(r.id); return m[1] === '0' ? 'Вход отменён.' : 'Число не совпало, вход отменён. Начните на сайте заново.'; }
      const u = ensureUser(from, r.no); if (u.blocked) return 'Доступ закрыт. Напишите на contact@marketgame.biz.'; db.prepare("update vykup_logins set state = 'ok', uid = ? where id = ?").run(u.uid, r.id);
      return `Готово, вы вошли. Вернитесь на сайт.\n\nСюда будут приходить отклики, сообщения, оплаты и новые заказы на ваши дела. Выключить: /stop`;
    }
    m = /^vy:m:(ok|no):(x\w{6,40})$/.exec(data || '');
    if (m) { if (String(from.id) !== String(ownerTg())) return null; const o = moderate(m[2], m[1]); return o ? `${m[1] === 'ok' ? 'Заказ на бирже' : 'Заказ отклонён'}: ${o.what}` : 'Заказа уже нет'; }
    return null;
  }

  /** Заказы владельца, с которых начинается биржа: добавляем один раз. */
  function seed(orders) { for (const [id, d] of Object.entries(orders)) if (!db.prepare("select 1 from vykup_docs where c = 'orders' and id = ?").get(id)) write('orders', id, d.by, { ...d, mod: 'ok', at: clock() }); }

  return { userOf, me, loginStart, loginCheck, logout, sync, apply, priv, onMessage, onCallback, seed, _ensureUser: ensureUser, _read: read };
}
