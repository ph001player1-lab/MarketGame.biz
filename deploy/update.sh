#!/usr/bin/env bash
# Обновление Market Game с GitHub. Запускается таймером раз в минуту
# (marketgame-update.timer) от root; сам код работает от пользователя
# marketgame. Делает три вещи:
#   1. если в ветке появился новый коммит — забирает его, ставит
#      зависимости (если поменялись) и перезапускает сервис;
#   2. собирает Caddyfile из доменов, которые уже указывают на этот
#      сервер, и перезагружает Caddy, если список поменялся;
#   3. раз в сутки делает копию базы в /opt/marketgame/backups (14 дней).
#
# Этот файл ставится в /usr/local/sbin/marketgame-update при установке и
# сам себя не обновляет: новые версии ставит повторный запуск setup.sh.

set -euo pipefail

BRANCH="${MG_BRANCH:-claude/blissful-ride-2o2dvw}"
BASE=/opt/marketgame
REPO="$BASE/repo"
APP_USER=marketgame
STAFF_DOMAIN=staff.marketgame.biz
SITE_DOMAINS="marketgame.biz www.marketgame.biz new.marketgame.biz"
LOCK=/run/marketgame-update.lock

exec 9>"$LOCK"
flock -n 9 || exit 0

as_app() { sudo -u "$APP_USER" "$@"; }

update_code() {
  as_app git -C "$REPO" fetch -q --depth 1 origin "$BRANCH" || { echo "git fetch не удался"; return 0; }
  local old new
  old=$(as_app git -C "$REPO" rev-parse HEAD)
  new=$(as_app git -C "$REPO" rev-parse FETCH_HEAD)
  [ "$old" = "$new" ] && return 0
  local lock_before lock_after
  lock_before=$(sha256sum "$REPO/app/package-lock.json" | cut -d' ' -f1)
  as_app git -C "$REPO" reset -q --hard FETCH_HEAD
  lock_after=$(sha256sum "$REPO/app/package-lock.json" | cut -d' ' -f1)
  if [ "$lock_before" != "$lock_after" ]; then
    as_app bash -c "cd '$REPO/app' && npm ci --omit=dev --no-audit --no-fund --loglevel=error"
  fi
  systemctl restart marketgame.service
  echo "Обновлено: ${old:0:7} → ${new:0:7}"
}

points_here() {
  local ip
  ip=$(getent ahostsv4 "$1" 2>/dev/null | awk 'NR==1{print $1}')
  [ -n "$ip" ] && echo " $(hostname -I) " | grep -q " $ip "
}

update_caddy() {
  local site=() d
  for d in $SITE_DOMAINS; do points_here "$d" && site+=("$d"); done
  local staff=$STAFF_DOMAIN
  # Пока DNS не настроен, всё равно держим портал в конфиге: Caddy
  # получит сертификат, как только запись появится
  local tmp
  tmp=$(mktemp)
  {
    echo "# Собрано marketgame-update. Не править вручную — перезапишется."
    echo "$staff {"
    echo "	encode zstd gzip"
    echo "	header Strict-Transport-Security \"max-age=31536000\""
    echo "	reverse_proxy 127.0.0.1:3000"
    echo "}"
    if [ ${#site[@]} -gt 0 ]; then
      echo
      echo "$(IFS=,; echo "${site[*]}" | sed 's/,/, /g') {"
      echo "	encode zstd gzip"
      echo "	header Strict-Transport-Security \"max-age=31536000\""
      if printf '%s\n' "${site[@]}" | grep -qx www.marketgame.biz && printf '%s\n' "${site[@]}" | grep -qx marketgame.biz; then
        echo "	@www host www.marketgame.biz"
        echo "	redir @www https://marketgame.biz{uri} permanent"
      fi
      echo "	reverse_proxy 127.0.0.1:3000"
      echo "}"
    fi
  } > "$tmp"
  if [ "${MG_FORCE_CADDY:-}" = 1 ] || ! cmp -s "$tmp" /etc/caddy/Caddyfile; then
    if caddy validate --config "$tmp" --adapter caddyfile >/dev/null 2>&1; then
      install -m 644 "$tmp" /etc/caddy/Caddyfile
      systemctl reload caddy 2>/dev/null || systemctl restart caddy
      echo "Caddy: $staff${site[*]:+, ${site[*]}}"
    else
      echo "Caddyfile не прошёл проверку, оставляю старый"
    fi
  fi
  rm -f "$tmp"
}

backup_db() {
  local today file
  today=$(date +%F)
  file="$BASE/backups/marketgame-$today.db"
  [ -f "$BASE/data/marketgame.db" ] || return 0
  [ -f "$file" ] && return 0
  as_app node --disable-warning=ExperimentalWarning -e '
    const { DatabaseSync } = require("node:sqlite");
    const db = new DatabaseSync(process.argv[1]);
    db.exec(`vacuum into ${JSON.stringify(process.argv[2]).replace(/"/g, "'"'"'")}`);
  ' "$BASE/data/marketgame.db" "$file" && echo "Копия базы: $file"
  find "$BASE/backups" -name 'marketgame-*.db' -mtime +14 -delete
}

if [ "${1:-}" = "--caddy-only" ]; then update_caddy; exit 0; fi
update_code
update_caddy
backup_db
