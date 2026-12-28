#!/bin/bash
# Entwicklung: baut das Plugin unter neuem Namen und legt es fuer HotReload ab.  bash dev/neu.sh <Ordner>
cd "$(dirname "$0")/.." || exit 1
dotnet build src/Plugin -c Release -v q --nologo -p:AssemblyName=Autoball_$(date +%H%M%S) -p:OutputPath="$1/bau/" -p:IntermediateOutputPath="obj/hot/" 2>&1 | grep -E ' error ' | sed 's/\[C:.*//' | sort -u && exit 1
cp "$(ls -t "$1"/bau/Autoball_*.dll | head -1)" "$1/neu.dll" && ls -la "$1/neu.dll"
