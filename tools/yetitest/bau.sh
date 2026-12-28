#!/bin/bash
# Entwicklung: baut den Testspieler und legt ihn fuer den HotReload-Lader ab.  bash bau.sh <HotReload-Ordner> <Ordner fuer Messwerte>
cd "$(dirname "$0")" || exit 1; mkdir -p "$2/src"; n=YetiTest_$(date +%H%M%S); sed "s#@DIR@#$2#" YetiTest.cs > "$2/src/YetiTest.cs"; cp yetitest.csproj "$2/src/"
dotnet build "$2/src/yetitest.csproj" -c Release -v q --nologo -p:AssemblyName=$n -p:GameDir="C:\Program Files (x86)\Steam\steamapps\common\Pummel Party" -p:OutputPath="$2/bau/" > "$2/bau.log" 2>&1 || { grep -E ' error ' "$2/bau.log" | sort -u | head; exit 1; }
cp "$2/bau/$n.dll" "$1/neu.dll" && echo "$n bereit"
