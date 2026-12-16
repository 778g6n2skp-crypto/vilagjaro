#!/bin/bash
# usage: runbej5.sh file.html out.txt [places]
F=$1;O=$2;P=${3:-places5.txt}; : > $O
run(){ VJ_FILE=$F timeout 1500 python3 vbejaras.py $1 $2 $3 400 4 2>/dev/null | grep KÉSZ >> $O || echo "KÉSZ $1 HIBA" >> $O; }
while read a b c; do run $a $b $c & if (( $(jobs -r | wc -l) >= 2 )); then wait -n; fi; done < $P; wait
