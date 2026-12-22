#!/bin/sh
(
set -eu
psql -v ON_ERROR_STOP=1 --username "$POSTGRES_USER" --dbname postgres --set=pass="$SP_DB_PASSWORD" <<'SQL'
CREATE ROLE streamerspoint LOGIN PASSWORD :'pass' NOSUPERUSER NOCREATEDB NOCREATEROLE;
CREATE DATABASE streamerspoint OWNER streamerspoint;
SQL
)
