import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import http from 'node:http';
import { openDb, getSetting } from '../lib/db.js';
import { createBot } from '../lib/telegram.js';
import { createAuth } from '../lib/auth.js';
import { createLeads, checkOrder } from '../lib/leads.js';
import { createExpenses, addMonths, localNow, daysBetween } from '../lib/expenses.js';
import { createConsultant, quote } from '../lib/consultant.js';
import { createApp } from '../server.js';

const quiet = { info() {}, warn() {}, error() {} };

function setup() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'mg-'));
  const db = openDb(dir);
  const sent = [];
  // Бот без Telegram: всё, что ушло бы владельцу, складываем в sent
  const bot = createBot({ token: '', ownerCode: 'link-123', db, log: quiet });
  bot.linked = () => true;
  bot.notify = async (html) => { sent.push(html); return true; };
  return { dir, db, bot, sent };
}

test('owner binding: only the right /start code links the chat', async () => {
  const { db } = setup();
  const replies = [];
  const bot = createBot({ token: 'x', ownerCode: 'link-123', db, log: quiet });
  globalThis.fetch = async (url, opts) => { replies.push(JSON.parse(opts.body)); return { json: async () => ({ ok: true, result: {} }) }; };
  await bot._handle({ message: { text: '/start wrong', chat: { id: 5 }, from: {} } });
  assert.equal(getSetting(db, 'owner_chat_id'), null);
  await bot._handle({ message: { text: '/start link-123', chat: { id: 7 }, from: { first_name: 'A' } } });
  assert.equal(getSetting(db, 'owner_chat_id'), '7');
  assert.ok(bot.linked());
  assert.match(replies[0].text, /служебный бот/);
});

test('login: code from Telegram, wrong code counts attempts, session works', async () => {
  const { db, bot, sent } = setup();
  const auth = createAuth({ db, bot, secret: 's3cret' });
  await auth.requestCode();
  const code = sent[0].match(/<b>(\d{6})<\/b>/)[1];
  assert.throws(() => auth.verify('000000' === code ? '111111' : '000000'), /Неверный код/);
  const { token } = auth.verify(code);
  assert.ok(auth.check(token));
  assert.throws(() => auth.verify(code), /устарел/);
  await assert.rejects(auth.requestCode(), /30 секунд/);
  auth.logout(token);
  assert.ok(!auth.check(token));
});

test('login: five wrong attempts burn the code', async () => {
  const { db, bot, sent } = setup();
  const auth = createAuth({ db, bot, secret: 's' });
  await auth.requestCode();
  const code = sent[0].match(/<b>(\d{6})<\/b>/)[1];
  const wrong = code === '123456' ? '654321' : '123456';
  for (let i = 0; i < 5; i += 1) assert.throws(() => auth.verify(wrong));
  assert.throws(() => auth.verify(code), /попыток/);
});

test('leads: consultation request needs name, phone/WhatsApp/Telegram (not MAX) and team size', () => {
  const ok = { name: 'Олег', via: 'WhatsApp', contact: '+7 900 000-00-00', size: '6–15' };
  assert.equal(checkOrder(ok), '');
  assert.equal(checkOrder({ ...ok, via: 'Telegram', contact: '@oleg_rent' }), '');
  assert.match(checkOrder({ ...ok, size: '' }), /сотрудников/);
  assert.match(checkOrder({ ...ok, contact: '+7 900' }), /номер/);
  assert.match(checkOrder({ ...ok, via: 'MAX' }), /MAX/);
  assert.match(checkOrder({ ...ok, contact: 'мой макс +7 900 000 00 00' }), /MAX/);
  assert.match(checkOrder({ ...ok, via: 'Почта', contact: 'a@b.c' }), /WhatsApp, Telegram/);
  assert.match(checkOrder({ ...ok, name: ' ' }), /обращаться/);
  assert.equal(checkOrder({ ...ok, via: 'Telegram', contact: '@max_rent' }), '', 'a nick with max inside is fine');
});

test('leads: create notifies owner, lost needs a reason, notes log stage changes', async () => {
  const { db, bot, sent } = setup();
  const leads = createLeads({ db, bot, staffUrl: 'https://staff.example' });
  await assert.rejects(leads.create({ name: '', contact: '' }));
  const id = await leads.create({ name: 'Анна <b>', via: 'Telegram', contact: '@anna', processes: ['Продажи'], quote: quote(['sales']) });
  assert.match(sent[0], /Анна &lt;b&gt;/);
  assert.match(sent[0], /\$600 запуск \+ \$90 в месяц/);
  assert.match(sent[0], /staff\.example\/#lead-1/);
  assert.throws(() => leads.setStatus(id, 'lost'), /reason/);
  assert.ok(leads.setStatus(id, 'lost', 'Дорого'));
  const lead = leads.one(id);
  assert.equal(lead.status, 'lost');
  assert.equal(lead.lost_reason, 'Дорого');
  assert.match(lead.notes[0].text, /Отказ — Дорого/);
});

test('expenses: date helpers', () => {
  assert.equal(addMonths('2027-01-31', 1), '2027-02-28');
  assert.equal(addMonths('2027-02-28', 1, 31), '2027-03-31');
  assert.equal(addMonths('2026-12-07', 1), '2027-01-07');
  assert.equal(addMonths('2027-11-15', 3), '2028-02-15');
  assert.equal(daysBetween('2027-01-04', '2027-01-07'), 3);
  assert.deepEqual(localNow('Asia/Bangkok', new Date('2027-01-03T20:00:00Z')), { date: '2027-01-04', hour: 3 });
});

test('expenses: server seed, reminders 3 and 1 day before, roll-forward', async () => {
  const { db, bot, sent } = setup();
  const ex = createExpenses({ db, bot, timeZone: 'Asia/Bangkok', staffUrl: 'https://staff.example', log: quiet });
  assert.equal(ex.seed(path.join(import.meta.dirname, '..', 'content', 'expenses.seed.json')), 1);
  assert.equal(ex.seed('nope'), 0, 'seed runs once');
  const [server] = ex.list();
  assert.equal(server.amount, 12);
  assert.equal(server.next_payment, '2027-01-07');
  assert.deepEqual(ex.monthlyTotals(), { USD: 12 });

  // 4 января 09:00 по Бангкоку — рано, ничего не шлём
  await ex.tick(new Date('2027-01-04T02:00:00Z'));
  assert.equal(sent.length, 0);
  // 4 января 11:00 — за 3 дня
  await ex.tick(new Date('2027-01-04T04:00:00Z'));
  assert.equal(sent.length, 1);
  assert.match(sent[0], /через 3 дня/);
  assert.match(sent[0], /\$12 · 7 января 2027/);
  // Повторная проверка в тот же день — без дублей
  await ex.tick(new Date('2027-01-04T08:00:00Z'));
  assert.equal(sent.length, 1);
  // 6 января — завтра
  await ex.tick(new Date('2027-01-06T04:00:00Z'));
  assert.equal(sent.length, 2);
  assert.match(sent[1], /завтра/);
  // 8 января: оплата прошла, автопродление — следующая дата 7 февраля
  await ex.tick(new Date('2027-01-08T04:00:00Z'));
  assert.equal(ex.list()[0].next_payment, '2027-02-07');
  assert.equal(sent.length, 2);
  // Пропущенный день «за 3» после простоя: 5 февраля шлём одно напоминание
  await ex.tick(new Date('2027-02-05T04:00:00Z'));
  assert.equal(sent.length, 3);
  assert.match(sent[2], /через 2 дня/);
  await ex.tick(new Date('2027-02-06T04:00:00Z'));
  assert.equal(sent.length, 4);
});

test('expenses: create, validate, mark paid, archive', () => {
  const { db, bot } = setup();
  const ex = createExpenses({ db, bot, timeZone: 'Asia/Bangkok', staffUrl: '', log: quiet });
  assert.throws(() => ex.create({ category: 'Домен', vendor: 'X', item: 'y', period: 'weekly' }), /period/);
  assert.throws(() => ex.create({ category: 'Домен', vendor: 'X', item: 'y', nextPayment: '2027-13-01' }), /next_payment/);
  const id = ex.create({ category: 'Домен', vendor: 'Reg', item: 'marketgame.biz', period: 'yearly', amount: 24, currency: 'usd', nextPayment: '2027-05-01' });
  assert.deepEqual(ex.monthlyTotals(), { USD: 2 });
  assert.ok(ex.markPaid(id));
  assert.equal(ex.one(id).next_payment, '2028-05-01');
  assert.ok(ex.archive(id));
  assert.equal(ex.list().length, 0);
});

// Поддельный Claude: отвечает по сценарию и запоминает запросы
function fakeClient(script) {
  const calls = [];
  return {
    calls,
    beta: { messages: { create: async (req) => { calls.push(structuredClone(req)); return script.shift()(req); } } }
  };
}
const toolUse = (id, name, input) => ({ type: 'tool_use', id, name, input });

test('consultant: tools update the map, quote comes from code, lead only after confirmation', async () => {
  const { db, bot, sent } = setup();
  const leads = createLeads({ db, bot, staffUrl: 'https://staff.example' });
  const client = fakeClient([
    () => ({ stop_reason: 'tool_use', content: [
      { type: 'thinking', thinking: '', signature: 'sig' },
      toolUse('t1', 'update_business_map', { industry: 'прокат скутеров', size: '12', processes: [{ key: 'sales', status: 'pain', note: 'ночные заявки' }, { key: 'marketing', status: 'pain', note: null }, { key: 'finance', status: 'pain', note: null }], pains: ['заявки ночью без ответа'] }),
      toolUse('t2', 'show_options', { options: ['Да', 'Расскажите про продажи', 'Сколько стоит?', 'Ещё', 'Лишняя'] })
    ] }),
    (req) => {
      const results = req.messages.at(-1).content;
      const q = JSON.parse(results[0].content).quote;
      assert.equal(q.launch, 3000);
      assert.equal(q.monthly, 420);
      assert.equal(q.bonusGame, true);
      return { stop_reason: 'end_turn', content: [{ type: 'text', text: 'Начнём с продаж.' }] };
    },
    () => ({ stop_reason: 'tool_use', content: [toolUse('t3', 'submit_lead', { name: 'Анна', via: 'telegram', contact: '@anna', employees: '12', processes: ['sales'], recommendation: null, comment: null, confirmed: false })] }),
    (req) => {
      assert.match(req.messages.at(-1).content[0].content, /явное «да»/);
      return { stop_reason: 'end_turn', content: [{ type: 'text', text: 'Всё верно, отправляю?' }] };
    },
    () => ({ stop_reason: 'tool_use', content: [toolUse('t4', 'submit_lead', { name: 'Анна', via: 'telegram', contact: '@anna_rent', employees: '12', processes: ['sales', 'marketing'], recommendation: 'Начать с продаж', comment: 'Хочет кейс', confirmed: true })] }),
    () => ({ stop_reason: 'end_turn', content: [{ type: 'text', text: 'Готово!' }] })
  ]);
  const c = createConsultant({ db, leads, model: 'claude-opus-5-5', dailyChats: 10, log: quiet, client });
  const r1 = await c.reply({ text: 'У нас прокат скутеров', ip: '1.1.1.1', page: '/', context: 'Продажи' });
  assert.equal(r1.reply, 'Начнём с продаж.');
  assert.equal(r1.options.length, 4);
  assert.equal(r1.map.processes.sales.status, 'pain');
  assert.equal(r1.map.industry, 'прокат скутеров');
  const req = client.calls[0];
  assert.equal(req.model, 'claude-opus-5-5');
  assert.deepEqual(req.output_config, { effort: 'low' });
  assert.equal(req.fallbacks, 'default');
  assert.deepEqual(req.betas, ['server-side-fallback-2026-07-01']);
  assert.ok(req.tools.every((t) => t.strict === true));
  assert.equal(req.tool_choice, undefined);
  assert.equal(req.thinking, undefined);
  assert.match(req.messages[0].content, /^\[Клиент открыл консультанта из блока сайта: Продажи\]/);

  const r2 = await c.reply({ chatId: r1.chatId, text: 'Меня зовут Анна, @anna' });
  assert.equal(r2.leadId, null);
  // История передаётся как есть: блок рассуждений на месте
  assert.equal(client.calls[2].messages[1].content[0].type, 'thinking');

  const r3 = await c.reply({ chatId: r1.chatId, text: 'Да' });
  assert.equal(r3.leadId, 1);
  assert.match(sent[0], /\$1,500 запуск \+ \$240 в месяц/);
  const lead = leads.one(1);
  assert.equal(lead.transcript.length, 6);
  assert.equal(lead.map.industry, 'прокат скутеров');
  assert.equal(lead.comment, 'Хочет кейс');
});

test('consultant: refusal and API errors', async () => {
  const { db, bot } = setup();
  const leads = createLeads({ db, bot, staffUrl: '' });
  const client = fakeClient([
    () => ({ stop_reason: 'refusal', stop_details: { category: null }, content: [] }),
    (req) => {
      // После отказа история чистая: user → assistant(текст) → user
      assert.deepEqual(req.messages.map((m) => m.role), ['user', 'assistant', 'user']);
      throw new Error('network down');
    }
  ]);
  const c = createConsultant({ db, leads, model: 'm', dailyChats: 1, log: quiet, client });
  const r = await c.reply({ text: 'привет' });
  assert.match(r.reply, /человек из команды/);
  await assert.rejects(c.reply({ chatId: r.chatId, text: 'ещё' }), (e) => e.status === 503);
  // Лимит новых разговоров в сутки
  await assert.rejects(c.reply({ text: 'новый' }), (e) => e.code === 'busy');
  // Без ключа — 503, сайт включит запасной сценарий
  const off = createConsultant({ db, leads, model: 'm', dailyChats: 1, log: quiet });
  assert.equal(off.enabled(), false);
  await assert.rejects(off.reply({ text: 'x' }), (e) => e.status === 503);
});

function request(port, { method = 'GET', host, path: p, body, cookie: ck, origin }) {
  return new Promise((resolve, reject) => {
    const data = body ? JSON.stringify(body) : null;
    const req = http.request({ port, method, path: p, headers: {
      host, ...(data ? { 'content-type': 'application/json' } : {}), ...(ck ? { cookie: ck } : {}), ...(origin ? { origin } : {})
    } }, (res) => {
      let buf = '';
      res.on('data', (c) => { buf += c; });
      res.on('end', () => resolve({ status: res.statusCode, headers: res.headers, text: buf, json: (() => { try { return JSON.parse(buf); } catch { return null; } })() }));
    });
    req.on('error', reject);
    req.end(data);
  });
}

test('server: host routing, portal login, leads and expenses API', async (t) => {
  const { dir, db, bot, sent } = setup();
  const cfg = { dataDir: dir, staffUrl: 'https://staff.example', timeZone: 'Asia/Bangkok', sessionSecret: 'x', model: 'm', dailyChats: 5, secureCookies: false };
  const app = createApp({ cfg, db, bot, log: quiet });
  const server = http.createServer(app.handle).listen(0);
  t.after(() => server.close());
  const port = server.address().port;
  const site = 'marketgame.test';
  const staff = 'staff.marketgame.test';

  let r = await request(port, { host: site, path: '/api/config' });
  assert.equal(r.json.ai, false);
  assert.equal(r.headers['x-frame-options'], 'DENY');
  r = await request(port, { host: site, path: '/api/portal/me' });
  assert.equal(r.status, 404, 'portal API is not on the site host');
  r = await request(port, { host: staff, path: '/api/portal/leads' });
  assert.equal(r.status, 401);

  // Заявка с формы: ловушка, затем настоящая
  r = await request(port, { method: 'POST', host: site, path: '/api/lead', body: { name: 'Bot', contact: 'x', website: 'spam' } });
  assert.equal(r.status, 200);
  assert.equal(sent.length, 0);
  // Заявка на консультацию: без числа сотрудников, с MAX или неполным номером не принимается
  r = await request(port, { method: 'POST', host: site, path: '/api/lead', body: { name: 'Олег', via: 'WhatsApp', contact: '+66 000', elapsed: 9000 } });
  assert.equal(r.status, 400);
  r = await request(port, { method: 'POST', host: site, path: '/api/lead', body: { name: 'Олег', via: 'MAX', contact: '+7 900 000 00 00', size: '6–15', elapsed: 9000 } });
  assert.equal(r.status, 400);
  assert.match(r.json.message || r.json.error || '', /MAX/);
  r = await request(port, { method: 'POST', host: site, path: '/api/lead', body: { name: 'Олег', via: 'WhatsApp', contact: '+66 000 000 0000', processes: ['sales', 'hr', 'bad'], elapsed: 9000 } });
  assert.equal(r.status, 400);
  assert.equal(sent.length, 0);
  r = await request(port, { method: 'POST', host: site, path: '/api/lead', body: { name: 'Олег', via: 'WhatsApp', contact: '+66 000 000 0000', size: '6–15', processes: ['sales', 'hr', 'bad'], elapsed: 9000 } });
  assert.equal(r.json.leadId, 1);
  assert.match(sent[0], /на консультацию с формы на сайте/);
  assert.match(sent[0], /Сотрудников: 6–15/);
  // Документы открываются по короткому адресу
  for (const page of ['/privacy', '/consent']) {
    r = await request(port, { host: site, path: page });
    assert.equal(r.status, 200, page);
  }
  r = await request(port, { method: 'POST', host: site, path: '/api/lead', origin: 'https://evil.example', body: { name: 'a', contact: 'b' } });
  assert.equal(r.status, 403);
  r = await request(port, { method: 'POST', host: site, path: '/api/chat', body: { text: 'hi' } });
  assert.equal(r.status, 503);

  // Вход
  r = await request(port, { host: staff, path: '/api/portal/status' });
  assert.deepEqual(r.json, { botEnabled: false, botLinked: true, authed: false });
  r = await request(port, { method: 'POST', host: staff, path: '/api/portal/login/code', body: {} });
  assert.equal(r.status, 200);
  const code = sent.at(-1).match(/<b>(\d{6})<\/b>/)[1];
  r = await request(port, { method: 'POST', host: staff, path: '/api/portal/login', body: { code } });
  const ck = r.headers['set-cookie'][0].split(';')[0];
  assert.match(r.headers['set-cookie'][0], /HttpOnly; SameSite=Strict/);

  r = await request(port, { host: staff, path: '/api/portal/leads', cookie: ck });
  assert.equal(r.json.leads[0].name, 'Олег');
  assert.deepEqual(r.json.leads[0].processes, ['Продажи', 'Персонал']);
  assert.equal(r.json.leads[0].quote.launch, 1200);
  r = await request(port, { method: 'POST', host: staff, path: '/api/portal/leads/1/status', cookie: ck, body: { status: 'lost' } });
  assert.equal(r.status, 400);
  r = await request(port, { method: 'POST', host: staff, path: '/api/portal/leads/1/status', cookie: ck, body: { status: 'talk' } });
  assert.equal(r.json.lead.status, 'talk');
  r = await request(port, { method: 'POST', host: staff, path: '/api/portal/leads/1/notes', cookie: ck, body: { text: 'Созвон в пятницу' } });
  assert.equal(r.json.lead.notes.length, 2);

  r = await request(port, { method: 'POST', host: staff, path: '/api/portal/expenses', cookie: ck, body: { category: 'Сервер', vendor: 'OVHcloud', item: 'VPS', amount: 12, nextPayment: '2027-01-07' } });
  assert.deepEqual(r.json.monthly, { USD: 12 });
  r = await request(port, { method: 'POST', host: staff, path: '/api/portal/expenses/1/paid', cookie: ck });
  assert.equal(r.json.expenses[0].next_payment, '2027-02-07');

  r = await request(port, { method: 'POST', host: staff, path: '/api/portal/logout', cookie: ck });
  r = await request(port, { host: staff, path: '/api/portal/leads', cookie: ck });
  assert.equal(r.status, 401);
});

test('setup page: code-protected, validates formats, writes .env and gives the bot start link', async (t) => {
  const { dir, db, bot } = setup();
  const envFile = path.join(dir, '.env');
  fs.writeFileSync(envFile, '# comment\nSESSION_SECRET=x\nTELEGRAM_BOT_TOKEN=\n');
  const saved = [];
  const cfg = { dataDir: dir, staffUrl: '', timeZone: 'Asia/Bangkok', sessionSecret: 'x', model: 'm', dailyChats: 5, secureCookies: false,
    setupCode: 'ABCD-1234', ownerCode: 'owner_link', envFile };
  const app = createApp({ cfg, db, bot, log: quiet,
    setupChecks: { checkTelegram: async () => 'mg_staff_bot', checkAnthropic: async () => ({ ok: true }) },
    onSetupSaved: () => saved.push(1) });
  const server = http.createServer(app.handle).listen(0);
  const old = { tg: process.env.TELEGRAM_BOT_TOKEN, ai: process.env.ANTHROPIC_API_KEY };
  t.after(() => { server.close(); process.env.TELEGRAM_BOT_TOKEN = old.tg ?? ''; process.env.ANTHROPIC_API_KEY = old.ai ?? ''; });
  const port = server.address().port;
  const staff = 'staff.marketgame.test';
  const tg = '1234567890:AAH' + 'x'.repeat(32);
  const key = 'sk-ant-api03-' + 'y'.repeat(40);

  let r = await request(port, { host: staff, path: '/setup' });
  assert.equal(r.status, 200);
  assert.match(r.text, /Ключи для бота и консультанта/);
  r = await request(port, { method: 'POST', host: staff, path: '/api/portal/setup/status', body: {} });
  assert.equal(r.json.authorized, false);
  assert.equal(r.json.startLink, null);
  r = await request(port, { method: 'POST', host: staff, path: '/api/portal/setup/save', body: { code: 'WRONG', telegramToken: tg } });
  assert.equal(r.status, 403);
  r = await request(port, { method: 'POST', host: staff, path: '/api/portal/setup/save', body: { code: 'abcd-1234', telegramToken: 'nope' } });
  assert.equal(r.status, 400);
  r = await request(port, { method: 'POST', host: staff, path: '/api/portal/setup/save', body: { code: 'abcd-1234', anthropicKey: 'sk-wrong' } });
  assert.match(r.json.message, /sk-ant-/);
  r = await request(port, { method: 'POST', host: staff, path: '/api/portal/setup/save', body: { code: 'abcd-1234', telegramToken: tg, anthropicKey: key } });
  assert.equal(r.status, 200);
  assert.equal(r.json.startLink, 'https://t.me/mg_staff_bot?start=owner_link');
  assert.equal(saved.length, 1);
  const env = fs.readFileSync(envFile, 'utf8');
  assert.match(env, /^# comment$/m);
  assert.match(env, new RegExp(`^TELEGRAM_BOT_TOKEN=${tg}$`, 'm'));
  assert.match(env, new RegExp(`^ANTHROPIC_API_KEY=${key}$`, 'm'));
  assert.equal((fs.statSync(envFile).mode & 0o777).toString(8), '600');
  r = await request(port, { method: 'POST', host: staff, path: '/api/portal/setup/status', body: { code: 'ABCD-1234' } });
  assert.deepEqual([r.json.telegram, r.json.claude, r.json.botUsername], [true, true, 'mg_staff_bot']);
  // Не на домене портала страницы настройки нет
  r = await request(port, { method: 'POST', host: 'marketgame.test', path: '/api/portal/setup/status', body: {} });
  assert.equal(r.status, 404);
});

test('dialogs: funnel, statuses, owner takes over, visitor sees the reply, bot resumes with history', async (t) => {
  const { dir, db, bot, sent } = setup();
  const cfg = { dataDir: dir, staffUrl: 'https://staff.example', timeZone: 'Asia/Bangkok', sessionSecret: 'x', model: 'm', dailyChats: 20, secureCookies: false };
  const seen = [];
  const consultantClient = { beta: { messages: { create: async (req) => { seen.push(structuredClone(req.messages)); return { stop_reason: 'end_turn', content: [{ type: 'text', text: 'Ответ консультанта' }] }; } } } };
  const summaryClient = { messages: { create: async (req) => {
    assert.equal(req.model, 'claude-haiku-5-5');
    assert.equal(req.output_config.format.type, 'json_schema');
    return { stop_reason: 'end_turn', content: [{ type: 'text', text: JSON.stringify({ title: 'Автомойка, 8 человек', summary: 'Спросил цену на продажи и ушёл.', outcome: 'ушёл на вопросе о цене' }) }] };
  } } };
  const app = createApp({ cfg, db, bot, log: quiet, consultantClient, summaryClient });
  const server = http.createServer(app.handle).listen(0);
  t.after(() => server.close());
  const port = server.address().port;
  const site = 'marketgame.test', staff = 'staff.marketgame.test';

  for (const vid of ['visitor-aaaa1', 'visitor-bbbb2']) await request(port, { method: 'POST', host: site, path: '/api/event', body: { kind: 'visit', vid } });
  await request(port, { method: 'POST', host: site, path: '/api/event', body: { kind: 'open', vid: 'visitor-aaaa1' } });
  for (const kind of ['city_end', 'replay', 'replay']) await request(port, { method: 'POST', host: site, path: '/api/event', body: { kind, vid: 'visitor-bbbb2' } });
  await request(port, { method: 'POST', host: site, path: '/api/event', body: { kind: 'skip', vid: 'visitor-bbbb2' } });
  await request(port, { method: 'POST', host: site, path: '/api/event', body: { kind: 'visit', vid: 'bad id!' } });
  let r = await request(port, { method: 'POST', host: site, path: '/api/chat', body: { text: 'У нас автомойка' } });
  const chatId = r.json.chatId;
  assert.equal(r.json.reply, 'Ответ консультанта');

  // Вход в портал
  await request(port, { method: 'POST', host: staff, path: '/api/portal/login/code', body: {} });
  const code = sent.at(-1).match(/<b>(\d{6})<\/b>/)[1];
  r = await request(port, { method: 'POST', host: staff, path: '/api/portal/login', body: { code } });
  const ck = r.headers['set-cookie'][0].split(';')[0];

  r = await request(port, { host: staff, path: '/api/portal/dialogs?days=1', cookie: ck });
  assert.deepEqual(r.json.funnel, { visits: 2, watched: 1, replays: 1, opens: 1, started: 1, mapped: 0, leads: 0 });
  assert.equal(r.json.dialogs[0].status, 'live');
  assert.equal(r.json.counts.live, 1);

  // Владелец берёт разговор: бот молчит, посетитель видит ответ владельца
  r = await request(port, { method: 'POST', host: staff, path: `/api/portal/dialogs/${chatId}/say`, cookie: ck, body: { text: 'Здравствуйте! Это владелец, давайте созвонимся' } });
  assert.equal(r.json.dialog.status, 'human');
  r = await request(port, { host: site, path: `/api/chat/${chatId}?after=0` });
  assert.equal(r.json.human, true);
  assert.equal(r.json.messages.length, 1);
  assert.equal(r.json.messages[0].i, 2);
  const before = seen.length;
  const notes = sent.length;
  r = await request(port, { method: 'POST', host: site, path: '/api/chat', body: { chatId, text: 'Давайте, завтра в 11' } });
  assert.equal(r.json.human, true);
  assert.equal(r.json.reply, null);
  assert.equal(seen.length, before, 'бот не отвечал');
  assert.match(sent.at(-1), /Клиент ответил в чате/);
  assert.equal(sent.length, notes + 1);
  await request(port, { method: 'POST', host: site, path: '/api/chat', body: { chatId, text: 'И ещё вопрос' } });
  assert.equal(sent.length, notes + 1, 'не чаще раза в 3 минуты');

  // Вернули боту: история собрана из переписки, слова владельца на месте
  r = await request(port, { method: 'POST', host: staff, path: `/api/portal/dialogs/${chatId}/release`, cookie: ck });
  assert.equal(r.json.dialog.status, 'live');
  r = await request(port, { method: 'POST', host: site, path: '/api/chat', body: { chatId, text: 'Сколько стоит?' } });
  assert.equal(r.json.reply, 'Ответ консультанта');
  const hist = seen.at(-1);
  assert.equal(hist.at(-1).content.includes('Сколько стоит?'), true);
  assert.ok(hist.some((m) => m.role === 'assistant' && String(m.content).includes('Это написал сам владелец')));

  // Через 10 минут тишины: итог от Haiku, статус «брошен»
  db.prepare('update chats set updated_at = ?').run(new Date(Date.now() - 20 * 60_000).toISOString());
  assert.equal(await app.dialogs.summarizePending(), 1);
  r = await request(port, { host: staff, path: `/api/portal/dialogs/${chatId}`, cookie: ck });
  assert.equal(r.json.dialog.status, 'abandoned');
  assert.equal(r.json.dialog.title, 'Автомойка, 8 человек');
  assert.equal(r.json.dialog.outcome, 'ушёл на вопросе о цене');
  assert.equal(r.json.dialog.transcript.filter((m) => m.who === 'owner').length, 1);

  // Итог дня в 19:00 по Бангкоку, один раз
  const day = new Date();
  const at19 = new Date(Date.UTC(day.getUTCFullYear(), day.getUTCMonth(), day.getUTCDate(), 12, 30));
  assert.equal(await app.dialogs.digest(at19), true);
  assert.match(sent.at(-1), /Итог дня на сайте/);
  assert.match(sent.at(-1), /ушёл на вопросе о цене \(1\)/);
  assert.equal(await app.dialogs.digest(at19), false);
});
