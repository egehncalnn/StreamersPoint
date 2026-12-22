#!/bin/sh
set -eu
umask 077
case "$RESTIC_REPOSITORY" in
  s3:https://*|sftp:*|rest:https://*) ;;
  *) echo "Remote repository required" >&2; exit 1 ;;
esac
test -s "$RESTIC_PASSWORD_FILE"
tmp=$(mktemp -d)
trap 'rm -f "$tmp/db.dump"; rmdir "$tmp"' EXIT
docker compose --env-file .env.server -f compose.json exec -T backup sh -ec '
  latest=$(find /backups -name "sp-????????T??????Z.dump" -type f -mmin -1560 | sort | tail -1)
  test -s "$latest"
  pg_restore --list "$latest" >/dev/null
  cat "$latest"
' > "$tmp/db.dump"
test -s "$tmp/db.dump"
restic backup --stdin --stdin-filename streamerspoint.dump --tag streamerspoint < "$tmp/db.dump"
restic check
