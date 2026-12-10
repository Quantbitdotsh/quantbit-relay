#!/usr/bin/env bash
# Deletes stored events older than RETENTION_DAYS. Safe to run while the relay
# is up; SQLite serialises writers. Run from a Railway cron service or a host cron.
set -euo pipefail

db="${RELAY_DB:-/data/nostr.db}"
days="${RETENTION_DAYS:-30}"

if [ ! -f "$db" ]; then
  echo "retention: no database at $db"
  exit 0
fi

before=$(sqlite3 "$db" "SELECT COUNT(*) FROM event;")
sqlite3 "$db" "DELETE FROM event WHERE created_at < strftime('%s','now') - $((days * 86400));"
after=$(sqlite3 "$db" "SELECT COUNT(*) FROM event;")

echo "retention: ${before} -> ${after} events (kept ${days} days)"
