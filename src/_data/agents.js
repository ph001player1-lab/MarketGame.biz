// Страница /agents/ — для торговых агентов: условия двух ролей, сценарий
// калькулятора, допущения воронки, новости и плейбук по профилям.
//
// Цены программ здесь не дублируются: и тексты, и калькулятор берут их из
// pricing.json. Поменяли цену там — она поменялась и на этой странице.

import fs from 'node:fs';

const pricing = JSON.parse(fs.readFileSync(new URL('./pricing.json', import.meta.url), 'utf8'));
const P = pricing.packages;
const B = pricing.bank;
const F = pricing.formats;

const usd = (n) => new Intl.NumberFormat('en-US', {
  style: 'currency', currency: 'USD', maximumFractionDigits: 0
}).format(n);
const a = (href, text) => `<a href="${href}">${text}</a>`;

// Страницы сайта, которые агент отправляет клиенту
const page = {
  state: a('/#states', 'your state’s page'),
  State: a('/#states', 'Your state’s page'),
  brief: a('/print/brief/', 'Program brief'),
  prospectus: a('/print/prospectus/', 'sponsor prospectus'),
  bankBrief: a('/print/bank/', 'Bank partner brief'),
  banks: a('/banks/', 'For banks &amp; sponsors'),
  calc: a('/#calculator', 'ticket calculator')
};

const terms = {
  // Независимый агент: процент с продажи, процент с продления, плата за игру
  agent: { rate: 0.2, renewalRate: 0.2, perGame: 200 },
  // Founding Account Executive: ретейнер в США и процент со всех контрактов
  ae: { retainer: 3000, rate: 0.15, ote: [90000, 120000] }
};

// Сценарий калькулятора по умолчанию — «10 sales in 90 days».
// renew — доля годовых контрактов, которые продлеваются (допущение).
const defaults = { pilot: 4, signature: 4, annual: 2, bank: 0, bankChambers: B.volumeFrom, hosted: 4, renew: 100 };

// Воронка считается назад от цели: продажи → демо-игры → контакты.
// Коэффициенты — допущения, посетитель меняет их на свои.
const funnel = { goal: 10, toDemo: 20, toSale: 33, days: 90 };
funnel.demos = Math.ceil(funnel.goal / (funnel.toSale / 100) - 1e-9);
funnel.contacts = Math.ceil(funnel.demos / (funnel.toDemo / 100) - 1e-9);

const news = [
  {
    iso: '2026-10-05', date: 'October 5, 2026',
    title: '“I want to start a business” searches tripled',
    text: 'Google searches for “I want to start a business” in the U.S. have roughly tripled since 2024, and the Census Bureau counted 531,728 new business applications in August 2026 alone.',
    url: 'https://www.linkedin.com/feed/update/urn:li:activity:7512817615065518080/'
  },
  {
    iso: '2026-10-04', date: 'October 4, 2026',
    title: 'Founding Account Executive',
    text: `Our first account executive for U.S. chambers of commerce and banks: a ${usd(terms.ae.retainer)} monthly retainer and ${terms.ae.rate * 100}% of every contract.`,
    url: 'https://www.linkedin.com/feed/update/urn:li:activity:7512579775996104705/'
  },
  {
    iso: '2026-10-04', date: 'October 4, 2026',
    title: 'Independent sales reps: a new line to carry',
    text: `${terms.agent.rate * 100}% on every sale, ${terms.agent.renewalRate * 100}% residuals on every renewal and ${usd(terms.agent.perGame)} for every game you host.`,
    url: 'https://www.linkedin.com/feed/update/urn:li:activity:7512579565282750465/'
  }
];

const founder = {
  name: 'Nick V. Bulenkov',
  url: 'https://www.linkedin.com/in/nick-v-bulenkov-a82a38421/'
};

// Плейбук: с чего начать человеку с таким профилем. В каждом — к кому идти
// первым, какой продукт предложить, какие страницы отправить и когда звать
// основателя. Тот же список — в форме заявки.
const profiles = [
  {
    key: 'owner',
    label: 'Business owner and chamber member',
    steps: [
      { t: 'Start with your own chamber', d: 'Ask the president or the events director for 15 minutes. You are a member, so you already have the relationship. Mention that the first chamber in your state to sign becomes its Founding Chamber.' },
      { t: 'Offer the free demo first', d: `A 60-minute demo game online for the staff or the board. The next step is a Pilot: ${usd(P.pilot.price)}, or ${usd(pricing.foundingPilot)} for your state’s Founding Chamber.` },
      { t: 'Send two links', d: `${page.State} and the ${page.brief} for the board: boards decide together.` },
      { t: 'Show what the chamber keeps', d: `Ticket revenue stays with the chamber. Walk them through the ${page.calc}.` },
      { t: 'Ask who sponsors the chamber', d: `After the Pilot, find the bank or credit union behind the chamber’s small-business events and send it the ${page.prospectus} with the chamber’s name.` },
      { t: 'Bring in the founder', d: 'For the board demo and the pricing call.' }
    ]
  },
  {
    key: 'realtor',
    label: 'Realtor',
    steps: [
      { t: 'Start at the chamber you already attend', d: 'Realtors are often among its most active members. Ask the events director about a game for the small-business series.' },
      { t: 'Lead with a sponsored game', d: `Offer the chamber a Signature Event (${usd(P.signature.price)}) paid for by a lender you work with: the loan inside the game carries the lender’s name.` },
      { t: 'Send each side its page', d: `The chamber gets ${page.state} and the ${page.brief}. The lender gets the ${page.prospectus} with the chamber’s name and the ${page.banks} page.` },
      { t: 'Host the game yourself', d: 'Two hours in a room of local business owners: future buyers, sellers and commercial clients.' },
      { t: 'Bring in the founder', d: 'When the lender asks about several chambers or an exclusive territory.' }
    ]
  },
  {
    key: 'banker',
    label: 'Bank or credit union employee',
    steps: [
      { t: 'Check your employer’s rules first', d: 'Most banks have a policy on outside business activity. Clear it with your manager or compliance team before you start.' },
      { t: 'Start with your marketing or CRA team', d: 'They own the sponsorship budget. Offer them a free 60-minute demo game.' },
      { t: 'Offer a program the bank can say yes to', d: `An Annual Program at a chamber your bank already supports (${usd(P.annual.price)} a year), or ${B.volumeFrom} chambers and more at ${usd(B.volumePrice)} per chamber a year.` },
      { t: 'Send the bank pages', d: `The ${page.banks} page and the ${page.bankBrief}. The games may qualify for CRA credit; the bank’s CRA officer decides.` },
      { t: 'Go through the chambers your bank sponsors', d: 'Each one is a warm introduction, and the chamber gets its games paid for.' },
      { t: 'Bring in the founder', d: `Before the meeting with the decision-makers, and for an exclusive territory: from ${B.exclusiveMetroFrom} chambers in a metro area or ${B.exclusiveStateFrom} in a state.` }
    ]
  },
  {
    key: 'insurance',
    label: 'Insurance agent',
    steps: [
      { t: 'Start with your chamber', d: 'Insurance agents are usually among its most active members. Ask the program director for a slot in the small-business series.' },
      { t: 'Offer a Pilot first', d: `One game for ${usd(P.pilot.price)}. Or your agency sponsors a Signature Event (${usd(P.signature.price)}): your name on the screens and “Presented by” in the invitations.` },
      { t: 'Send the chamber pages', d: `${page.State} and the ${page.brief}; the ${page.prospectus} if your agency sponsors.` },
      { t: 'Host the game yourself', d: 'Two hours with business owners who all need commercial coverage.' },
      { t: 'Bring in the founder', d: 'When the board asks for a demo or a quote for the Annual Program.' }
    ]
  },
  {
    key: 'agency',
    label: 'Marketing agency',
    steps: [
      { t: 'Start with clients you already serve', d: 'Chambers, business associations and the companies that sponsor their events.' },
      { t: 'Lead with the Signature Event', d: `${usd(P.signature.price)} for one game with branding, a sponsor package, certificates and a board report. It fits an events calendar.` },
      { t: 'Build your services around it', d: 'Invitations, registration, social posts: the event gives your agency one more reason to stay on the account.' },
      { t: 'Send the sales pages', d: `The ${page.brief} for the board, the ${page.prospectus} the chamber sends to its sponsors under its own name, and the ${page.calc}.` },
      { t: 'Bring in the founder', d: 'For the board presentation and any deal that covers several chambers.' }
    ]
  },
  {
    key: 'rep',
    label: 'Independent B2B rep',
    steps: [
      { t: 'Start on your current route', d: 'Chambers, associations, community banks and credit unions that already take your calls.' },
      { t: 'Register every lead first', d: 'Deal registration keeps your leads and accounts yours.' },
      { t: 'Lead with the free demo', d: `No risk for the buyer. Then a Pilot (${usd(P.pilot.price)}) or a Signature Event (${usd(P.signature.price)}).` },
      { t: 'Send the sales pages', d: `${page.State}, the ${page.brief}, the ${page.prospectus} and the ${page.banks} page.` },
      { t: 'Push for annual contracts', d: `Residuals come from the Annual Program (${usd(P.annual.price)} a year) and bank programs from ${B.volumeFrom} chambers: every renewal pays you again.` },
      { t: 'Bring in the founder', d: 'On your key calls: the board demo and the bank negotiation.' }
    ]
  },
  {
    key: 'coach',
    label: 'Coach or trainer',
    steps: [
      { t: 'Start where you already teach', d: 'The chamber’s small-business series, leadership program or young professionals group.' },
      { t: 'Offer a Pilot inside the series', d: `One game for ${usd(P.pilot.price)}, as a session of a program the chamber already runs.` },
      { t: 'Host the game yourself', d: 'You already run rooms. We train you, and the game engine does the math.' },
      { t: 'Suggest Elite for leadership programs', d: `Management teams play a ${F.elite.hours}-hour game; employers usually pay the ${usd(F.elite.ticket)} ticket per team.` },
      { t: 'Send the sales pages', d: `${page.State}, the ${page.brief} and the ${page.calc}.` },
      { t: 'Bring in the founder', d: 'When the chamber is ready to talk about the Annual Program.' }
    ]
  }
];

export default { terms, defaults, funnel, news, founder, profiles };
