# Installationsassistent für unsere Pummel-Party-Minigames (Windows PowerShell 5.1).
# Legt nur Dateien im Spielordner ab: BepInEx (feste Version, geprüfte Prüfsumme) und das neueste Plugin-Paket, beides von GitHub.
param([string]$Spielordner, [switch]$NurLaden)  # NurLaden: nur die Funktionen bereitstellen (für test.ps1)
$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.Windows.Forms, System.Drawing, System.IO.Compression, System.IO.Compression.FileSystem

$script:AppId = '880940'
$script:Kollektion = 'https://steamcommunity.com/sharedfiles/filedetails/?id=3864942650'
$script:KollektionInSteam = 'steam://url/CommunityFilePage/3864942650'
$script:BepVersion = '5.4.23.5'
$script:BepUrl = 'https://github.com/BepInEx/BepInEx/releases/download/v5.4.23.5/BepInEx_win_x64_5.4.23.5.zip'
$script:BepSha256 = '82f9878551030f54657792c0740d9d51a09500eeae1fba21106b0c441e6732c4'
$script:PluginUrl = 'https://github.com/Razor309/pummel-party-autoball-plugin/releases/latest/download/Minigame-Plugins.zip'

function Test-Spielordner([string]$Ordner) {
    return [bool]($Ordner -and [IO.File]::Exists([IO.Path]::Combine($Ordner, 'PummelParty.exe')))
}

function Get-SteamOrdner {
    foreach ($q in @(@('HKCU:\Software\Valve\Steam', 'SteamPath'), @('HKLM:\SOFTWARE\WOW6432Node\Valve\Steam', 'InstallPath'))) {
        try { (Get-ItemProperty -LiteralPath $q[0] -Name $q[1]).($q[1]).Replace('/', '\') } catch { }
    }
}

# Sucht das Spiel in allen Steam-Bibliotheken, auch auf anderen Laufwerken.
function Find-Spielordner([string[]]$SteamOrdner) {
    foreach ($steam in $SteamOrdner) {
        $bibliotheken = @($steam)
        $vdf = [IO.Path]::Combine($steam, 'steamapps\libraryfolders.vdf')
        if ([IO.File]::Exists($vdf)) {
            $bibliotheken += [regex]::Matches([IO.File]::ReadAllText($vdf), '"path"\s+"([^"]+)"') | ForEach-Object { $_.Groups[1].Value.Replace('\\', '\') }
        }
        foreach ($b in $bibliotheken) {
            $name = 'Pummel Party'
            $acf = [IO.Path]::Combine($b, "steamapps\appmanifest_$AppId.acf")
            if ([IO.File]::Exists($acf)) {
                $m = [regex]::Match([IO.File]::ReadAllText($acf), '"installdir"\s+"([^"]+)"')
                if ($m.Success) { $name = $m.Groups[1].Value }
            }
            $ordner = [IO.Path]::Combine($b, 'steamapps\common', $name)
            if (Test-Spielordner $ordner) { return $ordner }
        }
    }
}

function Test-SpielLaeuft([string]$Ordner) {
    $exe = [IO.Path]::GetFullPath([IO.Path]::Combine($Ordner, 'PummelParty.exe'))
    foreach ($p in @(Get-Process -Name PummelParty -ErrorAction SilentlyContinue)) {
        if (-not $p.Path -or $p.Path -eq $exe) { return $true }
    }
    return $false
}

function Get-BepInExVersion([string]$Ordner) {
    $kern = [IO.Path]::Combine($Ordner, 'BepInEx\core')
    # BepInEx 6 hat andere Dateinamen und verträgt sich nicht mit unseren Plugins.
    if ([IO.Directory]::Exists($kern) -and [IO.Directory]::GetFiles($kern, 'BepInEx.Core.dll').Count) { return '6' }
    $dll = [IO.Path]::Combine($kern, 'BepInEx.dll')
    if ([IO.File]::Exists($dll) -and [IO.File]::Exists([IO.Path]::Combine($Ordner, 'winhttp.dll'))) {
        return [Diagnostics.FileVersionInfo]::GetVersionInfo($dll).FileVersion
    }
}

function Get-PaketInfo([string]$Ordner) { return [IO.Path]::Combine($Ordner, 'BepInEx\plugins\Minigame-Plugins.txt') }

# Volle Pfade der Dateien, die laut Minigame-Plugins.txt zu unserem Paket gehören.
function Get-UnsereDateien([string]$Ordner) {
    $info = Get-PaketInfo $Ordner
    if (-not [IO.File]::Exists($info)) { return }
    foreach ($z in [IO.File]::ReadAllLines($info)) {
        if ($z -match '^BepInEx/plugins/[^:]+$' -and $z -notmatch '\.\.') { [IO.Path]::Combine($Ordner, $z.Replace('/', '\')) }
    }
}

function Remove-Datei([string]$Datei) {
    [IO.File]::Delete($Datei)
    $eltern = [IO.Path]::GetDirectoryName($Datei)
    if ($eltern -like '*\plugins\*' -and -not [IO.Directory]::GetFileSystemEntries($eltern).Count) { [IO.Directory]::Delete($eltern) }
}

# Bricht ab, wenn die ZIP beschädigt ist oder etwas außerhalb des Plugin-Ordners ablegen will.
function Test-PluginPaket([string]$Zip) {
    try { $archiv = [IO.Compression.ZipFile]::OpenRead($Zip) }
    catch { throw 'Das geladene Plugin-Paket ist beschädigt. Es wurde nichts installiert. Versuch es noch einmal.' }
    try {
        $namen = @($archiv.Entries | ForEach-Object { $_.FullName.Replace('\', '/') })
        if ($namen -notcontains 'BepInEx/plugins/Minigame-Plugins.txt' -or ($namen | Where-Object { $_ -notlike 'BepInEx/plugins/*' -or $_ -match '\.\.' })) {
            throw 'Das geladene Plugin-Paket hat einen unerwarteten Inhalt. Es wurde nichts installiert. Sag Daniel Bescheid.'
        }
    } finally { $archiv.Dispose() }
}

function Get-Datei([string]$Url, [string]$Ziel, [string]$Was) {
    [Net.ServicePointManager]::SecurityProtocol = [Net.ServicePointManager]::SecurityProtocol -bor [Net.SecurityProtocolType]::Tls12
    $ProgressPreference = 'SilentlyContinue'
    try { Invoke-WebRequest -Uri $Url -OutFile $Ziel -UseBasicParsing -TimeoutSec 60 }
    catch { throw "$Was ließ sich nicht von GitHub laden. Prüfe deine Internetverbindung und versuch es noch einmal.`r`n($($_.Exception.Message))" }
}

# Entpackt eine ZIP in den Spielordner und ersetzt vorhandene Dateien.
function Expand-InSpielordner([string]$Zip, [string]$Ordner) {
    $wurzel = [IO.Path]::GetFullPath($Ordner).TrimEnd('\') + '\'
    $archiv = [IO.Compression.ZipFile]::OpenRead($Zip)
    try {
        foreach ($e in $archiv.Entries) {
            $ziel = [IO.Path]::GetFullPath($wurzel + $e.FullName.Replace('/', '\'))
            if (-not $ziel.StartsWith($wurzel, [StringComparison]::OrdinalIgnoreCase)) { throw "Unerwarteter Pfad in der ZIP-Datei: $($e.FullName)" }
            if ($e.Name -eq '') { [void][IO.Directory]::CreateDirectory($ziel); continue }
            [void][IO.Directory]::CreateDirectory([IO.Path]::GetDirectoryName($ziel))
            [IO.Compression.ZipFileExtensions]::ExtractToFile($e, $ziel, $true)
        }
        foreach ($e in $archiv.Entries) {
            if ($e.Name -eq '') { continue }
            $datei = New-Object IO.FileInfo ($wurzel + $e.FullName.Replace('/', '\'))
            if (-not $datei.Exists -or $datei.Length -ne $e.Length) { throw "Nach dem Entpacken fehlt $($e.Name). Vielleicht hat der Virenscanner die Datei entfernt." }
        }
    } finally { $archiv.Dispose() }
}

function Install-Minigames([string]$Ordner, [scriptblock]$Melde) {
    if (-not (Test-Spielordner $Ordner)) { throw 'In diesem Ordner liegt keine PummelParty.exe.' }
    if (Test-SpielLaeuft $Ordner) { throw 'Pummel Party läuft noch. Beende das Spiel und klicke dann auf "Noch einmal".' }
    $probe = [IO.Path]::Combine($Ordner, 'schreibtest-' + [guid]::NewGuid().ToString('N'))
    try { [IO.File]::WriteAllText($probe, ''); [IO.File]::Delete($probe) }
    catch { throw 'Windows lässt in diesem Ordner kein Schreiben zu. Schließe den Assistenten, klicke mit der rechten Maustaste auf "Installieren" und wähle "Als Administrator ausführen".' }

    $paket = [IO.Path]::Combine([IO.Path]::GetTempPath(), 'pummel-' + [guid]::NewGuid().ToString('N') + '.zip')
    try {
        & $Melde 'Lade die neuesten Minigame-Plugins von GitHub ...'
        Get-Datei $PluginUrl $paket 'Das Plugin-Paket'
        Test-PluginPaket $paket  # erst prüfen, dann den Spielordner anfassen
        Install-BepInEx $Ordner $Melde
        $vorher = @(Get-UnsereDateien $Ordner)
        Expand-InSpielordner $paket $Ordner
        $jetzt = @(Get-UnsereDateien $Ordner)
        if ($jetzt.Count) { foreach ($d in $vorher) { if ($jetzt -notcontains $d -and [IO.File]::Exists($d)) { Remove-Datei $d } } }  # Plugins, die nicht mehr dazugehören
    } finally { [IO.File]::Delete($paket) }
    $stand = [regex]::Match([IO.File]::ReadAllText((Get-PaketInfo $Ordner)), 'Stand (\d{4})-(\d\d)-(\d\d)')
    & $Melde "Fertig: Plugins vom $($stand.Groups[3].Value).$($stand.Groups[2].Value).$($stand.Groups[1].Value) sind installiert."
}

function Install-BepInEx([string]$Ordner, [scriptblock]$Melde) {
    $da = Get-BepInExVersion $Ordner
    if ($da -and $da -notlike '5.*') { throw "Im Spielordner liegt BepInEx $da. Unsere Plugins brauchen Version 5. Frag Daniel, bevor du etwas löschst." }
    if ($da -eq $BepVersion) { & $Melde "BepInEx $BepVersion ist schon da." }
    else {
        & $Melde "Lade BepInEx $BepVersion von GitHub ..."
        $temp = [IO.Path]::Combine([IO.Path]::GetTempPath(), 'pummel-' + [guid]::NewGuid().ToString('N') + '.zip')
        try {
            Get-Datei $BepUrl $temp 'BepInEx'
            if ((Get-FileHash -LiteralPath $temp -Algorithm SHA256).Hash -ne $BepSha256) { throw 'Die geladene BepInEx-Datei ist beschädigt oder verändert. Es wurde nichts installiert. Versuch es noch einmal.' }
            Expand-InSpielordner $temp $Ordner
        } finally { [IO.File]::Delete($temp) }
        & $Melde 'BepInEx ist installiert.'
    }
}

function Write-Protokoll([string]$Zeile) { $U.Log.AppendText($Zeile + "`r`n"); $U.Fenster.Refresh() }

function Show-Seite([int]$Nr) {
    $U.Seite = $Nr
    $U.Schritt.Text = "Schritt $($Nr + 1) von 4"
    foreach ($c in $U.Pfad, $U.Suche, $U.Hinweis) { $c.Visible = $Nr -eq 0 }
    $U.Log.Visible = $Nr -eq 1
    $U.Text.Height = if ($Nr -eq 1) { 30 } else { 112 }  # sonst verdeckt der Text das Protokoll
    $U.Aktion.Visible = $Nr -ge 2
    $U.Weiter.Enabled = $true
    $U.Weiter.Text = 'Weiter'
    switch ($Nr) {
        0 {
            $gut = Test-Spielordner $U.Pfad.Text
            $U.Titel.Text = 'Spielordner'
            $U.Text.Text = "Dieser Assistent lädt BepInEx $BepVersion und unsere neuesten Plugins von GitHub in den Spielordner. Beende Pummel Party vorher.`r`n`r`n" + $(if ($gut) { 'Pummel Party wurde hier gefunden:' } else { 'Wähle den Ordner, in dem PummelParty.exe liegt:' })
            $U.Hinweis.Text = if ($gut) { '' } else { 'So findest du ihn: in Steam Rechtsklick auf Pummel Party, dann Verwalten, dann Lokale Dateien durchsuchen.' }
            $U.Weiter.Text = 'Installieren'; $U.Weiter.Enabled = $gut
        }
        1 { $U.Titel.Text = 'Plugins installieren'; $U.Text.Text = 'Das dauert nur einen Moment.' }
        2 {
            $U.Titel.Text = 'Minigames abonnieren'
            $U.Text.Text = "Die Minigames selbst kommen aus dem Steam Workshop. Öffne die Kollektion und klicke dort auf `"Alle abonnieren`". Steam lädt sie dann von selbst.`r`n`r`nKomm danach hierher zurück."
            $U.Aktion.Text = 'Kollektion in Steam öffnen'
        }
        3 {
            $U.Titel.Text = 'Fertig'
            $U.Text.Text = "Starte das Spiel und warte im Hauptmenü kurz, bis die Minigames geladen sind. Dann tritt der Lobby bei.`r`n`r`nWichtig: Alle brauchen denselben Stand. Starte `"Installieren`" deshalb vor jedem Spieleabend noch einmal."
            $U.Aktion.Text = 'Pummel Party starten'; $U.Weiter.Text = 'Schließen'
        }
    }
}

function Start-Installation {
    $U.Log.Clear(); $U.Weiter.Enabled = $false; $U.Fenster.Refresh()
    try { Install-Minigames $U.Pfad.Text { param($z) Write-Protokoll $z }; $U.Ok = $true; $U.Weiter.Text = 'Weiter' }
    catch { $U.Ok = $false; Write-Protokoll "`r`nDas hat nicht geklappt:`r`n$($_.Exception.Message)"; $U.Weiter.Text = 'Noch einmal' }
    $U.Weiter.Enabled = $true
}

function Step-Weiter {
    if ($U.Seite -eq 3) { $U.Fenster.Close(); return }
    if ($U.Seite -eq 1 -and -not $U.Ok) { Start-Installation; return }
    Show-Seite ($U.Seite + 1)
    if ($U.Seite -eq 1) { Start-Installation }
}

function New-Assistent([string]$Ordner) {
    $script:U = @{ Seite = 0; Ok = $false }
    $U.Fenster = New-Object Windows.Forms.Form -Property @{
        Text = 'Pummel Party: Minigames installieren'; ClientSize = '560,360'; FormBorderStyle = 'FixedDialog'; MaximizeBox = $false
        StartPosition = 'CenterScreen'; Font = (New-Object Drawing.Font 'Segoe UI', 10); BackColor = 'White' }
    $U.Titel = New-Object Windows.Forms.Label -Property @{ Location = '24,18'; Size = '512,36'; Font = (New-Object Drawing.Font 'Segoe UI Semibold', 15) }
    $U.Text = New-Object Windows.Forms.Label -Property @{ Location = '24,60'; Size = '512,112' }
    $U.Pfad = New-Object Windows.Forms.TextBox -Property @{ Location = '24,180'; Size = '392,26'; ReadOnly = $true; Text = $Ordner }
    $U.Suche = New-Object Windows.Forms.Button -Property @{ Location = '424,178'; Size = '112,30'; Text = 'Ändern ...' }
    $U.Hinweis = New-Object Windows.Forms.Label -Property @{ Location = '24,216'; Size = '512,48'; ForeColor = 'Firebrick' }
    $U.Log = New-Object Windows.Forms.TextBox -Property @{ Location = '24,96'; Size = '512,186'; Multiline = $true; ReadOnly = $true; ScrollBars = 'Vertical'; BackColor = 'WhiteSmoke' }
    $U.Aktion = New-Object Windows.Forms.Button -Property @{ Location = '24,180'; Size = '260,40' }
    $fuss = New-Object Windows.Forms.Panel -Property @{ Location = '0,300'; Size = '560,60'; BackColor = 'WhiteSmoke' }
    $U.Schritt = New-Object Windows.Forms.Label -Property @{ Location = '24,20'; Size = '200,24'; ForeColor = 'DimGray' }
    $U.Weiter = New-Object Windows.Forms.Button -Property @{ Location = '406,14'; Size = '130,32' }
    $fuss.Controls.AddRange(@($U.Schritt, $U.Weiter))
    $U.Fenster.Controls.AddRange(@($U.Log, $U.Titel, $U.Text, $U.Pfad, $U.Suche, $U.Hinweis, $U.Aktion, $fuss))
    $U.Fenster.AcceptButton = $U.Weiter

    $U.Suche.Add_Click({
        $d = New-Object Windows.Forms.FolderBrowserDialog -Property @{ Description = 'Ordner mit PummelParty.exe wählen'; ShowNewFolderButton = $false; SelectedPath = $U.Pfad.Text }
        if ($d.ShowDialog($U.Fenster) -eq 'OK') { $U.Pfad.Text = $d.SelectedPath; Show-Seite 0 }
    })
    $U.Aktion.Add_Click({
        try { Start-Process $(if ($U.Seite -eq 2) { $KollektionInSteam } else { "steam://rungameid/$AppId" }) }
        catch { [void][Windows.Forms.MessageBox]::Show("Steam ließ sich nicht öffnen. Die Kollektion findest du hier:`r`n$Kollektion", 'Pummel Party') }
    })
    $U.Weiter.Add_Click({ Step-Weiter })
    Show-Seite 0
}

if (-not $NurLaden) {
    try {
        [Windows.Forms.Application]::EnableVisualStyles()
        if (-not $Spielordner) { $Spielordner = Find-Spielordner @(Get-SteamOrdner) }
        New-Assistent $Spielordner
        [void]$U.Fenster.ShowDialog()
    } catch { [void][Windows.Forms.MessageBox]::Show("Der Assistent ist abgebrochen:`r`n" + $_.Exception.Message, 'Pummel Party') }
}
