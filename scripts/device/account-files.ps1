# account-files.ps1 - which files of an account are in the data folder of the throw-away copy SpixiProbe on the phone. It reads names only and prints KINDS with
# a count, never a file name (a name can hold a part of an address). It changes nothing.
# chats, voice, miniAppData = how many entries the folders Chats, Voice and AppsStorage have; a folder that is not there counts 0.
# Run: powershell -NoProfile -ExecutionPolicy Bypass -File "...\scripts\device\account-files.ps1"
$ErrorActionPreference = 'Continue'
$pkg = 'com.ixilabs.spixi.probe'
$phones = @(adb.exe devices | Select-Object -Skip 1 | ForEach-Object { if ($_ -match '^(\S+)\s+device\s*$') { $Matches[1] } })
if ($phones.Count -ne 1) { 'NOT read: connect one phone and run this line again'; exit 1 }
function Names([string]$dir) { @(adb.exe -s $phones[0] shell "run-as $pkg ls -1 files/Documents/Spixi$dir; echo end" 2>&1 | ForEach-Object { "$_".Trim() } | Where-Object { $_ }) }
$names = @(Names '')
if ($names.Count -lt 2 -or $names[-1] -ne 'end' -or ($names -match '^(run-as|ls):')) { 'NOT read: SpixiProbe is not on this phone, or the cable is off'; exit 1 }
$kinds = [ordered]@{ 'wallet' = '^wallet\.ixi$'; 'walletCopies' = '^wallet\.ixi\..+\.bak$'; 'sideFiles' = '^wallet\.ixi\.(before-change|tmp|tmp\.zip)$'; 'backup' = '^spixi\.account\.backup\.ixi$'; 'accountFile' = '^account\.ixi$'; 'picture' = '^avatar\.jpg$'; 'putAside' = '^(restore-previous|tmp_restore_prev|tmp_zip)$' }
$line = @($kinds.Keys | ForEach-Object { $re = $kinds[$_]; $_ + '=' + @($names | Where-Object { $_ -cmatch $re }).Count })
foreach ($f in @(@('chats', 'Chats'), @('voice', 'Voice'), @('miniAppData', 'AppsStorage'))) {
  if ($names -cnotcontains $f[1]) { $line += $f[0] + '=0'; continue }
  $in = @(Names ('/' + $f[1]))
  if ($in.Count -lt 1 -or $in[-1] -ne 'end' -or ($in -match '^(run-as|ls):')) { $line += $f[0] + '=NOT-read' } else { $line += $f[0] + '=' + ($in.Count - 1) }
}
$line -join ' '
