#!/bin/bash
# Teljes mérés egy paranccsal, a rögzített tesztadaton (élő letöltés nélkül).
# használat: mind.sh CÍMKE [HTML]   → eredmeny/CÍMKE_vilag.txt, eredmeny/CÍMKE_hid.txt, eredmeny/CÍMKE_kep/
T=$1; F=${2:-$(cd "$(dirname "$0")/.." && pwd)/index.html}; cd "$(dirname "$0")"; mkdir -p eredmeny
export VJ_STRICT=1 VJ_SEED=7; : > /tmp/vj_miss.log
bash runworld.sh "$F" "eredmeny/${T}_vilag.txt"
VJ_FILE="$F" timeout 2400 python3 vbridge.py 2>/dev/null | grep '{' > "eredmeny/${T}_hid.txt"
(VJ_FILE="$F" python3 kepsor.py "eredmeny/${T}_kep" buda taban gellert margit lanchid >/dev/null 2>&1 &
 VJ_FILE="$F" python3 kepsor.py "eredmeny/${T}_kep" zermatt tokio lisszabon iowa hongkong >/dev/null 2>&1; wait)
echo "hiányzó tesztadat-kérés: $(sort -u /tmp/vj_miss.log | wc -l)"
echo "kész: $T"
