// Служебный Telegram-бот: заявки, коды входа в портал, напоминания о
// платежах. Пишет только владельцу.
//
// Как бот узнаёт владельца: в app/.env задан OWNER_LINK_CODE. Владелец
// пишет боту «/start <код>», и бот запоминает его чат. Любой другой, кто
// напишет боту, получит короткий ответ и ничего больше.

import { getSetting, setSetting } from './db.js';

export const escapeHtml = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

export function createBot({ token, ownerCode, db, log = console }) {
  const enabled = Boolean(token);
  let offset = 0;
  let stopped = false;

  async function api(method, body) {
    const res = await fetch(`https://api.telegram.org/bot${token}/${method}`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(body || {}),
      signal: AbortSignal.timeout(40_000)
    });
    const data = await res.json().catch(() => ({}));
    if (!data.ok) throw new Error(`telegram ${method}: ${data.description || res.status}`);
    return data.result;
  }

  const ownerChat = () => getSetting(db, 'owner_chat_id');

  /** Сообщение владельцу. Возвращает true, если ушло. Никогда не бросает. */
  async function notify(html) {
    const chat = ownerChat();
    if (!enabled || !chat) return false;
    try {
      await api('sendMessage', { chat_id: chat, text: html, parse_mode: 'HTML', disable_web_page_preview: true });
      return true;
    } catch (err) {
      log.error('[bot] не отправлено:', err.message);
      return false;
    }
  }

  async function handle(update) {
    const msg = update.message;
    if (!msg || !msg.text || !msg.chat) return;
    const [cmd, arg] = msg.text.trim().split(/\s+/, 2);
    const reply = (text) => api('sendMessage', { chat_id: msg.chat.id, text, parse_mode: 'HTML' }).catch(() => {});

    if (cmd === '/start' && ownerCode && arg === ownerCode) {
      setSetting(db, 'owner_chat_id', msg.chat.id);
      setSetting(db, 'owner_name', [msg.from?.first_name, msg.from?.last_name].filter(Boolean).join(' '));
      log.info('[bot] владелец привязан');
      return reply('Готово. Сюда будут приходить заявки с сайта, коды входа в портал staff.marketgame.biz и напоминания о платежах.');
    }
    if (String(msg.chat.id) === String(ownerChat())) {
      if (cmd === '/start' || cmd === '/help') return reply('Это служебный бот Market Game. Заявки и напоминания приходят сюда сами. Портал: staff.marketgame.biz');
      return;
    }
    return reply('Это служебный бот Market Game. Чтобы поговорить с консультантом, откройте marketgame.biz.');
  }

  async function loop() {
    let pause = 1000;
    while (!stopped) {
      try {
        const updates = await api('getUpdates', { offset, timeout: 25, allowed_updates: ['message'] });
        for (const u of updates) {
          offset = u.update_id + 1;
          await handle(u);
        }
        pause = 1000;
      } catch (err) {
        if (stopped) break;
        log.error('[bot] ошибка опроса:', err.message);
        await new Promise((r) => setTimeout(r, pause));
        pause = Math.min(pause * 2, 60_000);
      }
    }
  }

  return {
    enabled,
    linked: () => Boolean(ownerChat()),
    notify,
    start() {
      if (!enabled) { log.warn('[bot] TELEGRAM_BOT_TOKEN не задан — бот выключен'); return; }
      loop();
    },
    stop() { stopped = true; },
    _handle: handle
  };
}
