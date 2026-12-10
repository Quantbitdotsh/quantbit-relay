# Relay operations

## Choice: nostr-rs-relay 0.10.0

| | nostr-rs-relay 0.10.0 | strfry (master read 2026-12) |
|---|---|---|
| Licence | MIT | GPL-3.0 |
| Implementation | Rust, single binary | C++20, build toolchain |
| Storage | SQLite file | LMDB directory |
| NIP-42 | Built in (`auth_required`, `nip42_auth`, `nip42_dms`) | Supported |
| Kind allowlist | `event_kind_allowlist` | Write-policy plugin |
| Size limits | Event, WebSocket frame and content limits | Payload and filter limits |
| Rate limits | Server-wide events/sec, subscriptions/min, subscription cap | Per-connection limits; per-IP needs a plugin or proxy |
| Retention | SQL delete script | `strfry delete` filter |

**Recommended: nostr-rs-relay.** It matches the MIT licence of the rest of the repository, runs from one binary with one SQLite file on a volume, and has a built-in kind allowlist and NIP-42. Its rate limiting is server-wide rather than per IP, so per-IP abuse limits belong at the Railway or Cloudflare edge; the config still bounds event size, subscription count and created-at range per connection.

## Event kinds

| Kind | Use |
|---|---|
| `1059` | NIP-17 gift wrap: private messages and the Shield Wrap outer layer |
| `20000` | Ephemeral channel event (geohash channel demo) |
| `20001` | Geohash presence heartbeat |

Everything else is rejected by `event_kind_allowlist`. Update this table and `relay/config.toml` together with the desktop client.

NIP-42 is accepted and advertised but not required while the desktop has no AUTH flow. `nip42_dms` stays `false`; turn it on with the gateway AUTH slice.

## Deploy on Railway

Prerequisites: `railway login` and a project. From this repository:

```bash
railway init --name quantbit-relay
railway add --service relay
railway up --service relay
railway volume add --service relay --mount-path /data
railway domain --service relay
```

The volume must be mounted at `/data`; the SQLite database is `/data/nostr.db`. Railway builds the `Dockerfile`, which compiles nostr-rs-relay v0.10.0.

Set `[info] relay_url` in `relay/config.toml` to the generated domain and redeploy with `railway up --service relay`.

### Custom domain

1. `railway domain --service relay` to get the Railway target.
2. Add a CNAME for `relay` in the `quantbit.sh` DNS zone pointing at the Railway target.
3. `railway domain relay.quantbit.sh --service relay`.
4. Set `relay_url = "wss://relay.quantbit.sh/"` in the config and redeploy.

## Smoke test

```bash
scripts/smoke-test.sh wss://<relay-host>/
```

The script signs a kind-1059 event with a fresh key, publishes it, reads it back by id, and exits non-zero on rejection, timeout or EOSE without the event.

## Health

```bash
curl -fsS https://<relay-host>/                                  # landing page
curl -fsS -H 'Accept: application/nostr+json' https://<relay-host>/   # NIP-11 document
railway logs --service relay
```

The relay logs connection and event metadata, never request bodies.

## Backups

The database is one SQLite file. Take an online backup inside the container, then download it from the volume:

```bash
railway ssh --service relay -- sqlite3 /data/nostr.db ".backup '/data/nostr-$(date +%F).db'"
railway volume files download /data/nostr-$(date +%F).db --volume <volume-name>
```

Keep at least one copy outside Railway. Restore: stop the service, upload the snapshot with `railway volume files upload`, replace `/data/nostr.db`, and restart.

## Retention

`scripts/retention.sh` deletes events older than `RETENTION_DAYS` (default 30). Add a Railway cron service that runs it daily, or a host cron with the volume mounted:

```bash
railway add --service retention
# Settings → Cron Schedule: 17 3 * * *
# Command: /app/scripts/retention.sh
```

The delete is safe while the relay is running; SQLite serialises writers.

## Rotating settings

Edit `relay/config.toml`, commit, and run `railway up --service relay`. Size, kind and limit settings apply on restart. No keys live on the relay, so there is no key rotation; the relay never receives an OTP seed or a wallet private key.
