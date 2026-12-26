#!/bin/sh
# Installs siboot into a Linux environment on iOS (Swipterm's arm64
# container, or a Linux VM in UTM SE) and runs it:
#
#   curl -fsSL https://raw.githubusercontent.com/thinhphoenix/siboot/main/linux/install.sh | sh
#   wget -qO- https://raw.githubusercontent.com/thinhphoenix/siboot/main/linux/install.sh | sh
#
# Where raw.githubusercontent.com is blocked (mainland China, Iran), the same
# script through jsDelivr:
#
#   curl -fsSL https://fastly.jsdelivr.net/gh/thinhphoenix/siboot@main/linux/install.sh | sh
#
# Puts siboot in ~/.siboot/bin/siboot-aarch64 (or siboot-x86_64) and the
# `siboot` command in /usr/local/bin (or ~/.local/bin when not root), and
# runs it. Run it again, or `siboot update`, to update. UTM SE needs two port
# forwards to the VM: 127.0.0.1:51820 (UDP, WireGuard's loopback) and
# 127.0.0.1:49200 (TCP, siboot's page).
set -eu

# Where linux/bin/siboot-<arch> comes from (REPO, BRANCH: siboot update reads
# them too), tried in order: GitHub, then the same file through jsDelivr's
# CDNs. Whichever answers, the copy has to match its SHA-256, so a mirror
# can't change what runs. SIBOOT_BASE replaces the list (one URL, or several).
REPO=thinhphoenix/siboot
BRANCH=main
# The version linux/bin/siboot-<arch> is (My Apps › Updates compares its own
# with it).
VERSION=1.11.1
SOURCES="https://raw.githubusercontent.com/$REPO/$BRANCH/linux
https://fastly.jsdelivr.net/gh/$REPO@$BRANCH/linux
https://gcore.jsdelivr.net/gh/$REPO@$BRANCH/linux
https://cdn.jsdelivr.net/gh/$REPO@$BRANCH/linux"
SOURCES="${SIBOOT_BASE:-$SOURCES}"
# Of bin/siboot-<arch>, updated with it: a download that doesn't match (an
# error page, a cut-off transfer, a stale mirror) is never run. Stamped by
# scripts/stamp_builds.py.
AARCH64_SHA256=6433cd4c2c78c40610136f561c930771f06360c4305ae157b3cd8e0caa9ba194
AARCH64_SIZE=7532032
X86_64_SHA256=7734a5a4b4aaf6cf6351f83a22aa687016b1761ad8bf2363c238f156e66d815a
X86_64_SIZE=8882536

ok() { printf '  \033[1;32m✓\033[0m %s\n' "$1"; }
warn() { printf '  \033[1;33m▲\033[0m %s\n' "$1"; }
fail() {
  printf '  \033[1;31m✗\033[0m %s\n' "$1" >&2
  exit 1
}

case "$(uname -m)" in
  aarch64 | arm64)
    ARCH=aarch64
    SHA256=$AARCH64_SHA256
    SIZE=$AARCH64_SIZE
    ;;
  x86_64 | amd64)
    ARCH=x86_64
    SHA256=$X86_64_SHA256
    SIZE=$X86_64_SIZE
    ;;
  i386 | i486 | i586 | i686 | x86)
    echo "siboot for iSH (32-bit x86) runs inside iSH; in a Linux environment use the arm64 or x86_64 one."
    echo "  Inside iSH: wget -qO- https://raw.githubusercontent.com/$REPO/$BRANCH/ish/install.sh | sh"
    exit 1
    ;;
  *)
    echo "siboot's Linux build runs on aarch64 or x86_64 Linux (Swipterm, UTM SE); this is $(uname -m)."
    exit 1
    ;;
esac

# A connection to a blocked host can hang instead of failing: give up on
# one that sends nothing for 30 seconds.
fetch() {
  if command -v curl > /dev/null 2>&1; then
    curl -fsSL --connect-timeout 20 -y 30 -Y 1 "$1" -o "$2"
  else
    wget -q -T 30 -O "$2" "$1"
  fi
}

host() { printf '%s\n' "$1" | cut -d / -f 3; }
sha() {
  if command -v sha256sum > /dev/null 2>&1; then
    sha256sum "$1" | cut -d ' ' -f 1
  else
    shasum -a 256 "$1" | cut -d ' ' -f 1
  fi
}
megabytes() {
  tenths=$(($1 * 10 / 1048576))
  printf '%d.%d' $((tenths / 10)) $((tenths % 10))
}

DIR="$HOME/.siboot/bin"
BIN="$DIR/siboot-$ARCH"

mkdir -p "$DIR"
if [ -f "$BIN" ] && [ "$(sha "$BIN")" = "$SHA256" ]; then
  ok "siboot is up to date"
else
  got=
  why=
  mismatched=
  for base in $SOURCES; do
    [ -n "$why" ] && warn "$why Trying $(host "$base")."
    echo "  Downloading siboot $VERSION for $ARCH ($(megabytes "$SIZE") MB) from $(host "$base")…"
    rm -f "$BIN.part"
    if fetch "$base/bin/siboot-$ARCH" "$BIN.part"; then
      if [ "$(sha "$BIN.part")" = "$SHA256" ]; then
        got=$base
        break
      fi
      mismatched=1
      why="The copy from $(host "$base") didn't match its checksum."
    else
      why="Couldn't download siboot from $(host "$base")."
    fi
  done
  if [ -z "$got" ]; then
    rm -f "$BIN.part"
    [ -n "$mismatched" ] && fail "The siboot download didn't match its checksum: a new siboot may have just come out. Try again in a few minutes."
    fail "Couldn't download siboot from GitHub or its mirrors. Check the internet connection."
  fi
  chmod 755 "$BIN.part"
  mv -f "$BIN.part" "$BIN"
  ok "siboot downloaded from $(host "$got") and checked"
fi

# The `siboot` command (/usr/local/bin/siboot, else ~/.local/bin/siboot).
"$BIN" install

# The `siboot` command (the wrapper that restarts siboot after an update):
# /usr/local/bin when root, else ~/.local/bin.
RUN=/usr/local/bin/siboot
[ -x "$RUN" ] || RUN="$HOME/.local/bin/siboot"
[ -x "$RUN" ] || RUN="$BIN"

# Piped into sh, stdin is this script, and siboot reads Return from the
# terminal the first time.
if [ -t 0 ]; then
  exec "$RUN" "$@"
elif [ -r /dev/tty ] && (: < /dev/tty) 2> /dev/null; then
  exec "$RUN" "$@" < /dev/tty
else
  exec "$RUN" "$@"
fi
