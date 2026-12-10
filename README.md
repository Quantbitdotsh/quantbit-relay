# quantbit-relay

Quantbit relay configuration for Shield Wrap (Nostr-compatible). MIT.

The relay is [nostr-rs-relay](https://github.com/scsibug/nostr-rs-relay) 0.10.0 (MIT) behind a
pinned Dockerfile. It stores NIP-17 gift wraps and ephemeral channel events only; it never
receives keys or seeds, and relay acceptance is not delivery.

```bash
docker compose up --build          # local relay on ws://127.0.0.1:8080
scripts/smoke-test.sh ws://127.0.0.1:8080/
scripts/retention.sh               # delete events older than 30 days (RELAY_DB, RETENTION_DAYS)
```

Deployment, backups, health checks and the event-kind policy are in
[docs/operations.md](docs/operations.md). Local relay data is git-ignored.
