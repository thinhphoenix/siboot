# siboot for a-Shell and a-Shell mini

The Python build of siboot. a-Shell's own Python runs it; it serves its page in a-Shell's browser and installs AltStore Classic (or a custom IPA) onto the iPhone it runs on. See the [top-level README](../README.md) for install and usage.

## Layout

- `siboot/` — the package: `app.py` (state, install steps, tools), `web.py` / `web.html` (the page and its local API), `catalog.py` (AltStore Classic and Custom), `install.py` (signing and installing), `handoff.py` (what AltStore receives), `device/` (lockdown, pairing, services, WireGuard), `apple/` (sign-in and developer portal), `sign/` (IPA signing), `pairing/`, `sources.py`, `update.py`, `state.py`, `main.py`, `command.py`.
- `bin/siboot.zip` — the packed package. The install line and `siboot update` read this file, checked against the SHA-256 in `install.sh`.
- `install.sh` — the `curl … | sh` install line.
- `tests/` — the test suite.

## Install line

```sh
curl -fsSL https://raw.githubusercontent.com/thinhphoenix/siboot/main/siboot.sh | sh
```

The shared `siboot.sh` at the repository root detects iSH, a-Shell and a-Shell mini and runs the matching installer. `ashell/install.sh` is the a-Shell-only installer and does the same for a-Shell. It unpacks the package into `~/Documents/.siboot/app`, writes the `siboot` command to `~/Documents/bin`, and starts it. Exports go to `~/Documents/siboot`.

## Build and test

```sh
python3 -m pip install cryptography pillow
python3 ashell/build.py
cd ashell && for t in tests/test_*.py; do python3 -I "$t"; done
```

`build.py` builds a deterministic `bin/siboot.zip`, updates the SHA-256 and VERSION in `install.sh`, and checks that the zip imports. Tests are meant to run with Python 3 on a Unix-like system (they use `/bin/dash` and a few POSIX facilities).

## Notes

- a-Shell stops in the background; a Picture in Picture keeps siboot running while you pair.
- Loopback is WireGuard: siboot answers WireGuard at `127.0.0.1:51820` while it runs. Keep siboot open and the tunnel connected.
- `SIBOOT_BASE` overrides the download hosts for a test server; `SIBOOT_NO_START=1` installs without starting.
- Third-party notices: [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md).
