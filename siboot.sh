#!/bin/sh
# siboot installer for iSH, a-Shell, a-Shell mini (App Store), and Linux
# guests on iOS: Swipterm, or a Linux VM in UTM SE.
#
# One line for every shell that has curl:
#   curl -fsSL https://raw.githubusercontent.com/thinhphoenix/siboot/main/siboot.sh | sh
# iSH has no curl by default; there use wget:
#   wget -qO- https://raw.githubusercontent.com/thinhphoenix/siboot/main/siboot.sh | sh
#
# It detects the terminal and installs its build:
#   a-Shell / a-Shell mini -> ashell/bin/siboot.zip (the Python package)
#   iSH                    -> ish/bin/siboot-i586 (the 32-bit x86 Linux binary)
#   Linux (Swipterm, UTM SE) -> linux/bin/siboot-aarch64 or siboot-x86_64
# Where raw.githubusercontent.com is blocked, the same file comes from jsDelivr:
#   https://fastly.jsdelivr.net/gh/thinhphoenix/siboot@main/siboot.sh
# SIBOOT_BASE replaces the download hosts (tests); SIBOOT_NO_START=1 installs
# without starting siboot (a-Shell only).
REPO=thinhphoenix/siboot
BRANCH=main

if [ "$TERM_PROGRAM" = "a-Shell" ]; then
  # ------------------------------------------------------------ a-Shell / mini
  # Within a-Shell's limits: no exit, no cd, no heredoc, no python3 -c (see
  # ashell/install.sh). The script runs in dash as it arrives over the pipe.
  ASHELL_VERSION=2.11.0
  ASHELL_SHA256=659b46381da4443d845edff6032fcdc3b5046bb63eaf8fd5780afa83ff7e1ae4
  FILE=ashell/bin/siboot.zip
  BASES="${SIBOOT_BASE:-https://raw.githubusercontent.com/$REPO/$BRANCH https://cdn.jsdelivr.net/gh/$REPO@$BRANCH https://fastly.jsdelivr.net/gh/$REPO@$BRANCH https://gcore.jsdelivr.net/gh/$REPO@$BRANCH}"
  DOCS="$HOME/Documents"
  WORK="$DOCS/.siboot/install"
  ok=1
  installed=0
  rm -rf "$WORK"
  if ! mkdir -p "$WORK" "$DOCS/bin" 2>/dev/null; then
    echo "siboot can't write in $DOCS."
    ok=0
  fi
  if [ "$ok" = 1 ]; then
    # check.py: the SHA-256 checked, then the build put in place (siboot's
    # modules an earlier run left loaded in a-Shell's Python let go first).
    # Written with dash's own printf: a heredoc fed to cat, an a-Shell
    # command, read the terminal instead, and the line hung (2026-12-01).
    printf '%s\n' \
      'import hashlib' \
      'import sys' \
      '' \
      'path, want, done, base = sys.argv[1:5]' \
      'host = base.split("://")[-1].split("/")[0]' \
      'try:' \
      '    with open(path, "rb") as f:' \
      '        data = f.read()' \
      'except OSError:' \
      '    data = b""' \
      'if not data:' \
      '    print("No answer from %s; trying the next." % host)' \
      'elif hashlib.sha256(data).hexdigest() != want:' \
      '    print("The copy from %s is not the build this install line carries." % host)' \
      'else:' \
      '    for name in [m for m in sys.modules if m == "siboot" or m.startswith("siboot.")]:' \
      '        del sys.modules[name]' \
      '    sys.path.insert(0, path)' \
      '    from siboot import update' \
      '    version = update.place(path, want)' \
      '    with open(done, "w") as f:' \
      '        f.write(version)' \
      '    print("siboot %s is installed." % version)' \
      > "$WORK/check.py"
    echo "Downloading siboot $ASHELL_VERSION..."
    # Each copy is checked, and the next host tried, by what check.py leaves
    # (the done file), not by exit statuses.
    for base in $BASES; do
      if [ ! -f "$WORK/done" ]; then
        rm -f "$WORK/siboot.zip"
        curl -fsSL --connect-timeout 20 -o "$WORK/siboot.zip" "$base/$FILE"
        python3 "$WORK/check.py" "$WORK/siboot.zip" "$ASHELL_SHA256" "$WORK/done" "$base"
      fi
    done
    if [ -f "$WORK/done" ]; then
      installed=1
      echo "Next time, just type siboot."
      echo ""
    else
      echo "Couldn't download siboot. Check the internet"
      echo "connection, wait a few minutes after an"
      echo "update, and paste the line again."
    fi
    rm -rf "$WORK"
  fi
  if [ "$installed" = 1 ] && [ -z "$SIBOOT_NO_START" ]; then
    python3 "$DOCS/bin/siboot"
  fi

elif uname -m | grep -Eq '^(i[3-6]86|x86)$'; then
  # ------------------------------------------------------------------------- iSH
  set -eu
  # Where ish/bin/siboot-i586 comes from (the binary's own update reads REPO
  # and BRANCH too), tried in order: GitHub, then jsDelivr's CDNs. Whichever
  # answers, the copy has to match ISH_SHA256, so a mirror can't change what runs.
  ISH_VERSION=1.11.2
  ISH_SHA256=3eb7e30130e93be6ff1b306c52b229c359004e8e169764b0b10ba295f83ba8a4
  ISH_SIZE=8465980
  SOURCES="https://raw.githubusercontent.com/$REPO/$BRANCH/ish
https://fastly.jsdelivr.net/gh/$REPO@$BRANCH/ish
https://gcore.jsdelivr.net/gh/$REPO@$BRANCH/ish
https://cdn.jsdelivr.net/gh/$REPO@$BRANCH/ish"
  SOURCES="${SIBOOT_BASE:-$SOURCES}"
  DIR="$HOME/.siboot/bin"
  BIN="$DIR/siboot-i586"

  ok() { printf '  \033[1;32m✓\033[0m %s\n' "$1"; }
  warn() { printf '  \033[1;33m▲\033[0m %s\n' "$1"; }
  fail() {
    printf '  \033[1;31m✗\033[0m %s\n' "$1" >&2
    exit 1
  }

  # A connection to a blocked host can hang instead of failing: give up on
  # one that sends nothing for 30 seconds. iSH has busybox wget; curl when
  # it's been added (apk add curl).
  fetch() {
    if command -v curl > /dev/null 2>&1; then
      curl -fsSL --connect-timeout 20 -y 30 -Y 1 "$1" -o "$2"
    else
      wget -q -T 30 -O "$2" "$1"
    fi
  }

  host() { printf '%s\n' "$1" | cut -d / -f 3; }
  sha() { sha256sum "$1" | cut -d ' ' -f 1; }
  megabytes() {
    tenths=$(($1 * 10 / 1048576))
    printf '%d.%d' $((tenths / 10)) $((tenths % 10))
  }

  mkdir -p "$DIR"
  if [ -f "$BIN" ] && [ "$(sha "$BIN")" = "$ISH_SHA256" ]; then
    ok "siboot is up to date"
  else
    got=
    why=
    mismatched=
    for base in $SOURCES; do
      [ -n "$why" ] && warn "$why Trying $(host "$base")."
      echo "  Downloading siboot $ISH_VERSION ($(megabytes "$ISH_SIZE") MB) from $(host "$base")…"
      rm -f "$BIN.part"
      if fetch "$base/bin/siboot-i586" "$BIN.part"; then
        if [ "$(sha "$BIN.part")" = "$ISH_SHA256" ]; then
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
      fail "Couldn't download siboot from GitHub or its mirrors. Check the internet connection. Where GitHub is blocked, turn on a VPN that reaches it and run this again."
    fi
    chmod 755 "$BIN.part"
    mv -f "$BIN.part" "$BIN"
    ok "siboot downloaded from $(host "$got") and checked"
  fi

  # The `siboot` command (/usr/local/bin/siboot): iSH's shell runs as root.
  "$BIN" install

  # Piped into sh, stdin is this script, and siboot reads Return from the
  # terminal the first time.
  if [ -t 0 ]; then
    exec /usr/local/bin/siboot "$@"
  elif [ -r /dev/tty ] && (: < /dev/tty) 2> /dev/null; then
    exec /usr/local/bin/siboot "$@" < /dev/tty
  else
    exec /usr/local/bin/siboot "$@"
  fi

elif [ "$(uname -s)" = "Linux" ] && uname -m | grep -Eq '^(aarch64|arm64|x86_64|amd64)$'; then
  # ------------------------------------------------- Linux (Swipterm, UTM SE)
  set -eu
  # Where linux/bin/siboot-<arch> comes from (the binary's own update reads
  # REPO and BRANCH too). Whichever mirror answers, the copy has to match its
  # SHA-256, so a mirror can't change what runs.
  LINUX_VERSION=1.11.2
  LINUX_AARCH64_SHA256=641894602c4141b243707f53aeb17e9002c52570a552d9afe47ddb7f99be0105
  LINUX_AARCH64_SIZE=7569600
  LINUX_X86_64_SHA256=1147a75baff3ce1720d847c62ff59218964c29ab100df5cdc636fb94c5ca20ce
  LINUX_X86_64_SIZE=8926376
  case "$(uname -m)" in
    aarch64 | arm64) ARCH=aarch64; LINUX_SHA256=$LINUX_AARCH64_SHA256; LINUX_SIZE=$LINUX_AARCH64_SIZE ;;
    *) ARCH=x86_64; LINUX_SHA256=$LINUX_X86_64_SHA256; LINUX_SIZE=$LINUX_X86_64_SIZE ;;
  esac
  SOURCES="https://raw.githubusercontent.com/$REPO/$BRANCH/linux
https://fastly.jsdelivr.net/gh/$REPO@$BRANCH/linux
https://gcore.jsdelivr.net/gh/$REPO@$BRANCH/linux
https://cdn.jsdelivr.net/gh/$REPO@$BRANCH/linux"
  SOURCES="${SIBOOT_BASE:-$SOURCES}"
  DIR="$HOME/.siboot/bin"
  BIN="$DIR/siboot-$ARCH"

  ok() { printf '  \033[1;32m✓\033[0m %s\n' "$1"; }
  warn() { printf '  \033[1;33m▲\033[0m %s\n' "$1"; }
  fail() {
    printf '  \033[1;31m✗\033[0m %s\n' "$1" >&2
    exit 1
  }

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

  mkdir -p "$DIR"
  if [ -f "$BIN" ] && [ "$(sha "$BIN")" = "$LINUX_SHA256" ]; then
    ok "siboot is up to date"
  else
    got=
    why=
    mismatched=
    for base in $SOURCES; do
      [ -n "$why" ] && warn "$why Trying $(host "$base")."
      echo "  Downloading siboot $LINUX_VERSION for $ARCH ($(megabytes "$LINUX_SIZE") MB) from $(host "$base")…"
      rm -f "$BIN.part"
      if fetch "$base/bin/siboot-$ARCH" "$BIN.part"; then
        if [ "$(sha "$BIN.part")" = "$LINUX_SHA256" ]; then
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

  # The `siboot` command (/usr/local/bin, else ~/.local/bin).
  "$BIN" install

  RUN=/usr/local/bin/siboot
  [ -x "$RUN" ] || RUN="$HOME/.local/bin/siboot"
  [ -x "$RUN" ] || RUN="$BIN"

  if [ -t 0 ]; then
    exec "$RUN" "$@"
  elif [ -r /dev/tty ] && (: < /dev/tty) 2> /dev/null; then
    exec "$RUN" "$@" < /dev/tty
  else
    exec "$RUN" "$@"
  fi

else
  echo "siboot runs in iSH, a-Shell, a-Shell mini, or a Linux guest on iOS (Swipterm, UTM SE)."
  echo "This terminal reports $(uname -s) $(uname -m). Open one of them and paste:"
  echo "  wget -qO- https://raw.githubusercontent.com/$REPO/$BRANCH/siboot.sh | sh   # iSH, Swipterm, UTM SE"
  echo "  curl -fsSL https://raw.githubusercontent.com/$REPO/$BRANCH/siboot.sh | sh # a-Shell, a-Shell mini"
fi
