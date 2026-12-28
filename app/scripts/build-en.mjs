// Английская страница сайта: site/en/index.html собирается из русской
// site/index.html заменой текстов по таблице ниже. Ролик (city.js) и
// консультант (site.js) общие — язык они берут из <html lang>.
//
//   node scripts/build-en.mjs
//
// Запускать после каждой правки site/index.html. Если русского текста из
// таблицы на странице нет (его поменяли), скрипт останавливается с ошибкой:
// значит, нужно обновить и перевод.

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const SITE = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'site');

const PAIRS = [
  ['<html lang="ru">', '<html lang="en">'],
  ['Market Game — ИИ автоматизация для бизнеса', 'Market Game — AI automation for business'],
  ['ИИ автоматизация для бизнеса: маркетинг, продажи, финансы, персонал, производство и логистика. Поговорите с ИИ‑консультантом или закажите консультацию по проекту.',
    'AI automation for business: marketing, sales, finance, HR, production and logistics. Talk to the AI consultant or book a project consultation.'],
  ['Сейчас ИИ внедряют все. Почему? Это влияет на прибыль. Поговорите с ИИ‑консультантом Market Game.',
    'Everyone is adopting AI now. Why? It drives profit. Talk to the Market Game AI consultant.'],
  // ролик
  ['Сейчас ИИ внедряют все. Почему? <span>Это влияет на прибыль.</span>', 'Everyone is adopting AI now. Why? <span>It drives profit.</span>'],
  ['Прибыль в месяц · пример', 'Monthly profit · example'],
  ['>5,0 млн ₽<', '>$60K<'],
  ['>до автоматизации<', '>before automation<'],
  ['Изометрический город: инженер с андроидами по очереди прокачивает шесть процессов бизнеса', 'Isometric city: an engineer with androids upgrades six business processes one by one'],
  ['Загружаю город…', 'Loading the city…'],
  ['<span class="c3-f">Поговорить с ИИ‑консультантом</span>', '<span class="c3-f">Talk to the AI consultant</span>'],
  ['<span class="c3-s">Поговорить с ИИ</span>', '<span class="c3-s">Talk to AI</span>'],
  ['aria-label="Смотреть с начала" title="С начала"', 'aria-label="Watch from the start" title="From the start"'],
  ['Нажми, поговорим?', 'Tap me, let’s talk!'],
  ['Вопрос не в том, внедрять ли вам ИИ автоматизацию… <span>А кто в вашей нише сделает это первым?</span>',
    'The question isn’t whether you should adopt AI automation… <span>It’s who in your niche will do it first.</span>'],
  ['<span>Поговорить с ИИ<span class="c3-cx">‑консультантом</span></span>', '<span>Talk to <span class="c3-cx">the </span>AI<span class="c3-cx"> consultant</span></span>'],
  ['↺ Посмотреть ещё раз', '↺ Watch again'],
  ['Повтор ролика через <b id="c3-autoN">20</b> сек', 'Replay in <b id="c3-autoN">20</b> s'],
  ['Пример условного бизнеса: цифры иллюстративные, в реальном проекте считаем по вашим данным.',
    'An example business: the figures are illustrative; in a real project we calculate with your data.'],
  // подвал
  ['<span class="mgfoot__tag">ИИ автоматизация для бизнеса</span>', '<span class="mgfoot__tag">AI automation for business</span>'],
  ['<a href="/vykup/">Заявка на выкуп души</a>: биржа, где заказы выполняет ваш ИИ-двойник',
    '<a href="/vykup/" hreflang="ru">Zayavka na vykup dushi</a>: an exchange where your AI double does the work (in Russian)'],
  ['aria-label="Документы"', 'aria-label="Documents"'],
  ['<a href="/privacy">Политика конфиденциальности</a><a href="/consent">Согласие на обработку данных</a><a href="/en/" hreflang="en" lang="en">English</a>',
    '<a href="/en/privacy">Privacy policy</a><a href="/en/consent">Consent to data processing</a><a href="/" hreflang="ru" lang="ru">Русский</a>'],
  ['© 2026 ООО «ЛЮДУМ КОР»', '© 2026 LYUDUM KOR LLC'],
  // консультант
  ['>Поговорить с консультантом</button>', '>Talk to the consultant</button>'],
  ['<b id="botT">Консультант Market Game</b>', '<b id="botT">Market Game consultant</b>'],
  ['<span>ИИ · отвечает сразу</span>', '<span>AI · replies instantly</span>'],
  ['aria-label="Закрыть"', 'aria-label="Close"'],
  ['<span>Заказать консультацию<span class="bot__order-x"> с менеджером</span></span>', '<span>Book a consultation<span class="bot__order-x"> with a manager</span></span>'],
  ['aria-label="Как отвечать"', 'aria-label="Reply style"'],
  ['aria-label="Схема вашего бизнеса"', 'aria-label="Your business map"'],
  ['id="mapT">Схема вашего бизнеса<', 'id="mapT">Your business map<'],
  ['>Крупнее<', '>Expand<'],
  ['Блоки появятся по ходу разговора.', 'Blocks appear as we talk.'],
  ['placeholder="Напишите сообщение"', 'placeholder="Type a message"'],
  ['aria-label="Сообщение"', 'aria-label="Message"'],
  ['>Отправить</button>', '>Send</button>'],
  ['Продолжая разговор, вы соглашаетесь с <a href="/privacy"', 'By continuing the conversation, you agree to the <a href="/en/privacy"'],
  ['>политикой конфиденциальности</a> и даёте <a href="/consent"', '>privacy policy</a> and give your <a href="/en/consent"'],
  ['>согласие на обработку данных</a>.', '>consent to data processing</a>.']
];

export function buildEn(ru) {
  let out = ru;
  for (const [from, to] of PAIRS) {
    if (!out.includes(from)) throw new Error(`На русской странице нет текста для перевода: ${from.slice(0, 80)}`);
    out = out.split(from).join(to);
  }
  return out;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const ru = fs.readFileSync(path.join(SITE, 'index.html'), 'utf8');
  fs.mkdirSync(path.join(SITE, 'en'), { recursive: true });
  fs.writeFileSync(path.join(SITE, 'en', 'index.html'), buildEn(ru));
  console.log('site/en/index.html собран');
}
