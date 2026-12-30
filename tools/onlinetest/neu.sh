#!/bin/bash
# Entwicklung: baut das Testwerkzeug, startet Host und Gast neu und verbindet sie.  bash neu.sh <Testordner> "<Minigames mit ;>" <Zahl der Bots> <erstes Minigame>
cd "$(dirname "$0")"; O="$1"; rm -f "$O"/{host,gast}/{befehl,antwort}.txt
powershell -NoProfile -Command 'Get-Process PummelParty -ErrorAction SilentlyContinue | % { [void]$_.CloseMainWindow() }; for($i=0;$i -lt 20 -and (Get-Process PummelParty -ErrorAction SilentlyContinue);$i++){ Start-Sleep -m 500 }'
dotnet build -c Release -v q --nologo 2>&1 | grep -E ' error ' | sort -u | head -5; cp bin/Release/net472/OnlineTest.dll "/c/Program Files (x86)/Steam/steamapps/common/Pummel Party/BepInEx/plugins/OnlineTest/" || exit 1
bash start.sh host "$O" & sleep 3; bash start.sh gast "$O" &
for i in $(seq 40); do sleep 1; [ "$(cat "$O"/{host,gast}/player.log 2>/dev/null | grep -c 'Finished Loading Main Menu')" -ge 2 ] && break; done; sleep 2
{ echo 'ruf UIController.upnpToggle.set_isOn false'; echo "nur $2"; echo 'ruf UIController.HostGame false false'; echo 'zeig UIController.upnpToggle.isOn'; echo 'eingabe an'; } > "$O/host/befehl.txt"; sleep 4
printf 'eingabe an\nbeitreten 127.0.0.2 14300\nwarte 4\nzeig GameManager.PlayerCount\nruf MultiplayerLobbyController.SetSlotReadyState 1 true\n' > "$O/gast/befehl.txt"; sleep 6
{ echo 'zeig GameManager.PossibleMaxPlayers'; echo 'ruf MultiplayerLobbyController.SetLobbyOption MaxPlayers 6'; echo 'warte 1'; echo 'zeig GameManager.LobbyMaxPlayers'; for i in $(seq $3); do echo 'ruf MultiplayerLobbyController.AddAI'; done; echo 'warte 1'; echo 'zeig GameManager.PlayerCount'; echo "spiele $4"; echo 'ruf MultiplayerLobbyController.SetSlotReadyState 0 true'; echo 'warte 1'; echo 'ruf MultiplayerLobbyController.BeginCountdown'; } > "$O/host/befehl.txt"; echo gestartet; wait
