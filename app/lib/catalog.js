// Шесть процессов и прайс. Значения по умолчанию — здесь; владелец меняет
// прайс в портале (вкладка «Прайс»), и botconfig.js подставляет его сюда же:
// по этим цифрам консультант называет цены, а сервер считает сумму набора.

export const DEFAULT_PRICES = {
  currency: 'USD',
  show: true,
  note: 'В подписку входят сервер, бэкапы, обновления и поддержка. Расходы на ИИ (оплата моделей по факту использования) оплачиваются отдельно.',
  items: {
    sales: { ru: 'Продажи', en: 'Sales', launch: 600, monthly: 90,
      does: 'ИИ-менеджер отвечает в WhatsApp, Telegram и на сайте за секунды, днём и ночью; ведёт по скрипту, считает цену, дожимает, передаёт продавцу готовые сделки. Новый скрипт учит за один день',
      people: '1 сильный продавец закрывает горячие сделки' },
    marketing: { ru: 'Маркетинг', en: 'Marketing', launch: 900, monthly: 150,
      does: 'Контент-завод (посты, сценарии роликов, тексты для сайта), ИИ-SMM публикует и отвечает в комментариях, ИИ-таргетолог запускает объявления и тесты, ИИ-маркетолог строит план и считает, откуда заявки',
      people: '1 маркетолог ставит задачи и утверждает' },
    ops: { ru: 'Производство', en: 'Production', launch: 1200, monthly: 120,
      does: 'Заявки и расписание мастеров, операции и документы по фото, занятость ресурсов и предупреждения о накладках',
      people: '1 руководитель, мастера работают как раньше' },
    finance: { ru: 'Финансы', en: 'Finance', launch: 1500, monthly: 180,
      does: 'Наблюдатель раскладывает расходы и оплаты из рабочих чатов, чеки по фото, закрытие дня и месяца, касса по валютам',
      people: '1 бухгалтер проверяет и подтверждает' },
    logistics: { ru: 'Логистика', en: 'Logistics', launch: 900, monthly: 90,
      does: 'Маршруты и графики доставок, статусы клиентам в мессенджер, контроль сроков и возвратов',
      people: '1 логист' },
    hr: { ru: 'Персонал', en: 'HR', launch: 600, monthly: 60,
      does: 'ИИ-рекрутер отбирает кандидатов и проводит первое собеседование в чате, помощник вводит новичка в работу за дни',
      people: '1 HR или сам владелец' }
  }
};

// так было до 8 декабря 2026: сохранённый старый текст заменяется новым
export const OLD_NOTES = ['В подписку входят сервер, бэкапы, обновления, расходы на ИИ и поддержка.'];

export const KEYS = Object.keys(DEFAULT_PRICES.items);
export const CURRENCIES = { USD: '$', EUR: '€', RUB: '₽' };

// Живые объекты: их содержимое заменяет applyPrices.
// currency — валюта прайса (в ней владелец вводит цены), client — валюта, в
// которой консультант называет цены клиентам. rub — сколько рублей стоит
// единица валюты (курс ЦБ или свой), по нему цены переводятся и округляются.
export const PROCESSES = structuredClone(DEFAULT_PRICES.items);
export const PRICING = { currency: DEFAULT_PRICES.currency, client: 'RUB', show: DEFAULT_PRICES.show, note: DEFAULT_PRICES.note,
  rub: { RUB: 1, USD: null, EUR: null }, fxDate: null, fxSource: null };

export function applyPrices(p, fx = {}) {
  for (const k of KEYS) PROCESSES[k] = { ...DEFAULT_PRICES.items[k], ...(p.items?.[k] || {}) };
  PRICING.currency = CURRENCIES[p.currency] ? p.currency : 'USD';
  PRICING.client = CURRENCIES[p.client] ? p.client : 'RUB';
  PRICING.show = p.show !== false;
  PRICING.note = typeof p.note === 'string' ? p.note : DEFAULT_PRICES.note;
  PRICING.rub = { RUB: 1, USD: Number(fx.USD) || null, EUR: Number(fx.EUR) || null };
  PRICING.fxDate = fx.date || null;
  PRICING.fxSource = fx.source || null;
}

/** Округление при переводе: рубли — до тысяч, доллары и евро — до десятков. */
export function roundIn(cur, v) {
  if (cur === 'RUB') return v >= 1000 ? Math.round(v / 1000) * 1000 : Math.round(v / 100) * 100;
  return v >= 100 ? Math.round(v / 10) * 10 : Math.round(v);
}
/** Сумма из валюты прайса в другую валюту, округлённая; null — курса нет. */
export function convert(n, to, from = PRICING.currency) {
  if (to === from) return Number(n) || 0;
  const a = PRICING.rub[from], b = PRICING.rub[to];
  if (!a || !b) return null;
  return roundIn(to, (Number(n) || 0) * a / b);
}
/** Точный перевод суммы между валютами (для финансов, без округления до тысяч); null — курса нет. */
export function convertExact(n, to, from) {
  if (to === from) return Number(n) || 0;
  const a = PRICING.rub[from], b = PRICING.rub[to];
  if (!a || !b) return null;
  return Math.round((Number(n) || 0) * a / b * 100) / 100;
}
/** Валюта для клиентов, если для неё есть курс; иначе — валюта прайса. */
export function clientCurrency() {
  return convert(1, PRICING.client) == null ? PRICING.currency : PRICING.client;
}
/** Цена процесса для клиента: запуск или подписка, уже в его валюте. */
export function clientPrice(k, field) {
  return convert(PROCESSES[k][field], clientCurrency());
}

export function money(n, cur = PRICING.currency) {
  const v = Number(n) || 0;
  if (cur === 'RUB') return `${v.toLocaleString('ru-RU')} ₽`;
  return `${CURRENCIES[cur] || '$'}${v.toLocaleString('en-US')}`;
}

/**
 * Цена набора считается кодом, а не моделью: в валюте для клиентов (каждый
 * процесс переведён и округлён отдельно, чтобы сумма сходилась с прайсом) и
 * в валюте прайса — для владельца.
 */
export function quote(keys) {
  const list = [...new Set(keys)].filter((k) => PROCESSES[k]);
  const cur = clientCurrency();
  const sum = (f) => list.reduce((s, k) => s + f(k), 0);
  const q = { processes: list, launch: sum((k) => clientPrice(k, 'launch')), monthly: sum((k) => clientPrice(k, 'monthly')), currency: cur };
  if (cur !== PRICING.currency) q.base = { launch: sum((k) => PROCESSES[k].launch), monthly: sum((k) => PROCESSES[k].monthly), currency: PRICING.currency };
  return q;
}
