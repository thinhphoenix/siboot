#!/usr/bin/env python3
"""Stamps the built artifacts' SHA-256, size and version into the install
scripts, so the install lines and `siboot update` read the same values the
builds were made from.

    python3 scripts/stamp_builds.py
"""

import hashlib
import os
import re
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))


def stamp(path, sha, size, version):
    with open(path, encoding="utf-8", newline="") as f:
        text = f.read()
    if version is not None:
        text, n = re.subn(r"^VERSION=\S+$", "VERSION=" + version, text, flags=re.M)
        if n != 1:
            sys.exit(f"{path} has no VERSION= line")
    if size is not None:
        text, n = re.subn(r"^SIZE=\d+$", "SIZE=" + str(size), text, flags=re.M)
        if n != 1:
            sys.exit(f"{path} has no SIZE= line")
    text, n = re.subn(r"^SHA256=[0-9a-f]{64}$", "SHA256=" + sha, text, flags=re.M)
    if n != 1:
        sys.exit(f"{path} has no SHA256= line")
    with open(path, "w", encoding="utf-8", newline="\n") as f:
        f.write(text)


def digest(path):
    h = hashlib.sha256()
    with open(path, "rb") as f:
        for block in iter(lambda: f.read(1 << 20), b""):
            h.update(block)
    return h.hexdigest(), os.path.getsize(path)


def rust_version():
    with open(os.path.join(ROOT, "rootshell", "Cargo.toml"), encoding="utf-8") as f:
        m = re.search(r'^version = "([^"]+)"', f.read(), re.M)
    if not m:
        sys.exit("rootshell/Cargo.toml has no version")
    return m.group(1)


def python_version():
    with open(os.path.join(ROOT, "ashell", "siboot", "__init__.py"), encoding="utf-8") as f:
        m = re.search(r'^VERSION = "([^"]+)"', f.read(), re.M)
    if not m:
        sys.exit("ashell/siboot/__init__.py has no VERSION")
    return m.group(1)


def main():
    ish_bin = os.path.join(ROOT, "ish", "bin", "siboot-i586")
    ashell_zip = os.path.join(ROOT, "ashell", "bin", "siboot.zip")
    for path in (ish_bin, ashell_zip):
        if not os.path.isfile(path):
            sys.exit(f"missing build: {path}")

    sha, size = digest(ish_bin)
    version = rust_version()
    stamp(os.path.join(ROOT, "ish", "install.sh"), sha, size, version)
    print(f"iSH     siboot {version}: {size} bytes, SHA-256 {sha}")

    sha, size = digest(ashell_zip)
    version = python_version()
    stamp(os.path.join(ROOT, "ashell", "install.sh"), sha, None, version)
    print(f"a-Shell siboot {version}: {size} bytes, SHA-256 {sha}")


if __name__ == "__main__":
    main()
