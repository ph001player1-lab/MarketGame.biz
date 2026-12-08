// Настройки консультанта, которые владелец меняет в портале без правки кода:
//   модель Claude (Система), прайс (Прайс), база знаний (Диалоги → Настройка ботов).
// Здесь же стили ответа, которые посетитель выбирает кнопками на сайте.
// Инструкция для модели собирается из content/consultant.md, базы знаний и
// прайса; rev растёт при каждом изменении, и консультант пересобирает её.

import fs from 'node:fs';
import path from 'node:path';
import { getSetting, setSetting, parseJson, now } from './db.js';
import { ROOT } from './env.js';
import { MODELS, DEFAULT_MODEL } from './models.js';
import { DEFAULT_PRICES, OLD_NOTES, KEYS, CURRENCIES, PROCESSES, PRICING, applyPrices, money, clientCurrency, clientPrice } from './catalog.js';

export const STYLES = {
  friendly: { label: 'Дружелюбно', rule: 'Тепло и просто, как живой собеседник: короткие фразы, можно одно уместное эмодзи. 1–4 предложения.' },
  business: { label: 'По-деловому', rule: 'Строго и по делу, на «вы», без эмодзи, шуток и восклицаний. Факты, цифры, следующий шаг. 1–4 предложения.' },
  short: { label: 'Коротко', rule: 'Максимально коротко: 1–2 предложения, только суть и один вопрос. Без вступлений и вежливых оборотов.' },
  detailed: { label: 'Подробно', rule: 'Объясняй подробнее: по шагам и с примером из похожего бизнеса, до 6–8 предложений короткими абзацами. Без длинных списков.' }
};
export const DEFAULT_STYLE = 'friendly';

const EDITABLE = ['about', 'process', 'security', 'faq', 'custom'];
const HISTORY = 20;

function parseKnowledge(text) {
  const out = {};
  const re = /^## (.+?) \{#(\w+)\}\s*$/gm;
  const marks = [...text.matchAll(re)];
  marks.forEach((m, i) => {
    const end = i + 1 < marks.length ? marks[i + 1].index : text.length;
    out[m[2]] = { title: m[1], text: text.slice(m.index + m[0].length, end).trim() };
  });
  return out;
}

export function createBotConfig({ db, defaultModel }) {
  const template = fs.readFileSync(path.join(ROOT, 'content', 'consultant.md'), 'utf8').replace(/<!--[\s\S]*?-->\n*/g, '');
  const defaults = parseKnowledge(fs.readFileSync(path.join(ROOT, 'content', 'knowledge.md'), 'utf8'));
  let rev = 1;

  /* ---------- модель ---------- */
  const fallbackModel = MODELS[defaultModel] ? defaultModel : DEFAULT_MODEL;
  function model() {
    const m = getSetting(db, 'ai_model');
    return MODELS[m] ? m : fallbackModel;
  }
  function setModel(id) {
    if (!MODELS[id]) throw new Error('Неизвестная модель');
    setSetting(db, 'ai_model', id);
    rev += 1;
    return id;
  }

  /* ---------- прайс ---------- */
  function prices() {
    const saved = parseJson(getSetting(db, 'prices'), null) || {};
    const items = {};
    for (const k of KEYS) items[k] = { ...DEFAULT_PRICES.items[k], ...(saved.items?.[k] || {}) };
    return {
      currency: CURRENCIES[saved.currency] ? saved.currency : DEFAULT_PRICES.currency,
      client: CURRENCIES[saved.client] ? saved.client : 'RUB',
      rateUsd: Number(saved.rateUsd) > 0 ? Number(saved.rateUsd) : null,
      rateEur: Number(saved.rateEur) > 0 ? Number(saved.rateEur) : null,
      show: saved.show !== undefined ? saved.show !== false : DEFAULT_PRICES.show,
      note: typeof saved.note === 'string' && !OLD_NOTES.includes(saved.note) ? saved.note : DEFAULT_PRICES.note,
      items
    };
  }
  function setPrices(input = {}) {
    const cur = prices();
    const rate = (v, old, name) => {
      if (v === undefined) return old;
      if (v === null || v === '') return null;
      const n = Number(String(v).replace(',', '.'));
      if (!Number.isFinite(n) || n <= 0 || n > 100_000) throw new Error(`Курс ${name} — число больше нуля, пусто — курс ЦБ`);
      return Math.round(n * 10000) / 10000;
    };
    const next = { currency: CURRENCIES[input.currency] ? input.currency : cur.currency, client: CURRENCIES[input.client] ? input.client : cur.client,
      rateUsd: rate(input.rateUsd, cur.rateUsd, 'доллара'), rateEur: rate(input.rateEur, cur.rateEur, 'евро'),
      show: input.show !== undefined ? Boolean(input.show) : cur.show,
      note: input.note !== undefined ? String(input.note).trim().slice(0, 400) : cur.note, items: {} };
    for (const k of KEYS) {
      const src = input.items?.[k] || {};
      const was = cur.items[k];
      const num = (v, old) => {
        if (v === undefined || v === '') return old;
        const n = Math.round(Number(v));
        if (!Number.isFinite(n) || n < 0 || n > 100_000_000) throw new Error(`Цена «${was.ru}» — целое число не меньше нуля`);
        return n;
      };
      const txt = (v, old, max) => (v === undefined ? old : String(v).trim().slice(0, max) || old);
      next.items[k] = { ru: was.ru, en: was.en, launch: num(src.launch, was.launch), monthly: num(src.monthly, was.monthly),
        does: txt(src.does, was.does, 600), people: txt(src.people, was.people, 200) };
    }
    setSetting(db, 'prices', JSON.stringify(next));
    apply();
    return next;
  }

  /* ---------- курс валют: ЦБ РФ раз в день, или свой ---------- */
  function fxCbr() { return parseJson(getSetting(db, 'fx_cbr'), null); }
  function fx() {
    const p = prices(), cbr = fxCbr() || {};
    const manual = p.rateUsd || p.rateEur;
    return {
      USD: p.rateUsd || cbr.USD || null, EUR: p.rateEur || cbr.EUR || null,
      date: cbr.date || null, source: manual ? 'manual' : cbr.USD ? 'cbr' : null, cbr: cbr.USD ? cbr : null
    };
  }
  function apply() {
    const before = JSON.stringify([PRICING, PROCESSES]);
    applyPrices(prices(), fx());
    if (JSON.stringify([PRICING, PROCESSES]) !== before) rev += 1;
  }
  /** Забрать курс ЦБ (cbr-xml-daily.ru). fetchJson подменяется в тестах. */
  async function refreshRates(fetchJson) {
    const data = await fetchJson('https://www.cbr-xml-daily.ru/daily_json.js');
    const v = (c) => { const x = data?.Valute?.[c]; const n = x && Number(x.Value) / Number(x.Nominal || 1); return n > 0 && n < 100_000 ? Math.round(n * 10000) / 10000 : null; };
    const USD = v('USD'), EUR = v('EUR');
    if (!USD || !EUR) throw new Error('в ответе ЦБ нет курса доллара и евро');
    const date = String(data.Date || '').slice(0, 10) || null;
    setSetting(db, 'fx_cbr', JSON.stringify({ USD, EUR, date, at: now() }));
    apply();
    return { USD, EUR, date };
  }

  /* ---------- база знаний ---------- */
  function knowledge() {
    const saved = parseJson(getSetting(db, 'knowledge'), null) || {};
    return EDITABLE.map((id) => ({ id, title: defaults[id]?.title || id, text: typeof saved[id] === 'string' ? saved[id] : (defaults[id]?.text || ''),
      changed: typeof saved[id] === 'string' && saved[id] !== (defaults[id]?.text || '') }));
  }
  function history() { return parseJson(getSetting(db, 'knowledge_history'), null) || []; }
  function setKnowledge(input = {}) {
    const before = Object.fromEntries(knowledge().map((s) => [s.id, s.text]));
    const after = { ...before };
    for (const id of EDITABLE) if (typeof input[id] === 'string') after[id] = input[id].replace(/\r/g, '').trim().slice(0, 8000);
    const changed = EDITABLE.filter((id) => after[id] !== before[id]);
    if (!changed.length) return knowledge();
    const list = history();
    list.unshift({ at: now(), changed: changed.map((id) => defaults[id]?.title || id), before });
    setSetting(db, 'knowledge_history', JSON.stringify(list.slice(0, HISTORY)));
    setSetting(db, 'knowledge', JSON.stringify(after));
    rev += 1;
    return knowledge();
  }
  /** Вернуть базу знаний к версии до изменения номер i (0 — последнее). */
  function rollback(i) {
    const entry = history()[Number(i)];
    if (!entry) throw new Error('Такой версии нет');
    return setKnowledge(entry.before);
  }
  function resetSection(id) {
    if (!EDITABLE.includes(id)) throw new Error('Неизвестный раздел');
    return setKnowledge({ [id]: defaults[id]?.text || '' });
  }

  /* ---------- инструкция целиком ---------- */
  function servicesBlock() {
    const rows = KEYS.map((k) => `| ${PROCESSES[k].ru} | ${k} | ${PROCESSES[k].does} | ${PROCESSES[k].people} |`);
    return ['## Услуги', '', 'Шесть процессов, каждый можно взять отдельно:', '',
      '| Процесс | Ключ | Что делает ИИ | Кто нужен из людей |', '|---|---|---|---|', ...rows].join('\n');
  }
  function pricesBlock() {
    const cur = clientCurrency();
    if (!PRICING.show) {
      return ['## Цены', '', 'Цены клиенту не называй, даже примерно и «от». Если спрашивают о стоимости — скажи, что её считает менеджер на консультации после разговора о бизнесе, и предложи заказать консультацию. Сумму из quote тоже не называй.'].join('\n');
    }
    const conv = cur !== PRICING.currency;
    const cell = (k, f) => `${money(clientPrice(k, f), cur)}${conv ? ` (${money(PROCESSES[k][f])})` : ''}`;
    const rows = KEYS.map((k) => `| ${PROCESSES[k].ru} | ${cell(k, 'launch')} | ${cell(k, 'monthly')} |`);
    const NAMES = { RUB: 'рублях', USD: 'долларах', EUR: 'евро' };
    const D = PRICING.fxDate ? PRICING.fxDate.split('-').reverse().join('.') : '';
    const rateNote = conv ? `Цены в ${NAMES[cur]} переведены из ${NAMES[PRICING.currency]} по курсу ${PRICING.fxSource === 'manual' ? 'Market Game' : `ЦБ РФ${D ? ` на ${D}` : ''}`} и округлены. Называй клиенту цены в ${NAMES[cur]}; в скобках — цена в ${NAMES[PRICING.currency]}, её называй, только если клиент сам попросит или пишет не по-русски (английская версия сайта): тогда называй цены в ${NAMES[PRICING.currency]} из скобок.` : '';
    return ['## Цены', '', `Платят за каждый процесс: запуск разово и подписка в месяц. ${PRICING.note}`.trim(), '',
      '| Процесс | Запуск | Подписка в месяц |', '|---|---|---|', ...rows, '', ...(rateNote ? [rateNote, ''] : []),
      'Итоговую сумму набора считает сервер: её возвращает инструмент update_business_map в поле quote. Сам суммы не складывай и скидок не обещай. Цены выше — базовые, точная цена — после аудита. Начать можно с одного процесса, чаще всего начинают с продаж.'].join('\n');
  }
  function stylesBlock() {
    return ['## Стиль разговора', '',
      'Стиль выбирает собеседник кнопками на сайте. Когда он его выбирает или меняет, в начале его сообщения приходит пометка в квадратных скобках «[Стиль ответа: …]». Следуй последней пометке до следующей. Пока пометки не было — «Дружелюбно». Пометку не обсуждай и не цитируй, просто отвечай в этом стиле.', '',
      ...Object.values(STYLES).map((s) => `- ${s.label}: ${s.rule}`)].join('\n');
  }
  function system() {
    const kb = Object.fromEntries(knowledge().map((s) => [s.id, s]));
    const section = (id) => (kb[id] && kb[id].text.trim() ? `## ${kb[id].title}\n\n${kb[id].text.trim()}` : '');
    const parts = { services: servicesBlock(), prices: pricesBlock(), styles: stylesBlock() };
    for (const id of EDITABLE) parts[id] = section(id);
    return template.replace(/\{\{(\w+)\}\}/g, (_, id) => parts[id] ?? '').replace(/\n{3,}/g, '\n\n').trim();
  }

  apply();
  return {
    model, setModel, prices, setPrices, fx, refreshRates, knowledge, setKnowledge, history, rollback, resetSection, system,
    rev: () => rev,
    styleNote: (style) => (STYLES[style] ? `[Стиль ответа: ${STYLES[style].label}]` : '')
  };
}
