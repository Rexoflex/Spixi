<#
gate-env.test.ps1 - the logic of gate-env.ps1 with a fake process list (batch toolsgate). It runs on Windows and on Linux:
  powershell -NoProfile -ExecutionPolicy Bypass -File scripts\device\gate-env.test.ps1
It does NOT test the native read of a real process: that needs Windows, and its first run is the first run of the gate card.
Exit code 0 = every row passed.
#>
$ErrorActionPreference = 'Stop'
. (Join-Path $PSScriptRoot 'gate-env.ps1')

$script:Pass = 0; $script:Fail = 0
function Ok([bool]$Is, [string]$What) {
    if ($Is) { $script:Pass++ } else { $script:Fail++; Write-Host ('  FAILED: ' + $What) }
}

# The fakes: a clock that moves with each poll; $Fake.Procs = the processes, each with From / To (ms), and its facts.
function Initialize-GateNative { if ($script:Fake.Boom) { throw 'boom at C:\some\place' } }
function Get-GateMs { return $script:FakeMs }
function Wait-GatePoll { $script:FakeMs += 40 }
function Get-GateProcesses {
    if ($script:FakeCalls -eq 0 -and (Test-Path -LiteralPath $tmp)) { $script:AtStart = [System.IO.File]::ReadAllText($tmp) }
    $script:FakeCalls++
    return @($script:Fake.Procs | Where-Object { $script:FakeMs -ge $_.From -and $script:FakeMs -lt $_.To } | ForEach-Object { '' + $_.Id + "`t" + $_.Parent + "`t" + $_.Name })
}
function Read-GateFacts([int]$Id) {
    $p = @($script:Fake.Procs | Where-Object { $_.Id -eq $Id })[0]
    if ($script:FakeMs -lt $p.ReadyAt) { return @($p.Early, '', '') }
    return @($p.State, $p.Cmd, $p.Var)
}
function P([int]$Id, [int]$Parent, [string]$Name, [int]$From, [string]$Cmd, [string]$Var, [string]$State = 'ok', [int]$To = 999999, [int]$ReadyAt = -1, [string]$Early = 'retry') {
    return @{ Id = $Id; Parent = $Parent; Name = $Name; From = $From; To = $To; Cmd = $Cmd; Var = $Var; State = $State; ReadyAt = $ReadyAt; Early = $Early }
}
$tmp = Join-Path ([System.IO.Path]::GetTempPath()) ('gate-env-test-' + $PID + '.txt')

function Run([string]$Name, [string]$Card, [object[]]$Procs, [string]$Want, [string]$Reason, [switch]$Boom, [switch]$NoSpixi) {
    $all = @(P 4 0 'System' 0 '' '' 'denied') + @(P 900 4 'svchost.exe' 0 '' '' 'denied')
    if (-not $NoSpixi) { $all += (P 1000 900 'Spixi.exe' 0 '"C:\Users\Someone\Spixi.exe"' 'yes') }
    $script:Fake = @{ Procs = @($all + $Procs); Boom = [bool]$Boom }
    $script:FakeMs = 0; $script:FakeCalls = 0
    [System.IO.File]::WriteAllText($tmp, 'RESULT: PASS (an old run)')
    $code = Invoke-Gate $Card $tmp 6>$null
    $text = [System.IO.File]::ReadAllText($tmp)
    $rows = @($text -split "`r`n" | Where-Object { $_ -like 'RESULT:*' })
    $wantCode = 2; if ($Want -eq 'PASS') { $wantCode = 0 }; if ($Want -eq 'FAIL') { $wantCode = 1 }
    $good = $rows.Count -eq 1 -and $rows[0].StartsWith('RESULT: ' + $Want + ' (') -and $rows[0].Contains($Reason) -and $code -eq $wantCode
    Ok $good ($Name + ' -> ' + ($rows -join ' | ') + ' code ' + $code)
    $script:Text = $text
}

$web = '"C:\Program Files\Browser\b.exe" --single-argument https://www.spixi.io/?secret=QUERY'
$mail = '"C:\Program Files\Mail\m.exe" -compose "mailto:support@spixi.io?subject=Spixi%20translation%20problem%20%28sl%29"'

# PASS and what is written
Run 'web, clean' 'w8' @(P 2000 1000 'firefox.exe' 5000 $web 'no') 'PASS' 'firefox.exe'
Ok ($script:Text.Contains('control: yes')) 'the control line is in the file'
Ok ($script:AtStart.Contains('RESULT: NOT PROVED (the run did not finish)') -and -not $script:AtStart.Contains('RESULT: PASS')) 'an old PASS is gone from the file before the run starts'
Ok ($script:Text.Contains('parent Spixi.exe (id 1000)') -and $script:Text.Contains('https://www.spixi.io') -and $script:Text.Contains('variable: no')) 'the evidence line names parent, link and variable'
Ok (-not ($script:Text -match 'QUERY|secret|Program Files|Someone|single-argument')) 'no query, no path, no argument in the file'
Ok ($script:FakeMs -lt 9000) 'the watch ends 3 s after the read, not at the time-out'
Run 'mail, clean' 'w9' @(P 2000 900 'thunderbird.exe' 5000 $mail 'no') 'PASS' 'thunderbird.exe'
Ok (-not ($script:Text -match 'support|translation%20|subject|sl%29')) 'no mail address and no subject in the file'
Run 'a click at 59.9 s still gets the full 3 s' 'w8' @((P 2000 1000 'firefox.exe' 59900 $web 'no'), (P 2001 2000 'firefox.exe' 61500 $web 'yes')) 'FAIL' 'firefox.exe'
Run 'the parent ended before the child was seen' 'w8' @((P 1500 1000 'broker.exe' 4000 'x' 'no' 'ok' 4500), (P 2000 1500 'chrome.exe' 5000 $web 'no')) 'PASS' 'chrome.exe'
Ok ($script:Text.Contains('parent broker.exe (id 1500)')) 'an ended parent keeps its name'
Run 'read only at the third try' 'w8' @(P 2000 1000 'chrome.exe' 5000 $web 'no' 'ok' 999999 5080) 'PASS' 'chrome.exe'
Run 'Spixi web view children with the variable do not matter' 'w8' @((P 2100 1000 'msedgewebview2.exe' 4000 '--type=utility' 'yes'), (P 2000 1000 'chrome.exe' 5000 $web 'no')) 'PASS' 'chrome.exe'

# FAIL
Run 'web, handed on' 'w8' @(P 2000 1000 'msedge.exe' 5000 $web 'yes') 'FAIL' 'msedge.exe'
Run 'mail, handed on' 'w9' @(P 2000 1000 'olk.exe' 5000 $mail 'yes') 'FAIL' 'olk.exe'
Run 'the second process has it' 'w8' @((P 2000 900 'firefox.exe' 5000 $web 'no'), (P 2001 2000 'firefox.exe' 6000 $web 'yes')) 'FAIL' 'firefox.exe'
Run 'a helper with the link has it' 'w8' @(P 2000 1000 'LaunchWinApp.exe' 5000 $web 'yes') 'FAIL' 'LaunchWinApp.exe'

# NOT PROVED: never a PASS without the control
Run 'no Spixi' 'w8' @(P 2000 900 'chrome.exe' 5000 $web 'no') 'NOT PROVED' 'no Spixi runs' -NoSpixi
Ok ($script:FakeMs -eq 0) 'no watch without the control'
Run 'control is no' 'w8' @((P 1000 900 'Spixi.exe' 0 '' 'no'), (P 2000 1000 'chrome.exe' 5000 $web 'no')) 'NOT PROVED' 'the control failed' -NoSpixi
Run 'control is denied' 'w8' @((P 1000 900 'Spixi.exe' 0 '' '' 'denied'), (P 2000 1000 'chrome.exe' 5000 $web 'no')) 'NOT PROVED' 'more rights' -NoSpixi
Run 'control has no whole block' 'w8' @((P 1000 900 'Spixi.exe' 0 'x' ''), (P 2000 1000 'chrome.exe' 5000 $web 'no')) 'NOT PROVED' 'could not be read' -NoSpixi
Run 'two Spixi' 'w8' @((P 1001 900 'Spixi.exe' 0 'x' 'yes'), (P 2000 1000 'chrome.exe' 5000 $web 'no')) 'NOT PROVED' 'more than one Spixi'
# NOT PROVED: never a PASS without a process of the click
Run 'no new process' 'w8' @() 'NOT PROVED' 'close every window'
Ok ($script:FakeMs -ge 60000 -and $script:FakeMs -lt 61000) 'the watch ends at 60 s'
Run 'the browser ran before the click (WALK 2751)' 'w8' @(P 412 900 'firefox.exe' 0 $web 'no') 'NOT PROVED' 'no new process'
Ok ($script:Text.Contains('runs already: firefox.exe')) 'the note names the browser that runs'
Run 'another link' 'w8' @(P 2000 900 'chrome.exe' 5000 'chrome.exe https://example.com/a' 'no') 'NOT PROVED' 'none holds the link'
Run 'a host that only looks like ours' 'w8' @(P 2000 900 'chrome.exe' 5000 'chrome.exe https://spixi.io.example.com/ https://notspixi.io/ https://spixi.io@example.com/ C:\spixi.io' 'no') 'NOT PROVED' 'none holds the link'
Run 'another mail link' 'w9' @(P 2000 900 'olk.exe' 5000 'olk.exe mailto:a@example.com' 'no') 'NOT PROVED' 'none holds the link'
Ok ($script:Text.Contains('mailto: (another address)') -and -not $script:Text.Contains('a@example.com')) 'another address is not written'
Run 'the web link on the mail card' 'w9' @(P 2000 900 'chrome.exe' 5000 $web 'no') 'NOT PROVED' 'none holds the link'
Run 'it ended before the read' 'w8' @(P 2000 900 'chrome.exe' 5000 '' '' 'gone' 5040) 'NOT PROVED' 'before the read'
Ok ($script:Text.Contains('it ended before it could be read')) 'the evidence line says that it ended'
Run '32-bit' 'w8' @(P 2000 900 'chrome.exe' 5000 '' '' '32-bit') 'NOT PROVED' 'closed to us'
Run 'the link was read, the environment not' 'w8' @(P 2000 900 'chrome.exe' 5000 $web '') 'NOT PROVED' 'environment of a process with the link'
Run 'one read, one with the link not read' 'w8' @((P 2000 900 'chrome.exe' 5000 $web 'no'), (P 2001 2000 'chrome.exe' 5000 $web '')) 'NOT PROVED' 'environment of a process with the link'
Run 'Spixi started a process that was not read' 'w8' @((P 2001 1000 'stub.exe' 4900 '' '' 'gone' 4940), (P 2000 900 'chrome.exe' 5000 $web 'no')) 'NOT PROVED' 'Spixi itself started a process that could not be read: stub.exe'
Run 'a process of Windows that is closed to us does not matter' 'w8' @((P 2001 900 'svchost.exe' 4900 '' '' 'denied'), (P 2000 900 'chrome.exe' 5000 $web 'no')) 'PASS' 'chrome.exe'
Run 'only a helper of Windows' 'w8' @(P 2000 900 'OpenWith.exe' 5000 $web 'no') 'NOT PROVED' 'only a helper'
Run 'another new process has it' 'w9' @((P 2000 900 'thunderbird.exe' 5000 $mail 'no'), (P 2001 1000 'other.exe' 5100 'x' 'yes')) 'NOT PROVED' 'another new process has the variable: other.exe'
Run 'an error' 'w8' @() 'NOT PROVED' 'an error stopped the run' -Boom
Ok ($script:Text -match 'ERROR line \d+: ' -and $script:Text.Contains('boom at (path)') -and -not $script:Text.Contains('some')) 'the error and its line are in the file, its path is not'
Ok ((Protect-GateError "Access to the path 'C:\Users\O'Brien\x y.cs' is denied") -ceq "Access to the path '(path)") 'a path with a quote sign goes whole'
Ok ((Protect-GateError 'at \\srv\x y') -ceq 'at (path)' -and (Protect-GateError 'at \Device\HarddiskVolume3\Users\n') -ceq 'at (path)' -and (Protect-GateError 'disk full') -ceq 'disk full') 'a network path and a device path go, other text stays'
Remove-Item -LiteralPath $tmp

# No file = no PASS in the window.
$script:Fake = @{ Procs = @((P 1000 900 'Spixi.exe' 0 '' 'yes'), (P 2000 1000 'chrome.exe' 5000 $web 'no')); Boom = $false }; $script:FakeMs = 0
$out = @(Invoke-Gate 'w8' (Join-Path $tmp 'no-such-folder.txt') 6>&1 | ForEach-Object { '' + $_ })
Ok ($out[-1] -eq '2' -and $out[-2].StartsWith('RESULT: NOT PROVED')) 'a file that cannot be written gives NOT PROVED'
function Save-GateFile([string[]]$Extra) { if ($Extra[0] -notlike '*did not finish*') { throw 'disk full' } }
$script:Fake = @{ Procs = @((P 1000 900 'Spixi.exe' 0 '' 'yes'), (P 2000 1000 'chrome.exe' 5000 $web 'no')); Boom = $false }; $script:FakeMs = 0
$out = @(Invoke-Gate 'w8' $tmp 6>&1 | ForEach-Object { '' + $_ })
Ok ($out[-1] -eq '2' -and $out[-2].StartsWith('RESULT: NOT PROVED (the file could not be written') -and $out[-2].Contains('delete it')) 'a PASS whose file cannot be written at the end gives NOT PROVED'

# The C# block: it compiles as C# 5 (Windows PowerShell 5.1), and the block reader.
$opt = @{}
if ($PSVersionTable.PSVersion.Major -ge 6) { $opt = @{ CompilerOptions = '-langversion:5' } }
Add-Type -TypeDefinition $script:GateNative -Language CSharp -IgnoreWarnings @opt
$n = $script:GateVar; $z = [string][char]0
function Find([string]$Block) { return [GateEnvNative]::Find($Block, $n) }
Ok ((Find ('A=1' + $z + 'SystemRoot=C:\W' + $z + $n + '=x' + $z + $z)) -ceq 'yes') 'Find: yes'
Ok ((Find ('A=1' + $z + 'SYSTEMROOT=C:\W' + $z + $n.ToLowerInvariant() + '=x' + $z + $z)) -ceq 'yes') 'Find: any letter case'
Ok ((Find ('=C:=C:\W' + $z + 'SystemRoot=C:\W' + $z + 'X' + $n + '=x' + $z + 'B=' + $n + '=x' + $z + $z)) -ceq 'no') 'Find: a longer name or a value is not the name'
Ok ((Find ('SystemRoot=C:\W' + $z + 'B=1' + $z + $z + $n + '=x' + $z + $z)) -ceq 'no') 'Find: nothing after the end mark counts'
Ok ((Find ('SystemRoot=C:\W' + $z + 'B=1' + $z)) -ceq '') 'Find: no end mark = not read'
Ok ((Find ('B=1' + $z + $z)) -ceq '') 'Find: no SystemRoot = not read'
Ok ((Find ($z + $z)) -ceq '') 'Find: an empty block = not read'

Write-Host ('gate-env.test: ' + $script:Pass + ' pass, ' + $script:Fail + ' fail')
if ($script:Fail) { exit 1 }
exit 0
