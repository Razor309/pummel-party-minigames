# Entfernt unsere Plugins und BepInEx wieder aus dem Spielordner (Windows PowerShell 5.1).
# Liegen dort noch fremde Plugins, bleibt BepInEx mit ihnen stehen. Das Spiel selbst und die Steam-Abos fasst das Skript nicht an.
param([string]$Ordner, [switch]$NurFunktionen)  # NurFunktionen: nur die Funktionen bereitstellen (für test.ps1)
. ([Management.Automation.WildcardPattern]::Escape([IO.Path]::Combine($PSScriptRoot, 'Installer.ps1'))) -NurLaden

function Get-Dateien([string]$Pfad) {
    if ([IO.Directory]::Exists($Pfad)) { [IO.Directory]::GetFiles($Pfad, '*', 'AllDirectories') }
}

# Gibt 'nichts', 'plugins' (BepInEx bleibt wegen fremder Plugins) oder 'alles' zurück.
function Remove-Minigames([string]$Ordner) {
    if (-not (Test-Spielordner $Ordner)) { throw 'In diesem Ordner liegt keine PummelParty.exe.' }
    if (Test-SpielLaeuft $Ordner) { throw 'Pummel Party läuft noch. Beende das Spiel und starte "Deinstallieren" noch einmal.' }
    $wurzel = [IO.Path]::GetFullPath($Ordner).TrimEnd('\')
    $bep = "$wurzel\BepInEx"
    if (-not [IO.Directory]::Exists($bep)) { return 'nichts' }

    # Nur Dateien löschen, die in unserem Paket stehen, dazu die Einstellungen unserer Plugins.
    $archiv = [IO.Compression.ZipFile]::OpenRead((Get-PluginPaket))
    try { $unsere = @($archiv.Entries | Where-Object { $_.Name } | ForEach-Object { "$wurzel\" + $_.FullName.Replace('/', '\') }) } finally { $archiv.Dispose() }
    if ([IO.Directory]::Exists("$bep\config")) { $unsere += [IO.Directory]::GetFiles("$bep\config", 'freizeit.*.cfg') }
    $gefunden = 0
    foreach ($d in $unsere) {
        if (-not [IO.File]::Exists($d)) { continue }
        [IO.File]::Delete($d); $gefunden++
        $eltern = [IO.Path]::GetDirectoryName($d)
        if ($eltern -like '*\plugins\*' -and -not [IO.Directory]::GetFileSystemEntries($eltern).Count) { [IO.Directory]::Delete($eltern) }
    }

    if (@(Get-Dateien "$bep\plugins").Count + @(Get-Dateien "$bep\patchers").Count -or (Get-BepInExVersion $wurzel) -eq '6') {
        return $(if ($gefunden) { 'plugins' } else { 'nichts' })
    }
    # Den Kern zuletzt löschen: Bricht etwas ab, klappt ein zweiter Versuch.
    if ([IO.File]::Exists("$bep\core\BepInEx.dll")) {
        foreach ($n in 'winhttp.dll', 'doorstop_config.ini', '.doorstop_version') { [IO.File]::Delete("$wurzel\$n") }
        $log = "$wurzel\changelog.txt"
        if ([IO.File]::Exists($log) -and [IO.File]::ReadAllText($log) -match 'commits since v5\.') { [IO.File]::Delete($log) }
    }
    foreach ($e in [IO.Directory]::GetFileSystemEntries($bep)) {
        if ([IO.File]::Exists($e)) { [IO.File]::Delete($e) } elseif ([IO.Path]::GetFileName($e) -ne 'core') { [IO.Directory]::Delete($e, $true) }
    }
    [IO.Directory]::Delete($bep, $true)
    return 'alles'
}

function Show-Frage([string]$Text, [string]$Knoepfe = 'OK', [string]$Zeichen = 'Information') {
    return [Windows.Forms.MessageBox]::Show($Text, 'Pummel Party: Minigames entfernen', $Knoepfe, $Zeichen)
}

function Start-Deinstallation([string]$Ordner) {
    if (-not $Ordner) { $Ordner = Find-Spielordner @(Get-SteamOrdner) }
    if (-not $Ordner) {
        $d = New-Object Windows.Forms.FolderBrowserDialog -Property @{ Description = 'Pummel Party wurde nicht gefunden. Wähle den Ordner mit PummelParty.exe.'; ShowNewFolderButton = $false }
        if ($d.ShowDialog() -ne 'OK') { return }
        $Ordner = $d.SelectedPath
    }
    $frage = "Unsere Minigame-Plugins und BepInEx aus diesem Ordner entfernen?`r`n`r`n$Ordner`r`n`r`nAuch die Einstellungen der Plugins werden gelöscht. Pummel Party selbst bleibt installiert. Hast du noch andere Plugins, bleiben sie und BepInEx erhalten."
    if ((Show-Frage $frage 'YesNo' 'Question') -ne 'Yes') { return }
    $text = switch (Remove-Minigames $Ordner) {
        'alles' { 'Die Plugins und BepInEx sind entfernt.' }
        'plugins' { 'Unsere Plugins sind entfernt. BepInEx bleibt, weil noch andere Plugins im Spielordner liegen.' }
        'nichts' { 'Unsere Plugins sind in diesem Ordner nicht installiert. Es wurde nichts entfernt.' }
    }
    $text += "`r`n`r`nDie Minigames selbst kündigst du in Steam: Kollektion öffnen und alle Mods deabonnieren. Kollektion jetzt öffnen?"
    if ((Show-Frage $text 'YesNo') -eq 'Yes') { Start-Process $KollektionInSteam }
}

if (-not $NurFunktionen) {
    try { [Windows.Forms.Application]::EnableVisualStyles(); Start-Deinstallation $Ordner }
    catch { [void](Show-Frage ("Das hat nicht geklappt:`r`n" + $_.Exception.Message) 'OK' 'Warning') }
}
