# make-win-zip.ps1 - a STORE Release build of the present tree for Windows, packed as a zip (the way the legacy app ships).
# It changes no tracked file. It removes Spixi\bin\x64\Release first (the same wipe as walk card W-STORE).
# Output in the transfer folder: spixi-win-zip-build.txt (the build text, UTF-8), spixi-win-zip-check.txt (the facts),
# Spixi-redesign-<commit>-Win.zip. The zip is made only when every check of the build passes.
# No .pdb file is in the zip (ruling 2691 (2)): the check file must say zipPdb=0.
# Usage (Spixi and Visual Studio closed):  powershell -NoProfile -ExecutionPolicy Bypass -File scripts\device\make-win-zip.ps1
# It builds the tree that is checked out in the clone that holds this script; the transfer folder is Claude outputs\_transfer
# beside that clone. Batch toolsgate: the script spixi-win-zip.ps1 of the transfer folder, with only the two paths changed.
$ErrorActionPreference = 'Continue'
$repo = [System.IO.Path]::GetFullPath((Join-Path (Join-Path $PSScriptRoot '..') '..')).TrimEnd([System.IO.Path]::DirectorySeparatorChar)
$T = Join-Path (Join-Path ([System.IO.Path]::GetDirectoryName($repo)) 'Claude outputs') '_transfer'
New-Item -ItemType Directory -Force $T | Out-Null
$log = Join-Path $T 'spixi-win-zip-build.txt'
$chk = Join-Path $T 'spixi-win-zip-check.txt'
Set-Location $repo
$head = (git rev-parse HEAD)
$short = $head.Substring(0, 8)
$rel = Join-Path $repo 'Spixi\bin\x64\Release'
$dir = Join-Path $rel 'net10.0-windows10.0.19041.0\win-x64'
$exe = Join-Path $dir 'Spixi.exe'
$out = @()
$out += 'time_utc=' + (Get-Date).ToUniversalTime().ToString('yyyy-MM-dd HH:mm:ss')
$out += 'branch=' + (git rev-parse --abbrev-ref HEAD)
$out += 'head=' + $head
$out += 'dirtyTracked=' + @(git status --porcelain --untracked-files=no).Count
$out += 'spixiRunning=' + @(Get-Process Spixi -ErrorAction SilentlyContinue).Count
if (Test-Path $rel) { Remove-Item -Recurse -Force $rel -ErrorAction SilentlyContinue }
$wiped = -not (Test-Path $rel)
$out += 'wiped=' + [int]$wiped
$why = ''
if (-not $wiped) {
    $why = 'the old Release output could not be removed: close Spixi and Visual Studio'
} else {
    $start = Get-Date
    dotnet build Spixi\Spixi.csproj -f net10.0-windows10.0.19041.0 -c Release -p:Platform=x64 -p:SpixiStoreRelease=true 2>&1 | Out-File -Encoding utf8 $log
    $exit = $LASTEXITCODE
    $o35 = @(Select-String -Path $log -SimpleMatch 'store-release gate (O-35): passed').Count
    $out += 'exit=' + $exit
    $out += 'o35=' + $o35
    $out += 'csErrors=' + @(Select-String -Path $log -Pattern 'error CS[0-9]+').Count
    $out += 'buildSucceeded=' + @(Select-String -Path $log -Pattern 'Build succeeded').Count
    $fresh = (Test-Path $exe) -and ((Get-Item $exe).LastWriteTime -gt $start)
    $out += 'exeFresh=' + [int]$fresh
    if ($exit -ne 0) { $why = 'the build failed' }
    elseif (-not $fresh) { $why = 'the build made no fresh Spixi.exe' }
    elseif ($o35 -lt 1) { $why = 'the store gate line is missing' }
    else {
        $out += 'exeVersion=' + (Get-Item $exe).VersionInfo.FileVersion
        $rc = Join-Path $dir 'Spixi.runtimeconfig.json'
        if (Test-Path $rc) {
            $fw = (Get-Content $rc -Raw | ConvertFrom-Json).runtimeOptions.frameworks | ForEach-Object { $_.name + ' ' + $_.version }
            $out += 'needsRuntime=' + ($fw -join ' + ')
        }
        # The dev strings of card W-STORE: the first three must be 0 in a store build; Send log stays.
        $n = @(0, 0, 0, 0); $k = 0
        $w = @('ixian:devflash:container', 'window.setFlagsDev', 'DevPage: flag switch failed', 'ixian:sendlog')
        foreach ($d in (Get-ChildItem -Recurse -Filter Spixi.dll $dir -ErrorAction SilentlyContinue)) {
            $k++; $b = [IO.File]::ReadAllBytes($d.FullName)
            foreach ($s in @([Text.Encoding]::Unicode.GetString($b), [Text.Encoding]::Unicode.GetString($b, 1, $b.Length - 1))) {
                for ($i = 0; $i -lt 4; $i++) { $n[$i] += ([regex]::Matches($s, [regex]::Escape($w[$i]))).Count }
            }
        }
        $out += "dlls=$k devverb=$($n[0]) devpush=$($n[1]) devline=$($n[2]) sendlog=$($n[3])"
        # Nothing of a test run may go into the zip: a page store, a config file that moves the data folder, a log.
        $left = @(Get-ChildItem -Force $dir | Where-Object { $_.Name -eq 'Spixi.exe.WebView2' -or $_.Name -eq 'ixian.cfg' -or $_.Name -like '*.log' })
        $out += 'leftovers=' + $left.Count + $(if ($left.Count) { ' (' + (($left | ForEach-Object { $_.Name }) -join ', ') + ')' } else { '' })
        if ($k -lt 1) { $why = 'no Spixi.dll in the output' }
        elseif (($n[0] + $n[1] + $n[2]) -ne 0) { $why = 'dev strings in a store build' }
        elseif ($left.Count -ne 0) { $why = 'test leftovers in the output folder' }
        else {
            Add-Type -AssemblyName System.IO.Compression.FileSystem
            $zip = Join-Path $T ('Spixi-redesign-' + $short + '-Win.zip')
            if (Test-Path $zip) { Remove-Item -Force $zip }
            [System.IO.Compression.ZipFile]::CreateFromDirectory($dir, $zip, [System.IO.Compression.CompressionLevel]::Optimal, $false)
            # Ruling 2691 (2): our own zips do not carry .pdb files. They are taken out of the zip; the build folder keeps them.
            Add-Type -AssemblyName System.IO.Compression
            $zu = [System.IO.Compression.ZipFile]::Open($zip, [System.IO.Compression.ZipArchiveMode]::Update)
            $pdbIn = @($zu.Entries | Where-Object { $_.FullName -like '*.pdb' })
            foreach ($e in $pdbIn) { $e.Delete() }
            $zu.Dispose()
            $out += 'pdbTakenOutOfZip=' + $pdbIn.Count
            $za = [System.IO.Compression.ZipFile]::OpenRead($zip)
            $entries = $za.Entries.Count
            $zipPdb = @($za.Entries | Where-Object { $_.FullName -like '*.pdb' }).Count
            $za.Dispose()
            $out += 'zipPdb=' + $zipPdb
            $out += 'zip=' + $zip
            $out += 'bytes=' + (Get-Item $zip).Length
            $out += 'sha256=' + (Get-FileHash $zip -Algorithm SHA256).Hash
            $out += 'zipEntries=' + $entries
            $out += 'folderFiles=' + @(Get-ChildItem -Recurse -File -Force $dir).Count
            $out += 'pdbFiles=' + @(Get-ChildItem -Recurse -File -Filter *.pdb $dir).Count
        }
    }
}
if ($why) { $out += 'zip=NOT MADE (' + $why + ')' }
$out | Out-File -Encoding utf8 $chk
$out
