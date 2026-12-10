FROM rust:1.83-bookworm AS build

ARG NOSTR_RS_RELAY_VERSION=v0.10.0
WORKDIR /src

RUN git clone --depth 1 --branch "${NOSTR_RS_RELAY_VERSION}" https://github.com/scsibug/nostr-rs-relay.git .

RUN cargo build --release

FROM debian:bookworm-slim AS runtime

RUN apt-get update \
    && apt-get install -y --no-install-recommends ca-certificates curl sqlite3 \
    && rm -rf /var/lib/apt/lists/*

RUN useradd --system --uid 10001 --home /data relay

COPY --from=build /src/target/release/nostr-rs-relay /usr/local/bin/nostr-rs-relay
COPY relay/config.toml /etc/nostr-rs-relay/config.toml

RUN mkdir -p /data && chown -R relay:relay /data

USER relay
EXPOSE 8080
VOLUME ["/data"]

ENV RUST_LOG=warn,nostr_rs_relay=info

CMD ["nostr-rs-relay", "--config", "/etc/nostr-rs-relay/config.toml", "--db", "/data"]
