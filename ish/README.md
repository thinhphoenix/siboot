# siboot for iSH

The iSH build of siboot: a static 32-bit x86 Linux binary built from the Rust source in [`../rootshell`](../rootshell) with `--features ish`. It runs inside iSH (App Store) on an iPhone and installs AltStore Classic (or a custom IPA) onto that same iPhone. See the [top-level README](../README.md) for install and usage.

## Files

- `bin/siboot-i586` — the built binary.
- `install.sh` — the `wget … | sh` install line. It downloads the binary, checks it against the SHA-256 and size it carries, puts it in `~/.siboot/bin/siboot-i586`, writes `/usr/local/bin/siboot`, and runs it.
- `README.md` — this file.

## Install line

```sh
wget -qO- https://raw.githubusercontent.com/thinhphoenix/siboot/main/siboot.sh | sh
```

The shared `siboot.sh` at the repository root detects iSH, a-Shell and a-Shell mini and runs the matching installer. `ish/install.sh` is the iSH-only installer and does the same for iSH. It downloads the binary, checks it against the SHA-256 and size it carries, puts it in `~/.siboot/bin/siboot-i586`, writes `/usr/local/bin/siboot`, and runs it.

## Build and test

From the repository root, on Linux:

```sh
rustup target add i586-unknown-linux-musl
cd rootshell
cargo test --no-default-features --features ish
cargo build --release --target i586-unknown-linux-musl --no-default-features --features ish
cp target/i586-unknown-linux-musl/release/siboot ../ish/bin/siboot-i586
cd .. && python3 scripts/stamp_builds.py
```

The i586 build uses x87 instead of SSE, and portable crypto backends (see `rootshell/.cargo/config.toml`), because iSH emulates only part of SSE2. `scripts/stamp_builds.py` writes the new SHA-256 and size into `install.sh`.

## Notes

- iSH runs as root and uses 32-bit x86 Linux; the installer refuses to run on other architectures and points to the a-Shell line instead.
- Keep Location for iSH on **Always** so siboot keeps running behind Safari and Settings.
- Loopback is WireGuard, answered by siboot itself while it runs at `127.0.0.1:51820`.
- `SIBOOT_BASE` overrides the download hosts for a test server.
