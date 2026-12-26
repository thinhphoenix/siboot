#!/usr/bin/env python3
"""Stamps the built artifacts' SHA-256, size and version into the install
scripts (and the shared siboot.sh), so the install lines and `siboot update`
read the same values the builds were made from.

    python3 scripts/stamp_builds.py
"""

import hashlib
import os
import re
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))


def stamp_vars(path, values, numeric=()):
    """Set `NAME=value` lines in `path` for each name in `values`."""
    with open(path, encoding="utf-8", newline="") as f:
        text = f.read()
    for name, value in values.items():
        pattern = r"^([ \t]*)%s=[0-9a-f]{64}$" % re.escape(name) if name.endswith("SHA256") else (
            r"^([ \t]*)%s=\d+$" % re.escape(name) if name in numeric else r"^([ \t]*)%s=\S+$" % re.escape(name))
        text, n = re.subn(pattern, lambda m, n=name, v=value: "%s%s=%s" % (m.group(1), n, v), text, flags=re.M)
        if n != 1:
            sys.exit("%s has no %s= line" % (path, name))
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
    linux_arm = os.path.join(ROOT, "linux", "bin", "siboot-aarch64")
    linux_x86 = os.path.join(ROOT, "linux", "bin", "siboot-x86_64")
    for path in (ish_bin, ashell_zip, linux_arm, linux_x86):
        if not os.path.isfile(path):
            sys.exit("missing build: %s" % path)

    ish_sha, ish_size = digest(ish_bin)
    ish_version = rust_version()
    stamp_vars(os.path.join(ROOT, "ish", "install.sh"),
               {"SHA256": ish_sha, "SIZE": ish_size, "VERSION": ish_version}, numeric=("SIZE",))
    print("iSH     siboot %s: %d bytes, SHA-256 %s" % (ish_version, ish_size, ish_sha))

    linux_version = rust_version()
    arm_sha, arm_size = digest(linux_arm)
    x86_sha, x86_size = digest(linux_x86)
    stamp_vars(os.path.join(ROOT, "linux", "install.sh"),
               {"VERSION": linux_version,
                "AARCH64_SHA256": arm_sha, "AARCH64_SIZE": arm_size,
                "X86_64_SHA256": x86_sha, "X86_64_SIZE": x86_size},
               numeric=("AARCH64_SIZE", "X86_64_SIZE"))
    print("Linux arm64  siboot %s: %d bytes, SHA-256 %s" % (linux_version, arm_size, arm_sha))
    print("Linux x86_64 siboot %s: %d bytes, SHA-256 %s" % (linux_version, x86_size, x86_sha))

    ashell_sha, ashell_size = digest(ashell_zip)
    ashell_version = python_version()
    stamp_vars(os.path.join(ROOT, "ashell", "install.sh"),
               {"SHA256": ashell_sha, "VERSION": ashell_version})
    print("a-Shell siboot %s: %d bytes, SHA-256 %s" % (ashell_version, ashell_size, ashell_sha))

    stamp_vars(os.path.join(ROOT, "siboot.sh"), {
        "ISH_SHA256": ish_sha, "ISH_SIZE": ish_size, "ISH_VERSION": ish_version,
        "ASHELL_SHA256": ashell_sha, "ASHELL_VERSION": ashell_version,
        "LINUX_VERSION": linux_version,
        "LINUX_AARCH64_SHA256": arm_sha, "LINUX_AARCH64_SIZE": arm_size,
        "LINUX_X86_64_SHA256": x86_sha, "LINUX_X86_64_SIZE": x86_size,
    }, numeric=("ISH_SIZE", "LINUX_AARCH64_SIZE", "LINUX_X86_64_SIZE"))
    print("siboot.sh stamped")


if __name__ == "__main__":
    main()
