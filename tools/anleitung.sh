#!/bin/bash
# Erzeugt aus workplace/Installationsanleitung.md im Vault das PDF zum Verschicken (daneben).
cd "$(dirname "$0")" || exit 1
V="$(cygpath -m "$USERPROFILE")/Claude/Pauls Vault/1_Projects/[freizeit] Pummel Party modpack/workplace"; T="$(cygpath -m "$(mktemp -d)")"
pandoc "$V/Installationsanleitung.md" -s -M pagetitle="Pummel Party Minigames" --embed-resources -c anleitung.css -o "$T/a.html" || exit 1
sed -i 's/<col style="[^"]*" *\/*>//g' "$T/a.html"
"/c/Program Files (x86)/Microsoft/Edge/Application/msedge.exe" --headless --disable-gpu --user-data-dir="$T/edge" --no-pdf-header-footer --print-to-pdf="$T/a.pdf" "file:///$T/a.html" >/dev/null 2>&1
cp "$T/a.pdf" "$V/Installationsanleitung.pdf" && ls -la "$V/Installationsanleitung.pdf"
