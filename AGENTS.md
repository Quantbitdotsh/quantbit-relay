# AGENTS.md — QUANTBIT relay

Read this file first.

## What this repo is

Deployment configuration for the Quantbit relay: a Nostr-compatible relay used by **Shield Wrap** to carry signed value-layer envelopes between Quantbit clients, and by the messenger for distributed relay delivery.

The relay stores events. It does not hold keys, does not sign for users, and is not a wallet or a chain indexer. Relay acceptance is never delivery: clients show Accepted by relay, Broadcast and Confirmed as distinct states.

## Layout

```
relay/          relay configuration templates
Dockerfile      deployable image
docker-compose.yml  local run
docs/           operations, shared inputs
scripts/        smoke tests
```

## Rules (binding)

- No server-side custody of keys or seeds. The relay never receives an OTP seed or a wallet private key.
- Accept only the event kinds Quantbit uses; the list lives in `docs/operations.md` and must stay current with the desktop client.
- No request-body logging. Bound event size, rate per IP and retention.
- Testnet and synthetic fixtures only. Never publish real messages, addresses or personal data in tests or logs.
- Do not use the names Qryptum, QryptSafe, QryptAir or QRYPT in configuration, UI or copy.
- Do not claim post-quantum protection for the transport. Shield Wrap v0 is classical (NIP-44/NIP-17) until the hybrid suite ships.
- Testnet infrastructure may be deployed with the Railway CLI when the owner asks; never point production DNS or a public announcement at a new relay without explicit approval.

## Commands

```bash
docker compose up --build
docker compose down -v
scripts/smoke-test.sh <relay-url>
```
