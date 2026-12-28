// Страница первоначальной настройки staff.marketgame.biz/setup.
// Владелец вводит токен Telegram-бота и ключ Claude API в поля на своём же
// сервере — секреты не проходят через чат и не попадают в git.
//
// Доступ: одноразовый код установки (его печатает deploy/setup.sh в консоли
// сервера) или вход в портал. Сервер проверяет токен и ключ, записывает их
// в app/.env и перезапускается, чтобы подхватить.

import crypto from 'node:crypto';
import Anthropic from '@anthropic-ai/sdk';
import { getSetting, setSetting } from './db.js';
import { HttpError } from './http.js';
import { writeEnv } from './env.js';

const TG_TOKEN = /^\d{5,15}:[A-Za-z0-9_-]{30,60}$/;
const CLAUDE_KEY = /^sk-ant-[A-Za-z0-9_-]{20,}$/;

export async function checkTelegram(token) {
  const res = await fetch(`https://api.telegram.org/bot${token}/getMe`, { signal: AbortSignal.timeout(15_000) });
  const data = await res.json().catch(() => ({}));
  if (!data.ok) throw new HttpError(400, 'bad_telegram', 'Telegram не принял токен. Скопируйте его из @BotFather целиком');
  return data.result.username;
}

export async function checkAnthropic(key, model) {
  const client = new Anthropic({ apiKey: key, maxRetries: 1, timeout: 20_000 });
  try {
    await client.models.retrieve(model);
    return { ok: true };
  } catch (err) {
    if (err instanceof Anthropic.AuthenticationError || err instanceof Anthropic.PermissionDeniedError) {
      throw new HttpError(400, 'bad_claude', 'Claude API не принял ключ. Проверьте, что он скопирован целиком и не отозван');
    }
    if (err instanceof Anthropic.NotFoundError) return { ok: true, warning: `Ключ рабочий, но модель ${model} для него недоступна` };
    return { ok: true, warning: 'Не удалось проверить ключ прямо сейчас — сохранили, проверьте консультанта на сайте' };
  }
}

export function createSetup({ cfg, db, auth, sessionToken, envFile, checks = { checkTelegram, checkAnthropic }, onSaved = () => {} }) {
  const codeOk = (code) => {
    if (!cfg.setupCode || !code) return false;
    const a = Buffer.from(String(code).trim().toUpperCase());
    const b = Buffer.from(cfg.setupCode.toUpperCase());
    return a.length === b.length && crypto.timingSafeEqual(a, b);
  };
  const allowed = (req, code) => codeOk(code) || auth.check(sessionToken(req));

  function startLink() {
    const user = getSetting(db, 'bot_username');
    return user && cfg.ownerCode ? `https://t.me/${user}?start=${encodeURIComponent(cfg.ownerCode)}` : null;
  }

  function status(req, code) {
    const ok = allowed(req, code);
    return {
      authorized: ok,
      hasSetupCode: Boolean(cfg.setupCode),
      telegram: Boolean(process.env.TELEGRAM_BOT_TOKEN),
      claude: Boolean(process.env.ANTHROPIC_API_KEY),
      exchange: Boolean(process.env.VYKUP_BOT_TOKEN),
      botLinked: Boolean(getSetting(db, 'owner_chat_id')),
      botUsername: ok ? getSetting(db, 'bot_username') : null,
      startLink: ok ? startLink() : null
    };
  }

  async function save(req, body) {
    if (!allowed(req, body.code)) throw new HttpError(403, 'bad_setup_code', 'Неверный код установки');
    const tg = String(body.telegramToken || '').trim();
    const key = String(body.anthropicKey || '').trim();
    const ex = String(body.vykupToken || '').trim();
    if (!tg && !key && !ex) throw new HttpError(400, 'empty', 'Заполните хотя бы одно поле');
    if (tg && !TG_TOKEN.test(tg)) throw new HttpError(400, 'bad_telegram', 'Не похоже на токен бота. Он выглядит так: 1234567890:AA…');
    if (ex && !TG_TOKEN.test(ex)) throw new HttpError(400, 'bad_telegram', 'Не похоже на токен бота биржи. Он выглядит так: 1234567890:AA…');
    if (ex && ex === (tg || process.env.TELEGRAM_BOT_TOKEN)) throw new HttpError(400, 'bad_telegram', 'Это токен служебного бота. Для биржи создайте отдельного в @BotFather');
    if (key && !CLAUDE_KEY.test(key)) throw new HttpError(400, 'bad_claude', 'Не похоже на ключ Claude API. Он начинается с sk-ant-');

    const values = {};
    const warnings = [];
    if (tg) {
      const username = await checks.checkTelegram(tg);
      values.TELEGRAM_BOT_TOKEN = tg;
      setSetting(db, 'bot_username', username);
      // Новый бот — значит, привязку владельца надо сделать заново
      if (tg !== process.env.TELEGRAM_BOT_TOKEN) setSetting(db, 'owner_chat_id', null);
    }
    if (ex) { await checks.checkTelegram(ex); values.VYKUP_BOT_TOKEN = ex; }
    if (key) {
      const r = await checks.checkAnthropic(key, cfg.model);
      if (r.warning) warnings.push(r.warning);
      values.ANTHROPIC_API_KEY = key;
    }
    writeEnv(values, envFile);
    onSaved();
    return { ok: true, restarting: true, warnings, botUsername: getSetting(db, 'bot_username'), startLink: startLink() };
  }

  return { status, save };
}
