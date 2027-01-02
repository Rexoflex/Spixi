# spixi-next.ps1 - builds Spixi Next (a second app beside Spixi, docs/be-review-pack/P188-spixi-next.md) on this PC.
# Run: powershell -NoProfile -ExecutionPolicy Bypass -File "...\spixi-next.ps1" -Step <name> [-Build <number>] [-App Spixi]
#   windows          a store Release build for Windows, read and checked, then a zip with one folder "Spixi Next" and no .pdb
#   windows-setup    the same app with the .NET runtime inside, as an installer, and a file with its SHA-256 (docs/windows-installer.md). It needs Inno Setup.
#                    With -App Spixi it makes the installer of Spixi
#   windows-start    unpacks that zip into the folder "spixi-next-run" beside it and starts Spixi Next from there
#   android          a signed APK, read and checked
#   android-aab      the same as a signed bundle for the Play Console
#   android-install  puts the APK on the connected phone (an update keeps the data; it never uninstalls and never clears data)
# -Build is the version code on Android. Each build that goes out needs a higher number than the one before. Without it: the number in Spixi\SpixiNext.targets.
# Output: the transfer folder ("Claude outputs\_transfer" beside the clone): the package, spixi-next-<step>.txt with the result, spixi-next-<step>-build.txt.
# THE KEY: the steps android and android-aab read spixi-next-signing.txt in the user folder, two lines: keystore=<full path> and alias=<name>. They ask for the
# password at the prompt. The password goes to the build in a variable of this process only, never on a command line. The path and the password are written nowhere.
# Each step prints one short result. Red text = stop.
param([Parameter(Mandatory = $true)][ValidateSet('windows', 'windows-setup', 'windows-start', 'android', 'android-aab', 'android-install')][string]$Step, [ValidateRange(0, 999999999)][int]$Build = 0,
  [ValidateSet('Next', 'Spixi')][string]$App = 'Next')
$ErrorActionPreference = 'Stop'
$id = 'com.ixilabs.spixi.next'
$name = 'Spixi Next'
$next = $App -eq 'Next'
if (-not $next) {
  if ($Step -ne 'windows-setup') { throw '-App Spixi is only for the step windows-setup' }
  if ($Build) { throw '-Build is only for Spixi Next' }
  $id = 'com.ixilabs.spixi'; $name = 'Spixi'
}
$repo = @((Join-Path $PSScriptRoot '..\..'), (Join-Path $PSScriptRoot '..\..\Spixi')) | Where-Object { Test-Path (Join-Path $_ 'Spixi\SpixiNext.targets') } | Select-Object -First 1
if (-not $repo) { throw 'the folder Spixi has no Spixi Next: take the branch that holds it, then run this line again' }
$repo = (Resolve-Path $repo).ProviderPath
$proj = Join-Path $repo 'Spixi'
$csproj = Join-Path $proj 'Spixi.csproj'
$raw = Join-Path $proj 'Resources\Raw'
$out = Join-Path (Split-Path $repo -Parent) 'Claude outputs\_transfer'
New-Item -ItemType Directory -Force $out | Out-Null
$winTfm = 'net10.0-windows10.0.19041.0'
$winDir = $(if ($next) { 'Next\Release\' } else { 'x64\Release\' }) + $winTfm
$binWin = Join-Path $proj ('bin\' + $winDir + '\win-x64')
$objWin = Join-Path $proj ('obj\' + $winDir + '\win-x64')
$binAnd = Join-Path $proj 'bin\Next\Release\net10.0-android'
$objAnd = Join-Path $proj 'obj\Next\Release\net10.0-android'
$log = Join-Path $out ('spixi-next-' + $Step + '-build.txt')
$res = Join-Path $out ('spixi-next-' + $Step + '.txt')
$passVar = 'SPIXI_NEXT_KEY_PASSWORD'
$script:facts = @()
$script:bad = @()
$script:hide = @()
$script:note = ''
# Each build step writes its own result, also when it stops early: nothing of the run before stays.
$building = $Step -in @('windows', 'windows-setup', 'android', 'android-aab')
if ($building) { Remove-Item $res, $log -Force -ErrorAction SilentlyContinue }
trap { if ($building -and -not (Test-Path $res)) { 'RESULT=STOP ' + (Hide $_.Exception.Message) | Out-File -Encoding utf8 $res }; break }

function Fact([string]$name, $value) { $script:facts += ($name + '=' + $value) }
function Need([bool]$good, [string]$what) { if (-not $good) { $script:bad += $what } }
function Hide([string]$text) { foreach ($h in $script:hide) { $text = [regex]::Replace($text, [regex]::Escape($h), '(key)', 'IgnoreCase') }; $text }
function Sha([string]$file) { (Get-FileHash -LiteralPath $file -Algorithm SHA256).Hash }
function Wipe([string]$dir) {
  if (Test-Path $dir) { cmd /c rd /s /q ('\\?\' + $dir) }
  if (Test-Path $dir) { throw ('NOT wiped: ' + $dir + ' (close ' + $name + ' and Visual Studio, then run this line again)') }
}
# The result: one line on the screen, all facts in the file. A package is made under another name and gets its own one only here, when every check passed.
function Finish([string]$package) {
  $ok = -not $script:bad.Count
  if ($package -and (Test-Path ($package + '.part'))) { if ($ok) { Move-Item -LiteralPath ($package + '.part') $package -Force } else { Remove-Item -LiteralPath ($package + '.part') -Force } }
  $line = $(if ($ok) { 'RESULT=PASS ' + $(if ($package) { Split-Path $package -Leaf } else { '' }) } else { 'RESULT=FAIL ' + ($script:bad -join '; ') })
  @(('time_utc=' + (Get-Date).ToUniversalTime().ToString('yyyy-MM-dd HH:mm:ss'))) + $script:facts + @($line) | ForEach-Object { Hide $_ } | Out-File -Encoding utf8 $res
  if (-not $ok) { throw (Hide $line) }
  $line + $script:note
}
# The name of the package holds the commit, so the app is built from exactly that commit: no changed and no new file in what the build reads, and no
# ignored file in Resources, which is packed whole.
# Ixian-Core is compiled into the app from its own folder. Its state goes into the result, and a change there is said on the screen.
function Git-Facts {
  Fact 'branch' ("$(git -C $repo rev-parse --abbrev-ref HEAD)".Trim())
  Fact 'head' ("$(git -C $repo rev-parse HEAD)".Trim())
  $mine = @(git -C $repo status --porcelain -- Spixi scripts installer nuget.config local-nuget); $code = $LASTEXITCODE
  $mine += @(git -C $repo status --porcelain --ignored -- Spixi/Resources | Where-Object { $_.StartsWith('!!') }); $code += $LASTEXITCODE
  if ($code) { throw 'git did not read the state of the folder. Nothing was built.' }
  if ($mine.Count) { throw ('the folder has ' + $mine.Count + ' changed or new files that are in no commit, the first: ' + $mine[0].Trim() + '. Nothing was built.') }
  $core = Join-Path (Split-Path $repo -Parent) 'Ixian-Core'
  $changed = @(git -C $core status --porcelain --untracked-files=no | ForEach-Object { $_.Trim() })
  if ($LASTEXITCODE) { throw 'git did not read the folder Ixian-Core. Nothing was built.' }
  Fact 'coreHead' ("$(git -C $core rev-parse HEAD)".Trim())
  Fact 'coreChanged' ($changed.Count.ToString() + $(if ($changed.Count) { ' (' + ($changed -join ', ') + ')' } else { '' }))
  if ($changed.Count) { $script:note = ' - NOTE: Ixian-Core has ' + $changed.Count + ' changed files on this PC. For your own test only: do not give this package away.' }
}
function Version-Text { ([regex]'<ApplicationDisplayVersion>([0-9.]+)<').Match([IO.File]::ReadAllText($csproj)).Groups[1].Value + $(if ($next) { '-' + (Build-Number) }) + '-' + (Commit) }
function Package-Name([string]$end) { $name.Replace(' ', '-') + '-' + (Version-Text) + $end }
function Commit { "$(git -C $repo rev-parse --short=8 HEAD)".Trim() }
function Build-Number { if ($Build) { $Build } else { [int]([regex]'<SpixiNextBuild [^>]*>([0-9]+)<').Match([IO.File]::ReadAllText((Join-Path $proj 'SpixiNext.targets'))).Groups[1].Value } }

# One build; $end is the end of the package name. The path of the key is taken out of the text before it goes to the file.
function Build-It([string]$end, [string[]]$more) {
  Get-ChildItem $out -Filter ($name.Replace(' ', '-') + '-*-' + (Commit) + $end + '*') -File | Where-Object { $next -or $_.Name -notlike 'Spixi-Next-*' } | Remove-Item -Force   # the packages of this commit: a failed build leaves none
  $all = @('build', $csproj, '-c', 'Release', '-p:SpixiStoreRelease=true') + @(if ($next) { '-p:SpixiNext=true'; '-p:SpixiNextBuild=' + (Build-Number) }) + @('-nodeReuse:false', '--disable-build-servers') + $more
  $was = $ErrorActionPreference; $ErrorActionPreference = 'Continue'
  Push-Location $repo
  try { & dotnet $all 2>&1 | ForEach-Object { Hide "$_" } | Out-File -Encoding utf8 $log; $code = $LASTEXITCODE } finally { Pop-Location; $ErrorActionPreference = $was }
  $text = [IO.File]::ReadAllText($log)
  Fact 'exit' $code
  Fact 'csErrors' ([regex]::Matches($text, 'error CS[0-9]+').Count)
  Need ($code -eq 0) ('the build failed, see ' + (Split-Path $log -Leaf))
  if ($next) { Need ($text.Contains('Spixi Next gate: passed - ' + $id + ', build ' + (Build-Number) + ',')) 'the line of the Spixi Next gate is missing' }
  Need ($text.Contains('store-release gate (O-35): passed')) 'the line of the store gate is missing'
  return
}

# What Spixi.dll says: the developer words (none may be there), and the folder name that stands behind "the personal folder" in the code.
function Read-Dll([string]$file) {
  $b = [IO.File]::ReadAllBytes($file)
  $s = [Text.Encoding]::GetEncoding(28591).GetString($b)
  $dev = 0
  foreach ($w in @('ixian:devflash:container', 'window.setFlagsDev', 'DevPage: flag switch failed', 'ixian:devseed')) {
    $u = [Text.Encoding]::GetEncoding(28591).GetString([Text.Encoding]::Unicode.GetBytes($w)); if ($s.Contains($u)) { $dev++ }
  }
  # The heap of the strings in the code (#US), found by the stream table of the metadata.
  $root = $s.IndexOf('BSJB', [StringComparison]::Ordinal); $us = -1
  $p = $root + 16 + [BitConverter]::ToInt32($b, $root + 12); $n = [BitConverter]::ToUInt16($b, $p + 2); $p += 4
  for ($i = 0; $i -lt $n; $i++) {
    $name = ''; $q = $p + 8; while ($b[$q]) { $name += [char]$b[$q]; $q++ }
    if ($name -ceq '#US') { $us = $root + [BitConverter]::ToInt32($b, $p) }
    $p += 8 + 4 * [int][Math]::Ceiling(($name.Length + 1) / 4)
  }
  # GetFolderPath(Personal), then a text, then the next call: that text is the folder of the account.
  $names = @([regex]::Matches($s, '\x1B\x28[\s\S]{3}\x0A\x72([\s\S]{3})\x70\x28') | ForEach-Object {
    $t = [Text.Encoding]::GetEncoding(28591).GetBytes($_.Groups[1].Value); $a = $us + $t[0] + 256 * $t[1] + 65536 * $t[2]
    if ($b[$a] -lt 128) { [Text.Encoding]::Unicode.GetString($b, $a + 1, $b[$a] - 1) }
  } | Sort-Object -Unique)
  @{ dev = $dev; folder = ($names -join ','); id = ([regex]'AppInfo\.PackageName[\x00-\x7F]([a-z.]+)').Match($s).Groups[1].Value }
}

# Each page of the repo is in the package, byte for byte; the one style sheet that a Release build strips is the stripped one.
function Pages-Wrong([scriptblock]$hashOf, [string]$obj) {
  $strip = Join-Path $obj 'spixi-strip\html\spixi.tokens.css'
  if (-not (Test-Path $strip)) { return 'spixi.tokens.css (the build did not strip it)' }
  $wrong = @()
  foreach ($f in Get-ChildItem $raw -Recurse -File) {
    $rel = $f.FullName.Substring($raw.Length + 1).Replace('\', '/')
    $want = $(if ($rel -eq 'html/spixi.tokens.css') { Sha $strip } else { Sha $f.FullName })
    if ((& $hashOf $rel) -ne $want) { $wrong += $rel }
  }
  $wrong
}

function Tool([string]$name, [string[]]$places) {
  $t = @($places | Where-Object { $_ -and (Test-Path $_) } | ForEach-Object { Get-ChildItem $_ -Filter $name -File -Recurse -ErrorAction SilentlyContinue } | Sort-Object FullName | Select-Object -Last 1)
  if (-not $t.Count) { throw ($name + ' was not found on this PC: install the SDK that holds it') }
  $t[0].FullName
}

# The path and the alias of the key. The file lies outside the repo, and so must the key.
function Read-Signing {
  $f = Join-Path $env:USERPROFILE 'spixi-next-signing.txt'
  if (-not (Test-Path $f)) { throw 'NO KEY: there is no file spixi-next-signing.txt in your user folder. It has two lines: keystore=<full path of the key file> and alias=<name of the key>. Nothing was built.' }
  $v = @{}; foreach ($l in [IO.File]::ReadAllLines($f)) { $k = $l.Split([char[]]'=', 2); if ($k.Count -eq 2) { $v[$k[0].Trim()] = $k[1].Trim() } }
  if (-not $v['keystore'] -or -not $v['alias']) { throw 'NO KEY: spixi-next-signing.txt needs the two lines keystore= and alias=. Nothing was built.' }
  if (-not (Test-Path -LiteralPath $v['keystore'] -PathType Leaf)) { throw 'NO KEY: the key file that spixi-next-signing.txt names is not there. Nothing was built.' }
  $full = (Resolve-Path -LiteralPath $v['keystore']).ProviderPath
  if ($full.StartsWith((Split-Path $repo -Parent), [StringComparison]::OrdinalIgnoreCase)) { throw 'the key file lies in the project folder: move it to a folder of its own outside, change spixi-next-signing.txt, then run this line again. Nothing was built.' }
  $script:hide = @($full, $full.Replace('\', '/'), $v['keystore'], (Split-Path $full -Parent))
  @{ file = $full; alias = $v['alias'] }
}

function Android-Package([string]$kind) {
  $key = Read-Signing
  $sdk = @((Join-Path ${env:ProgramFiles(x86)} 'Android\android-sdk\build-tools'), (Join-Path $env:LOCALAPPDATA 'Android\Sdk\build-tools'))
  $jdk = @((Join-Path $env:ProgramFiles 'Android\openjdk'), $env:JAVA_HOME)
  $keytool = Tool 'keytool.exe' $jdk
  $secret = Read-Host 'Password of the key (it does not show)' -AsSecureString
  $ptr = [Runtime.InteropServices.Marshal]::SecureStringToBSTR($secret)
  try {
    [Environment]::SetEnvironmentVariable($passVar, [Runtime.InteropServices.Marshal]::PtrToStringBSTR($ptr), 'Process')
    # The password and the alias are tested before the long build. Only the fingerprint of the certificate is taken from the answer: it is public.
    $ErrorActionPreference = 'Continue'
    $list = (& $keytool '-J-Duser.language=en' -list -v -keystore $key.file -alias $key.alias '-storepass:env' $passVar 2>&1 | Out-String); $code = $LASTEXITCODE
    $ErrorActionPreference = 'Stop'
    if ($code) { throw 'the key did not open: the password is wrong, or the alias in spixi-next-signing.txt is not in the key file. Nothing was built.' }
    if ($list -match 'CN=Android Debug') { throw 'this is the debug key of Android: Spixi Next needs a key of its own. Nothing was built.' }
    $print = ([regex]'SHA256:\s*([0-9A-Fa-f:]{95})').Match($list).Groups[1].Value.Replace(':', '').ToLower()
    Need ($print.Length -eq 64) 'the fingerprint of the key was not read'
    Fact 'keySha256' $print
    Git-Facts
    Wipe (Join-Path $proj 'bin\Next\Release\net10.0-android'); Wipe (Join-Path $proj 'obj\Next\Release\net10.0-android')
    Build-It ('.' + $kind) @('-f', 'net10.0-android', ('-p:AndroidPackageFormat=' + $kind), '-p:AndroidKeyStore=true', ('-p:AndroidSigningKeyStore=' + $key.file), ('-p:AndroidSigningKeyAlias=' + $key.alias),
      ('-p:AndroidSigningKeyPass=env:' + $passVar), ('-p:AndroidSigningStorePass=env:' + $passVar))
  } finally {
    [Environment]::SetEnvironmentVariable($passVar, $null, 'Process')
    [Runtime.InteropServices.Marshal]::ZeroFreeBSTR($ptr)
  }
  $made = Join-Path $binAnd ($id + '-Signed.' + $kind)
  $target = ''
  if (-not $script:bad.Count -and -not (Test-Path $made)) { $script:bad += 'the build made no signed package' }
  if (-not $script:bad.Count) {
    # The manifest that the build merged from the app and its libraries, the same for both kinds.
    $m = [IO.File]::ReadAllText((Join-Path $objAnd 'android\AndroidManifest.xml'))
    $names = @([regex]::Matches($m, '(?:android:authorities|<permission[^>]*android:name)="([^"]+)"') | ForEach-Object { $_.Groups[1].Value.Split(';') })
    Fact 'package' ([regex]'\bpackage="([^"]+)"').Match($m).Groups[1].Value
    Fact 'versionCode' ([regex]'android:versionCode="([^"]+)"').Match($m).Groups[1].Value
    Fact 'labels' (@([regex]::Matches($m, '<(?:application|activity)\b[^>]*android:label="([^"]+)"') | ForEach-Object { $_.Groups[1].Value }) -join ',')
    Fact 'ownNames' $names.Count
    Need ($script:facts -contains ('package=' + $id)) 'another app id in the package'
    Need ($script:facts -contains ('versionCode=' + (Build-Number))) 'another version code in the package'
    Need ($script:facts -contains 'labels=Spixi Next,Spixi Next') 'another name under the icon'
    Need ($m -notmatch 'android:debuggable="true"') 'the package is DEBUGGABLE'
    Need ($names.Count -ge 7 -and -not @($names | Where-Object { -not $_.StartsWith($id + '.') }).Count) 'a provider or a permission has a name that another app can have'
    $dll = Read-Dll (Join-Path $objAnd 'Spixi.dll')
    Fact 'devWords' $dll.dev
    Fact 'folder' $dll.folder
    Need ($dll.dev -eq 0) 'developer words in the package'
    Need ($dll.folder -ceq 'Spixi') 'the folder of the account is not the one that the backup rules name'
    Add-Type -AssemblyName System.IO.Compression.FileSystem
    $z = [IO.Compression.ZipFile]::OpenRead($made); $sum = [Security.Cryptography.SHA256]::Create()
    try {
      $assets = @{}; $start = $(if ($kind -eq 'aab') { 'base/assets/' } else { 'assets/' })
      foreach ($e in $z.Entries) { if ($e.FullName.StartsWith($start)) { $st = $e.Open(); $assets[$e.FullName.Substring($start.Length)] = [BitConverter]::ToString($sum.ComputeHash($st)).Replace('-', ''); $st.Dispose() } }
    } finally { $z.Dispose() }
    $wrong = @(Pages-Wrong { param($rel) $assets[$rel] } $objAnd)
    Fact 'pagesWrong' $wrong.Count
    Need (-not $wrong.Count) ('pages that are not the ones of the repo: ' + (($wrong | Select-Object -First 3) -join ', '))
    $ErrorActionPreference = 'Continue'
    if ($kind -eq 'apk') {
      # The same facts once more, out of the finished package.
      $badge = (& (Tool 'aapt2.exe' $sdk) dump badging $made 2>&1 | Out-String)
      $has = @(("package: name='" + $id + "' versionCode='" + (Build-Number) + "'"), "application-label:'Spixi Next'", "launchable-activity: name='") | Where-Object { $badge.Contains($_) }
      Need (@($has).Count -eq 3 -and $badge -match "launchable-activity: [^\r\n]* label='Spixi Next'" -and $badge -notmatch 'application-debuggable') 'the finished package has another id, number or name, or is debuggable'
      $env:JAVA_HOME = Split-Path (Split-Path $keytool -Parent) -Parent
      $certs = (& (Tool 'apksigner.bat' $sdk) verify --print-certs $made 2>&1 | Out-String)
      $signed = ([regex]'certificate SHA-256 digest: ([0-9a-f]{64})').Match($certs).Groups[1].Value
    } else {
      $certs = (& $keytool '-J-Duser.language=en' -printcert -jarfile $made 2>&1 | Out-String)
      $signed = ([regex]'SHA256:\s*([0-9A-Fa-f:]{95})').Match($certs).Groups[1].Value.Replace(':', '').ToLower()
    }
    $ErrorActionPreference = 'Stop'
    Fact 'signedBy' $signed
    Need ($signed -and $signed -eq $print) 'the package is not signed with this key'
    if (-not $script:bad.Count) {
      $target = Join-Path $out (Package-Name ('.' + $kind)); Copy-Item -LiteralPath $made ($target + '.part') -Force
      Fact 'bytes' (Get-Item ($target + '.part')).Length; Fact 'sha256' (Sha ($target + '.part'))
    }
  }
  Finish $target
}

# The newest package of the commit that the folder stands on, never one of an older commit.
function Newest([string]$end) {
  $f = @(Get-ChildItem $out -Filter ('Spixi-Next-*-' + (Commit) + $end) -File -ErrorAction SilentlyContinue | Sort-Object LastWriteTime | Select-Object -Last 1)
  if (-not $f.Count) { throw 'there is no package of this commit: run the build step first' }
  $f[0].FullName
}

# The app for Windows, built and checked in its output folder. $end is the end of the package name, $more goes to the build.
function Windows-App([string]$end, [string[]]$more) {
  if (@(Get-Process -Name 'Spixi' -ErrorAction SilentlyContinue | Where-Object { $_.Path -and $_.Path.StartsWith($binWin, [StringComparison]::OrdinalIgnoreCase) }).Count) { throw ($name + ' still runs from the build folder: close it and run this line again') }
  Git-Facts
  Wipe (Join-Path $proj ('bin\' + $winDir)); Wipe (Join-Path $proj ('obj\' + $winDir))
  Build-It $end (@('-f', $winTfm, '-p:Platform=x64') + $more)
  $exe = Join-Path $binWin 'Spixi.exe'
  if (-not $script:bad.Count -and -not (Test-Path $exe)) { $script:bad += 'the build made no Spixi.exe' }
  if (-not $script:bad.Count) {
    # "dotnet build" does not put the pages beside Spixi.exe, and the app would show old ones: they are copied here, the stripped style sheet last.
    Copy-Item (Join-Path $raw '*') $binWin -Recurse -Force
    $strip = Join-Path $objWin 'spixi-strip\html\spixi.tokens.css'
    if (Test-Path $strip) { Copy-Item $strip (Join-Path $binWin 'html') -Force }
    $wrong = @(Pages-Wrong { param($rel) $t = Join-Path $binWin $rel; if (Test-Path -LiteralPath $t) { Sha $t } } $objWin)
    $dll = Read-Dll (Join-Path $binWin 'Spixi.dll')
    Fact 'appId' $dll.id; Fact 'folder' $dll.folder; Fact 'devWords' $dll.dev; Fact 'pagesWrong' $wrong.Count
    Fact 'windowsName' (Get-Item $exe).VersionInfo.FileDescription
    Need ($dll.id -ceq $id) 'the settings and the passwords would lie in the folder of another app'
    Need ($dll.folder -ceq $name) ('the account would lie in another folder than Documents\' + $name)
    Need ($dll.dev -eq 0) 'developer words in the build'
    Need (-not $wrong.Count) ('pages that are not the ones of the repo: ' + (($wrong | Select-Object -First 3) -join ', '))
    Need ((Get-Item $exe).VersionInfo.FileDescription -ceq $name) 'Windows would show another name'
    $left = @(Get-ChildItem $binWin -Force | Where-Object { $_.Name -eq 'Spixi.exe.WebView2' -or $_.Name -eq 'ixian.cfg' -or $_.Name -like '*.log' })
    Need (-not $left.Count) 'files of a test run lie in the build folder'
  }
}

# The .NET runtime lies beside Spixi.exe, so the PC needs none, and the licence texts of the .NET SDK go with it. Their first line goes into the result.
function Runtime-Check {
  $have = @([regex]::Matches([IO.File]::ReadAllText((Join-Path $binWin 'Spixi.runtimeconfig.json')), '"name":\s*"([^"]+)",\s*"version":\s*"([^"]+)"') | ForEach-Object { $_.Groups[1].Value + ' ' + $_.Groups[2].Value })
  Fact 'runtime' ($have -join ', ')
  Need ([IO.File]::ReadAllText((Join-Path $binWin 'Spixi.runtimeconfig.json')).Contains('"includedFrameworks"')) 'the app would ask for .NET on the PC'
  foreach ($f in @('hostfxr.dll', 'hostpolicy.dll', 'coreclr.dll', 'System.Private.CoreLib.dll')) { Need (Test-Path (Join-Path $binWin $f)) ('the .NET runtime is not complete: no ' + $f) }
  $sdk = Split-Path (Get-Command dotnet -CommandType Application | Select-Object -First 1).Source -Parent
  foreach ($f in @('LICENSE.txt', 'ThirdPartyNotices.txt')) {
    if (Test-Path (Join-Path $sdk $f)) { Fact $f (@([IO.File]::ReadAllLines((Join-Path $sdk $f)) | Where-Object { $_.Trim() })[0]) }
    if (Test-Path (Join-Path $sdk $f)) { Copy-Item (Join-Path $sdk $f) (Join-Path $binWin ('dotnet-' + $f)) -Force } else { Need $false ('the licence text of .NET is not beside dotnet: ' + $f) }
  }
}

# Inno Setup writes its place and its version into the list of installed apps.
function Inno-Setup {
  $keys = @('HKCU:\Software', 'HKLM:\SOFTWARE', 'HKLM:\SOFTWARE\WOW6432Node') | ForEach-Object { $_ + '\Microsoft\Windows\CurrentVersion\Uninstall\Inno Setup 7_is1' }
  foreach ($v in @($keys | Where-Object { Test-Path $_ } | ForEach-Object { Get-ItemProperty $_ } | Where-Object { $_.InstallLocation })) {
    $exe = Join-Path $v.InstallLocation 'ISCC.exe'
    if (($v.DisplayVersion -as [version]) -ge [version]'7.1.1' -and (Test-Path -LiteralPath $exe)) { Fact 'innoSetup' $v.DisplayVersion; return $exe }
  }
  throw 'this step needs Inno Setup 7.1.1 or a newer 7, and it is not on this PC. Get it from its official page, https://jrsoftware.org/isdl.php, install it, then run this line again. Nothing was built.'
}

# Signing is optional. The file names a certificate in the certificate store of Windows, it holds no key and no password. Without the file nothing is signed.
function Sign-Command {
  $f = Join-Path $env:USERPROFILE 'spixi-windows-signing.txt'
  if (-not (Test-Path $f)) { return '' }
  $v = @{}; foreach ($l in [IO.File]::ReadAllLines($f)) { $k = $l.Split([char[]]'=', 2); if ($k.Count -eq 2) { $v[$k[0].Trim()] = $k[1].Trim() } }
  if (-not $v['certificate'] -or -not $v['timestamp']) { throw 'spixi-windows-signing.txt needs the two lines certificate=<name of the certificate> and timestamp=<address of the time server>. Nothing was built.' }
  if ($v['certificate'] -match '["$]' -or $v['timestamp'] -notmatch '^https?://[^\s"$]+$') { throw 'spixi-windows-signing.txt: a name with a quote or a dollar sign, or a wrong address of the time server. Nothing was built.' }
  '$q' + (Tool 'signtool.exe' @((Join-Path ${env:ProgramFiles(x86)} 'Windows Kits\10\bin'))) + '$q sign /n $q' + $v['certificate'] + '$q /fd sha256 /tr ' + $v['timestamp'] + ' /td sha256 $f'
}

switch ($Step) {
  'windows' {
    Windows-App '-Win.zip' @()
    $zip = ''
    if (-not $script:bad.Count) {
      Add-Type -AssemblyName System.IO.Compression; Add-Type -AssemblyName System.IO.Compression.FileSystem
      $zip = Join-Path $out (Package-Name '-Win.zip')
      $z = [IO.Compression.ZipFile]::Open($zip + '.part', [IO.Compression.ZipArchiveMode]::Create)
      try {
        foreach ($f in Get-ChildItem $binWin -Recurse -File -Force | Where-Object { $_.Extension -ne '.pdb' }) {
          [void][IO.Compression.ZipFileExtensions]::CreateEntryFromFile($z, $f.FullName, ('Spixi Next/' + $f.FullName.Substring($binWin.Length + 1).Replace('\', '/')), [IO.Compression.CompressionLevel]::Optimal)
        }
      } finally { $z.Dispose() }
      $z = [IO.Compression.ZipFile]::OpenRead($zip + '.part'); $n = @($z.Entries | ForEach-Object { $_.FullName }); $z.Dispose()
      Fact 'zipFiles' $n.Count
      Need (-not @($n | Where-Object { $_ -like '*.pdb' -or -not $_.StartsWith('Spixi Next/') }).Count) 'the zip holds a .pdb or a file outside its folder'
      Need (($n -contains 'Spixi Next/Spixi.exe') -and ($n -contains 'Spixi Next/html/chat.html')) 'the zip has no app or no pages'
      Fact 'bytes' (Get-Item ($zip + '.part')).Length; Fact 'sha256' (Sha ($zip + '.part'))
    }
    Finish $zip
  }
  'windows-setup' {
    $iscc = Inno-Setup; $sign = Sign-Command
    # One target framework: with SelfContained the restore would give the phone targets the runtime of this PC.
    Windows-App '-Setup.exe' @('-p:SelfContained=true', ('-p:TargetFrameworks=' + $winTfm))
    $setup = ''
    if (-not $script:bad.Count) { Runtime-Check }
    if (-not $script:bad.Count) {
      $icon = $(if ($next) { 'Resources\AppIcon\next\' + ([regex]'<SpixiNextIcon>(\w+)<').Match([IO.File]::ReadAllText((Join-Path $proj 'SpixiNext.targets'))).Groups[1].Value } else { 'Platforms\Windows' }) + '\appicon_windows.ico'
      $all = @('/Qp', ('/DEdition=' + $App), ('/DAppDir=' + $binWin), ('/DAppVersion=' + (Version-Text)), ('/DIconFile=' + (Join-Path $proj $icon)), ('/O' + $objWin), '/Fsetup')
      if ($sign) { $all += @('/DSign', ('/Sspixi=' + $sign)) }
      $ErrorActionPreference = 'Continue'
      & $iscc ($all + (Join-Path $repo 'installer\windows\spixi.iss')) 2>&1 | ForEach-Object { "$_" } | Out-File -Encoding utf8 -Append $log; $code = $LASTEXITCODE
      $ErrorActionPreference = 'Stop'
      $made = Join-Path $objWin 'setup.exe'
      Need ($code -eq 0 -and (Test-Path $made)) ('Inno Setup made no installer, see ' + (Split-Path $log -Leaf))
    }
    if (-not $script:bad.Count) {
      if ($sign) { foreach ($f in @($made, (Join-Path $binWin 'Spixi.exe'))) { Need ((Get-AuthenticodeSignature -LiteralPath $f).Status -eq 'Valid') ('not signed: ' + (Split-Path $f -Leaf)) } }
      $signed = $(if ($sign) { 'signed' } else { 'not signed' }); Fact 'signature' $signed; $script:note = ' - ' + $signed + $script:note
      $setup = Join-Path $out (Package-Name '-Setup.exe'); Copy-Item -LiteralPath $made ($setup + '.part') -Force
      $sha = Sha ($setup + '.part')
      Fact 'bytes' (Get-Item -LiteralPath ($setup + '.part')).Length; Fact 'sha256' $sha
      if (-not $script:bad.Count) { [IO.File]::WriteAllText($setup + '.sha256', $sha.ToLower() + '  ' + (Split-Path $setup -Leaf) + "`n") }
    }
    Finish $setup
  }
  'windows-start' {
    $zip = Newest '-Win.zip'; $to = Join-Path $out 'spixi-next-run'
    if (@(Get-Process -Name 'Spixi' -ErrorAction SilentlyContinue | Where-Object { $_.Path -and $_.Path.StartsWith($to, [StringComparison]::OrdinalIgnoreCase) }).Count) { throw 'Spixi Next runs already: close it and run this line again' }
    Wipe $to
    Add-Type -AssemblyName System.IO.Compression.FileSystem
    [IO.Compression.ZipFile]::ExtractToDirectory($zip, $to)
    $dir = Join-Path $to 'Spixi Next'
    Start-Process (Join-Path $dir 'Spixi.exe') -WorkingDirectory $dir
    'started ' + (Split-Path $zip -Leaf)
  }
  'android' { Android-Package 'apk' }
  'android-aab' { Android-Package 'aab' }
  'android-install' {
    $apk = Newest '.apk'
    $s = @(adb.exe devices | Select-String '^(\S+)\s+device\s*$' | ForEach-Object { $_.Matches[0].Groups[1].Value })
    if ($s.Count -ne 1) { throw ('this step needs one connected phone, and there are ' + $s.Count) }
    $ErrorActionPreference = 'Continue'
    $r = (adb.exe -s $s[0] install -r $apk 2>&1 | Out-String)
    $ErrorActionPreference = 'Stop'
    if ($r -match 'INSTALL_FAILED_UPDATE_INCOMPATIBLE') { throw 'NOT installed: the Spixi Next on the phone has the signature of another key. Nothing was removed. Tell the main chat.' }
    if ($r -match 'INSTALL_FAILED_VERSION_DOWNGRADE') { throw 'NOT installed: the phone has a build with a higher number. Build again with a higher -Build.' }
    if ($r -notmatch 'Success') { throw ('NOT installed: ' + $r.Trim()) }
    'installed ' + (Split-Path $apk -Leaf)
  }
}
