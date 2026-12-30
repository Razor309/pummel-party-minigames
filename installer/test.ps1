# Prüft den fertig gepackten Assistenten an nachgebauten Ordnern. Das echte Spiel wird nur gelesen.
# Aufruf: powershell -NoProfile -STA -ExecutionPolicy Bypass -File test.ps1 -Arbeit <leerer Ordner>
param([Parameter(Mandatory)][string]$Arbeit)
$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.IO.Compression.FileSystem
$echt = 'C:\Program Files (x86)\Steam\steamapps\common\Pummel Party'
$zip = @([IO.Directory]::GetFiles([IO.Path]::GetFullPath([IO.Path]::Combine($PSScriptRoot, '..\..\weitergabe')), 'Pummel-Party-Minigames-Installer-*.zip') | Sort-Object)[-1]
$Arbeit = [IO.Path]::Combine($Arbeit, 'lauf-' + [guid]::NewGuid().ToString('N').Substring(0, 6))
$paket = [IO.Path]::Combine($Arbeit, 'Paket mit [Klammer] & Umlaut ü')
[IO.Compression.ZipFile]::ExtractToDirectory($zip, $paket)
. ([Management.Automation.WildcardPattern]::Escape("$paket\Dateien\Installer.ps1")) -NurLaden

$script:fehler = 0
function Pruefe($Name, $Ok) { if ($Ok) { "ok      $Name" } else { $script:fehler++; "FEHLER  $Name" } }
function Neu($Name) { $o = [IO.Path]::Combine($Arbeit, $Name); [void][IO.Directory]::CreateDirectory($o); [IO.File]::WriteAllText("$o\PummelParty.exe", ''); $o }
function Fehlertext([scriptblock]$B) { try { & $B | Out-Null; '' } catch { $_.Exception.Message } }
function Bild($Name) {
    [Windows.Forms.Application]::DoEvents()
    $b = New-Object Drawing.Bitmap $U.Fenster.Width, $U.Fenster.Height
    $U.Fenster.DrawToBitmap($b, (New-Object Drawing.Rectangle 0, 0, $b.Width, $b.Height)); $b.Save("$Arbeit\$Name.png"); $b.Dispose()
}
$stumm = { param($z) }

# Steam-Suche: Spiel auf einer zweiten Bibliothek mit eigenem Ordnernamen
$steam = "$Arbeit\Steam"; $bib = "$Arbeit\Zweite Bibliothek"
[void][IO.Directory]::CreateDirectory("$steam\steamapps"); [void][IO.Directory]::CreateDirectory("$bib\steamapps\common\PP Ordner")
[IO.File]::WriteAllText("$bib\steamapps\common\PP Ordner\PummelParty.exe", '')
[IO.File]::WriteAllText("$steam\steamapps\libraryfolders.vdf", "`"0`" { `"path`"`t`t`"X:\\gibtesnicht`" }`n`"1`" { `"path`"`t`t`"$($bib.Replace('\', '\\'))`" }")
[IO.File]::WriteAllText("$bib\steamapps\appmanifest_880940.acf", "`"installdir`"`t`t`"PP Ordner`"")
Pruefe 'findet zweite Bibliothek' ((Find-Spielordner @($steam)) -eq "$bib\steamapps\common\PP Ordner")
Pruefe 'findet das echte Spiel' ((Find-Spielordner @(Get-SteamOrdner)) -eq $echt)
Pruefe 'ohne Steam leer' (-not (Find-Spielordner @()))

# Ersatz für die BepInEx-ZIP aus den Dateien des echten Spiels, damit nichts heruntergeladen wird
$ersatz = "$Arbeit\ersatz"; [void][IO.Directory]::CreateDirectory("$ersatz\BepInEx\core")
foreach ($n in 'winhttp.dll', 'doorstop_config.ini', '.doorstop_version', 'changelog.txt') { [IO.File]::Copy("$echt\$n", "$ersatz\$n") }
foreach ($d in [IO.Directory]::GetFiles("$echt\BepInEx\core")) { [IO.File]::Copy($d, "$ersatz\BepInEx\core\" + [IO.Path]::GetFileName($d)) }
[IO.Compression.ZipFile]::CreateFromDirectory($ersatz, "$Arbeit\bep.zip")
$echteSumme = $BepSha256
function Get-Datei($Url, $Ziel) { $script:geladen++; [IO.File]::Copy("$Arbeit\bep.zip", $Ziel) }

$a = Neu 'falsche Summe'; $script:geladen = 0
Pruefe 'falsche Prüfsumme bricht ab' ((Fehlertext { Install-Minigames $a $stumm }) -like '*beschädigt oder verändert*')
Pruefe 'danach nichts im Spielordner' (@([IO.Directory]::GetFileSystemEntries($a)).Count -eq 1)
$script:BepSha256 = (Get-FileHash -LiteralPath "$Arbeit\bep.zip" -Algorithm SHA256).Hash

$b = Neu 'Spiel [neu] ä'; Install-Minigames $b $stumm
$soll = [IO.Compression.ZipFile]::OpenRead((Get-PluginPaket)); $namen = @($soll.Entries | ForEach-Object FullName); $soll.Dispose()
Pruefe "Neuinstallation: alle $($namen.Count) Plugin-Dateien da" (-not ($namen | Where-Object { -not [IO.File]::Exists("$b\$_") }))
Pruefe 'winhttp.dll neben PummelParty.exe' ([IO.File]::Exists("$b\winhttp.dll"))
$dll = "$b\BepInEx\plugins\Dodgeball\Dodgeball.Plugin.dll"
Pruefe 'Plugin gleich wie im echten Spiel' ((Get-FileHash -LiteralPath $dll).Hash -eq (Get-FileHash -LiteralPath "$echt\BepInEx\plugins\Dodgeball\Dodgeball.Plugin.dll").Hash)

[IO.File]::WriteAllText($dll, 'alt'); [void][IO.Directory]::CreateDirectory("$b\BepInEx\config"); [IO.File]::WriteAllText("$b\BepInEx\config\eigen.cfg", 'x'); $script:geladen = 0
Install-Minigames $b $stumm
Pruefe 'Update ersetzt altes Plugin' ((New-Object IO.FileInfo $dll).Length -gt 1000)
Pruefe 'Update lädt BepInEx nicht neu' ($script:geladen -eq 0)
Pruefe 'Update lässt Einstellungen stehen' ([IO.File]::ReadAllText("$b\BepInEx\config\eigen.cfg") -eq 'x')

$c = Neu 'Sechs'; [void][IO.Directory]::CreateDirectory("$c\BepInEx\core"); [IO.File]::WriteAllText("$c\BepInEx\core\BepInEx.Core.dll", '')
Pruefe 'BepInEx 6 bricht ab' ((Fehlertext { Install-Minigames $c $stumm }) -like '*BepInEx 6*')
Pruefe 'falscher Ordner bricht ab' ((Fehlertext { Install-Minigames $Arbeit $stumm }) -like '*keine PummelParty.exe*')
if (Get-Process PummelParty -ErrorAction SilentlyContinue) { Pruefe 'laufendes Spiel wird erkannt (nur gelesen)' (Test-SpielLaeuft $echt) } else { 'ausgelassen: laufendes Spiel, es läuft gerade nicht' }
$sperre = [IO.File]::Open($dll, 'Open', 'Read', 'None')
Pruefe 'gesperrte Datei meldet Fehler' ((Fehlertext { Install-Minigames $b $stumm }) -ne ''); $sperre.Dispose()

# Fenster: alle Seiten über den echten Knopf durchgehen, ohne Steam zu öffnen
$d = Neu 'Fenster'
[Windows.Forms.Application]::EnableVisualStyles(); New-Assistent ''; $U.Fenster.StartPosition = 'Manual'; $U.Fenster.Location = '-3000,-3000'; $U.Fenster.ShowInTaskbar = $false; $U.Fenster.Show()
Pruefe 'ohne Ordner ist Installieren gesperrt' (-not $U.Weiter.Enabled); Bild '0-ohne-ordner'
$U.Pfad.Text = $d; Show-Seite 0; Bild '1-ordner'
$weg = Get-PluginPaket; [IO.File]::Move($weg, "$weg.weg")
$U.Weiter.PerformClick(); Pruefe 'Fehler zeigt Noch einmal' ($U.Seite -eq 1 -and $U.Weiter.Text -eq 'Noch einmal' -and $U.Log.Text -like '*Plugin-Paket fehlt*'); Bild '2-fehler'
[IO.File]::Move("$weg.weg", $weg)
$U.Weiter.PerformClick(); Pruefe 'zweiter Versuch klappt' ($U.Ok -and $U.Seite -eq 1 -and [IO.File]::Exists("$d\winhttp.dll") -and $U.Log.Text -like '*Fertig: Minigame-Plugins*'); Bild '3-installiert'
$U.Weiter.PerformClick(); Pruefe 'Seite Abonnieren' ($U.Seite -eq 2); Bild '4-abonnieren'
$U.Weiter.PerformClick(); Pruefe 'Seite Fertig' ($U.Seite -eq 3); Bild '5-fertig'
$U.Weiter.PerformClick(); Pruefe 'Schließen beendet das Fenster' ($U.Fenster.IsDisposed)

# Echte Adresse nur abfragen (HEAD), nichts laden
[Net.ServicePointManager]::SecurityProtocol = [Net.ServicePointManager]::SecurityProtocol -bor [Net.SecurityProtocolType]::Tls12
$r = Invoke-WebRequest -Uri $BepUrl -Method Head -UseBasicParsing -TimeoutSec 30
Pruefe "GitHub-Adresse antwortet, $($r.Headers['Content-Length']) Bytes" ($r.StatusCode -eq 200 -and $r.Headers['Content-Length'] -eq '639118')
Pruefe 'Prüfsumme im Paket wie bei GitHub angegeben' ((Invoke-RestMethod 'https://api.github.com/repos/BepInEx/BepInEx/releases/tags/v5.4.23.5' -TimeoutSec 30).assets.Where({ $_.name -eq 'BepInEx_win_x64_5.4.23.5.zip' }).digest -eq "sha256:$echteSumme")
"Bilder: $Arbeit"
if ($script:fehler) { "$($script:fehler) Fehler"; exit 1 } else { 'alles bestanden' }
