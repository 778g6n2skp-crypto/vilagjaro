#!/bin/bash
# A rögzített tesztadat visszatöltése a repó `tesztadat` ágáról a /home/claude/vjcache mappába.
set -e
D=${VJ_CACHE:-/home/claude/vjcache}
R=$(cd "$(dirname "$0")/.." && git remote get-url origin)
T=$(mktemp -d)
git clone -q --depth 1 --branch tesztadat "$R" "$T"
mkdir -p "$D" && cp -n "$T"/cache/* "$D"/ && rm -rf "$T"
echo "tesztadat: $(ls "$D" | wc -l) fájl itt: $D"
