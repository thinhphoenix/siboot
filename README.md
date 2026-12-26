# siboot

**Sideloading, straight from your iPhone's terminal.** siboot pairs the iPhone with itself, signs **iLoader X, SideStore, LiveContainer + SideStore, Madeira, AltStore Classic or any IPA** with your own Apple Account, installs it on the same iPhone, and hands it what it needs (pairing file, certificate, anisette). No computer, no certificate, no other app to pair with.

siboot is a personal fork of [iamgasgass/sibootX](https://github.com/iamgasgass/sibootX) (MIT), which is a fork of [siboot by FrizzleM](https://github.com/FrizzleM/siboot). Its page follows the design of [iLoader X](https://github.com/iamgasgass/iLoaderX), which is a fork of [SideInstaller](https://github.com/FrizzleM/SideInstaller).

> [!CAUTION]
> **Only run siboot from its official source.**
> siboot asks for your Apple Account email and password. The password goes to Apple's sign-in and nowhere else, and is never saved. Anyone can fork this code, add a line that sends them elsewhere, and pass it around as "siboot". The only official repository is [github.com/thinhphoenix/siboot](https://github.com/thinhphoenix/siboot); the install lines below download from `raw.githubusercontent.com/thinhphoenix/siboot` (or jsDelivr's copy of it, `@thinhphoenix/siboot`). If the address in a line is not `thinhphoenix/siboot`, it is not this siboot.

## What it runs on

| Where | Build |
| --- | --- |
| **iSH** (App Store, free) | Rust binary for iSH's 32-bit x86 Linux: `ish/bin/siboot-i586` |
| **a-Shell** or **a-Shell mini** (App Store, free) | Python package run by a-Shell's own Python: `ashell/bin/siboot.zip` |
| **Swipterm** (arm64 Linux container) | Rust binary for ARM64 Linux: `linux/bin/siboot-aarch64` |
| **UTM SE** (arm64 or x86_64 Linux VM) | `linux/bin/siboot-aarch64` or `linux/bin/siboot-x86_64` |

All run on iOS 27 or later (Swipterm works from iOS 15), on an iPhone or iPad. The Linux builds run inside the guest (Swipterm's container or UTM SE's VM); see **Swipterm and UTM SE** below for the loopback each one needs.

## Requirements

- An iPhone or iPad on **iOS 27 or later**, with Wi-Fi.
- **iSH**, **a-Shell / a-Shell mini** (free on the App Store), **Swipterm**, or **UTM SE** with an arm64 or x86_64 Linux VM.
- **WireGuard** (free on the App Store) for the Loopback tunnel.
- Your Apple Account. A free account works; it is never stored.
- **Developer Mode** on: Settings › Privacy & Security › Developer Mode, then restart. If the switch is not there yet, it appears once siboot is waiting to pair.
- **Wi-Fi only** in this version. Mobile Data Mode is left out for now; WireGuard stops in Airplane Mode and cannot use it. On cellular, share a hotspot from another phone or use a Wi-Fi network.

## Install

One installer for every shell: `siboot.sh` detects iSH, a-Shell / a-Shell mini or a Linux guest (Swipterm, UTM SE), downloads the matching build, checks its SHA-256 and starts siboot.

**Any shell with `curl`** (a-Shell, a-Shell mini, or iSH after `apk add curl`):

```sh
curl -fsSL https://raw.githubusercontent.com/thinhphoenix/siboot/main/siboot.sh | sh
```

**iSH** (`curl` is not installed by default there; busybox `wget` is):

```sh
wget -qO- https://raw.githubusercontent.com/thinhphoenix/siboot/main/siboot.sh | sh
```

**Swipterm, or a Linux VM (UTM SE, arm64 or x86_64):**

```sh
curl -fsSL https://raw.githubusercontent.com/thinhphoenix/siboot/main/linux/install.sh | sh
```

`linux/install.sh` works on its own too (no `siboot.sh` needed); it installs to `~/.siboot/bin/siboot-aarch64` or `siboot-x86_64` and the `siboot` command to `/usr/local/bin` (or `~/.local/bin` when not root).

Where `raw.githubusercontent.com` is blocked, the same single file comes from jsDelivr:

```sh
curl -fsSL https://fastly.jsdelivr.net/gh/thinhphoenix/siboot@main/siboot.sh | sh
# or in iSH:
wget -qO- https://fastly.jsdelivr.net/gh/thinhphoenix/siboot@main/siboot.sh | sh
```

The line installs siboot, checks its SHA-256, and starts it. Later, type `siboot` in the terminal. The platform-specific installers (`ish/install.sh`, `ashell/install.sh`, `linux/install.sh`) still exist and do the same for one platform.

## Swipterm and UTM SE

Both run siboot in a Linux guest on the same iPhone; the page still opens in Safari at `http://127.0.0.1:...`, and WireGuard is the loopback to the iPhone's developer services, as on iSH.

- **Swipterm:** run the Linux install line above in the container (arm64 Linux). Swipterm mirrors the container's `127.0.0.1` ports to the iPhone's loopback by itself, so WireGuard's `127.0.0.1:51820` and the siboot page work with nothing else to set up. Use `linux/install.sh` or `siboot.sh`; `siboot` then runs in the container and prints the page's link (OSC 8) and URL.
- **UTM SE:** boot an arm64 or x86_64 Linux VM, then give it two port forwards on the iPhone's loopback (`127.0.0.1`):

  | Host (iPhone) | Guest (VM) | Protocol | For |
  | --- | --- | --- | --- |
  | 127.0.0.1:51820 | 51820 | UDP | WireGuard's Loopback (`Endpoint 127.0.0.1:51820` in `Loopback.conf`) |
  | 127.0.0.1:49200 | 49200 | TCP | siboot's page in Safari |

  In UTM SE: VM Settings › Network › **Emulated VLAN** (with port forwarding), add both forwards. In the VM run the Linux install line (or `siboot` if installed); siboot listens on `127.0.0.1:49200` by default for Linux (set `SIBOOT_PORT` to choose another, and forward the same port). Open the printed `http://127.0.0.1:49200/<key>/` link in Safari on the iPhone. Emulated VLAN NAT carries the guest's connection to `10.7.0.1` through the iPhone's WireGuard tunnel; if pairing can't find the iPhone, use Tools › Pairing › Import pairing file.
- **iOS 26 and older:** on-device pairing (Developer Mode's "Pair with siboot") needs iOS 27. Below that, import a pairing file in Tools › Pairing, as on iSH.

## Turn on Loopback (WireGuard)

siboot reaches the iPhone's own developer services through a VPN that hands connections for `10.7.0.1` back to the iPhone. This fork uses WireGuard:

1. Install **WireGuard** from the App Store.
2. In siboot's **Turn on Loopback** popup (or Settings › iPhone › **Set up Loopback**), tap **Save Loopback.conf**.
3. In WireGuard, tap **+ → Create from file or archive**, pick `Loopback.conf` from Files, and turn on the tunnel.
4. Go back to siboot.

Notes:

- WireGuard works only while **siboot is running**: siboot answers the tunnel itself at `127.0.0.1:51820`.
- **iSH:** set Location for iSH to **Always** so it keeps running behind Safari and Settings.
- **a-Shell / a-Shell mini:** a Picture in Picture keeps it running while you pair.
- **Swipterm / UTM SE:** keep the terminal (or VM) in front where iOS lets it run; a VM may pause when UTM SE is in the background.
- iOS connects **one VPN at a time**. Do not enable Clash Mi, Clash Meta, another proxy VPN, or a second WireGuard tunnel at the same time.
- Join **Wi-Fi**. WireGuard stops in Airplane Mode, so mobile data needs a Wi-Fi hotspot or, later, a different loopback.

## Use it

1. **Run siboot** with the install line above (or type `siboot`). Tap **Allow** when the terminal asks for the local network.
2. **Pair the first time only.** Tap **Start pairing**. In **Settings › Privacy & Security › Developer Mode**, scroll to the bottom, tap **Pair with siboot**, and enter your passcode and the 6-digit code siboot shows. Go back to the terminal.
3. **Sign in** with your Apple Account email, password and verification code. siboot keeps the sign-in token Apple returns, never the password.
4. **Install:** pick the app on the Install tab — **iLoader X, SideStore, LiveContainer + SideStore, Madeira, AltStore Classic** or **Custom .ipa** (Files or a link) — and tap **Install**.
5. **Trust it** the first time in Settings › General › VPN & Device Management.
6. **Open the app you installed.** It is handed what it needs: iLoader X is paired and gets siboot's certificate; SideStore and LiveContainer + SideStore get the pairing file, anisette server and certificate; AltStore Classic gets `Documents/ALTPairingFile.plist` for Remote AltServer. For AltStore, if Remote AltServer does not work with the current loopback, keep using **My Apps › Refresh** in siboot for the apps siboot installed.

A free Apple Account's apps expire after **7 days**; **My Apps › Refresh** renews them. A paid developer team's apps last a year.

## Commands

| Command | What it does |
| --- | --- |
| `siboot` | Opens siboot (or shows the page of the one already running). |
| `siboot refresh` | Refreshes every app siboot installed and answers in one line, for Shortcuts. |
| `siboot refresh BUNDLE-ID` | Refreshes one app by its bundle ID. |
| `siboot openjit APP` | Opens an app with JIT attached (optional script: detach, universal, legacy, geode, macios). |
| `siboot install IPA` | Signs and installs an IPA from an https link or a file, as Custom does. |
| `siboot update` | Puts the published build in place of this one. |
| `siboot log` | Prints siboot's log, to share when something fails. |
| `siboot --version` | Prints its version. |

## What this fork changes

- **Install targets:** the same default apps as siboot X — **iLoader X, SideStore, LiveContainer + SideStore, Madeira, AltStore Classic** — and **Custom .ipa**.
- **One installer:** `siboot.sh` in the repository root detects iSH, a-Shell or a-Shell mini and installs the right build.
- **Name:** "siboot X" becomes **siboot**; the command is `siboot`, state lives in `~/.siboot` (iSH) or `Documents/.siboot` (a-Shell), and exported files go to `Documents/siboot`.
- **Loopback:** WireGuard is the documented loopback. Mobile Data Mode code is inherited from upstream but is not part of this release.
- **Sources:** iLoader X's built-in source is gone; SideStore's, AltStore's and LiveContainer + SideStore's sources are suggested, and any AltSource can be added.
- **Builds:** `.github/workflows/build.yml` builds both platforms, runs the test suites, and commits updated artifacts plus their SHA-256, size and version in the install scripts.

## Building and testing

**UI (React + Glisse):** the frontend lives in `ui/`. It is bundled with **Bun's built-in bundler** (`Bun.build` in `ui/build.ts`) — no Vite or standalone esbuild dependency. `bun run build` writes `ui/dist/app.js` and `ui/dist/app.css`, copies them into `ashell/siboot/assets/` (packed into the Python zip) and Rust embeds them with `include_bytes!`.

```sh
cd ui
bun install
bun run typecheck
bun run build      # ui/dist + ashell/siboot/assets/app.{js,css}
bun run preview    # mock-state preview on http://127.0.0.1:8788 (also /ashell)
                   # /demo/<name> shows popup states: signin, code, choice, pairq, paircode, pairwait, loopback, rundone, runerror, mobile (add -ashell for a-Shell)
```

The new React + Glisse page is the default (iSH and a-Shell). Set `SIBOOT_UI=legacy` (or `old` / `0` / `false`) to serve the old `web.html` page as a fallback; it stays until the new page has been checked on a real iPhone. The new page uses its own CSP (`script-src 'self'`, no inline script); styles may be inline for Glisse.

**iSH (Rust):**

```sh
rustup target add i586-unknown-linux-musl
cd rootshell
cargo test --no-default-features --features ish
cargo build --release --target i586-unknown-linux-musl --no-default-features --features ish
cp target/i586-unknown-linux-musl/release/siboot ../ish/bin/siboot-i586
python3 ../scripts/stamp_builds.py
```

**Linux guests (Swipterm, UTM SE):**

```sh
rustup target add aarch64-unknown-linux-musl x86_64-unknown-linux-musl
cd rootshell
cargo test --no-default-features --features linux
cargo build --release --target aarch64-unknown-linux-musl --no-default-features --features linux
cargo build --release --target x86_64-unknown-linux-musl --no-default-features --features linux
mkdir -p ../linux/bin
cp target/aarch64-unknown-linux-musl/release/siboot ../linux/bin/siboot-aarch64
cp target/x86_64-unknown-linux-musl/release/siboot ../linux/bin/siboot-x86_64
python3 ../scripts/stamp_builds.py
```

**a-Shell (Python):**

```sh
python3 -m pip install cryptography pillow
python3 ashell/build.py        # builds ashell/bin/siboot.zip and updates ashell/install.sh
cd ashell && for t in tests/test_*.py; do python3 -I "$t"; done
```

`scripts/stamp_builds.py` writes the builds' SHA-256, size and version into `ish/install.sh`, `ashell/install.sh` and `linux/install.sh` (one binary per CPU for Linux) and `siboot.sh`. Pushing to `main` makes GitHub Actions rebuild, test and commit them.

If you rename the GitHub repository or owner, update `thinhphoenix/siboot` in `siboot.sh`, `ish/install.sh`, `ashell/install.sh`, `linux/install.sh`, `rootshell/src/update.rs`, `ashell/siboot/__init__.py`, `ashell/siboot/command.py`, this README, and the workflow does the rest.

## Security

- **Your Apple Account goes only to Apple.** The password is sent to Apple's sign-in and nowhere else, and is never saved.
- **No server, no analytics.** siboot talks to Apple and to the IPA's download host (for AltStore, `apps.altstore.io`).
- **Checked before running.** The install lines verify `siboot-i586` and `siboot.zip` against the SHA-256 they carry; `siboot update` verifies the downloaded build against the SHA-256 in the published `install.sh`.
- **Pairing files are credentials.** Do not share a pairing file or a `.p12`.
- **Only run siboot from this repository.** Forks can change where the Apple ID and password go.

## Credits and license

MIT. See the `THIRD_PARTY_NOTICES.md` files for upstream notices. Thanks to:

- [siboot X](https://github.com/iamgasgass/sibootX) by iamgasgass, which this fork starts from
- [siboot](https://github.com/FrizzleM/siboot) by FrizzleM
- [iLoader X](https://github.com/iamgasgass/iLoaderX) and [SideInstaller](https://github.com/FrizzleM/SideInstaller)
- [BariStore](https://github.com/barismd/BariStore), [idevice](https://github.com/jkcoxson/idevice), [StikDebug](https://github.com/StephenDev0/StikDebug)
- AltStore Classic, [iSH](https://github.com/ish-app/ish), [a-Shell](https://github.com/holzschu/a-shell), [Swipterm](https://github.com/swipt-automation/Swipterm), [UTM SE](https://github.com/utmapp/UTM)
