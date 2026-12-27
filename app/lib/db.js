// База на встроенном в Node SQLite: один файл data/marketgame.db, без
// отдельного сервера базы. Схема создаётся при запуске.

import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';

const SCHEMA = `
create table if not exists chats (
  id text primary key,
  created_at text not null,
  updated_at text not null,
  messages text not null default '[]',   -- история для Claude API, как есть
  transcript text not null default '[]', -- переписка для портала: [{who, text, at}]
  map text not null default '{}',        -- схема бизнеса из разговора
  lead_id integer,
  turns integer not null default 0,
  ip text, page text, utm text
);
create table if not exists leads (
  id integer primary key autoincrement,
  created_at text not null,
  updated_at text not null,
  chat_id text,
  name text, via text, contact text, comment text,
  industry text, size text, processes text, pains text, recommendation text,
  quote text,                             -- цена набора: {launch, monthly, currency}
  status text not null default 'new',
  lost_reason text,
  source text not null default 'consultant'
);
create table if not exists lead_notes (
  id integer primary key autoincrement,
  lead_id integer not null,
  created_at text not null,
  text text not null
);
create table if not exists settings (key text primary key, value text);
create table if not exists visits (
  day text not null,
  vid text not null,        -- случайный номер браузера, без IP и куки
  kind text not null,       -- visit: открыл сайт, open: открыл чат, city_end: досмотрел ролик, replay: пересмотрел
  primary key (day, vid, kind)
);
create table if not exists login_codes (
  id integer primary key autoincrement,
  code_hash text not null,
  created_at integer not null,
  expires_at integer not null,
  attempts integer not null default 0,
  used integer not null default 0
);
create table if not exists sessions (
  token_hash text primary key,
  created_at integer not null,
  expires_at integer not null
);
create table if not exists expenses (
  id integer primary key autoincrement,
  category text not null,
  vendor text not null,
  item text not null,
  period text not null default 'monthly',
  amount real,
  currency text,
  started_on text,
  next_payment text,
  auto_renew integer not null default 1,
  remind_days text not null default '[3,1]',
  notes text,
  active integer not null default 1
);
create table if not exists ai_usage (
  id integer primary key autoincrement,
  at text not null,
  day text not null,          -- местный день владельца
  purpose text not null,      -- consultant: ответы на сайте, summary: итоги диалогов
  model text not null,
  input integer not null default 0, output integer not null default 0,
  cache_read integer not null default 0, cache_write integer not null default 0,
  cost real not null default 0, -- USD по ценам из lib/models.js
  ms integer, ok integer not null default 1, chat_id text
);
create index if not exists ai_usage_day on ai_usage (day);
create table if not exists metrics_hours (
  hour text primary key,      -- час по UTC: 2026-12-08T21
  day text not null,          -- местный день владельца
  samples integer not null default 0, cpu_sum real not null default 0, cpu_max real not null default 0,
  mem_max real not null default 0, load_max real not null default 0,
  reqs integer not null default 0, err5xx integer not null default 0, ms_sum real not null default 0, ms_n integer not null default 0,
  app_out integer not null default 0, app_in integer not null default 0,  -- ответы и запросы приложения, байты до сжатия
  net_tx integer not null default 0, net_rx integer not null default 0   -- сетевой интерфейс сервера целиком
);
create index if not exists metrics_hours_day on metrics_hours (day);
create table if not exists traffic_days (
  day text not null, host text not null, cat text not null,
  reqs integer not null default 0, out_bytes integer not null default 0, in_bytes integer not null default 0,
  bot_reqs integer not null default 0, bot_out integer not null default 0,
  primary key (day, host, cat)
);
-- охранник от ботов: сообщения за последние 2 часа, блокировки, посетители, которых владелец признал людьми
create table if not exists guard_hits (at integer not null, vid text, ip text);
create index if not exists guard_hits_at on guard_hits (at);
create table if not exists guard_blocks (
  id integer primary key autoincrement,
  kind text not null,         -- vid: браузер, ip: адрес
  value text not null,
  until integer,              -- мс; null — навсегда (только браузер)
  created_at text not null,
  chat_id text,
  reason text
);
create index if not exists guard_blocks_kv on guard_blocks (kind, value);
create table if not exists guard_trust (vid text primary key, created_at text not null);
-- маркетинг: откуда пришёл браузер в первый раз (метки ссылки или сайт, с которого перешли)
create table if not exists visitors (
  vid text primary key,
  first_at text not null,
  day text not null,          -- местный день первого захода
  source text not null,       -- понятное имя: Google, Instagram, Прямые заходы, своя метка
  medium text, campaign text, ref text, landing text
);
-- ссылки с метками, которые владелец раздаёт по каналам
create table if not exists mlinks (
  id integer primary key autoincrement,
  created_at text not null,
  title text not null,
  source text not null, medium text, campaign text not null,
  url text not null,
  active integer not null default 1
);
-- производство: проект появляется, когда заявка доходит до «Договора»
create table if not exists projects (
  id integer primary key autoincrement,
  lead_id integer unique,
  created_at text not null,
  updated_at text not null,
  name text not null,
  stage text not null default 'start',
  processes text not null default '[]',   -- [{name, done}]
  launch real, monthly real, currency text,
  due_on text,
  stop_reason text
);
create table if not exists project_notes (
  id integer primary key autoincrement,
  project_id integer not null,
  created_at text not null,
  text text not null
);
-- финансы: оплаты клиентов и фактические расходы (разовые и списания регулярных)
create table if not exists payments (
  id integer primary key autoincrement,
  project_id integer,
  created_at text not null,
  paid_on text not null,
  amount real not null,
  currency text not null,
  kind text not null default 'other',     -- prepay, launch, monthly, other
  note text
);
create index if not exists payments_day on payments (paid_on);
create table if not exists spend (
  id integer primary key autoincrement,
  created_at text not null,
  spent_on text not null,
  amount real not null,
  currency text not null,
  category text not null,
  source text,                -- для маркетинга: канал, на который потрачено
  note text,
  expense_id integer          -- списание регулярного расхода
);
create index if not exists spend_day on spend (spent_on);
-- сбои связи с Telegram: когда пропала и вернулась, ошибки, проверки сети в момент сбоя
create table if not exists tg_outages (
  id integer primary key autoincrement,
  started_at integer not null,   -- мс: когда ушёл первый неудачный запрос
  ended_at integer,              -- мс; null — связи нет прямо сейчас
  updated_at integer,
  errors integer not null default 0,
  first_error text, last_error text,
  probe text,                    -- json: проверки DNS, Telegram и интернета
  verdict text                   -- net, dns, tg, conn, none
);
create index if not exists tg_outages_start on tg_outages (started_at);
create table if not exists reminders_sent (
  expense_id integer not null,
  due_date text not null,
  days_before integer not null,
  sent_at text not null,
  primary key (expense_id, due_date, days_before)
);
`;

export function openDb(dataDir) {
  fs.mkdirSync(dataDir, { recursive: true });
  const db = new DatabaseSync(path.join(dataDir, 'marketgame.db'));
  db.exec('pragma journal_mode = wal; pragma foreign_keys = on;');
  db.exec(SCHEMA);
  // Новые колонки для баз, созданных раньше
  const has = (table, col) => db.prepare(`pragma table_info(${table})`).all().some((c) => c.name === col);
  const cols = [['leads', 'quote', 'text'], ['leads', 'lost_reason', 'text'],
    ['chats', 'summary_title', 'text'], ['chats', 'summary', 'text'], ['chats', 'outcome', 'text'],
    ['chats', 'summary_turns', 'integer'], ['chats', 'human_until', 'integer'], ['chats', 'notified_at', 'integer'],
    ['chats', 'style', 'text'], ['chats', 'vid', 'text'], ['chats', 'guard', 'text'], ['chats', 'offtopic', 'integer'],
    ['leads', 'vid', 'text'], ['expenses', 'source', 'text']];
  for (const [table, col, type] of cols) {
    if (!has(table, col)) db.exec(`alter table ${table} add column ${col} ${type}`);
  }
  return db;
}

export const now = () => new Date().toISOString();

export function getSetting(db, key) {
  const row = db.prepare('select value from settings where key = ?').get(key);
  return row ? row.value : null;
}

export function setSetting(db, key, value) {
  db.prepare('insert into settings (key, value) values (?, ?) on conflict(key) do update set value = excluded.value')
    .run(key, value == null ? null : String(value));
}

export const parseJson = (text, fallback) => {
  try { return JSON.parse(text); } catch { return fallback; }
};
