#!/bin/bash
# Entwicklung: baut das Plugin unter neuem Namen und legt es fuer HotReload ab.  bash tools/autoball-dev/neu.sh <Ordner>
cd "$(dirname "$0")/../../plugins/sideswipe-plugin" || exit 1
name=Autoball_$(date +%H%M%S)
dotnet build src/Plugin -c Release -v q --nologo -p:AssemblyName=$name -p:OutputPath="$1/bau/" -p:IntermediateOutputPath="obj/hot/" > "$1/bau.log" 2>&1 \
  || { grep -E ' error ' "$1/bau.log" | sed 's/\[C:.*//' | sort -u; exit 1; }
cp "$1/bau/$name.dll" "$1/neu.dll" && echo "$name bereit"
