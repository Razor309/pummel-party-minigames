#!/bin/bash
# Wie anleitung.sh, aber fuer "Installationsanleitung alle Minigames". Der Hinweis "Nur für Daniel" bleibt aus dem PDF draussen.
cd "$(dirname "$0")" || exit 1
V="$(cygpath -m "$USERPROFILE")/Claude/Pauls Vault/1_Projects/[freizeit] Pummel Party modpack/workplace"; T="$(cygpath -m "$(mktemp -d)")"
grep -v '^> \*\*Nur für Daniel' "$V/Installationsanleitung alle Minigames (Entwurf).md" > "$T/a.md"; grep -q 'Nur für Daniel' "$T/a.md" && exit 1
pandoc "$T/a.md" -s -M pagetitle="Pummel Party Minigames" --embed-resources -c anleitung.css -o "$T/a.html" || exit 1
sed -i 's/<col style="[^"]*" *\/*>//g' "$T/a.html"
"/c/Program Files (x86)/Microsoft/Edge/Application/msedge.exe" --headless --disable-gpu --user-data-dir="$T/edge" --no-pdf-header-footer --print-to-pdf="$T/a.pdf" "file:///$T/a.html" >/dev/null 2>&1
cp "$T/a.pdf" "$V/Installationsanleitung alle Minigames.pdf" && ls -la "$V/Installationsanleitung alle Minigames.pdf"
