// Биржа /vykup: вход через Telegram, кто что видит и меняет, деньги, уведомления.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import http from 'node:http';
import { openDb, setSetting } from '../lib/db.js';
import { createBot, createSideBot } from '../lib/telegram.js';
import { createVykup, cleanOrder } from '../lib/vykup.js';
import { createApp } from '../server.js';
import { buildVykup } from '../scripts/build-vykup.mjs';

const quiet = { info() {}, warn() {}, error() {} };
const ORDERS = JSON.parse(fs.readFileSync(new URL('../content/vykup.orders.json', import.meta.url), 'utf8'));

function setup() {
  const db = openDb(fs.mkdtempSync(path.join(os.tmpdir(), 'vy-'))), sent = [];
  setSetting(db, 'owner_chat_id', '1');
  let now = Date.UTC(2026, 11, 28);
  const v = createVykup({ db, bot: {}, secret: 's', log: quiet, clock: () => now, botName: () => 'test_bot', sendTo: async (chat, html, o = {}) => { sent.push({ chat: String(chat), html, buttons: o.buttons }); } });
  v.seed(ORDERS);
  const user = (id, name) => { const u = v._ensureUser({ id, first_name: name, username: name.toLowerCase() }); return v.userOf(login(v, id, name)) || u; };
  return { db, v, sent, user, tick: (ms) => { now += ms; }, now: () => now };
}
function login(v, id, name) {
  const L = v.loginStart(); assert.equal(v.loginCheck(L.key).state, 'wait');
  v.onCallback(`vy:l:${L.num}:${L.url.split('vy_')[1]}`, { id, first_name: name, username: name.toLowerCase() });
  return v.loginCheck(L.key).token;
}
const doc = (v, u, op, c, id, d) => v.apply(u, { op, c, id, d });
const order = (over = {}) => ({ what: 'Вести рекламу кафе', post: 'Маркетолог', sk: 'market', lv: 1, city: 'Удалённо', wk: 'ads', wt: ['meta'], mode: 'hour', price: 6, hours: 10, weeks: 2, parts: 2, ...over });
const find = (r, c, id) => r.docs.find((x) => x.c === c && x.id === id);

test('login: the number from the screen lets in, a wrong one does not, a link works once', async () => {
  const { v } = setup();
  const L = v.loginStart(), id = L.url.split('vy_')[1], seen = [];
  await v.onMessage({ text: `/start vy_${id}`, chat: { id: 7, type: 'private' }, from: { id: 7 } }, async (html, buttons) => { seen.push({ html, buttons }); });
  const nums = seen[0].buttons[0].map((b) => Number(b.text));
  assert.equal(nums.length, 3); assert.ok(nums.includes(L.num));
  assert.match(v.onCallback(`vy:l:${nums.find((n) => n !== L.num)}:${id}`, { id: 7 }), /не совпало/);
  assert.equal(v.loginCheck(L.key).state, 'no');
  assert.match(v.onCallback(`vy:l:${L.num}:${id}`, { id: 7 }), /устарела/);
  const token = login(v, 7, 'Anna');
  assert.equal(v.userOf(token).name, 'Anna'); assert.equal(v.userOf(token).own, false); assert.equal(v.userOf('x'), null);
  assert.equal(v.userOf(login(v, 1, 'Boss')).own, true);
  v.logout(token); assert.equal(v.userOf(token), null);
  const N = v.loginStart('415 092'); v.onCallback(`vy:l:${N.num}:${N.url.split('vy_')[1]}`, { id: 9, first_name: 'New' }); assert.equal(v.loginCheck(N.key).me.no, '415 092');
  const M = v.loginStart('415 092'); v.onCallback(`vy:l:${M.num}:${M.url.split('vy_')[1]}`, { id: 8, first_name: 'Other' }); assert.notEqual(v.loginCheck(M.key).me.no, '415 092');
});

test('login link expires after ten minutes', () => {
  const { v, tick } = setup(); const L = v.loginStart(); tick(11 * 60_000);
  assert.match(v.onCallback(`vy:l:${L.num}:${L.url.split('vy_')[1]}`, { id: 7 }), /устарела/); assert.equal(v.loginCheck(L.key).state, 'old');
});

test('orders: strangers wait for the owner, the owner publishes, matching people hear about it', () => {
  const { v, sent, user } = setup(); const a = user(10, 'Anna'), b = user(11, 'Boris'), own = user(1, 'Boss');
  doc(v, b, 'set', 'people', b.uid, { sk: [{ s: 'market', l: 1 }], filed: true });
  assert.throws(() => doc(v, null, 'set', 'orders', 'xorder001', order()), /Войдите/);
  const { d } = doc(v, a, 'set', 'orders', 'xorder001', { ...order(), by: own.uid, mod: 'ok', status: 'closed' });
  assert.equal(d.by, a.uid); assert.equal(d.mod, 'wait'); assert.equal(d.status, 'open'); assert.equal(d.total, 120);
  assert.equal(find(v.sync(b, 0), 'orders', 'xorder001'), undefined); assert.ok(find(v.sync(a, 0), 'orders', 'xorder001'));
  const ask = sent.find((m) => m.buttons); assert.equal(ask.chat, '1'); assert.match(ask.html, /\$6 в час/);
  assert.throws(() => doc(v, a, 'update', 'orders', 'xorder001', { mod: 'ok' }), /нельзя/);
  assert.equal(v.onCallback(ask.buttons[0][0].data, { id: 11 }), null);
  const since = v.sync(b, 0).rev; assert.match(v.onCallback(ask.buttons[0][0].data, { id: 1 }), /на бирже/);
  assert.ok(find(v.sync(b, since), 'orders', 'xorder001')); assert.ok(sent.some((m) => m.chat === '11' && /Новый заказ на ваше дело/.test(m.html))); assert.ok(sent.some((m) => m.chat === '10' && /Заказ на бирже/.test(m.html)));
  assert.throws(() => doc(v, b, 'set', 'orders', 'xorder002', order({ mode: 'piece', pay: 10, hours: 0 })), /часов/);
  assert.throws(() => doc(v, a, 'update', 'orders', 'xnosuch01', { status: 'closed' }), /удалена/);
});

test('a public deal is taken once; clients and chat are hidden from others; payment is counted by the server', () => {
  const { v, sent, user, tick } = setup(); const a = user(10, 'Anna'), c = user(12, 'Clara'), own = user(1, 'Boss'), id = `jetmedia-5000_${a.uid}`;
  const { d } = doc(v, a, 'set', 'deals', id, { o: 'jetmedia-5000', kind: 'job', taker: a.uid, by: a.uid, st: 'paid', part: 999999, usd: 1e6, msg: 'Готова' });
  assert.equal(d.st, 'work'); assert.equal(d.by, 'owner:jetmedia'); assert.equal(d.part, 5000); assert.equal(d.usd, 0);
  assert.throws(() => doc(v, a, 'set', 'deals', id + '_x2', { o: 'jetmedia-5000', taker: a.uid }), /уже взяли/);
  assert.throws(() => doc(v, a, 'set', 'deals', `jetmedia-5000_${c.uid}`, { o: 'jetmedia-5000', taker: c.uid }), /нельзя/);
  doc(v, a, 'update', 'deals', id, { leads: { x1: { n: 'Кафе Ката', c: '+66 81 234 5678' } }, chat: { m1: { u: c.uid, t: 'Нашла первого' } } });
  const pub = find(v.sync(c, 0), 'deals', id).d; assert.equal(pub.leads, undefined); assert.equal(pub.chat, undefined); assert.equal(pub.usd, undefined); assert.equal(pub.paid, 0);
  const full = find(v.sync(own, 0), 'deals', id).d; assert.equal(full.leads.x1.c, '+66 81 234 5678'); assert.equal(full.chat.m1.u, a.uid);
  assert.throws(() => doc(v, c, 'update', 'deals', id, { st: 'quit' }), /чужая/);
  assert.throws(() => doc(v, own, 'update', 'deals', id, { leads: { x1: { p: 1 } }, st: 'paid' }), /изменилась/);
  doc(v, a, 'update', 'deals', id, { leads: { x1: { p: 1, v: 5000 } } }); assert.equal(v._read('deals', id).paid, 0);   // сам себе не оплатит
  doc(v, a, 'update', 'deals', id, { leads: { x1: { g: 1 } } }); tick(8 * 864e5);
  doc(v, own, 'update', 'deals', id, { paid: 77, sum: 1, usd: 1e6, leads: { x1: { p: 1, v: 1 } } });
  const n = v._read('deals', id); assert.equal(n.paid, 1); assert.equal(n.sum, 5000); assert.equal(Math.round(n.usd), 147); assert.equal(n.late, 1); assert.equal(n.leads.x1.v, 5000);
  doc(v, own, 'update', 'deals', id, { leads: { x1: { p: 1 } } }); assert.equal(v._read('deals', id).paid, 1);           // второй раз не засчитается
  doc(v, a, 'update', 'deals', id, { rc: { n: 5, t: 'сама себе' } }); assert.equal(v._read('deals', id).rc, undefined);
  doc(v, own, 'update', 'deals', id, { rc: { n: 4, t: 'Хорошо' } }); doc(v, own, 'update', 'deals', id, { rc: { n: 1 } }); assert.equal(v._read('deals', id).rc.n, 4);
  assert.equal(v.sync(null, 0).fund, 2.95); assert.ok(sent.some((m) => m.chat === '10' && /оплатили 5\s000 ฿/.test(m.html))); assert.ok(sent.some((m) => m.chat === '1' && /Взялись/.test(m.html)));
});

test('percent deal: the customer names the sum, the performer cannot', () => {
  const { v, user } = setup(); const a = user(10, 'Anna'), own = user(1, 'Boss'), id = `bikes-10_${a.uid}`; doc(v, a, 'set', 'deals', id, { o: 'bikes-10', taker: a.uid, tool: 'own' });
  doc(v, own, 'update', 'deals', id, { leads: { z1: { n: 'Иван', c: '@ivan', src: 'in' } } }); assert.equal(v._read('deals', id).leads.z1.src, 'in');
  doc(v, a, 'update', 'deals', id, { leads: { z1: { g: 5, s: 4 } } }); assert.throws(() => doc(v, own, 'update', 'deals', id, { leads: { z1: { p: 1, v: 0 } } }), /сумму/);
  doc(v, own, 'update', 'deals', id, { leads: { z1: { p: 1, v: 2000 } } }); const n = v._read('deals', id); assert.equal(n.sum, 2000); assert.equal(n.leads.z1.v, 2000);
});

test('single-performer order: choose one, the rest hear no, work goes through check to paid', () => {
  const { v, sent, user } = setup(); const boss = user(20, 'Pavel'), a = user(10, 'Anna'), b = user(11, 'Boris'), own = user(1, 'Boss'), O = 'xsingle01';
  doc(v, boss, 'set', 'orders', O, order({ mode: 'piece', cur: 'USD', pay: 100, hours: 10, cnt: 1, parts: 1, weeks: 1 })); assert.throws(() => doc(v, a, 'set', 'deals', `${O}_${a.uid}`, { o: O, taker: a.uid }), /закрыт/);
  doc(v, own, 'update', 'orders', O, { mod: 'ok' }); assert.throws(() => doc(v, boss, 'set', 'deals', `${O}_${boss.uid}`, { o: O, taker: boss.uid }), /Свой заказ/);
  for (const u of [a, b]) doc(v, u, 'set', 'deals', `${O}_${u.uid}`, { o: O, taker: u.uid });
  assert.throws(() => doc(v, a, 'update', 'deals', `${O}_${a.uid}`, { st: 'work' }), /изменилась/);
  doc(v, boss, 'update', 'deals', `${O}_${a.uid}`, { st: 'work' }); assert.equal(v._read('orders', O).status, 'busy'); assert.equal(v._read('deals', `${O}_${b.uid}`).st, 'no'); assert.ok(sent.some((m) => m.chat === '11' && /другого/.test(m.html)));
  doc(v, a, 'update', 'deals', `${O}_${a.uid}`, { st: 'check', note: 'Готово' }); doc(v, boss, 'update', 'deals', `${O}_${a.uid}`, { paid: 1, sum: 5, st: 'paid' });
  const n = v._read('deals', `${O}_${a.uid}`); assert.equal(n.st, 'paid'); assert.equal(n.sum, 100); assert.equal(v._read('orders', O).status, 'closed');
});

test('quitting returns the order to the exchange; an unpaid open deal can be left without a trace', () => {
  const { v, user } = setup(); const own = user(1, 'Boss'), a = user(10, 'Anna'), O = 'xsingle02'; doc(v, own, 'set', 'orders', O, order());
  doc(v, a, 'set', 'deals', `${O}_${a.uid}`, { o: O, taker: a.uid, price: 5 }); assert.equal(v._read('deals', `${O}_${a.uid}`).part, 50); doc(v, own, 'update', 'deals', `${O}_${a.uid}`, { st: 'work' }); doc(v, a, 'update', 'deals', `${O}_${a.uid}`, { st: 'quit' });
  assert.equal(v._read('orders', O).status, 'open'); const id = `bikes-10_${a.uid}`; doc(v, a, 'set', 'deals', id, { o: 'bikes-10', taker: a.uid }); assert.throws(() => doc(v, own, 'delete', 'deals', id), /нельзя/); doc(v, a, 'delete', 'deals', id); assert.equal(v._read('deals', id), null);
});

test('help requests: only the author and the owner see them, the owner gets the contact', () => {
  const { v, sent, user } = setup(); const a = user(10, 'Anna'), b = user(11, 'Boris'), own = user(1, 'Boss'); doc(v, a, 'set', 'calls', 'xcall0001', { sv: 'make', pr: 490, sk: 'sales', o: 'bikes-10', what: 'Сдавать байки', t: 5, note: 'Опыта нет' });
  assert.equal(find(v.sync(b, 0), 'calls', 'xcall0001'), undefined); assert.equal(find(v.sync(null, 0), 'calls', 'xcall0001'), undefined); assert.equal(find(v.sync(own, 0), 'calls', 'xcall0001').d.who, '@anna'); assert.equal(find(v.sync(a, 0), 'calls', 'xcall0001').d.who, undefined);
  assert.ok(sent.some((m) => m.chat === '1' && /Сделать за клиента, \$490/.test(m.html) && /@anna/.test(m.html))); assert.throws(() => doc(v, a, 'update', 'calls', 'xcall0001', { st: 'done' }), /нельзя/); doc(v, own, 'update', 'calls', 'xcall0001', { st: 'done', n: 0 }); assert.ok(sent.some((m) => m.chat === '10' && /Двойник настроен/.test(m.html)));
});

test('profiles and private data: only your own; the shop pays the listed price', () => {
  const { v, user } = setup(); const a = user(10, 'Anna'), b = user(11, 'Boris'); assert.throws(() => doc(v, a, 'set', 'people', b.uid, {}), /чужой/);
  doc(v, a, 'set', 'app', 'app', { me: { exp: 1500 } }); assert.equal(v.priv(a).me.exp, 1500); assert.equal(v.priv(b), null); assert.ok(!JSON.stringify(v.sync(b, 0)).includes('1500'));
  doc(v, a, 'set', 'people', a.uid, { no: '999 999', sk: [{ s: 'bake', l: 2 }], about: 'Пеку', tg: 'x' }); const p = find(v.sync(null, 0), 'people', a.uid).d; assert.equal(p.no, a.no); assert.equal(p.tg, undefined);
  doc(v, a, 'set', 'goods', 'xgood0001', { name: 'Булочки', price: 3, c: 'food' }); doc(v, b, 'set', 'deals', 'xbuy00001', { kind: 'good', g: 'xgood0001', part: 0.01 }); assert.equal(v._read('deals', 'xbuy00001').part, 3); assert.throws(() => doc(v, b, 'delete', 'goods', 'xgood0001'), /нельзя/);
});

test('sync sends only changes and removals', () => {
  const { v, user } = setup(); const a = user(10, 'Anna'), b = user(11, 'Boris'); doc(v, a, 'set', 'goods', 'xgood0001', { name: 'Мёд', price: 3 }); const r = v.sync(b, 0).rev; assert.deepEqual(v.sync(b, r).docs, []); doc(v, a, 'delete', 'goods', 'xgood0001'); assert.deepEqual(v.sync(b, r).docs, [{ c: 'goods', id: 'xgood0001', x: 1 }]);
});

test('cleanOrder drops junk and unsafe links', () => {
  const o = cleanOrder({ ...order(), cabu: 'javascript:alert(1)', wt: ['meta', '<b>', 'meta'], steps: ['a', 5, ''], desc: 'x'.repeat(5000), evil: 1 }, { no: '111 111' }, 1); assert.equal(o.cabu, ''); assert.deepEqual(o.wt, ['meta']); assert.deepEqual(o.steps, ['a']); assert.equal(o.desc.length, 700); assert.equal(o.evil, undefined);
});

test('service bot serves the exchange next to the owner; the side bot answers on its own', async () => {
  const { db, v } = setup(); const calls = []; const was = globalThis.fetch;
  globalThis.fetch = async (url, o) => { calls.push([String(url).split('/').pop(), JSON.parse(o.body)]); return { json: async () => ({ ok: true, result: {} }) }; };
  try {
    for (const bot of [createBot({ token: 'x', ownerCode: 'c', db, log: quiet }), createSideBot({ token: 'y', log: quiet })]) {
      calls.length = 0; bot.setGuest(v); const run = bot._handle || bot._take, L = v.loginStart(), id = L.url.split('vy_')[1];
      await run({ message: { text: `/start vy_${id}`, chat: { id: 50, type: 'private' }, from: { id: 50, first_name: 'Vera' } } }); assert.match(calls.at(-1)[1].text, /Какое число/);
      await run({ callback_query: { id: 'q', data: `vy:l:${L.num}:${id}`, from: { id: 50, first_name: 'Vera' }, message: { message_id: 3, chat: { id: 50 } } } }); assert.match(calls.at(-1)[1].text, /вы вошли/); assert.equal(v.loginCheck(L.key).state, 'ok');
    }
    const bot = createBot({ token: 'x', ownerCode: 'c', db, log: quiet }); bot.setGuest(v); calls.length = 0; await bot._handle({ message: { text: 'привет', chat: { id: 60, type: 'private' }, from: { id: 60 } } }); assert.match(calls.at(-1)[1].text, /служебный бот/);
  } finally { globalThis.fetch = was; }
});

test('HTTP: page, sync, login cookie, writes only from the same origin and only when signed in', async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'vyh-')), db = openDb(dir), bot = createBot({ token: '', ownerCode: 'c', db, log: quiet }); bot.username = () => 'test_bot'; bot.send = async () => {};
  const app = createApp({ cfg: { sessionSecret: 's', siteUrl: 'https://marketgame.biz', staffUrl: 'https://staff.marketgame.biz', timeZone: 'UTC', dataDir: dir, secureCookies: false, dailyChats: 5, model: 'm' }, db, bot, log: quiet }); app.vykup.seed(ORDERS);
  const srv = http.createServer((q, s) => app.handle(q, s)); await new Promise((r) => srv.listen(0, '127.0.0.1', r)); const base = `http://127.0.0.1:${srv.address().port}`;
  const post = (p, b, h = {}) => fetch(base + '/api/vykup/' + p, { method: 'POST', headers: { 'content-type': 'application/json', ...h }, body: JSON.stringify(b) });
  try {
    const html = await (await fetch(base + '/vykup')).text(); assert.match(html, /<title>Заявка на выкуп души/); assert.ok(!html.includes('cdnjs')); assert.match(await (await fetch(base + '/vykup/terms')).text(), /Комиссия биржи — 10%/);
    const s = await (await fetch(base + '/api/vykup/sync?since=0')).json(); assert.equal(s.me.guest, true); assert.equal(s.docs.filter((d) => d.c === 'orders').length, 2);
    assert.equal((await post('doc', { op: 'set', c: 'goods', id: 'xgood0001', d: { name: 'Мёд', price: 2 } })).status, 401); assert.equal((await post('login', {}, { origin: 'https://evil.example' })).status, 403);
    const L = await (await post('login', {})).json(); assert.match(L.url, /^https:\/\/t\.me\/test_bot\?start=vy_/); app.vykup.onCallback(`vy:l:${L.num}:${L.url.split('vy_')[1]}`, { id: 77, first_name: 'Olga' });
    const r = await post('login/check', { key: L.key }), body = await r.json(), ck = r.headers.get('set-cookie'); assert.equal(body.state, 'ok'); assert.equal(body.token, undefined); assert.match(ck, /vy_s=.*HttpOnly.*SameSite=Strict/);
    const w = await post('doc', { op: 'set', c: 'goods', id: 'xgood0001', d: { name: 'Мёд', price: 2 } }, { cookie: ck.split(';')[0] }); assert.equal(w.status, 200); assert.equal((await w.json()).d.name, 'Мёд');
  } finally { srv.close(); app.metrics.stop?.(); }
});

test('the committed page is built from the sources', () => {
  assert.equal(fs.readFileSync(new URL('../site/vykup/index.html', import.meta.url), 'utf8'), buildVykup());
});
