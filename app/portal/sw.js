// Служебный скрипт портала. Нужен, чтобы телефон установил портал как
// приложение (без адресной строки браузера). Ничего не кеширует: страницы и
// данные всегда свежие с сервера. Если связи нет, вместо ошибки браузера
// показывает короткое сообщение.
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', (e) => {
  if (e.request.mode !== 'navigate') return;
  e.respondWith(fetch(e.request).catch(() => new Response(
    '<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">' +
    '<title>Market Game</title><body style="margin:0;min-height:100vh;display:grid;place-items:center;background:#F4F2EC;color:#17171B;font:16px/1.5 system-ui,sans-serif;text-align:center;padding:24px">' +
    '<div><b style="font-size:20px">Нет связи с интернетом</b><p>Портал откроется, как только связь появится.</p>' +
    '<button onclick="location.reload()" style="font:inherit;font-weight:700;padding:10px 18px;border-radius:10px;border:0;background:#C23A24;color:#fff">Попробовать снова</button></div>',
    { headers: { 'content-type': 'text/html; charset=utf-8' } }
  )));
});
