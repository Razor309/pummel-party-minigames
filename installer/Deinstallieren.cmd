@echo off
if not exist "%~dp0Dateien\Deinstaller.ps1" goto fehlt
start "" /min "%SystemRoot%\System32\WindowsPowerShell\v1.0\powershell.exe" -NoProfile -STA -ExecutionPolicy Bypass -WindowStyle Hidden -File "%~dp0Dateien\Deinstaller.ps1"
exit /b 0

:fehlt
echo Bitte zuerst die ganze ZIP-Datei entpacken:
echo Rechtsklick auf die ZIP-Datei, dann "Alle extrahieren".
echo Danach "Deinstallieren" aus dem neuen Ordner starten.
pause
exit /b 1
