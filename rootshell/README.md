# siboot engine (Rust)

The Rust source that builds siboot for iSH. Building with `--no-default-features --features ish` and target `i586-unknown-linux-musl` produces `siboot` (published as `ish/bin/siboot-i586`).

This directory began as siboot X's rootshell source, built on BariStore's engine. The rootshell (WebAssembly) distribution is not part of this fork.

## Where things are

- `src/main.rs`, `src/app.rs`, `src/app/` — CLI and application state, install steps and tools.
- `src/catalog.rs` — AltStore Classic from `https://apps.altstore.io` and Custom IPA; `Build::OFFERED` is what the Install tab lists.
- `src/install.rs`, `src/handoff.rs` — signing/installing and handing `Documents/ALTPairingFile.plist` to AltStore.
- `src/web.rs`, `src/web.html` — the local page and its API.
- `src/device/` — lockdown, pairing, services, the WireGuard loopback server.
- `src/pairing/` — self-pairing host, mDNS, pairing records.
- `src/apple/` — Apple sign-in and developer portal.
- `src/sign/` — IPA signing.
- `src/sources.rs`, `src/update.rs`, `src/state.rs`, `src/switch.rs` — sources, self-update, state.
- `.cargo/config.toml` — the i586 portable-crypto and static-link flags.
- `assets/` — UI art and Apple root certificates.

## Build and test

```sh
rustup target add i586-unknown-linux-musl
cargo test --no-default-features --features ish
cargo build --release --target i586-unknown-linux-musl --no-default-features --features ish
cp target/i586-unknown-linux-musl/release/siboot ../ish/bin/siboot-i586
```

Tests use OpenSSL's command-line tool for some certificate tests; GitHub Actions runs the suite on Ubuntu. Third-party notices: [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md).
