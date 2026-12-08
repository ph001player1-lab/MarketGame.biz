#!/usr/bin/env bash
# Установка Market Game на чистый сервер Ubuntu одной командой:
#
#   curl -fsSL https://raw.githubusercontent.com/ph001player1-lab/MarketGame.biz/claude/blissful-ride-2o2dvw/deploy/setup.sh | sudo bash
#
# Что делает:
#   1. ставит Node.js 24, Caddy (HTTPS-сертификаты сам), git;
#   2. создаёт пользователя marketgame и кладёт код в /opt/marketgame/repo;
#   3. создаёт /opt/marketgame/.env с паролями сессий и кодами привязки;
#   4. запускает сервис marketgame и обновление с GitHub раз в минуту;
#   5. печатает ссылку на страницу настройки, где вводятся ключи.
#
# Скрипт можно запускать повторно: он ничего не ломает и не стирает данные.
# Ключи (Telegram, Claude) он не спрашивает — их вводят на странице /setup.

set -euo pipefail

REPO_URL="https://github.com/ph001player1-lab/MarketGame.biz.git"
BRANCH="${MG_BRANCH:-claude/blissful-ride-2o2dvw}"
BASE=/opt/marketgame
APP_USER=marketgame

say() { printf '\n\033[1;32m==> %s\033[0m\n' "$*"; }
warn() { printf '\n\033[1;33m!!  %s\033[0m\n' "$*"; }

if [ "$(id -u)" -ne 0 ]; then
  echo "Запустите от root: ... | sudo bash"; exit 1
fi
export DEBIAN_FRONTEND=noninteractive

say "Обновляю список пакетов и ставлю базовые утилиты"
apt-get update -qq
apt-get install -y -qq ca-certificates curl git gnupg openssl >/dev/null

node_ok() {
  command -v node >/dev/null 2>&1 && node -e '
    const [a, b] = process.versions.node.split(".").map(Number);
    process.exit(a > 22 || (a === 22 && b >= 13) ? 0 : 1)'
}
if ! node_ok; then
  say "Ставлю Node.js 24"
  # Если NodeSource недоступен, берём Node.js из репозитория Ubuntu
  curl -fsSL https://deb.nodesource.com/setup_24.x | bash - >/dev/null || warn "NodeSource недоступен, пробую пакет Ubuntu"
  apt-get install -y -qq nodejs >/dev/null
  command -v npm >/dev/null 2>&1 || apt-get install -y -qq npm >/dev/null
fi
node_ok || { echo "Не удалось поставить Node.js 22.13 или новее"; exit 1; }
echo "Node.js $(node -v)"

if ! command -v caddy >/dev/null 2>&1; then
  say "Ставлю Caddy"
  if ! apt-get install -y -qq caddy >/dev/null 2>&1; then
    curl -1sLf https://dl.cloudsmith.io/public/caddy/stable/gpg.key | gpg --dearmor --yes -o /usr/share/keyrings/caddy-stable-archive-keyring.gpg
    curl -1sLf https://dl.cloudsmith.io/public/caddy/stable/debian.deb.txt > /etc/apt/sources.list.d/caddy-stable.list
    apt-get update -qq
    apt-get install -y -qq caddy >/dev/null
  fi
fi
echo "$(caddy version | head -1)"

say "Пользователь и папки"
id -u "$APP_USER" >/dev/null 2>&1 || useradd --system --home-dir "$BASE" --shell /usr/sbin/nologin "$APP_USER"
mkdir -p "$BASE/data" "$BASE/backups"
chown "$APP_USER:$APP_USER" "$BASE" "$BASE/data" "$BASE/backups"
chmod 750 "$BASE" "$BASE/data" "$BASE/backups"

say "Код с GitHub"
if [ ! -d "$BASE/repo/.git" ]; then
  sudo -u "$APP_USER" git clone -q --depth 1 --branch "$BRANCH" "$REPO_URL" "$BASE/repo"
else
  sudo -u "$APP_USER" git -C "$BASE/repo" fetch -q --depth 1 origin "$BRANCH"
  sudo -u "$APP_USER" git -C "$BASE/repo" reset -q --hard FETCH_HEAD
fi
sudo -u "$APP_USER" bash -c "cd '$BASE/repo/app' && npm ci --omit=dev --no-audit --no-fund --loglevel=error"

say "Настройки в $BASE/.env"
ENV="$BASE/.env"
touch "$ENV"
chown "$APP_USER:$APP_USER" "$ENV"
chmod 600 "$ENV"
put_once() { grep -q "^$1=" "$ENV" || echo "$1=$2" >> "$ENV"; }
put_once PORT 3000
put_once DATA_DIR "$BASE/data"
put_once TIME_ZONE Asia/Bangkok
put_once SITE_URL https://marketgame.biz
put_once STAFF_URL https://staff.marketgame.biz
put_once SESSION_SECRET "$(openssl rand -hex 32)"
put_once OWNER_LINK_CODE "$(openssl rand -hex 12)"
put_once SETUP_CODE "$(openssl rand -hex 4 | tr a-f A-F | sed 's/^\(....\)/\1-/')"
put_once CONSULTANT_DAILY_CHATS 300

say "Сервисы"
install -m 755 "$BASE/repo/deploy/update.sh" /usr/local/sbin/marketgame-update
install -m 644 "$BASE/repo/deploy/marketgame.service" /etc/systemd/system/marketgame.service
install -m 644 "$BASE/repo/deploy/marketgame-update.service" /etc/systemd/system/marketgame-update.service
install -m 644 "$BASE/repo/deploy/marketgame-update.timer" /etc/systemd/system/marketgame-update.timer
systemctl daemon-reload
systemctl enable --now marketgame.service >/dev/null
systemctl restart marketgame.service
systemctl enable --now marketgame-update.timer >/dev/null

say "HTTPS через Caddy"
MG_FORCE_CADDY=1 /usr/local/sbin/marketgame-update --caddy-only || true

sleep 2
if systemctl is-active --quiet marketgame; then
  echo "Сервис marketgame работает"
else
  warn "Сервис не запустился. Журнал: journalctl -u marketgame -n 50"
fi

CODE=$(grep '^SETUP_CODE=' "$ENV" | cut -d= -f2)
IPS=$(hostname -I 2>/dev/null || true)
STAFF_IP=$(getent ahostsv4 staff.marketgame.biz 2>/dev/null | awk 'NR==1{print $1}')

echo
echo "────────────────────────────────────────────────────────────"
if [ -n "$STAFF_IP" ] && echo " $IPS " | grep -q " $STAFF_IP "; then
  echo " Готово. Откройте страницу настройки и введите ключи:"
  echo
  echo "   https://staff.marketgame.biz/setup#code=$CODE"
  echo
  echo " Код установки: $CODE (если откроете страницу без ссылки)"
  echo " Сертификат HTTPS появляется в течение минуты после первого открытия."
else
  echo " Сервер готов, но staff.marketgame.biz ещё не указывает на этот сервер."
  echo " Добавьте в DNS A-запись:  staff  →  $(echo "$IPS" | awk '{print $1}')"
  echo " Через пару минут после этого откройте:"
  echo
  echo "   https://staff.marketgame.biz/setup#code=$CODE"
  echo
  echo " (Caddy сам заметит новую запись — проверка раз в минуту.)"
fi
echo
echo " Код установки потом можно посмотреть так:  sudo grep SETUP_CODE $ENV"
echo "────────────────────────────────────────────────────────────"
