// Market Game: сайт marketgame.biz с ИИ-консультантом и портал
// staff.marketgame.biz для владельца. Один процесс Node, перед ним Caddy (HTTPS).
//
//   marketgame.biz        → app/site   + /api/chat, /api/lead, /api/config
//   marketgame.biz/vykup  → биржа «Заявка на выкуп души» + /api/vykup/*
//   staff.marketgame.biz  → app/portal + /api/portal/*

import crypto from 'node:crypto';
import os from 'node:os';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { ROOT, ENV_FILE, loadEnv, config } from './lib/env.js';
import { openDb, getSetting } from './lib/db.js';
import { HttpError, readJson, send, cookies, cookie, clientIp, serveStatic, rateLimiter } from './lib/http.js';
import fs from 'node:fs';
import { createBot, createSideBot } from './lib/telegram.js';
import { createVykup, VYKUP_COOKIE } from './lib/vykup.js';
import { createAuth, SESSION_COOKIE } from './lib/auth.js';
import { createLeads, checkOrder, STATUSES, LOST_REASONS } from './lib/leads.js';
import { createExpenses } from './lib/expenses.js';
import { createConsultant, PROCESSES, quote } from './lib/consultant.js';
import { createBotConfig, STYLES } from './lib/botconfig.js';
import { createUsage } from './lib/usage.js';
import { MODELS } from './lib/models.js';
import { PRICING, CURRENCIES, clientCurrency, clientPrice } from './lib/catalog.js';
import { createSetup } from './lib/setup.js';
import { createDialogs } from './lib/dialogs.js';
import { createGuard } from './lib/guard.js';
import { createMetrics } from './lib/metrics.js';
import { createMarketing } from './lib/marketing.js';
import { createProduction } from './lib/production.js';
import { createFinance } from './lib/finance.js';

const SITE_DIR = path.join(ROOT, 'site');
const PORTAL_DIR = path.join(ROOT, 'portal');

const SECURITY_HEADERS = {
  'x-content-type-options': 'nosniff',
  'referrer-policy': 'strict-origin-when-cross-origin',
  'x-frame-options': 'DENY',
  'permissions-policy': 'camera=(), microphone=(), geolocation=()',
  'content-security-policy': [
    "default-src 'self'",
    "script-src 'self' 'unsafe-inline'",
    "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
    "font-src 'self' https://fonts.gstatic.com",
    "img-src 'self' data:",
    "connect-src 'self'",
    "frame-ancestors 'none'",
    "base-uri 'none'",
    "form-action 'self'"
  ].join('; ')
};

export function createApp({ cfg, db, bot, sideBot = null, log = console, consultantClient, summaryClient, setupChecks, onSetupSaved } = {}) {
  const auth = createAuth({ db, bot, secret: cfg.sessionSecret });
  const leads = createLeads({ db, bot, staffUrl: cfg.staffUrl });
  const expenses = createExpenses({ db, bot, timeZone: cfg.timeZone, staffUrl: cfg.staffUrl, log });
  const usage = createUsage({ db, timeZone: cfg.timeZone });
  const botcfg = createBotConfig({ db, defaultModel: cfg.model });
  // охранник от ботов: пауза, срочное сообщение владельцу, кнопки «продолжить» и «заблокировать» в Telegram
  const guard = createGuard({ db, bot, staffUrl: cfg.staffUrl, log });
  bot.setCallback?.(guard.onCallback);
  const consultant = createConsultant({
    db, leads, apiKey: process.env.ANTHROPIC_API_KEY, botcfg, usage, dailyChats: cfg.dailyChats, log, client: consultantClient,
    bot, staffUrl: cfg.staffUrl, guard
  });
  const dialogs = createDialogs({
    db, bot, timeZone: cfg.timeZone, staffUrl: cfg.staffUrl, apiKey: process.env.ANTHROPIC_API_KEY, client: summaryClient, usage, log
  });
  // воронка бизнеса: маркетинг (откуда заходят) → диалоги → заявки → производство (проекты) → финансы
  const marketing = createMarketing({ db, timeZone: cfg.timeZone, siteUrl: cfg.siteUrl, staffUrl: cfg.staffUrl });
  const production = createProduction({ db, timeZone: cfg.timeZone, log });
  const finance = createFinance({ db, timeZone: cfg.timeZone });

  // биржа /vykup: свой бот, если он задан, иначе служебный
  const voice = sideBot || bot;
  const vykup = createVykup({
    db, bot, siteUrl: cfg.siteUrl, log, secret: cfg.sessionSecret, botName: () => voice.username?.() || '',
    sendTo: async (chat, html, { buttons, owner } = {}) => {
      if (!chat || !voice.send) return;
      try { await voice.send(chat, html, buttons); } catch (err) { if (sideBot && owner) await bot.notify(html, { buttons }); else throw err; }
    }
  });
  bot.setGuest?.(vykup);
  sideBot?.setGuest(vykup);

  const metrics = createMetrics({
    db, dataDir: cfg.dataDir || os.tmpdir(), repoDir: path.join(ROOT, '..'), siteUrl: cfg.siteUrl, staffUrl: cfg.staffUrl,
    bot, usage, consultant, dailyChats: cfg.dailyChats, timeZone: cfg.timeZone, log
  });

  const setup = createSetup({
    cfg, db, auth, envFile: cfg.envFile, sessionToken: (req) => cookies(req)[SESSION_COOKIE],
    ...(setupChecks ? { checks: setupChecks } : {}), onSaved: onSetupSaved
  });

  const vSync = rateLimiter(300, 60_000);
  const vLogin = rateLimiter(20, 600_000);
  const vCheck = rateLimiter(120, 60_000);
  const vWrite = rateLimiter(120, 60_000);
  const chatLimit = rateLimiter(20, 60_000);
  const eventLimit = rateLimiter(30, 60_000);
  const pollLimit = rateLimiter(40, 60_000);
  const setupLimit = rateLimiter(10, 600_000);
  const leadLimit = rateLimiter(5, 3600_000);
  const codeLimit = rateLimiter(5, 600_000);
  const loginLimit = rateLimiter(10, 600_000);

  const isStaffHost = (req) => (req.headers.host || '').toLowerCase().startsWith('staff.');

  // Запросы, меняющие данные, принимаем только со своего сайта
  function sameOrigin(req) {
    const origin = req.headers.origin;
    if (!origin) return true;
    try { return new URL(origin).host === req.headers.host; } catch { return false; }
  }

  // ---------- биржа /vykup ----------
  async function vykupApi(req, res, url) {
    const ip = clientIp(req), p = url.pathname.slice('/api/vykup/'.length), token = cookies(req)[VYKUP_COOKIE], u = vykup.userOf(token);
    if (req.method === 'GET') {
      if (!vSync(ip)) throw new HttpError(429, 'slow_down', 'Слишком часто. Подождите минуту');
      if (p === 'sync') return send(res, 200, vykup.sync(u, url.searchParams.get('since')));
      if (p === 'app') return send(res, 200, { app: vykup.priv(u) });
      throw new HttpError(404, 'not_found');
    }
    if (req.method !== 'POST') throw new HttpError(405, 'method');
    if (!sameOrigin(req)) throw new HttpError(403, 'origin');
    const body = await readJson(req);
    if (p === 'login') { if (!vLogin(ip)) throw new HttpError(429, 'slow_down', 'Слишком много попыток. Подождите 10 минут'); return send(res, 200, vykup.loginStart(body.no)); }
    if (p === 'login/check') {
      if (!vCheck(ip)) throw new HttpError(429, 'slow_down', 'Слишком часто. Подождите минуту');
      const { token: t, maxAge, ...r } = vykup.loginCheck(body.key);
      return send(res, 200, r, t ? { 'set-cookie': cookie(VYKUP_COOKIE, t, { maxAge, secure: cfg.secureCookies }) } : {});
    }
    if (p === 'logout') { vykup.logout(token); return send(res, 200, { ok: true }, { 'set-cookie': cookie(VYKUP_COOKIE, '', { maxAge: 0, secure: cfg.secureCookies }) }); }
    if (p === 'doc') {
      if (!u) throw new HttpError(401, 'login', 'Войдите через Telegram');
      if (!vWrite(u.uid)) throw new HttpError(429, 'slow_down', 'Слишком часто. Подождите минуту');
      return send(res, 200, vykup.apply(u, body));
    }
    throw new HttpError(404, 'not_found');
  }

  // ---------- сайт ----------
  async function siteApi(req, res, url) {
    const ip = clientIp(req);
    if (url.pathname === '/api/config' && req.method === 'GET') {
      // цены для простого сценария без ИИ — в валюте для клиентов, как их называет консультант
      // английская страница берёт цены в валюте прайса (base…)
      const prices = PRICING.show ? { currency: clientCurrency(), baseCurrency: PRICING.currency, items: Object.fromEntries(Object.entries(PROCESSES).map(([k, v]) => [k,
        { ru: v.ru, launch: clientPrice(k, 'launch'), monthly: clientPrice(k, 'monthly'), baseLaunch: v.launch, baseMonthly: v.monthly }])) } : null;
      return send(res, 200, { ai: consultant.enabled(), prices, styles: Object.fromEntries(Object.entries(STYLES).map(([k, v]) => [k, v.label])) });
    }
    if (url.pathname === '/api/health' && req.method === 'GET') {
      const h = bot.health ? bot.health() : {};
      return send(res, 200, { ok: true, ai: consultant.enabled(), bot: bot.enabled, linked: bot.linked(), botPolling: h.polling ?? null, botError: h.error ?? null,
        exchange: { bot: voice.username?.() || null, own: Boolean(sideBot), polling: sideBot ? sideBot.polling() : h.polling ?? null } });
    }
    // Посетитель ждёт ответ владельца: сообщения владельца после индекса after
    const poll = url.pathname.match(/^\/api\/chat\/([\w-]{8,40})$/);
    if (poll && req.method === 'GET') {
      if (!pollLimit(ip)) throw new HttpError(429, 'slow_down');
      return send(res, 200, dialogs.forVisitor(poll[1], url.searchParams.get('after')));
    }
    if (url.pathname === '/api/event' && req.method === 'POST') {
      if (!sameOrigin(req)) throw new HttpError(403, 'origin');
      if (!eventLimit(ip)) return send(res, 200, { ok: true });
      const body = await readJson(req, 2048);
      dialogs.recordEvent(body.kind, body.vid);
      if (body.kind === 'visit' && body.src && typeof body.src === 'object') marketing.recordVisit(body.vid, body.src);
      return send(res, 200, { ok: true });
    }
    if (!['/api/chat', '/api/lead', '/api/style'].includes(url.pathname)) throw new HttpError(404, 'not_found');
    if (req.method !== 'POST') throw new HttpError(405, 'method');
    if (!sameOrigin(req)) throw new HttpError(403, 'origin');

    if (url.pathname === '/api/chat') {
      if (!chatLimit(ip)) throw new HttpError(429, 'slow_down', 'Слишком часто. Подождите минуту');
      const body = await readJson(req);
      const out = await consultant.reply({
        chatId: typeof body.chatId === 'string' ? body.chatId.slice(0, 40) : null,
        text: body.text, ip, page: body.page, utm: body.utm, context: body.context, style: typeof body.style === 'string' ? body.style : null,
        lang: body.lang === 'en' ? 'en' : 'ru', vid: body.vid
      });
      return send(res, 200, out);
    }
    if (url.pathname === '/api/style') {
      if (!chatLimit(ip)) throw new HttpError(429, 'slow_down', 'Слишком часто. Подождите минуту');
      const body = await readJson(req, 1024);
      return send(res, 200, consultant.setStyle(String(body.chatId || '').slice(0, 40), String(body.style || '')));
    }

    if (url.pathname === '/api/lead') {
      const body = await readJson(req);
      // Ловушки для ботов: скрытое поле и слишком быстрая отправка
      if (body.website || (Number(body.elapsed) > 0 && Number(body.elapsed) < 2000)) return send(res, 200, { ok: true });
      // заблокированный охранником браузер или адрес: делаем вид, что приняли
      if (guard.blockOf({ vid: guard.cleanVid(body.vid), ip })) return send(res, 200, { ok: true });
      if (!leadLimit(ip)) throw new HttpError(429, 'slow_down', 'Слишком много заявок. Попробуйте позже');
      const keys = (Array.isArray(body.processes) ? body.processes : []).filter((k) => PROCESSES[k]);
      const lang = body.lang === 'en' ? 'en' : 'ru';
      const problem = checkOrder(body, lang);
      if (problem) throw new HttpError(400, 'bad_lead', problem);
      try {
        const id = await leads.create({
          name: body.name, via: body.via, contact: body.contact, comment: body.comment, size: body.size,
          processes: keys.map((k) => PROCESSES[k].ru), quote: keys.length ? quote(keys) : null,
          chatId: typeof body.chatId === 'string' ? body.chatId.slice(0, 40) : null,
          source: 'form', vid: guard.cleanVid(body.vid)
        });
        return send(res, 200, { ok: true, leadId: id });
      } catch (err) {
        throw new HttpError(400, 'bad_lead', 'Укажите имя и контакт');
      }
    }
    throw new HttpError(404, 'not_found');
  }

  // ---------- портал ----------
  async function portalApi(req, res, url) {
    const ip = clientIp(req);
    const p = url.pathname.slice('/api/portal'.length);
    if (req.method === 'POST' && !sameOrigin(req)) throw new HttpError(403, 'origin');

    if (p === '/login/code' && req.method === 'POST') {
      if (!codeLimit(ip)) throw new HttpError(429, 'slow_down', 'Слишком часто. Подождите');
      await auth.requestCode();
      return send(res, 200, { ok: true });
    }
    if (p === '/login' && req.method === 'POST') {
      if (!loginLimit(ip)) throw new HttpError(429, 'slow_down', 'Слишком много попыток. Подождите');
      const body = await readJson(req, 1024);
      const { token, maxAge } = auth.verify(body.code);
      return send(res, 200, { ok: true }, { 'set-cookie': cookie(SESSION_COOKIE, token, { maxAge, secure: cfg.secureCookies }) });
    }
    if (p === '/logout' && req.method === 'POST') {
      auth.logout(cookies(req)[SESSION_COOKIE]);
      return send(res, 200, { ok: true }, { 'set-cookie': cookie(SESSION_COOKIE, '', { maxAge: 0, secure: cfg.secureCookies }) });
    }
    if ((p === '/setup/status' || p === '/setup/save') && req.method === 'POST') {
      if (!setupLimit(ip)) throw new HttpError(429, 'slow_down', 'Слишком много попыток. Подождите 10 минут');
      const body = await readJson(req, 4096);
      if (p === '/setup/status') return send(res, 200, setup.status(req, body.code));
      return send(res, 200, await setup.save(req, body));
    }
    if (p === '/status' && req.method === 'GET') {
      // Без входа: чтобы экран входа мог сказать, привязан ли бот
      return send(res, 200, { botEnabled: bot.enabled, botLinked: bot.linked(), authed: auth.check(cookies(req)[SESSION_COOKIE]) });
    }

    if (!auth.check(cookies(req)[SESSION_COOKIE])) throw new HttpError(401, 'login', 'Нужно войти');

    if (p === '/me' && req.method === 'GET') {
      return send(res, 200, {
        owner: getSetting(db, 'owner_name') || 'Владелец',
        botLinked: bot.linked(), ai: consultant.enabled(), model: botcfg.model(), modelName: MODELS[botcfg.model()]?.name,
        models: Object.fromEntries(Object.entries(MODELS).map(([k, v]) => [k, v.name])),
        statuses: STATUSES, lostReasons: LOST_REASONS, processes: PROCESSES,
        pstages: production.stages, payKinds: production.payKinds, spendCategories: finance.categories, channels: marketing.channels
      });
    }
    if (p === '/leads' && req.method === 'GET') return send(res, 200, { leads: leads.all() });

    let m = p.match(/^\/leads\/(\d+)$/);
    if (m && req.method === 'GET') {
      const lead = leads.one(Number(m[1]));
      if (!lead) throw new HttpError(404, 'not_found');
      lead.project_id = production.idByLead(lead.id);
      return send(res, 200, { lead });
    }
    m = p.match(/^\/leads\/(\d+)\/(status|notes)$/);
    if (m && req.method === 'POST') {
      const body = await readJson(req);
      try {
        if (m[2] === 'status' && !leads.setStatus(Number(m[1]), body.status, body.reason)) throw new HttpError(404, 'not_found');
        if (m[2] === 'notes') leads.addNote(Number(m[1]), body.text);
      } catch (err) {
        if (err instanceof HttpError) throw err;
        throw new HttpError(400, 'bad_request', err.message);
      }
      // договор подписан — заявка становится проектом в «Производстве»
      if (m[2] === 'status' && body.status === 'contract') production.ensureFromLead(Number(m[1]));
      const lead = leads.one(Number(m[1]));
      lead.project_id = production.idByLead(lead.id);
      return send(res, 200, { lead });
    }

    if (p === '/dialogs' && req.method === 'GET') {
      return send(res, 200, dialogs.list({ days: url.searchParams.get('days') }));
    }
    m = p.match(/^\/dialogs\/([\w-]{8,40})\/guard$/);
    if (m && req.method === 'POST') {
      const body = await readJson(req, 1024);
      if (body.action === 'trust') guard.trust(m[1]);
      else if (body.action === 'block') guard.block(m[1], body.days);
      else throw new HttpError(400, 'bad_action');
      return send(res, 200, { dialog: dialogs.one(m[1]) });
    }
    m = p.match(/^\/dialogs\/([\w-]{8,40})(?:\/(say|release))?$/);
    if (m && req.method === 'GET' && !m[2]) {
      const d = dialogs.one(m[1]);
      if (!d) throw new HttpError(404, 'not_found');
      return send(res, 200, { dialog: d });
    }
    if (m && req.method === 'POST' && m[2] === 'say') {
      const body = await readJson(req);
      return send(res, 200, { dialog: dialogs.ownerSay(m[1], body.text) });
    }
    if (m && req.method === 'POST' && m[2] === 'release') {
      return send(res, 200, { dialog: dialogs.release(m[1]) });
    }

    // ---------- ИИ: модель и расход ----------
    if (p === '/ai' && req.method === 'GET') {
      return send(res, 200, { model: botcfg.model(), models: MODELS, usage: usage.summary(), ai: consultant.enabled() });
    }
    if (p === '/ai/model' && req.method === 'POST') {
      const body = await readJson(req, 1024);
      try { botcfg.setModel(body.model); } catch (err) { throw new HttpError(400, 'bad_model', err.message); }
      return send(res, 200, { model: botcfg.model() });
    }
    if (p === '/server' && req.method === 'GET') return send(res, 200, metrics.snapshot());
    if (p === '/server/limit' && req.method === 'POST') {
      const body = await readJson(req, 1024);
      try { metrics.setLimit(body.gb); } catch (err) { throw new HttpError(400, 'bad_limit', err.message); }
      return send(res, 200, metrics.snapshot());
    }
    // ---------- прайс ----------
    const pricesView = () => ({ prices: botcfg.prices(), currencies: Object.keys(CURRENCIES), fx: botcfg.fx(), client: clientCurrency() });
    if (p === '/prices' && req.method === 'GET') return send(res, 200, pricesView());
    if (p === '/prices' && req.method === 'POST') {
      const body = await readJson(req, 32_000);
      try { botcfg.setPrices(body); } catch (err) { throw new HttpError(400, 'bad_prices', err.message); }
      return send(res, 200, pricesView());
    }
    // ---------- настройка ботов ----------
    const botView = () => ({ knowledge: botcfg.knowledge(), history: botcfg.history().map((h, i) => ({ i, at: h.at, changed: h.changed })),
      system: botcfg.system(), styles: STYLES, model: botcfg.model(), modelName: MODELS[botcfg.model()]?.name, showPrices: PRICING.show, guard: guard.view() });
    if (p === '/bot' && req.method === 'GET') return send(res, 200, botView());
    if (p === '/bot/guard' && req.method === 'POST') {
      guard.setSettings(await readJson(req, 4096));
      return send(res, 200, botView());
    }
    if (p === '/bot/unblock' && req.method === 'POST') {
      const body = await readJson(req, 1024);
      guard.unblock(String(body.chat || '').slice(0, 40));
      return send(res, 200, botView());
    }
    if (p === '/bot/knowledge' && req.method === 'POST') {
      const body = await readJson(req, 64_000);
      try { botcfg.setKnowledge(body.sections || {}); } catch (err) { throw new HttpError(400, 'bad_request', err.message); }
      return send(res, 200, botView());
    }
    if ((p === '/bot/rollback' || p === '/bot/reset') && req.method === 'POST') {
      const body = await readJson(req, 1024);
      try { if (p === '/bot/rollback') botcfg.rollback(body.i); else botcfg.resetSection(body.id); } catch (err) { throw new HttpError(400, 'bad_request', err.message); }
      return send(res, 200, botView());
    }

    /* ---------- маркетинг ---------- */
    if (p === '/marketing' && req.method === 'GET') return send(res, 200, marketing.report({ days: url.searchParams.get('days') }));
    if (p === '/marketing/links' && req.method === 'POST') {
      const body = await readJson(req, 2048);
      marketing.addLink(body);
      return send(res, 200, marketing.report({ days: body.days }));
    }
    m = p.match(/^\/marketing\/links\/(\d+)\/archive$/);
    if (m && req.method === 'POST') {
      const body = await readJson(req, 512);
      if (!marketing.archiveLink(Number(m[1]))) throw new HttpError(404, 'not_found');
      return send(res, 200, marketing.report({ days: body.days }));
    }

    /* ---------- производство ---------- */
    if (p === '/projects' && req.method === 'GET') return send(res, 200, { projects: production.list() });
    m = p.match(/^\/projects\/(\d+)(?:\/(stage|notes|process|payments))?$/);
    if (m) {
      const id = Number(m[1]);
      if (req.method === 'GET' && !m[2]) {
        const project = production.one(id);
        if (!project) throw new HttpError(404, 'not_found');
        return send(res, 200, { project });
      }
      if (req.method === 'POST') {
        const body = await readJson(req, 4096);
        if (!m[2]) production.update(id, body);
        else if (m[2] === 'stage') production.setStage(id, body.stage, body.reason);
        else if (m[2] === 'notes') production.addNote(id, body.text);
        else if (m[2] === 'process') production.processes(id, body);
        else production.addPayment(id, body);
        return send(res, 200, { project: production.one(id) });
      }
    }

    /* ---------- финансы: месяц, разовые расходы, оплаты ---------- */
    const financeView = (month) => {
      const fm = finance.month(month);
      return { ...fm, marketing: marketing.report({ month: fm.month }), expenses: expenses.list(), monthly: expenses.monthlyTotals(),
        projects: production.list().filter((x) => x.stage !== 'stopped').map((x) => ({ id: x.id, name: x.name, currency: x.currency })) };
    };
    if (p === '/finance' && req.method === 'GET') return send(res, 200, financeView(url.searchParams.get('month')));
    if (p === '/finance/spend' && req.method === 'POST') {
      const body = await readJson(req, 2048);
      finance.addSpend(body);
      return send(res, 200, financeView(body.month));
    }
    if (p === '/finance/payments' && req.method === 'POST') {
      const body = await readJson(req, 2048);
      production.addPayment(body.project_id ? Number(body.project_id) : null, body);
      return send(res, 200, financeView(body.month));
    }
    m = p.match(/^\/finance\/(spend|payments)\/(\d+)\/delete$/);
    if (m && req.method === 'POST') {
      const body = await readJson(req, 512);
      const ok = m[1] === 'spend' ? finance.deleteSpend(Number(m[2])) : finance.deletePayment(Number(m[2]));
      if (!ok) throw new HttpError(404, 'not_found');
      return send(res, 200, financeView(body.month));
    }

    if (p === '/expenses' && req.method === 'GET') {
      return send(res, 200, { expenses: expenses.list(), monthly: expenses.monthlyTotals(), timeZone: cfg.timeZone });
    }
    if (p === '/expenses' && req.method === 'POST') {
      const body = await readJson(req);
      try { expenses.create(body); } catch (err) { throw new HttpError(400, 'bad_request', err.message); }
      return send(res, 200, { expenses: expenses.list(), monthly: expenses.monthlyTotals() });
    }
    m = p.match(/^\/expenses\/(\d+)(?:\/(paid|archive))?$/);
    if (m && req.method === 'POST') {
      const id = Number(m[1]);
      let ok;
      try {
        if (m[2] === 'paid') ok = expenses.markPaid(id);
        else if (m[2] === 'archive') ok = expenses.archive(id);
        else ok = expenses.update(id, await readJson(req));
      } catch (err) { throw new HttpError(400, 'bad_request', err.message); }
      if (!ok) throw new HttpError(404, 'not_found');
      return send(res, 200, { expenses: expenses.list(), monthly: expenses.monthlyTotals() });
    }
    throw new HttpError(404, 'not_found');
  }

  async function handle(req, res) {
    for (const [k, v] of Object.entries(SECURITY_HEADERS)) res.setHeader(k, v);
    const url = new URL(req.url, 'http://x');
    const staff = isStaffHost(req);
    const t0 = Date.now();
    const sock = req.socket, w0 = sock.bytesWritten;
    res.on('finish', () => metrics.request({
      ms: Date.now() - t0, status: res.statusCode, path: url.pathname, host: req.headers.host, ua: req.headers['user-agent'],
      out: sock.bytesWritten - w0,
      inb: (Number(req.headers['content-length']) || 0) + req.rawHeaders.reduce((n, h) => n + h.length + 2, 0) + req.url.length + 16
    }));
    try {
      if (staff && url.pathname.startsWith('/api/portal/')) return await portalApi(req, res, url);
      if (!staff && url.pathname.startsWith('/api/vykup/')) return await vykupApi(req, res, url);
      if (!staff && url.pathname.startsWith('/api/')) return await siteApi(req, res, url);
      if (url.pathname.startsWith('/api/')) throw new HttpError(404, 'not_found');
      if (req.method !== 'GET' && req.method !== 'HEAD') throw new HttpError(405, 'method');
      if (staff) res.setHeader('x-robots-tag', 'noindex, nofollow');
      const dir = staff ? PORTAL_DIR : SITE_DIR;
      if (staff && url.pathname === '/setup' && serveStatic(req, res, dir, '/setup.html')) return;
      if (serveStatic(req, res, dir, url.pathname)) return;
      // Портал — одна страница; на сайте неизвестный адрес ведёт на главную
      if (staff || !path.extname(url.pathname)) {
        if (serveStatic(req, res, dir, '/index.html')) return;
      }
      throw new HttpError(404, 'not_found');
    } catch (err) {
      const status = err instanceof HttpError ? err.status : 500;
      if (status >= 500 && !(err instanceof HttpError)) log.error('[http]', req.method, url.pathname, err);
      if (res.headersSent) { res.end(); return; }
      send(res, status, { error: err.code || 'error', message: err instanceof HttpError ? err.message : 'Ошибка сервера' });
    }
  }

  return { handle, auth, leads, expenses, consultant, dialogs, botcfg, usage, metrics, guard, marketing, production, finance, vykup };
}

async function main() {
  loadEnv();
  const cfg = config();
  const log = {
    info: (...a) => console.log(...a),
    warn: (...a) => console.warn(...a),
    error: (...a) => console.error(...a)
  };
  if (!cfg.sessionSecret) {
    cfg.sessionSecret = crypto.randomBytes(32).toString('hex');
    log.warn('[app] SESSION_SECRET не задан — входы в портал сбросятся при перезапуске');
  }
  const db = openDb(cfg.dataDir);
  const bot = createBot({ token: cfg.botToken, ownerCode: cfg.ownerCode, db, log, timeZone: cfg.timeZone, staffUrl: cfg.staffUrl });
  const sideBot = cfg.vykupToken && cfg.vykupToken !== cfg.botToken ? createSideBot({ token: cfg.vykupToken, log }) : null;
  cfg.envFile = ENV_FILE;
  // После сохранения ключей на /setup процесс выходит, systemd запускает его снова с новым .env
  const app = createApp({ cfg, db, bot, sideBot, log, onSetupSaved: () => setTimeout(() => process.exit(0), 700) });
  app.expenses.seed(path.join(ROOT, 'content', 'expenses.seed.json'));
  app.vykup.seed(JSON.parse(fs.readFileSync(path.join(ROOT, 'content', 'vykup.orders.json'), 'utf8')));

  const server = http.createServer((req, res) => { app.handle(req, res); });
  server.headersTimeout = 20_000;
  server.requestTimeout = 120_000;
  server.listen(cfg.port, '127.0.0.1', () => {
    log.info(`[app] Market Game слушает 127.0.0.1:${cfg.port} · ИИ: ${app.consultant.enabled() ? 'есть ключ' : 'нет ключа'} · бот: ${bot.enabled ? (bot.linked() ? 'привязан' : 'ждёт /start') : 'нет токена'}`);
  });
  bot.start();
  sideBot?.start();
  app.expenses.start();
  app.dialogs.start();
  app.metrics.start();
  // охранник: сводка по придержанным сообщениям раз в 10 минут
  const guardTimer = setInterval(() => app.guard.tick().catch((err) => log.warn('[guard] сводка:', err.message)), 10 * 60 * 1000);
  guardTimer.unref();
  // Курс ЦБ для цен в рублях: при запуске и каждые 6 часов (ЦБ обновляет его раз в день)
  const fetchJson = async (u) => { const r = await fetch(u, { signal: AbortSignal.timeout(10_000) }); if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); };
  const rates = () => app.botcfg.refreshRates(fetchJson).catch((err) => log.warn('[fx] курс ЦБ не получен:', err.message));
  rates();
  const fxTimer = setInterval(rates, 6 * 3600 * 1000);
  fxTimer.unref();

  const stop = () => {
    log.info('[app] остановка');
    bot.stop();
    sideBot?.stop();
    app.expenses.stop();
    app.dialogs.stop();
    app.metrics.stop();
    server.close(() => { db.close(); process.exit(0); });
    setTimeout(() => process.exit(0), 5000).unref();
  };
  process.on('SIGTERM', stop);
  process.on('SIGINT', stop);
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) main();
