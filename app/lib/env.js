// Настройки приложения. На сервере они лежат в app/.env (его создаёт
// deploy/setup.sh), в git этот файл не попадает. Переменные окружения
// процесса главнее файла.

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const ROOT = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
// На сервере файл лежит вне папки с кодом: ENV_FILE=/opt/marketgame/.env
export const ENV_FILE = process.env.ENV_FILE || path.join(ROOT, '.env');

export function loadEnv(file = ENV_FILE) {
  if (!fs.existsSync(file)) return;
  for (const raw of fs.readFileSync(file, 'utf8').split('\n')) {
    const line = raw.trim();
    if (!line || line.startsWith('#')) continue;
    const m = line.match(/^([A-Z0-9_]+)\s*=\s*(.*)$/);
    if (!m) continue;
    let value = m[2].trim();
    if (/^(["']).*\1$/.test(value)) value = value.slice(1, -1);
    if (process.env[m[1]] === undefined) process.env[m[1]] = value;
  }
}

/**
 * Записать значения в app/.env, сохранив остальные строки. Файл доступен
 * только владельцу процесса (права 600).
 */
export function writeEnv(values, file = ENV_FILE) {
  const lines = fs.existsSync(file) ? fs.readFileSync(file, 'utf8').split('\n') : [];
  const left = { ...values };
  const out = lines.map((line) => {
    const m = line.match(/^\s*([A-Z0-9_]+)\s*=/);
    if (m && m[1] in left) {
      const v = left[m[1]];
      delete left[m[1]];
      return `${m[1]}=${v}`;
    }
    return line;
  });
  while (out.length && out[out.length - 1] === '') out.pop();
  for (const [k, v] of Object.entries(left)) out.push(`${k}=${v}`);
  const tmp = `${file}.tmp`;
  fs.writeFileSync(tmp, out.join('\n') + '\n', { mode: 0o600 });
  fs.renameSync(tmp, file);
  for (const [k, v] of Object.entries(values)) process.env[k] = v;
}

export function config() {
  const e = process.env;
  return {
    port: Number(e.PORT || 3000),
    dataDir: e.DATA_DIR || path.join(ROOT, 'data'),
    siteUrl: e.SITE_URL || 'https://marketgame.biz',
    staffUrl: e.STAFF_URL || 'https://staff.marketgame.biz',
    timeZone: e.TIME_ZONE || 'Asia/Bangkok',
    botToken: e.TELEGRAM_BOT_TOKEN || '',
    // Отдельный бот биржи /vykup; пока его нет, вход и уведомления идут через служебного бота
    vykupToken: e.VYKUP_BOT_TOKEN || '',
    // Код привязки владельца: владелец пишет боту /start <код>
    ownerCode: e.OWNER_LINK_CODE || '',
    // Одноразовый код страницы /setup: её печатает deploy/setup.sh
    setupCode: e.SETUP_CODE || '',
    sessionSecret: e.SESSION_SECRET || '',
    model: e.CLAUDE_MODEL || 'claude-sonnet-5-5',
    // Сколько новых разговоров с консультантом в сутки — защита бюджета
    dailyChats: Number(e.CONSULTANT_DAILY_CHATS || 300),
    secureCookies: e.SECURE_COOKIES !== '0'
  };
}
