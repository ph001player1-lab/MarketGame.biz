# Как поставить Market Game на сервер

Сервер: OVHcloud VPS, Ubuntu, адрес 51.161.177.169 (данные — в docs/SERVER.md).

## 1. DNS

В панели, где управляется домен marketgame.biz, добавьте две A-записи:

| Имя | Тип | Значение |
|---|---|---|
| staff | A | 51.161.177.169 |
| new | A | 51.161.177.169 |

- `staff.marketgame.biz` — портал владельца.
- `new.marketgame.biz` — новый сайт, пока старый работает на marketgame.biz.

Когда решим переключить основной сайт, записи `@` и `www` тоже направляются на 51.161.177.169. Сервер сам заметит это в течение минуты и выпустит сертификат.

## 2. Установка

Войдите на сервер: панель OVH → ваш VPS → KVM (консоль в браузере) или любой SSH-клиент, пользователь и пароль из письма OVH. Вставьте одну команду:

```
curl -fsSL https://raw.githubusercontent.com/ph001player1-lab/MarketGame.biz/claude/blissful-ride-2o2dvw/deploy/setup.sh | sudo bash
```

Через 2–4 минуты скрипт напечатает ссылку вида `https://staff.marketgame.biz/setup#code=XXXX-XXXX`.

## 3. Ключи

Откройте ссылку. На странице два поля:

- токен Telegram-бота (из @BotFather);
- ключ Claude API (platform.claude.com → API keys).

Сервер проверит оба и сохранит их в `/opt/marketgame/.env`. Нажмите «Открыть бота в Telegram», затем Start — бот привяжется к вам. Дальше вход в портал — по коду из бота.

## Что работает само

- Обновление с GitHub раз в минуту: новый коммит в ветке — сервис перезапускается.
- Сертификаты HTTPS (Caddy).
- Копия базы раз в сутки в `/opt/marketgame/backups`, хранится 14 дней.
- Напоминания об оплате сервера в Telegram за 3 и 1 день.

## Полезные команды

```
sudo systemctl status marketgame          # работает ли
sudo journalctl -u marketgame -n 100      # журнал приложения
sudo journalctl -u marketgame-update -n 50  # журнал обновлений
sudo grep SETUP_CODE /opt/marketgame/.env # код страницы настройки
```
