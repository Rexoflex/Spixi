<#
gate-env.ps1 - the two gate cards of Utils.openExternal as ONE line each (batch toolsgate). Windows PowerShell 5.1.

Usage:
  powershell -NoProfile -ExecutionPolicy Bypass -File scripts\device\gate-env.ps1 -Card w8     (a web link)
  powershell -NoProfile -ExecutionPolicy Bypass -File scripts\device\gate-env.ps1 -Card w9     (a mail link)

What it proves: Spixi sets the variable WEBVIEW2_USER_DATA_FOLDER for its own web view. A browser or a mail app that Spixi opens
must NOT get it. The script reads Spixi first (the control), asks for ONE click, watches the new processes for at most
60 seconds and reads the environment of each one for that ONE name.
  RESULT: PASS        the control is yes, a new process with the link of the card was read, and the variable is not there.
  RESULT: FAIL        a new process with the link of the card has the variable.
  RESULT: NOT PROVED  every other case, with the reason. It never means "good".
A PASS needs more than one clean process: the watch goes on for 3 s after the first one (Firefox starts a second process, a Windows
helper may start the browser). No PASS when only a Windows helper held the link, when the environment of a process with the
link was not read, when Spixi itself started a process (not its web view) that was not read, or when another new process that is not Spixi's own web view
has the variable.
LIMIT: "variable: yes" says that the variable is there, not who set it.

Output: <the folder above the repo>\Claude outputs\_transfer\gate-w8.txt (gate-w9.txt), and the same lines in the window. The file is
written first with NOT PROVED (the run did not finish), so a closed window leaves no old PASS. Exit code: 0 PASS, 1 FAIL,
2 NOT PROVED.
Privacy: never the value of a variable, never a path, never a mail address or a query string: of a command line only the scheme and
the host of a link are written. The file names every program that starts during the watch, so close other work first.
It only reads: no admin right, no driver, no event trace, no network, no write into another process. A 32-bit process is
"not read". Windows PowerShell compiles the C# block below into its own temp folder; the script itself writes the one file only.
Test: scripts/device/gate-env.test.ps1 (a fake process list). Dot-sourced, this file only defines its functions.
#>
param(
    [string]$Card = ''
)

$ErrorActionPreference = 'Stop'
$script:GateVar = 'WEBVIEW2_USER_DATA_FOLDER'
$script:GateLines = New-Object System.Collections.ArrayList
$script:GateFile = ''
$script:GateWatchMs = 60000   # the longest wait for the click
$script:GateGraceMs = 3000    # the watch after the first process with the link
$script:GatePollMs = 40
$script:GateTries = 25        # reads of one process before it is "not read"
# Spixi and its own web view: they have the variable by design.
$script:GateOwn = @('spixi.exe', 'msedgewebview2.exe')
# Parts of Windows that can hold a link for a moment and are not the browser or the mail app: no PASS on these alone.
$script:GateHelpers = @('openwith.exe', 'launchwinapp.exe', 'rundll32.exe', 'runtimebroker.exe', 'svchost.exe', 'explorer.exe',
    'dllhost.exe', 'sihost.exe', 'applicationframehost.exe', 'backgroundtaskhost.exe', 'cmd.exe', 'conhost.exe', 'powershell.exe', 'pwsh.exe')
$script:GateBrowsers = @('msedge.exe', 'chrome.exe', 'firefox.exe', 'brave.exe', 'opera.exe', 'vivaldi.exe')

# The native read. Each call and why it only reads:
#   CreateToolhelp32Snapshot, Process32FirstW, Process32NextW  a list of process ids, parent ids and exe names; opens no process.
#   OpenProcess  with PROCESS_QUERY_LIMITED_INFORMATION and PROCESS_VM_READ only: no right to write, to start a thread or to end it.
#   IsWow64Process  asks if the target is 32-bit.
#   NtQueryInformationProcess  class 0 (basic information): the address of the process environment block (PEB).
#   ReadProcessMemory  copies bytes of the target into this process: the PEB, the process parameters, the command line, the environment.
#   CloseHandle  gives the handle back.
# 64-bit layout: PEB+0x20 = the parameters; parameters+0x08 Flags, +0x70 CommandLine, +0x80 Environment. The environment is read page by
# page up to its end mark (two NUL), at most 4 MB; a size field is not used (it can be old after the variable was set).
# The environment stays in ReadFacts; only "yes", "no" or "" (not read) leaves it. "no" needs a block that was read to its end mark
# and that holds SystemRoot (every Windows process has it), so a wrong read is never a "no". C# 5 syntax (Windows PowerShell 5.1).
$script:GateNative = @'
using System;
using System.Collections.Generic;
using System.Runtime.InteropServices;
using System.Text;

public static class GateEnvNative
{
    [StructLayout(LayoutKind.Sequential, CharSet = CharSet.Unicode)]
    private struct Entry
    {
        public uint Size; public uint Usage; public uint Id; public IntPtr Heap; public uint Module; public uint Threads;
        public uint ParentId; public int Priority; public uint Flags;
        [MarshalAs(UnmanagedType.ByValTStr, SizeConst = 260)] public string Exe;
    }
    [StructLayout(LayoutKind.Sequential)]
    private struct Basic { public IntPtr Exit; public IntPtr Peb; public IntPtr Affinity; public IntPtr Priority; public IntPtr Id; public IntPtr Parent; }

    [DllImport("kernel32.dll", SetLastError = true)] private static extern IntPtr CreateToolhelp32Snapshot(uint flags, uint id);
    [DllImport("kernel32.dll", SetLastError = true, CharSet = CharSet.Unicode)] private static extern bool Process32FirstW(IntPtr snap, ref Entry e);
    [DllImport("kernel32.dll", SetLastError = true, CharSet = CharSet.Unicode)] private static extern bool Process32NextW(IntPtr snap, ref Entry e);
    [DllImport("kernel32.dll", SetLastError = true)] private static extern IntPtr OpenProcess(uint access, bool inherit, uint id);
    [DllImport("kernel32.dll", SetLastError = true)] private static extern bool IsWow64Process(IntPtr h, out bool wow);
    [DllImport("kernel32.dll", SetLastError = true)] private static extern bool ReadProcessMemory(IntPtr h, IntPtr at, byte[] into, IntPtr size, out IntPtr read);
    [DllImport("kernel32.dll")] private static extern bool CloseHandle(IntPtr h);
    [DllImport("ntdll.dll")] private static extern int NtQueryInformationProcess(IntPtr h, int cls, ref Basic info, int size, out int got);

    private const uint QueryLimited = 0x1000, VmRead = 0x0010;

    /* One text per process: id, parent id, exe name, with a tab between them. */
    public static string[] List()
    {
        List<string> rows = new List<string>();
        IntPtr snap = CreateToolhelp32Snapshot(2, 0);
        if (snap == new IntPtr(-1)) throw new InvalidOperationException("process list failed, error " + Marshal.GetLastWin32Error());
        try
        {
            Entry e = new Entry();
            e.Size = (uint)Marshal.SizeOf(typeof(Entry));
            bool more = Process32FirstW(snap, ref e);
            while (more) { rows.Add(e.Id + "\t" + e.ParentId + "\t" + e.Exe); more = Process32NextW(snap, ref e); }
        }
        finally { CloseHandle(snap); }
        return rows.ToArray();
    }

    private static byte[] Bytes(IntPtr h, long at, int size)
    {
        byte[] b = new byte[size];
        IntPtr got;
        if (at == 0 || !ReadProcessMemory(h, new IntPtr(at), b, new IntPtr(size), out got) || got.ToInt64() != size) return null;
        return b;
    }

    /* { state, command line, variable }: state "ok", "gone", "denied", "32-bit" or "retry"; variable "yes", "no" or "" (not read). */
    public static string[] ReadFacts(uint id, string name)
    {
        string[] r = new string[] { "retry", "", "" };
        IntPtr h = OpenProcess(QueryLimited | VmRead, false, id);
        if (h == IntPtr.Zero) { r[0] = Marshal.GetLastWin32Error() == 5 ? "denied" : "gone"; return r; }
        try
        {
            bool wow;
            if (!IsWow64Process(h, out wow)) return r;
            if (wow) { r[0] = "32-bit"; return r; }
            Basic info = new Basic();
            int got;
            if (NtQueryInformationProcess(h, 0, ref info, Marshal.SizeOf(typeof(Basic)), out got) != 0) return r;
            byte[] p = info.Peb == IntPtr.Zero ? null : Bytes(h, info.Peb.ToInt64() + 0x20, 8);
            if (p == null) return r;
            long par = BitConverter.ToInt64(p, 0);
            byte[] q = Bytes(h, par, 0x88);
            if (q == null) return r;
            int len = BitConverter.ToUInt16(q, 0x70);
            long text = BitConverter.ToInt64(q, 0x78);
            if ((BitConverter.ToUInt32(q, 0x08) & 1) == 0) text += par;   /* not normalized yet: an offset */
            byte[] c = len == 0 ? new byte[0] : Bytes(h, text, len);
            if (c == null) return r;
            r[1] = Encoding.Unicode.GetString(c);
            r[0] = "ok";
            long at = BitConverter.ToInt64(q, 0x80);
            StringBuilder block = new StringBuilder();
            while (at != 0 && (at & 1) == 0 && block.Length < 2097152)
            {
                int step = 4096 - (int)(at & 4095);
                byte[] e = Bytes(h, at, step);
                if (e == null) break;
                int from = Math.Max(0, block.Length - 1);
                for (int i = 0; i < step; i += 2) block.Append((char)BitConverter.ToUInt16(e, i));
                at += step;
                if (block.ToString(from, block.Length - from).IndexOf("\0\0", StringComparison.Ordinal) >= 0) break;
            }
            r[2] = Find(block.ToString(), name);
            return r;
        }
        finally { CloseHandle(h); }
    }

    /* "yes" / "no" for one name in an environment block (NAME=value NUL ... NUL NUL); "" when the block is not whole. */
    public static string Find(string block, string name)
    {
        bool found = false, whole = false, known = false;
        int at = 0;
        while (at < block.Length)
        {
            int end = block.IndexOf('\0', at);
            if (end < 0) break;
            if (end == at) { whole = true; break; }
            if (string.Compare(block, at, name + "=", 0, name.Length + 1, StringComparison.OrdinalIgnoreCase) == 0) found = true;
            if (string.Compare(block, at, "SystemRoot=", 0, 11, StringComparison.OrdinalIgnoreCase) == 0) known = true;
            at = end + 1;
        }
        if (!whole || !known) return "";
        return found ? "yes" : "no";
    }
}
'@

# ---- the four functions that the test replaces with a fake ----
function Initialize-GateNative {
    if ([IntPtr]::Size -ne 8) { throw 'this PowerShell is 32-bit: use the normal 64-bit Windows PowerShell' }
    if (-not ('GateEnvNative' -as [type])) { Add-Type -TypeDefinition $script:GateNative -Language CSharp -IgnoreWarnings }   # 5.1 takes a warning as an error without it
}
function Get-GateProcesses { return [GateEnvNative]::List() }
function Read-GateFacts([int]$Id) { return [GateEnvNative]::ReadFacts([uint32]$Id, $script:GateVar) }
function Wait-GatePoll { Start-Sleep -Milliseconds $script:GatePollMs }
function Get-GateMs { return $script:GateClock.ElapsedMilliseconds }

# ---- output ----
# Printable ASCII only, at most 400 characters.
function Protect-GateText([string]$Text) {
    $t = [regex]::Replace($Text, '[^\x20-\x7E]', ' ')
    if ($t.Length -gt 400) { $t = $t.Substring(0, 400) + ' ...' }
    return $t
}
# The text of an error: from the first Windows path on, the rest of the line goes (a path can hold a quote sign).
function Protect-GateError([string]$Text) { return [regex]::Replace($Text, '(?i)([a-z]:[\\/]|\\)[^\r\n]*', '(path)') }
function Say([string]$Line) {
    $l = Protect-GateText $Line
    [void]$script:GateLines.Add($l)
    Write-Host $l
}
function Save-GateFile([string[]]$Extra) {
    $all = @($script:GateLines.ToArray()) + @($Extra | Where-Object { $_ })
    [System.IO.File]::WriteAllText($script:GateFile, (($all -join "`r`n") + "`r`n"), (New-Object System.Text.UTF8Encoding($false)))
}

# ---- the command line: only the scheme and the host of a link leave this block ----
# Returns @{ Shown = <text>; Match = <the link of the card> }.
function Get-GateLink([string]$CommandLine, [string]$Which) {
    $shown = New-Object System.Collections.ArrayList
    $match = $false
    foreach ($m in [regex]::Matches($CommandLine, '(?i)\b[a-z][a-z0-9+.\-]{1,30}://[^\s"''<>]+')) {
        $u = $null
        if (-not [System.Uri]::TryCreate($m.Value, [System.UriKind]::Absolute, [ref]$u)) { continue }
        if (-not $u.Host) { continue }
        $h = $u.Host.ToLowerInvariant()
        [void]$shown.Add($u.Scheme + '://' + $h)
        if ($Which -eq 'w8' -and ($u.Scheme -eq 'https' -or $u.Scheme -eq 'http') -and ($h -eq 'spixi.io' -or $h.EndsWith('.spixi.io'))) { $match = $true }
    }
    foreach ($m in [regex]::Matches($CommandLine, '(?i)(?<![a-z0-9+.\-])mailto:([^\s"''<>?&]*)')) {
        $to = $m.Groups[1].Value
        $ours = $to -match '(?i)(@|%40)spixi\.io$'
        if ($ours) { [void]$shown.Add('mailto: (an address at spixi.io)') } else { [void]$shown.Add('mailto: (another address)') }
        if ($Which -eq 'w9' -and $ours) { $match = $true }
    }
    $list = @($shown | Select-Object -Unique | Select-Object -First 3)
    $text = 'no link'
    if ($list.Count) { $text = $list -join ', ' }
    return @{ Shown = $text; Match = $match }
}

function ConvertTo-GateTable([string[]]$Rows) {
    $t = @{}
    foreach ($r in $Rows) {
        $f = $r.Split("`t")
        if ($f.Length -ge 3) { $t[[int64]$f[0]] = @{ Id = [int64]$f[0]; Parent = [int64]$f[1]; Name = $f[2] } }
    }
    return $t
}

# ---- the watch: every new process, read at once ----
function Watch-Gate([string]$Which, [hashtable]$Before) {
    $names = @{}   # id -> name, of every process seen: the parent of a new process may end first
    $last = @{}
    foreach ($k in $Before.Keys) { $names[$k] = $Before[$k].Name; $last[$k] = $true }
    $found = New-Object System.Collections.ArrayList
    $open = @{}
    $firstAt = -1
    while ($true) {
        $now = Get-GateMs
        $table = ConvertTo-GateTable (Get-GateProcesses)
        foreach ($k in $table.Keys) {
            $known = $names[$k]
            $names[$k] = $table[$k].Name
            if ($last.ContainsKey($k) -and $known -eq $table[$k].Name) { continue }
            $p = @{ Id = $k; Name = $table[$k].Name; Parent = $table[$k].Parent; ParentName = '(ended)'; At = $now; State = 'retry'; Variable = ''; Shown = 'not read'; Match = $false; Tries = 0 }
            $open[$k] = $p
            [void]$found.Add($p)
        }
        $last = @{}
        foreach ($k in $table.Keys) { $last[$k] = $true }
        foreach ($k in @($open.Keys)) {
            $p = $open[$k]
            if ($names.ContainsKey($p.Parent)) { $p.ParentName = $names[$p.Parent] }
            $p.Tries++
            $f = Read-GateFacts $k
            # A good read is kept when a later try of the same process fails (it ended).
            if ($p.State -ne 'ok' -or $f[0] -eq 'ok') { $p.State = $f[0] }
            if ($f[0] -eq 'ok') {
                $link = Get-GateLink $f[1] $Which
                $p.Shown = $link.Shown
                $p.Match = $link.Match
                $p.Variable = $f[2]
            }
            $done = ($f[0] -eq 'ok' -and $f[2]) -or $f[0] -eq 'gone' -or $f[0] -eq 'denied' -or $f[0] -eq '32-bit' -or $p.Tries -ge $script:GateTries
            if ($done) { $open.Remove($k) }
            if ($p.Match -and $p.Variable -and $firstAt -lt 0) { $firstAt = Get-GateMs }
        }
        $now = Get-GateMs
        if ($firstAt -ge 0 -and ($now - $firstAt) -ge $script:GateGraceMs) { break }
        if ($firstAt -lt 0 -and $now -ge $script:GateWatchMs) { break }
        Wait-GatePoll
    }
    return $found.ToArray()
}

# ---- the RESULT rule ----
# $Control: 'yes' or the reason why not. $Found: the new processes of the watch.
function Get-GateResult([string]$Control, [object[]]$Found) {
    if ($Control -ne 'yes') { return @('NOT PROVED', $Control) }
    $hit = @($Found | Where-Object { $_.Match })
    $yes = @($hit | Where-Object { $_.Variable -eq 'yes' })
    if ($yes.Count) { return @('FAIL', ($yes[0].Name + ' was started with the link and has the variable')) }
    $unread = @($Found | Where-Object { $_.State -ne 'ok' -or -not $_.Variable })
    if (-not $hit.Count) {
        if (-not $Found.Count) { return @('NOT PROVED', 'no new process: close every window of your browser (or mail app) first, then run the line again and click the link in Spixi') }
        if ($unread.Count) { return @('NOT PROVED', ('no new process was read with the link of this card; ' + $unread.Count + ' new process(es) ended or were closed to us before the read')) }
        return @('NOT PROVED', 'new processes started, but none holds the link of this card: close the browser (or mail app) first, and click only the link of the card')
    }
    if (@($hit | Where-Object { -not $_.Variable }).Count) { return @('NOT PROVED', 'the environment of a process with the link could not be read') }
    $app = @($hit | Where-Object { $script:GateHelpers -notcontains $_.Name.ToLowerInvariant() -and $script:GateOwn -notcontains $_.Name.ToLowerInvariant() })
    if (-not $app.Count) { return @('NOT PROVED', 'only a helper of Windows held the link, not the browser or the mail app') }
    $child = @($Found | Where-Object { -not $_.Variable -and $_.ParentName -eq 'Spixi.exe' -and $script:GateOwn -notcontains $_.Name.ToLowerInvariant() })
    if ($child.Count) { return @('NOT PROVED', ('Spixi itself started a process that could not be read: ' + $child[0].Name)) }
    $other = @($Found | Where-Object { $_.Variable -eq 'yes' -and -not $_.Match -and $script:GateOwn -notcontains $_.Name.ToLowerInvariant() })
    if ($other.Count) { return @('NOT PROVED', ('another new process has the variable: ' + $other[0].Name)) }
    return @('PASS', ($app[0].Name + ' was started with the link and does not have the variable'))
}

function Get-GateControl([hashtable]$Table) {
    $s = @($Table.Values | Where-Object { $_.Name -eq 'Spixi.exe' })
    if (-not $s.Count) { Say 'control: no Spixi.exe runs'; return 'no Spixi runs: start Spixi, wait for the chats, then run the line again' }
    if ($s.Count -gt 1) { Say ('control: ' + $s.Count + ' Spixi.exe run'); return 'more than one Spixi runs: close all, start one' }
    $f = @('retry', '', '')
    for ($i = 0; $i -lt $script:GateTries -and -not $f[2]; $i++) {
        $f = Read-GateFacts $s[0].Id
        if (-not $f[2]) { Wait-GatePoll }
    }
    $shown = $f[2]
    if (-not $shown) { $shown = 'not read (' + $f[0] + ')' }
    Say ('control: ' + $shown + ' (Spixi.exe, id ' + $s[0].Id + ')')
    if ($f[2] -eq 'yes') { return 'yes' }
    if ($f[2] -eq 'no') { return 'the control failed: Spixi itself does not have the variable (the chats are not open yet, or the switch WinStoreFolder is off)' }
    if ($f[0] -eq 'denied') { return 'the control could not be read: Spixi runs with more rights than this window (do not start Spixi or Visual Studio as administrator)' }
    return 'the control could not be read'
}

function Invoke-Gate([string]$Which, [string]$File) {
    $script:GateLines.Clear()
    $script:GateFile = $File
    $r = @('NOT PROVED', 'the run did not finish')
    try {
        Say ('gate-env ' + $Which + ' ' + (Get-Date).ToUniversalTime().ToString('yyyy-MM-dd HH:mm:ss', [System.Globalization.CultureInfo]::InvariantCulture) + ' UTC, variable ' + $script:GateVar)
        # First: an old PASS must not stay in the file.
        Save-GateFile @('RESULT: NOT PROVED (the run did not finish)')
        Initialize-GateNative
        $before = ConvertTo-GateTable (Get-GateProcesses)
        $control = Get-GateControl $before
        $found = @()
        if ($control -eq 'yes') {
            $run = @($before.Values | ForEach-Object { $_.Name.ToLowerInvariant() } | Where-Object { $script:GateBrowsers -contains $_ } | Select-Object -Unique | Sort-Object)
            if ($run.Count) { Say ('note: runs already: ' + ($run -join ', ') + ' (if one of them is your default app for this link, close it and run the line again)') }
            $click = 'Account > About > Links > Website'
            if ($Which -eq 'w9') { $click = 'Account > Language > the report link in the note at the top (English does not show it: set Deutsch first)' }
            $script:GateClock = [System.Diagnostics.Stopwatch]::StartNew()
            Say ('NOW click ONE time in Spixi: ' + $click + '   (you have 60 seconds)')
            $found = @(Watch-Gate $Which $before)
            foreach ($p in $found) {
                $v = $p.Variable
                if (-not $v) {
                    $v = 'not read (no answer)'
                    if ($p.State -eq 'gone') { $v = 'not read (it ended before it could be read)' }
                    if ($p.State -eq 'denied') { $v = 'not read (closed to us)' }
                    if ($p.State -eq '32-bit') { $v = 'not read (32-bit)' }
                }
                $mark = ''
                if ($p.Match) { $mark = ' <- the link of this card' }
                Say ('new +' + $p.At + ' ms: ' + $p.Name + ' (id ' + $p.Id + '), parent ' + $p.ParentName + ' (id ' + $p.Parent + '), command line: ' + $p.Shown + ', variable: ' + $v + $mark)
            }
        }
        $r = @(Get-GateResult $control $found)
    } catch {
        $r = @('NOT PROVED', 'an error stopped the run')
        Say ('ERROR line ' + $_.InvocationInfo.ScriptLineNumber + ': ' + $_.Exception.GetType().Name + ': ' + (Protect-GateError $_.Exception.Message))
    }
    $line = 'RESULT: ' + $r[0] + ' (' + $r[1] + ')'
    try {
        Save-GateFile @(Protect-GateText $line)
        Write-Host ('file: Claude outputs\_transfer\' + [System.IO.Path]::GetFileName($File))
    } catch {
        # No file = no evidence: never a PASS in the window alone.
        $r = @('NOT PROVED', '')
        $line = 'RESULT: NOT PROVED (the file could not be written: ' + $_.Exception.GetType().Name + '; an old ' + [System.IO.Path]::GetFileName($File) + ' can still be there, delete it)'
    }
    Write-Host (Protect-GateText $line)
    if ($r[0] -eq 'PASS') { return 0 }
    if ($r[0] -eq 'FAIL') { return 1 }
    return 2
}

if ($MyInvocation.InvocationName -eq '.') { return }

if ($Card -cne 'w8' -and $Card -cne 'w9') {
    Write-Host 'RESULT: NOT PROVED (use -Card w8 for the web link or -Card w9 for the mail link)'
    exit 2
}
$code = 2
try {
    $repo = [System.IO.Path]::GetFullPath((Join-Path (Join-Path $PSScriptRoot '..') '..')).TrimEnd([System.IO.Path]::DirectorySeparatorChar)
    $base = Join-Path ([System.IO.Path]::GetDirectoryName($repo)) 'Claude outputs'
    if (-not (Test-Path -LiteralPath $base -PathType Container)) { throw 'the folder "Claude outputs" is not beside the repo' }
    $dir = Join-Path $base '_transfer'
    if (-not (Test-Path -LiteralPath $dir -PathType Container)) { [void](New-Item -ItemType Directory -Path $dir) }
    $code = Invoke-Gate $Card (Join-Path $dir ('gate-' + $Card + '.txt'))
} catch {
    Write-Host (Protect-GateText ('ERROR: ' + (Protect-GateError $_.Exception.Message)))
    Write-Host ('RESULT: NOT PROVED (an error stopped the run; no file was written: an old gate-' + $Card + '.txt can still be there, delete it)')
}
exit $code
