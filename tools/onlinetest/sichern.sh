#!/bin/bash
# Entwicklung: sichert Protokolle, Mitschriften und Bilder eines Laufs.  bash sichern.sh <Testordner> <Name>
Z="$1/laeufe/$2"; mkdir -p "$Z"/{host,gast}; G="/c/Program Files (x86)/Steam/steamapps/common/Pummel Party/BepInEx"
cp "$G/LogOutput.log" "$Z/bepinex-a.log"; cp "$G/LogOutput.log.1" "$Z/bepinex-b.log"; for r in host gast; do cp "$1/$r"/{spur,antwort}.txt "$1/$r/player.log" "$Z/$r/"; mv "$1/$r"/*.png "$Z/$r/" 2>/dev/null; done; ls "$Z"
