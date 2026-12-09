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
  // Для проверки состояния: когда опрос последний раз прошёл и чем кончилась ошибка
  let lastOk = 0;
  let lastError = null;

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

  // Кнопки под сообщениями владельцу: нажатие отдаём этому обработчику, он возвращает текст ответа
  let onCallback = null;

  /** Сообщение владельцу; buttons — ряды кнопок [{ text, data }]. Возвращает true, если ушло. Никогда не бросает. */
  async function notify(html, { buttons } = {}) {
    const chat = ownerChat();
    if (!enabled || !chat) return false;
    try {
      const markup = buttons?.length ? { reply_markup: { inline_keyboard: buttons.map((r) => r.map((b) => ({ text: b.text, callback_data: b.data }))) } } : {};
      await api('sendMessage', { chat_id: chat, text: html, parse_mode: 'HTML', disable_web_page_preview: true, ...markup });
      return true;
    } catch (err) {
      log.error('[bot] не отправлено:', err.message);
      return false;
    }
  }

  /** Нажатие кнопки: принимаем только от владельца, кнопки убираем, ответ пишем под сообщением. */
  async function handleCallback(cq) {
    const chatId = cq.message?.chat?.id;
    const own = chatId != null && String(chatId) === String(ownerChat());
    const text = own && onCallback ? await onCallback(cq.data) : null;
    await api('answerCallbackQuery', { callback_query_id: cq.id, text: text ? 'Готово' : 'Недоступно' }).catch(() => {});
    if (!text) return;
    await api('editMessageReplyMarkup', { chat_id: chatId, message_id: cq.message.message_id, reply_markup: { inline_keyboard: [] } }).catch(() => {});
    await api('sendMessage', { chat_id: chatId, text, reply_to_message_id: cq.message.message_id }).catch((err) => log.error('[bot] ответ на кнопку не ушёл:', err.message));
  }

  async function handle(update) {
    if (update.callback_query) return handleCallback(update.callback_query);
    const msg = update.message;
    if (!msg || !msg.text || !msg.chat) return;
    const [cmd, arg] = msg.text.trim().split(/\s+/, 2);
    const reply = (text) => api('sendMessage', { chat_id: msg.chat.id, text, parse_mode: 'HTML' })
      .catch((err) => { lastError = err.message; log.error('[bot] ответ не ушёл:', err.message); });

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

  // Если у бота остался вебхук (бота раньше подключали к другому сервису),
  // Telegram не отдаёт сообщения через getUpdates. Снимаем его.
  async function dropWebhook() {
    try { await api('deleteWebhook', { drop_pending_updates: false }); } catch (err) { log.warn('[bot] deleteWebhook:', err.message); }
  }

  async function loop() {
    let pause = 1000;
    await dropWebhook();
    while (!stopped) {
      try {
        const updates = await api('getUpdates', { offset, timeout: 25, allowed_updates: ['message', 'callback_query'] });
        lastOk = Date.now();
        lastError = null;
        for (const u of updates) {
          offset = u.update_id + 1;
          const t = u.message?.text || '';
          if (u.callback_query) log.info('[bot] кнопка из чата', u.callback_query.message?.chat?.id);
          else log.info('[bot] сообщение из чата', u.message?.chat?.id, t.split(/\s+/)[0] || '(не текст)');
          await handle(u).catch((err) => log.error('[bot] ошибка ответа:', err.message));
        }
        pause = 1000;
      } catch (err) {
        if (stopped) break;
        lastError = err.message;
        log.error('[bot] ошибка опроса:', err.message);
        if (/webhook/i.test(err.message)) await dropWebhook();
        await new Promise((r) => setTimeout(r, pause));
        pause = Math.min(pause * 2, 60_000);
      }
    }
  }

  return {
    enabled,
    linked: () => Boolean(ownerChat()),
    health: () => ({ polling: Boolean(lastOk) && Date.now() - lastOk < 90_000, error: lastError }),
    notify,
    setCallback(fn) { onCallback = fn; },
    start() {
      if (!enabled) { log.warn('[bot] TELEGRAM_BOT_TOKEN не задан — бот выключен'); return; }
      loop();
    },
    stop() { stopped = true; },
    _handle: handle
  };
}
