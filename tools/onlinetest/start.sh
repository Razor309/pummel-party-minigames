#!/bin/bash
# Entwicklung: startet das Spiel als host oder gast fuer den Online-Test.  bash start.sh host|gast <Testordner>
D="$2/$1"; mkdir -p "$D"; export SteamAppId=880940 SteamGameId=880940 ONLINETEST_DIR="$(cygpath -w "$D")"
cd "/c/Program Files (x86)/Steam/steamapps/common/Pummel Party" && ./PummelParty.exe -screen-fullscreen 0 -screen-width 960 -screen-height 540 -logFile "$(cygpath -w "$D/player.log")"; echo "$1 beendet mit $?"
