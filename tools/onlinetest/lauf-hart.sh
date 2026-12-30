#!/bin/bash
# Entwicklung: Lauf mit haerterer Leitung und 6 Bots.  bash lauf-hart.sh <Testordner> "<Minigames>" <Zahl> <erstes>
W="$1"; rm -f "$W"/{host,gast}/laut.txt; echo '60 30 3 20 400' > "$W/leitung.txt"
(sleep 45; PYTHONIOENCODING=utf-8 python wache.py "$W" "$3" 50 > "$W/lauf4.txt" 2>&1) &
bash neu.sh "$W" "$2" 6 "$4"
