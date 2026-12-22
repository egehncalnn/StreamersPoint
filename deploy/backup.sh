#!/bin/sh
set -eu
umask 077
while :; do
  prefix=sp
  if [ "${1:-}" = once ]; then prefix=predeploy; fi
  file="/backups/$prefix-$(date -u +%Y%m%dT%H%M%SZ).dump"
  pg_dump -Fc -f "$file.part"
  pg_restore --list "$file.part" >/dev/null
  mv "$file.part" "$file"
  echo "PostgreSQL backup saved $file"
  if [ "${1:-}" = once ]; then exit 0; fi
  find /backups -type f -name 'sp-????????T??????Z.dump' -mtime +13 -delete
  find /backups -type f -name 'predeploy-????????T??????Z.dump' -mtime +13 -delete
  sleep 86400
done
