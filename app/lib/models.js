// Модели Claude, которые можно выбрать в портале, и их цены за миллион
// токенов (USD) — по ним портал считает расход. Запись в кэш стоит 1,25×
// цены входа (кэш на 5 минут), чтение из кэша — по своей цене.

export const MODELS = {
  'claude-sonnet-5-5': {
    name: 'Claude Sonnet 5.5', short: 'Sonnet 5.5',
    note: 'Быстрый и толковый — хороший выбор для консультанта. Вдвое дешевле Opus.',
    price: { input: 2, output: 10, cacheRead: 0.10, cacheWrite: 2.5 }, fallbacks: true
  },
  'claude-opus-5-5': {
    name: 'Claude Opus 5.5', short: 'Opus 5.5',
    note: 'Самый вдумчивый из трёх, но и самый дорогой.',
    price: { input: 4, output: 20, cacheRead: 0.20, cacheWrite: 5 }, fallbacks: true
  },
  'claude-haiku-5-5': {
    name: 'Claude Haiku 5.5', short: 'Haiku 5.5',
    note: 'Самый дешёвый и быстрый; продающий разговор ведёт проще. Им же пишутся итоги диалогов.',
    // запасной модели на стороне сервера у Haiku нет
    price: { input: 0.10, output: 0.50, cacheRead: 0.01, cacheWrite: 0.125 }, fallbacks: false
  }
};

export const DEFAULT_MODEL = 'claude-sonnet-5-5';

/** Стоимость одного ответа API в долларах по полю usage. */
export function costOf(model, usage = {}) {
  const p = (MODELS[model] || MODELS[DEFAULT_MODEL]).price;
  const n = (v) => Number(v) || 0;
  return (n(usage.input_tokens) * p.input + n(usage.output_tokens) * p.output +
    n(usage.cache_read_input_tokens) * p.cacheRead + n(usage.cache_creation_input_tokens) * p.cacheWrite) / 1e6;
}
