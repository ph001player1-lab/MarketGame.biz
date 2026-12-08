// Вход в портал по одноразовому коду из Telegram.
// Код: 6 цифр, живёт 10 минут, не больше 5 попыток. Сессия — 30 дней,
// в куке хранится случайный токен, в базе — только его хеш.

import crypto from 'node:crypto';
import { HttpError } from './http.js';

const CODE_TTL = 10 * 60 * 1000;
const SESSION_TTL = 30 * 24 * 3600 * 1000;
export const SESSION_COOKIE = 'mg_s';

const hash = (secret, value) => crypto.createHmac('sha256', secret).update(String(value)).digest('hex');

export function createAuth({ db, bot, secret }) {
  if (!secret) throw new Error('SESSION_SECRET не задан');

  async function requestCode() {
    if (!bot.linked()) throw new HttpError(409, 'bot_not_linked', 'Telegram-бот ещё не привязан к владельцу');
    const t = Date.now();
    const recent = db.prepare('select count(*) as n from login_codes where created_at > ?').get(t - 3600_000).n;
    const last = db.prepare('select max(created_at) as t from login_codes').get().t || 0;
    if (t - last < 30_000) throw new HttpError(429, 'too_soon', 'Новый код можно запросить через 30 секунд');
    if (recent >= 6) throw new HttpError(429, 'too_many', 'Слишком много кодов за час');
    const code = String(crypto.randomInt(0, 1_000_000)).padStart(6, '0');
    db.prepare('update login_codes set used = 1 where used = 0').run();
    db.prepare('insert into login_codes (code_hash, created_at, expires_at) values (?, ?, ?)')
      .run(hash(secret, code), t, t + CODE_TTL);
    const sent = await bot.notify(`Код входа в портал: <b>${code}</b>\nДействует 10 минут. Никому его не сообщайте.`);
    if (!sent) throw new HttpError(502, 'not_sent', 'Telegram не принял сообщение');
    return true;
  }

  function verify(code) {
    const t = Date.now();
    const row = db.prepare('select * from login_codes where used = 0 and expires_at > ? order by id desc limit 1').get(t);
    if (!row) throw new HttpError(401, 'no_code', 'Код устарел. Запросите новый');
    if (row.attempts >= 5) {
      db.prepare('update login_codes set used = 1 where id = ?').run(row.id);
      throw new HttpError(429, 'too_many_attempts', 'Слишком много попыток. Запросите новый код');
    }
    const ok = crypto.timingSafeEqual(Buffer.from(row.code_hash), Buffer.from(hash(secret, String(code).trim())));
    if (!ok) {
      db.prepare('update login_codes set attempts = attempts + 1 where id = ?').run(row.id);
      throw new HttpError(401, 'bad_code', 'Неверный код');
    }
    db.prepare('update login_codes set used = 1 where id = ?').run(row.id);
    const token = crypto.randomBytes(32).toString('base64url');
    db.prepare('insert into sessions (token_hash, created_at, expires_at) values (?, ?, ?)')
      .run(hash(secret, token), t, t + SESSION_TTL);
    db.prepare('delete from sessions where expires_at < ?').run(t);
    return { token, maxAge: SESSION_TTL / 1000 };
  }

  function check(token) {
    if (!token) return false;
    const row = db.prepare('select expires_at from sessions where token_hash = ?').get(hash(secret, token));
    return Boolean(row && row.expires_at > Date.now());
  }

  function logout(token) {
    if (token) db.prepare('delete from sessions where token_hash = ?').run(hash(secret, token));
  }

  return { requestCode, verify, check, logout };
}
