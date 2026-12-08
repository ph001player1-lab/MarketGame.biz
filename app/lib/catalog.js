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

// Живые объекты: их содержимое заменяет applyPrices
export const PROCESSES = structuredClone(DEFAULT_PRICES.items);
export const PRICING = { currency: DEFAULT_PRICES.currency, show: DEFAULT_PRICES.show, note: DEFAULT_PRICES.note };

export function applyPrices(p) {
  for (const k of KEYS) PROCESSES[k] = { ...DEFAULT_PRICES.items[k], ...(p.items?.[k] || {}) };
  PRICING.currency = CURRENCIES[p.currency] ? p.currency : 'USD';
  PRICING.show = p.show !== false;
  PRICING.note = typeof p.note === 'string' ? p.note : DEFAULT_PRICES.note;
}

export function money(n, cur = PRICING.currency) {
  const v = Number(n) || 0;
  if (cur === 'RUB') return `${v.toLocaleString('ru-RU')} ₽`;
  return `${CURRENCIES[cur] || '$'}${v.toLocaleString('en-US')}`;
}

/** Цена набора считается кодом, а не моделью. */
export function quote(keys) {
  const list = [...new Set(keys)].filter((k) => PROCESSES[k]);
  const launch = list.reduce((s, k) => s + PROCESSES[k].launch, 0);
  const monthly = list.reduce((s, k) => s + PROCESSES[k].monthly, 0);
  return { processes: list, launch, monthly, currency: PRICING.currency };
}
