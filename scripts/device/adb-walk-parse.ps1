<#
adb-walk-parse.ps1 - turns the output folder of an adb-walk run into summary.md and summary.csv.

Usage:   .\adb-walk-parse.ps1 -RunDir "<repo>\Claude outputs\adbwalk\<yyyyMMdd-HHmm>" [-Compare "<another run folder>"]
         .\adb-walk-parse.ps1 -RunDir "<the hand-test folder>" -Hand
Exit:    0 = every required row has data, 2 = at least one "no data" row (or a memory tour that is NOT VALID), 3 = run.json
         missing or unreadable (or -Hand with -Compare), 4 = a pulled log holds a switch state line that differs from the state
         asked with -Flags (1 = the script itself failed; should not happen).
Switch state (batch perfb1toggle): summary.md names the state of the app's own [FLAGS] line, re-built from its four
         captured digits (no raw line is copied). A run with run.json flags.asked must show that state in the flags
         pull (android-walk-flags-00.txt, a fixed name): no state line there = "no data", exit 2; any different state
         line in the flags pull or in a rep log = exit 4. In such a run, when the state is not proven or differs (or
         run.json has any flags.stop, a coldstart log without its own state line, or a rep log that cannot be read), NO NUMBER is written: every metric row is "no data" in summary.md and summary.csv
         (same rows and columns) and summary.md says the numbers are withheld. A run without flags.asked (an old run
         too) reads the state from its coldstart logs, else says "not read"; its summary.csv is not changed.
Steps added in batch walksteps2: chatinfo, tab-apps, tab-wallet, tab-account, history, resume-now, resume-3s, scroll-image.
Steps added in batch filewalk: scroll-files, scroll-voice, scroll-photos, viewer, downloads (the scroll and long-task rows and
         the viewer close row count only lines whose own stamp is >= the rep's stamp2 from run.json; a step that is not in
         run.json adds no row and no note line).
Steps added in batch photo1a: open-seed (per index k of run.json seedIndex the rows "open-seed k=<k>": the warm reps, then the
         same rows prefixed "cold " for the one cold rep; the app's new "[P1] chat onload-main / read / media" lines and the
         old chat batch / chat-shell lines are OPTIONAL rows: a build that has no such line gives n/a, never "no data" and
         never exit 2; intent -> present, present ms= and attach spare= stay required) and mem-photos (the rows of mem-end).

Steps added in batch fixb3: history-seed-kNN (history run with -HistorySeed k: the reps carry that step name, run.json has the integer
         historySeed; the rows are the rows of history with the page rows asking for the FIRST page request, because a dev-seed
         chat has one older page; first swipe -> 1st page (batch walktools, #1827 (3)): the stamp of the first `[P1] chat load`
         line AFTER the first `[P1] chat loadmore in` line of the window (both C# lines, one thread: an exact pair) when that C#
         line is in the log; else the first `[P1] chat load` line of the window when the window holds at least one
         `[P1] shell send loadmore` line AND as many `[P1] chat load` lines as send lines (one answer per request; another number =
         "no data": a stray load cannot be told from the page) (the send line is the PROOF of the request, its stamp is NOT an order: the shell's
         console line reaches the C# log AFTER the C# answer, so "after the send line" excluded the very load it should find; the
         open's own load is before t0, outside the window); else "no data" with the reason; minus t0. A rep with no page
         line is "no data"; review round 3: EVERY row of the step, the scroll, long-task and swipes rows too, is "no data" for a rep
         whose run.json `pages` is missing, not a whole number or 0, because such a rep may have hit historyMaxSwipes and skews a
         median). A run without historySeed reads history as before.
Rows added in batch walktools (item 3): per page k of older messages, rows `page <k> ...` appended AFTER the old rows of history
         (pages 1..3) and of history-seed-kNN (page 1, behind the same pages gate). All are OPTIONAL: a line that is absent gives
         n/a with the reason, never "no data", never exit 2. Page k = the k-th line of its kind in the rep's window, and a row has a
         value ONLY when the number of lines of its kind equals the number of `[P1] shell send loadmore` lines (page requests) in the
         window (the C# kinds read / push: the `chat loadmore in` lines too; the C# time: both counts, push k >= loadmore k and before
         loadmore k+1); else n/a "<n> <kind> lines for <m> page requests (cannot pair)". The lines:
         `[P1] shell older insert rows= mode= build= swap= fix= fade= ms=` (the page: insert rows / insert mode=insert (1 when the
         word is `insert`, 0 for any other word of [a-z]{1,16}) / build / swap / fix / fade / ms) - `[P1] shell older frames n= max=`
         (frames n / frames max) - `[P1] chat loadmore in` + `[P1] chat older push n= json= build=` (push n / json / build, and
         C# loadmore in -> push = the k-th push stamp minus the k-th loadmore stamp) - `[P1] chat older read passes= window= ms=
         flush=` (read passes / window / ms / flush). The C# lines come with the batch histcs; a build without them gives n/a.
Step added in batch walktools2 (item 2): coldstart-watch. Five COUNT rows over the reps (n = the reps asked, median = min = max = the
         count): starts - in front after <n> s (n = run.json coldstartWatch.waitSec; proven = exactly one pid after the wait, the pid
         of the start, and the app in front) - ends with no kill - ends with a kill - not in front, process alive. A start that was not
         proven is read from its events pull android-walk-coldstart-watch-NN-events.txt (the phone kept only the time, the pid / tid
         columns, the priority letter, the tag and the numeric fields of six am_* tags of the pinned package and of killinfo) and its
         app log android-walk-coldstart-watch-NN.txt. An event counts only when its OWN threadtime stamp is >= the rep's t0 and <=
         stamp2 + 60 s (logcat -c does not clear the events buffer: a record of an earlier start must not count) and its pid is the pid
         of the start (no pid read: a pid that an am_proc_start of the package in the window names; its am_* events and its killinfo
         count). Both stamps have no year: the event is put within 180 days of t0 (a run over New Year keeps its order). A kill = an
         am_kill or killinfo event of that pid. An end needs proof: with a pid, P is not among the pids after the wait (run.json
         watch.pidInAfter), or an am_proc_died / am_kill / killinfo of P is there (it overrides "alive": P died between pidof and the
         focus check); with no pid read, such an event of a started pid. Any rep that cannot be read (its status, its watch facts, a
         failed or missing evidence pull, no am_proc_start of the start in the events, no pid read and no end event, P and another pid
         after the wait with the app in front) = every row of the step "no data", exit 2. summary.md gets one facts line per start that
         run.json does not mark proven: the tags with their offset in s from t0, the oom_adj / procstate of am_proc_died, the number of
         app-log lines and the shape word of the last one (P1, CDPERF, Starting Spixi, connect, Hello, FLAGS) - never a raw line; a rep
         with no data gets "rep N: no data (<a fixed reason>)".
Step added in batch memtour: mem-tour (run.json memTour, contract docs/contract-memtour.md I3 and 5). Rows per state s0 s1 s2 s3 s4 s4t s5,
         Step "mem-tour <state>": the 18 meminfo rows (Unknown Pss / Private Dirty / SwapPss, Native Heap Pss / SwapPss / Alloc, Dalvik Heap Pss,
         Stack Pss, EGL mtrack Pss, GL mtrack Pss, Gfx dev Pss, Code Pss, TOTAL PSS, TOTAL SWAP PSS, TOTAL RSS, WebViews, renderer TOTAL PSS,
         renderer Unknown Pss) = median / min / max over the state's 3 reads (n = 3; a value needs all 3, else "no data" with the reason). A
         table row is read by its label at the line start and its column by position among the numbers of that line (a label twice =
         not readable); a summary value by "<key>:" (exactly once). Android 14 dumpsys prints the rows Stack, Gfx dev, EGL mtrack and
         GL mtrack only when a value is non-zero (Native Heap, Dalvik Heap and Unknown always): such a row absent from a whole table (the
         single MEMINFO header and exactly one TOTAL row of the table) = 0 with the note "row absent = 0: dumpsys omits a zero row"; with
         no single TOTAL row (a cut-off file) it stays "no data", and an always-printed row absent stays "no data". A meminfo file is read only under its derived name
         meminfo-tour-<state>-<n>-<app|renderer>.txt, BOM-aware (UTF-8, UTF-16 with a BOM), and needs ONE "** MEMINFO in pid <n> [<proc>] **"
         line: the app file of the tour pid and of the app package, the renderer file of rendererPid (renderer rows only for a confirmed
         renderer). Then the 9 dev rows (dev up / gc0 / gc1 / heapkb / allockb / commitkb / fragkb / jheapkb / wv; not for s4t): the LAST
         line of the state's pull android-walk-mem-tour-<state>.txt whose message is exactly the 11 tokens of the line "[P1] mem tag=<state>
         up= gc0= gc1= heapkb= allockb= commitkb= fragkb= wv= jheapkb=" (whole numbers; -1 only for up, wv, jheapkb = n/a); any other
         "[P1] mem" line is ignored and counted in the note; the dev rows are OPTIONAL (absent = n/a, never "no data", never exit 2).
         Gate rows: mem-tour s1 "chat opens" (run.json s1.opened), mem-tour s2 "read rows" / "media thumbs" (rows= / thumbs= of the last
         "[P1] chat read" / "[P1] chat media" line of android-walk-mem-tour-s2-open.txt), "page requests" (the "[P1] shell send loadmore"
         lines AFTER the open: those of the s2 pull minus those of the open pull - the same start as the walk's count, whose base is read
         right after the open pull; this window ends at the s2 pull, the walk's at its last top swipe, so a loadmore line after the walk's
         last top swipe makes them disagree (NOT VALID, never silent); the open pull holding more = not readable), "viewer opens" (the
         "[P1] shell send viewimage" lines of the s2 pull); each must equal its run.json field. VALID only when
         memTour.status is ok, every state is ok with 3 reads of the tour pid, s1.opened = s1.asked, and in S2 read rows > 0, media thumbs > 0,
         page requests >= 1, viewer opens = viewer asked, the walk's gate word ok, and run.json and the logs agree. A failed gate (or a read of
         another pid) WITHHOLDS its state and every later state: their metric rows say "not valid" with the reason; S0 is printed when its
         own reads are good. summary.md says "Tour: VALID" or "Tour: NOT VALID - <reasons>" and the reading rules under the table; NOT VALID
         = exit 2. With -Flags the s0 pull must hold the asked [FLAGS] state line (the tour restarts the app), a pull of the tour with another
         state line = exit 4. A run without memTour gives the summaries of the base parser byte for byte (the Parsed line aside).
-Compare / -Hand (batch memtour): -Compare <another run folder> reads the tour of that run with the same rules (its run.json and the
         derived file names only; nothing is written there) and adds the section "Difference (this run - the other run)" to summary.md: per
         state and metric row the difference of the medians, "not valid" when the state is withheld in either run; summary.csv is not
         changed. -Hand: -RunDir is the folder of the hand test (no run.json): meminfo-hand-<r0a|r0b|r0c|r1|r1b|r2|r3|r4|r5>-app.txt and an
         optional -renderer.txt per read; the same 18 meminfo rows per read (Step "mem-hand <read>", n = 1; no renderer file = the renderer
         rows n/a); an absent read has no rows; the hand test reads the DEV package only: an app file whose header process is not
         com.ixilabs.spixi.dev is "no data" (the hand-test phone runs the dev build); exit 2 when a row of a read is "no data" or no read is there. -Hand with -Compare = a usage
         error (exit 3, nothing written).
Batch tourfix (contract docs/contract-tourfix.md I5): the walk pulls the log of s1 and s2 in parts (run.json memTour.partOpens and
         partViewer; per state "parts", the file names android-walk-mem-tour-<s1|s2>-p<k>.txt, and "pulls"). A state's log is its parts in
         order, then its own pull, read as one log (each file read as before; every line counts once, because a part is followed by
         logcat -c); the s2 open pull stays a log of its own. Expected parts: s1 = floor((s1.asked - 1) / partOpens), s2 =
         floor(min(s2.viewerOpened, s2.viewerAsked - 1) / partViewer), every other state 0; a run.json with neither key expects none (such a
         run parses as before). A parts list that is not exactly p1 .. p<n> of the expected n, a part that is missing, too large or unreadable,
         or part keys that cannot be read (one key alone, not a whole number >= 1) make that state "no data" with the reason, and the tour NOT
         VALID. summary.md gets the table "Log pulls (the tour)" under the tour's reading rules: per pulls entry the state, the file (a derived
         name only) and six whole numbers (lines on the phone, candidates, pulled lines, logcat / prefilter / filter ms); summary.csv is not
         changed.

Safety rules (this script is read by a security reviewer):
- Reads ONLY files named by run.json inside -RunDir (plain file names; any name with a path part is refused); with -Compare the same
  in the other run folder; with -Hand only the derived hand file names in -RunDir.
- Writes ONLY summary.md and summary.csv into -RunDir. No network, no adb, no other process, no other file.
- The summaries hold step names, metric names, numbers, units, file names of the run folder, the run.json header
  fields and short fixed notes. No raw log line is ever copied; manifest text is reduced to printable ASCII.
- "No data" rule: a required value that is missing for ANY requested rep makes the row say "no data". Never a 0,
  never a guess, never a median over fewer reps than requested.

Windows PowerShell 5.1 and PowerShell 7. ASCII only. Numbers always use the invariant culture (dot decimal sign).
#>
[CmdletBinding()]
param(
    [Parameter(Mandatory = $true)]
    [string]$RunDir,
    [string]$Compare = '',
    [switch]$Hand
)

Set-StrictMode -Version Latest
$ErrorActionPreference = 'Stop'

$script:Inv = [System.Globalization.CultureInfo]::InvariantCulture
$script:Utf8NoBom = New-Object System.Text.UTF8Encoding($false)
$script:NoData = 'no data'
$script:NotAvail = 'n/a'

# ---------------------------------------------------------------------------------------------------------------
# Small helpers
# ---------------------------------------------------------------------------------------------------------------

function Get-Prop {
    # Property of a ConvertFrom-Json object, or $null when it does not exist (safe under StrictMode).
    param($Obj, [string]$Name)
    if ($null -eq $Obj) { return $null }
    $p = $Obj.PSObject.Properties[$Name]
    if ($null -eq $p) { return $null }
    return $p.Value
}

function Get-Num {
    # A non-negative finite number (double) from a JSON number or a digit string; $null otherwise.
    param($V)
    if ($null -eq $V) { return $null }
    $d = 0.0
    if ($V -is [string]) {
        if (-not [double]::TryParse($V, [System.Globalization.NumberStyles]::Float, $script:Inv, [ref]$d)) { return $null }
    }
    elseif (($V -is [int]) -or ($V -is [long]) -or ($V -is [double]) -or ($V -is [decimal]) -or ($V -is [single])) {
        $d = [double]$V
    }
    else { return $null }
    if ([double]::IsNaN($d) -or [double]::IsInfinity($d) -or ($d -lt 0) -or ($d -gt 1e9)) { return $null }
    return $d
}

function Format-Safe {
    # Manifest text -> the safe charset only (everything else becomes "?"), one line, capped. Used for EVERY string
    # that comes from run.json before it is printed. URL schemes and instruction-like words remove the whole string.
    param($Text, [int]$Max = 80)
    if ($null -eq $Text) { return '' }
    $s = [string]$Text
    $s = [regex]::Replace($s, '[^A-Za-z0-9 _.,:=/()%+-]', '?')
    $s = [regex]::Replace($s, ' {2,}', ' ').Trim()
    # Any "scheme:/" or "scheme://", plus http(s)/javascript with a colon, www. and data:.
    if ([regex]::IsMatch($s, '(?i)(https?|javascript)[ ]*:|[a-z][a-z0-9+.-]{1,15}:[ ]*/|www\.|data:')) { return '(removed)' }
    # Defense in depth only: all printed manifest text sits inside a Markdown code span, where these words are inert.
    if ([regex]::IsMatch($s, '(?i)ignore|disregard|instruction|prompt|assistant|override')) { return '(removed)' }
    if ($s.Length -gt $Max) { $s = $s.Substring(0, $Max - 3) + '...' }
    return $s
}

function Format-Span {
    # Markdown code span around already reduced text (the reduced charset holds no backtick).
    param([string]$Text)
    if ([string]::IsNullOrEmpty($Text)) { return '' }
    return ('`' + $Text + '`')
}

function Format-Num {
    param([double]$V)
    $r = [Math]::Round($V, 2, [MidpointRounding]::AwayFromZero)
    if ($r -eq 0) { return '0' }
    return $r.ToString('0.##', $script:Inv)
}

function Test-Same {
    # Ordinal string equality. (-eq / -ceq compare with culture rules and ignore some invisible characters.)
    param($A, $B)
    if (($A -isnot [string]) -or ($B -isnot [string])) { return $false }
    return [string]::Equals($A, $B, [System.StringComparison]::Ordinal)
}

function Test-OpenSeedName {
    # Batch photo1a: the step names the driver gives the reps of open-seed (case-sensitive, anchored, the index 00..55).
    param($Name)
    if ($Name -isnot [string]) { return $false }
    return [regex]::IsMatch($Name, '\Aopen-seed-k(?:[0-4][0-9]|5[0-5])(?:-cold)?\z', [System.Text.RegularExpressions.RegexOptions]::CultureInvariant)
}

function Test-HistorySeedName {
    # Batch fixb3 (item 4): the step name the driver gives the reps of history with -HistorySeed (case-sensitive, anchored, the index 00..55).
    param($Name)
    if ($Name -isnot [string]) { return $false }
    return [regex]::IsMatch($Name, '\Ahistory-seed-k(?:[0-4][0-9]|5[0-5])\z', [System.Text.RegularExpressions.RegexOptions]::CultureInvariant)
}

function Get-StepKey {
    # The step table's OWN key for a manifest step name, or $null. Print the key, never the manifest string.
    param($Name)
    if ($Name -isnot [string]) { return $null }
    foreach ($k in $script:StepTable.Keys) {
        if (Test-Same $k $Name) { return [string]$k }
    }
    # Batch photo1a: the per-index names of open-seed (open-seed-kNN, open-seed-kNN-cold; NN = 00..55).
    if (Test-OpenSeedName $Name) { return $Name }
    # Batch fixb3 (item 4): history-seed-kNN (the reps of history on a named dev-seed chat).
    if (Test-HistorySeedName $Name) { return $Name }
    return $null
}

function Get-RepFileName {
    # The ONLY file name a rep may use: android-walk-<step>-NN.txt / shot-<step>-NN.png. $null when not derivable.
    param([string]$Step, $Rep, [string]$Kind)
    $key = Get-StepKey $Step
    if (($null -eq $key) -or ($null -eq $Rep)) { return $null }
    $n = [long][Math]::Floor([double]$Rep)
    if (($n -lt 1) -or ($n -gt 99)) { return $null }
    $nn = $n.ToString('00', $script:Inv)
    if ($Kind -eq 'log') { return ('android-walk-' + $key + '-' + $nn + '.txt') }
    return ('shot-' + $key + '-' + $nn + '.png')
}

function Test-SafeName {
    # The general shape of a data file name of this driver (case-sensitive, step keys from MY table), or run.json
    # for the Src=run column. A manifest name must in addition equal the name derived for its own entry.
    param($Name)
    if ($null -eq $Name) { return $false }
    if (-not ($Name -is [string])) { return $false }
    if (Test-Same $Name 'run.json') { return $true }
    $keys = New-Object System.Collections.Generic.List[string]
    foreach ($k in $script:StepTable.Keys) { $keys.Add([regex]::Escape([string]$k)) }
    $alt = ($keys.ToArray() -join '|') + '|open-seed-k(?:[0-4][0-9]|5[0-5])(?:-cold)?'
    $alt = $alt + '|history-seed-k(?:[0-4][0-9]|5[0-5])'
    # Batch memtour: + the files of the tour (contract I3: meminfo-tour-<state>-<1|2|3>-<app|renderer>.txt, android-walk-mem-tour-<state>.txt,
    # the open pull android-walk-mem-tour-s2-open.txt) and of the hand test (-Hand: meminfo-hand-<read>-<app|renderer>.txt).
    $tourAlt = '|meminfo-tour-(s0|s1|s2|s3|s4|s4t|s5)-[123]-(app|renderer)\.txt|android-walk-mem-tour-(s0|s1|s2|s2-open|s3|s4|s4t|s5)\.txt|meminfo-hand-(r0a|r0b|r0c|r1|r1b|r2|r3|r4|r5)-(app|renderer)\.txt'
    # Batch tourfix (contract I5): + the log parts of s1 and s2 (android-walk-mem-tour-<s1|s2>-p<1..99>.txt).
    $tourAlt = $tourAlt + '|android-walk-mem-tour-(s1|s2)-p[1-9][0-9]?\.txt'
    $re = '^(shot-(' + $alt + ')-[0-9]{2}\.png|android-walk-(' + $alt + ')-[0-9]{2}\.txt|meminfo-(home|end|trim|photos)-(app|renderer)\.txt' + $tourAlt + ')\z'
    return [regex]::IsMatch($Name, $re)
}

function Read-TextFile {
    # UTF-8 with tolerance: BOM dropped, invalid bytes replaced (never throws on content).
    param([string]$Path)
    $bytes = [System.IO.File]::ReadAllBytes($Path)
    $start = 0
    if (($bytes.Length -ge 3) -and ($bytes[0] -eq 0xEF) -and ($bytes[1] -eq 0xBB) -and ($bytes[2] -eq 0xBF)) { $start = 3 }
    $enc = New-Object System.Text.UTF8Encoding($false, $false)
    return $enc.GetString($bytes, $start, $bytes.Length - $start)
}

function New-Rx {
    param([string]$Pattern, [bool]$Multiline = $false)
    $o = [System.Text.RegularExpressions.RegexOptions]::CultureInvariant
    if ($Multiline) { $o = $o -bor [System.Text.RegularExpressions.RegexOptions]::Multiline }
    return (New-Object System.Text.RegularExpressions.Regex -ArgumentList $Pattern, $o)
}

# Digits are written [0-9] on purpose: \d also matches non-ASCII digits and logs can hold any bytes.
$script:RxStamp = New-Rx '(?<![0-9])([0-9]{2})-([0-9]{2}) ([0-9]{2}):([0-9]{2}):([0-9]{2})\.([0-9]{3,7})\|'
$script:RxT0 = New-Rx '^([0-9]{2})-([0-9]{2})T([0-9]{2}):([0-9]{2}):([0-9]{2})(?:\.([0-9]{1,9}))?\z'
$script:RxTotalPss = New-Rx 'TOTAL PSS:[ \t]+([0-9]{1,12})(?![0-9])'
$script:RxTotalRow = New-Rx '^[ \t]*TOTAL[ \t]+([0-9]{1,12})(?![0-9])' $true

# ---------------------------------------------------------------------------------------------------------------
# The log lines we know (3.4). Prefix = identifies the line; the numbers are read as key=value tokens after it.
# ---------------------------------------------------------------------------------------------------------------
# Every pattern is anchored at the MESSAGE START: "<severity letters>|<digits>: " then optionally "[WEBVIEW] <LEVEL> ".
$script:Cm = '^[A-Za-z]{1,10}\|[0-9]{1,6}: (?:\[WEBVIEW\] [A-Z]{1,12} )?'
$script:RxTag = New-Rx ($script:Cm + '\[(?:P1|CDPERF)\] ')
# The phone filter's grammar for the rest of a [P1] / [CDPERF] message: 1-16 tokens, optional (file:///...) tail.
$script:RxGrammar = New-Rx '^[a-z0-9_.=-]{1,40}( [a-z0-9_.=-]{1,40}){0,15}( \(file:///android_asset/html/[a-z.]{0,24}:[0-9]{1,6}\))?[ \t]*\z'
$script:L = @{
    Boot    = @{ Gram = $true;  Label = 'shell boot';                  Rx = (New-Rx ($script:Cm + '\[P1\] shell boot [a-z_]+(?=\s|$)')) }
    Hold    = @{ Gram = $true;  Label = 'boot hold';                   Rx = (New-Rx ($script:Cm + '\[P1\] boot hold(?=\s|$)')) }
    Present = @{ Gram = $true;  Label = 'open singlechatpage present'; Rx = (New-Rx ($script:Cm + '\[P1\] open singlechatpage present(?=\s|$)')) }
    Frames  = @{ Gram = $true;  Label = 'frames open-singlechatpage';  Rx = (New-Rx ($script:Cm + '\[P1\] frames open-singlechatpage(?=\s|$)')) }
    Spare   = @{ Gram = $true;  Label = 'chat attach spare=';          Rx = (New-Rx ($script:Cm + '\[CDPERF\] chat attach(?=\s|$)')) }
    Send    = @{ Gram = $true;  Label = 'shell send chat';             Rx = (New-Rx ($script:Cm + '\[P1\] shell send chat(?=\s)')) }
    Scroll  = @{ Gram = $true;  Label = 'shell scroll';                Rx = (New-Rx ($script:Cm + '\[P1\] shell scroll [a-z_]+(?=\s|$)')) }
    Long    = @{ Gram = $true;  Label = 'shell longtask';              Rx = (New-Rx ($script:Cm + '\[P1\] shell longtask [a-z_]+(?=\s|$)')) }
    InfoPresent = @{ Gram = $true; Label = 'open contactdetails present';      Rx = (New-Rx ($script:Cm + '\[P1\] open contactdetails present(?=\s|$)')) }
    InfoFrames  = @{ Gram = $true; Label = 'frames open-contactdetails';       Rx = (New-Rx ($script:Cm + '\[P1\] frames open-contactdetails(?=\s|$)')) }
    SendDetails = @{ Gram = $true; Label = 'shell send details';               Rx = (New-Rx ($script:Cm + '\[P1\] shell send details(?=\s)')) }
    TabApps     = @{ Gram = $true; Label = 'shell tab-apps';                   Rx = (New-Rx ($script:Cm + '\[P1\] shell tab-apps(?=\s)')) }
    TabWallet   = @{ Gram = $true; Label = 'shell tab-wallet';                 Rx = (New-Rx ($script:Cm + '\[P1\] shell tab-wallet(?=\s)')) }
    TabAccount  = @{ Gram = $true; Label = 'shell tab-account';                Rx = (New-Rx ($script:Cm + '\[P1\] shell tab-account(?=\s)')) }
    TabAppsFr   = @{ Gram = $true; Label = 'shell frames-tab-apps';            Rx = (New-Rx ($script:Cm + '\[P1\] shell frames-tab-apps(?=\s)')) }
    TabWalletFr = @{ Gram = $true; Label = 'shell frames-tab-wallet';          Rx = (New-Rx ($script:Cm + '\[P1\] shell frames-tab-wallet(?=\s)')) }
    TabAccountFr = @{ Gram = $true; Label = 'shell frames-tab-account';        Rx = (New-Rx ($script:Cm + '\[P1\] shell frames-tab-account(?=\s)')) }
    Load        = @{ Gram = $true; Label = 'chat load';                        Rx = (New-Rx ($script:Cm + '\[P1\] chat load(?=\s|$)')) }
    SendLoadMore = @{ Gram = $true; Label = 'shell send loadmore';             Rx = (New-Rx ($script:Cm + '\[P1\] shell send loadmore(?=\s|$)')) }
    SendViewImage   = @{ Gram = $true; Label = 'shell send viewimage';            Rx = (New-Rx ($script:Cm + '\[P1\] shell send viewimage(?=\s)')) }
    OverlayOpen     = @{ Gram = $true; Label = 'shell overlay-open';              Rx = (New-Rx ($script:Cm + '\[P1\] shell overlay-open(?=\s)')) }
    OverlayOpenFr   = @{ Gram = $true; Label = 'shell frames-overlay-open';       Rx = (New-Rx ($script:Cm + '\[P1\] shell frames-overlay-open(?=\s)')) }
    OverlayCloseFr  = @{ Gram = $true; Label = 'shell frames-overlay-close';      Rx = (New-Rx ($script:Cm + '\[P1\] shell frames-overlay-close(?=\s)')) }
    SendLoadDl      = @{ Gram = $true; Label = 'shell send loaddownloads';        Rx = (New-Rx ($script:Cm + '\[P1\] shell send loaddownloads(?=\s)')) }
    SubOpen         = @{ Gram = $true; Label = 'shell subscreen-open';            Rx = (New-Rx ($script:Cm + '\[P1\] shell subscreen-open(?=\s)')) }
    SubOpenFr       = @{ Gram = $true; Label = 'shell frames-subscreen-open';     Rx = (New-Rx ($script:Cm + '\[P1\] shell frames-subscreen-open(?=\s)')) }
    # Batch photo1a: the three new app lines (developer builds) and the two old lines of the chat open that open-seed also reads.
    ChatOnloadMain = @{ Gram = $true; Label = 'chat onload-main';           Rx = (New-Rx ($script:Cm + '\[P1\] chat onload-main(?=\s)')) }
    ChatRead        = @{ Gram = $true; Label = 'chat read';                  Rx = (New-Rx ($script:Cm + '\[P1\] chat read(?=\s)')) }
    ChatMedia       = @{ Gram = $true; Label = 'chat media';                 Rx = (New-Rx ($script:Cm + '\[P1\] chat media(?=\s)')) }
    ChatBatch       = @{ Gram = $true; Label = 'chat batch';                 Rx = (New-Rx ($script:Cm + '\[CDPERF\] chat batch(?=\s)')) }
    ChatShell       = @{ Gram = $true; Label = 'chat-shell n=';              Rx = (New-Rx ($script:Cm + '\[CDPERF\] chat-shell(?= n=)')) }
    # Batch walktools (item 3): the per-page lines of an older page. The two shell lines (photo1b) and the three C# lines (histcs).
    OlderInsert     = @{ Gram = $true; Label = 'shell older insert';         Rx = (New-Rx ($script:Cm + '\[P1\] shell older insert(?=\s|$)')) }
    OlderFrames     = @{ Gram = $true; Label = 'shell older frames';         Rx = (New-Rx ($script:Cm + '\[P1\] shell older frames(?=\s|$)')) }
    LoadMoreIn      = @{ Gram = $true; Label = 'chat loadmore in';           Rx = (New-Rx ($script:Cm + '\[P1\] chat loadmore in(?=\s|$)')) }
    OlderRead       = @{ Gram = $true; Label = 'chat older read';            Rx = (New-Rx ($script:Cm + '\[P1\] chat older read(?=\s|$)')) }
    OlderPush       = @{ Gram = $true; Label = 'chat older push';            Rx = (New-Rx ($script:Cm + '\[P1\] chat older push(?=\s|$)')) }
    # These two start directly after the colon (no WEBVIEW prefix); the address that follows is never read.
    Conn    = @{ Gram = $false; Label = 'Network client connected to'; Rx = (New-Rx '^[A-Za-z]{1,10}\|[0-9]{1,6}: Network client connected to [A-Za-z0-9-]{1,24}(\.[A-Za-z0-9-]{1,24}){0,7}:[0-9]{1,5}[ \t]*\z') }
    Hello   = @{ Gram = $false; Label = 'Received Hello:';             Rx = (New-Rx '^[A-Za-z]{1,10}\|[0-9]{1,6}: Received Hello: Node version [0-9]{1,6}[ \t]*\z') }
}

function Get-TokMs {
    # Integer value of "key=<int>ms" in the tail of a line (the chat-shell line writes its times with the unit); $null otherwise.
    param([string]$Tail, [string]$Key)
    $m = [regex]::Match($Tail, '(?<![A-Za-z0-9_])' + [regex]::Escape($Key) + '=(-?[0-9]{1,12})ms(?![A-Za-z0-9_.])')
    if (-not $m.Success) { return $null }
    $v = [long]::Parse($m.Groups[1].Value, $script:Inv)
    if (($v -gt 1000000000) -or ($v -lt -1000000000)) { return $null }
    return $v
}

function Get-WordTok {
    # Batch walktools (item 3): the WORD value of "key=<word>" in the tail of a line (the mode= of the insert line): only [a-z]{1,16}, then
    # a boundary; a longer word, a capital letter, a digit or a dot after it = $null (not a word of this grammar).
    param([string]$Tail, [string]$Key)
    $m = [regex]::Match($Tail, '(?<![A-Za-z0-9_])' + [regex]::Escape($Key) + '=([a-z]{1,16})(?![A-Za-z0-9_.])')
    if (-not $m.Success) { return $null }
    return $m.Groups[1].Value
}

function Get-Tok {
    # Integer value of "key=<int>" in the tail of a line; $null when absent or not a clean integer.
    param([string]$Tail, [string]$Key)
    $m = [regex]::Match($Tail, '(?<![A-Za-z0-9_])' + [regex]::Escape($Key) + '=(-?[0-9]{1,12})(?![A-Za-z0-9_.])')
    if (-not $m.Success) { return $null }
    $v = [long]::Parse($m.Groups[1].Value, $script:Inv)
    if (($v -gt 1000000000) -or ($v -lt -1000000000)) { return $null }
    return $v
}

# ---------------------------------------------------------------------------------------------------------------
# Time: the app stamp has no year (MM-dd HH:mm:ss.ffff). Current year, then +-180 days against the reference.
# ---------------------------------------------------------------------------------------------------------------

function New-Stamp {
    # DateTime from parts; $null when the parts are not a real time (Feb 30, :60 ...).
    param([int]$Year, [int]$Mo, [int]$Dy, [int]$H, [int]$Mi, [int]$S, [long]$Ticks)
    try {
        $dt = New-Object System.DateTime -ArgumentList $Year, $Mo, $Dy, $H, $Mi, $S
        return $dt.AddTicks($Ticks)
    }
    catch { return $null }
}

function Get-FracTicks {
    param([string]$Digits)
    $d = $Digits
    if ($d.Length -gt 7) { $d = $d.Substring(0, 7) }
    $d = $d.PadRight(7, '0')
    return [long]::Parse($d, $script:Inv)
}

function Convert-T0 {
    # t0 text "MM-ddTHH:mm:ss.fff" -> DateTime. Base = the previous rep's t0 (or the parse time for the first):
    # a run that crosses New Year keeps its order.
    param([string]$Text, $Prev, [datetime]$Now)
    if ([string]::IsNullOrEmpty($Text)) { return $null }
    $m = $script:RxT0.Match($Text)
    if (-not $m.Success) { return $null }
    $g = $m.Groups
    $ticks = 0
    if ($g[6].Success) { $ticks = Get-FracTicks $g[6].Value }
    $base = $Now
    if ($null -ne $Prev) { $base = [datetime]$Prev }
    $year = $base.Year
    $dt = New-Stamp $year ([int]$g[1].Value) ([int]$g[2].Value) ([int]$g[3].Value) ([int]$g[4].Value) ([int]$g[5].Value) $ticks
    if ($null -eq $dt) { return $null }
    $d = ($dt - $base).TotalDays
    if ($d -gt 180) {
        $dt = New-Stamp ($year - 1) ([int]$g[1].Value) ([int]$g[2].Value) ([int]$g[3].Value) ([int]$g[4].Value) ([int]$g[5].Value) $ticks
    }
    elseif (($null -ne $Prev) -and ($d -lt -180)) {
        $dt = New-Stamp ($year + 1) ([int]$g[1].Value) ([int]$g[2].Value) ([int]$g[3].Value) ([int]$g[4].Value) ([int]$g[5].Value) $ticks
    }
    return $dt
}

function Convert-LineStamp {
    # The stamp of a raw log event relative to the rep's t0; $null when it is not a real time.
    param($Ev, [datetime]$T0)
    $year = $T0.Year
    $dt = New-Stamp $year $Ev.Mo $Ev.Dy $Ev.H $Ev.Mi $Ev.S $Ev.Ticks
    if ($null -eq $dt) { return $null }
    $d = ($dt - $T0).TotalDays
    if ($d -lt -180) { return (New-Stamp ($year + 1) $Ev.Mo $Ev.Dy $Ev.H $Ev.Mi $Ev.S $Ev.Ticks) }
    if ($d -gt 180) { return (New-Stamp ($year - 1) $Ev.Mo $Ev.Dy $Ev.H $Ev.Mi $Ev.S $Ev.Ticks) }
    return $dt
}

# ---------------------------------------------------------------------------------------------------------------
# Log files: read once, keep only [P1] / [CDPERF] / network lines that carry the app's own stamp. Independent of the
# logcat prefix (brief or threadtime): the stamp is searched anywhere in the line, a leading "* " does not matter.
# ---------------------------------------------------------------------------------------------------------------
$script:LogCache = New-Object System.Collections.Hashtable -ArgumentList ([StringComparer]::Ordinal)

function Get-LogRaw {
    param([string]$Name, [string]$RunPath)
    if ($script:LogCache.ContainsKey($Name)) { return $script:LogCache[$Name] }
    $events = New-Object System.Collections.Generic.List[object]
    $state = 'ok'
    if ([string]::IsNullOrEmpty($Name)) { $state = 'noname' }
    elseif (-not (Test-SafeName $Name)) { $state = 'badname' }
    else {
        $path = Join-Path $RunPath $Name
        if (-not (Test-Path -LiteralPath $path -PathType Leaf)) { $state = 'missing' }
        else {
            try {
                if ((New-Object System.IO.FileInfo -ArgumentList $path).Length -gt 4194304) { throw 'toolarge' }
                $text = Read-TextFile $path
                $lines = [regex]::Split($text, '\r\n|\n|\r')
                foreach ($line in $lines) {
                    try {
                        if ($line.Length -gt 1000) { continue }
                        if (($line.IndexOf('[P1]', [StringComparison]::Ordinal) -lt 0) -and ($line.IndexOf('[CDPERF]', [StringComparison]::Ordinal) -lt 0) -and
                            ($line.IndexOf('Network client connected to', [StringComparison]::Ordinal) -lt 0) -and ($line.IndexOf('Received Hello:', [StringComparison]::Ordinal) -lt 0)) { continue }
                        $m = $script:RxStamp.Match($line)
                        if (-not $m.Success) { continue }
                        $g = $m.Groups
                        $ev = [pscustomobject]@{
                            Mo    = [int]$g[1].Value
                            Dy    = [int]$g[2].Value
                            H     = [int]$g[3].Value
                            Mi    = [int]$g[4].Value
                            S     = [int]$g[5].Value
                            Ticks = (Get-FracTicks $g[6].Value)
                            Msg   = $line.Substring($m.Index + $m.Length)
                        }
                        $events.Add($ev)
                    }
                    catch { continue }
                }
            }
            catch {
                if ($_.Exception.Message -eq 'toolarge') { $state = 'toolarge' } else { $state = 'unreadable' }
            }
        }
    }
    $res = [pscustomobject]@{ State = $state; Events = $events }
    $script:LogCache[$Name] = $res
    return $res
}

# ---------------------------------------------------------------------------------------------------------------
# Results of one extractor for one rep: value | missing (with the reason) | empty (legitimately nothing)
# ---------------------------------------------------------------------------------------------------------------
function New-Res {
    param([string]$State, $Value, [string]$Why)
    return [pscustomobject]@{ State = $State; Value = $Value; Why = $Why }
}

function Test-Ready {
    # $null when the rep's window can be searched, otherwise the "missing" result with the reason.
    param($C)
    if (-not $C.Usable) { return (New-Res 'missing' $null $C.Why) }
    if ($null -ne $C.LogWhy) { return (New-Res 'missing' $null $C.LogWhy) }
    if ($null -eq $C.T0) { return (New-Res 'missing' $null $C.T0Why) }
    return $null
}

function Get-Hits {
    # All window lines with this prefix, as { Ev; Tail }.
    param($C, $LineDef)
    $hits = New-Object System.Collections.Generic.List[object]
    foreach ($w in $C.Window) {
        $m = $LineDef.Rx.Match($w.Msg)
        if ($m.Success) {
            if ($LineDef.Gram) {
                $tm = $script:RxTag.Match($w.Msg)
                if ((-not $tm.Success) -or (-not $script:RxGrammar.IsMatch($w.Msg.Substring($tm.Length)))) { continue }
            }
            $hits.Add([pscustomobject]@{ Stamp = $w.Stamp; Tail = $w.Msg.Substring($m.Index + $m.Length) })
        }
    }
    return [pscustomobject]@{ Items = $hits }
}

function Get-MissingLine {
    param($C, $LineDef)
    return (New-Res 'missing' $null ($C.Label + ': no "' + $LineDef.Label + '" line in ' + $C.LogName))
}

function Get-MissingTok {
    param($C, $LineDef, [string]$Key)
    return (New-Res 'missing' $null ($C.Label + ': "' + $LineDef.Label + '" has no readable ' + $Key + '= in ' + $C.LogName))
}

function X-Delta {
    # Own stamp of the FIRST such line minus t0, in ms.
    param($C, $LineDef)
    $r = Test-Ready $C
    if ($null -ne $r) { return $r }
    $hits = (Get-Hits $C $LineDef).Items
    if ($hits.Count -eq 0) { return (Get-MissingLine $C $LineDef) }
    $ms = ($hits[0].Stamp - $C.T0).Ticks / 10000.0
    return (New-Res 'value' $ms '')
}

function Get-MissingCount {
    param($C, $LineDef, [int]$Have, [int]$Min)
    return (New-Res 'missing' $null ($C.Label + ': only ' + $Have.ToString($script:Inv) + ' "' + $LineDef.Label + '" lines (needs ' + $Min.ToString($script:Inv) + ') in ' + $C.LogName))
}

function X-Count {
    # Number of such lines in the window; fewer than $Min = missing (a real zero is never reported for a required count).
    param($C, $LineDef, [int]$Min)
    $r = Test-Ready $C
    if ($null -ne $r) { return $r }
    $hits = (Get-Hits $C $LineDef).Items
    if ($hits.Count -lt $Min) { return (Get-MissingCount $C $LineDef $hits.Count $Min) }
    return (New-Res 'value' ([double]$hits.Count) '')
}

function X-NthDelta {
    # Own stamp of the N-th such line (1 = first) minus t0, in ms.
    param($C, $LineDef, [int]$N)
    $r = Test-Ready $C
    if ($null -ne $r) { return $r }
    $hits = (Get-Hits $C $LineDef).Items
    if (($N -lt 1) -or ($hits.Count -lt $N)) { return (Get-MissingCount $C $LineDef $hits.Count $N) }
    $ms = ($hits[$N - 1].Stamp - $C.T0).Ticks / 10000.0
    return (New-Res 'value' $ms '')
}

function X-Token {
    # key=<int> of the FIRST such line.
    param($C, $LineDef, [string]$Key)
    $r = Test-Ready $C
    if ($null -ne $r) { return $r }
    $hits = (Get-Hits $C $LineDef).Items
    if ($hits.Count -eq 0) { return (Get-MissingLine $C $LineDef) }
    $v = Get-Tok $hits[0].Tail $Key
    if ($null -eq $v) { return (Get-MissingTok $C $LineDef $Key) }
    if ($v -lt 0) { return (Get-MissingTok $C $LineDef $Key) }
    return (New-Res 'value' ([double]$v) '')
}

function X-TokenMs {
    # key=<int>ms of the FIRST such line (the chat-shell line: paint=, glass=).
    param($C, $LineDef, [string]$Key)
    $r = Test-Ready $C
    if ($null -ne $r) { return $r }
    $hits = (Get-Hits $C $LineDef).Items
    if ($hits.Count -eq 0) { return (Get-MissingLine $C $LineDef) }
    $v = Get-TokMs $hits[0].Tail $Key
    if (($null -eq $v) -or ($v -lt 0)) { return (Get-MissingTok $C $LineDef $Key) }
    return (New-Res 'value' ([double]$v) '')
}

function X-Spare {
    # spare=0 / spare=1 of the first "chat attach" line.
    param($C)
    $r = Test-Ready $C
    if ($null -ne $r) { return $r }
    $hits = (Get-Hits $C $script:L.Spare).Items
    if ($hits.Count -eq 0) { return (Get-MissingLine $C $script:L.Spare) }
    $v = Get-Tok $hits[0].Tail 'spare'
    if (($null -eq $v) -or (($v -ne 0) -and ($v -ne 1))) { return (Get-MissingTok $C $script:L.Spare 'spare') }
    return (New-Res 'value' ([double]$v) '')
}

function X-Send {
    # dt= of the first "shell send chat" line with dt >= 0 (dt=-1 means no tap in the last 2 s).
    param($C)
    $r = Test-Ready $C
    if ($null -ne $r) { return $r }
    foreach ($h in (Get-Hits $C $script:L.Send).Items) {
        $v = Get-Tok $h.Tail 'dt'
        if (($null -ne $v) -and ($v -ge 0)) { return (New-Res 'value' ([double]$v) '') }
    }
    return (New-Res 'missing' $null ($C.Label + ': no "shell send chat" line with dt>=0 in ' + $C.LogName))
}

function X-SendLine {
    # Like X-Send, for any "send" line definition: dt= of the first such line with dt >= 0.
    param($C, $LineDef)
    $r = Test-Ready $C
    if ($null -ne $r) { return $r }
    foreach ($h in (Get-Hits $C $LineDef).Items) {
        $v = Get-Tok $h.Tail 'dt'
        if (($null -ne $v) -and ($v -ge 0)) { return (New-Res 'value' ([double]$v) '') }
    }
    return (New-Res 'missing' $null ($C.Label + ': no "' + $LineDef.Label + '" line with dt>=0 in ' + $C.LogName))
}

function X-Field {
    # A non-negative integer field of the run.json rep (only "swipes" for now). No log needed.
    param($C, [string]$Name)
    if (-not $C.Usable) { return (New-Res 'missing' $null $C.Why) }
    if ($Name -eq 'swipes') {
        if ($null -eq $C.Swipes) { return (New-Res 'missing' $null ($C.Label + ': no swipes in run.json')) }
        return (New-Res 'value' ([double]$C.Swipes) '')
    }
    return (New-Res 'missing' $null ($C.Label + ': unknown field in run.json'))
}

function X-SeedPagesGate {
    # Batch fixb3 (item 4, review round 3 m1): the gate of EVERY row of history-seed-kNN. $null when the rep counts: the driver counted at least
    # ONE page request (pages in run.json is a whole number >= 1). Otherwise the "missing" result with the reason: zero pages = a chat with no
    # older page cannot measure anything (the scroll, long-task and swipes rows of such a rep may hit historyMaxSwipes and skew a median), a
    # missing or other value = no data too, whatever a stray log line says.
    param($C)
    if (-not $C.Usable) { return (New-Res 'missing' $null $C.Why) }
    if (($null -eq $C.Pages) -or ($C.Pages -lt 1)) { return (New-Res 'missing' $null ($C.Label + ': no page request was counted (pages in run.json is missing, not a whole number, or 0): a chat with no older page cannot measure this')) }
    return $null
}

function X-SeedPage {
    # Batch fixb3 (item 4): a page row of history-seed-kNN, behind the gate above. Kind = count | first.
    param($C, [string]$Kind)
    $g = X-SeedPagesGate $C
    if ($null -ne $g) { return $g }
    if ($Kind -eq 'count') { return (X-Count $C $script:L.Load 1) }
    return (X-SeedFirstPage $C)
}

function X-SeedGated {
    # Batch fixb3 (item 4, review round 3 m1): any other row of history-seed-kNN (the scroll rows, the long-task rows, swipes): the gate first, then
    # the old extractor $Fn ($C, $Arg), unchanged. The old history rows do not use this.
    param($C, [string]$Fn, [string]$Arg)
    $g = X-SeedPagesGate $C
    if ($null -ne $g) { return $g }
    return (& $Fn $C $Arg)
}

function X-SeedFirstPage {
    # Batch walktools (#1827 (3), contract I-3a; replaces the rule of fixb3 review round 2 NIT 2): first swipe -> 1st page of history-seed-kNN =
    # the stamp of ONE `[P1] chat load` line minus t0, chosen in this order:
    #   (1) the C# line `[P1] chat loadmore in` is in the window: the first `[P1] chat load` line AFTER it (both are C# lines on one thread:
    #       an exact pair; none after it = "no data" with that reason, the rule does not fall through);
    #   (2) else the window holds at least one `[P1] shell send loadmore` line: the first `[P1] chat load` line of the WINDOW, but ONLY when the
    #       number of `[P1] chat load` lines in the window equals the number of `[P1] shell send loadmore` lines (C# answers one load per request:
    #       a stray load, e.g. a reload or a jump-widening load, would silently become "1st page"); otherwise "no data" with the reason
    #       "<n> chat load lines for <m> page requests in the window (cannot pair)". The send line is the proof that the page asked for a page;
    #       its stamp is NOT an order: the shell's console line reaches the C# log after the C# answer (a different path), so "after the send
    #       line" excluded the very load it should find (run 20261122-1350: chat load 13:51:31.7693, send line 13:51:31.8216). The open's own
    #       chat load is before t0 (the driver waits for the open's present first), outside the window;
    #   (3) else "no data" with the reason (no request is proven). The old history rows do not use this.
    param($C)
    $r = Test-Ready $C
    if ($null -ne $r) { return $r }
    $loads = (Get-Hits $C $script:L.Load).Items
    $csharp = (Get-Hits $C $script:L.LoadMoreIn).Items
    if ($csharp.Count -gt 0) {
        foreach ($ld in $loads) {
            if ($ld.Stamp -ge $csharp[0].Stamp) { return (New-Res 'value' (($ld.Stamp - $C.T0).Ticks / 10000.0) '') }
        }
        return (New-Res 'missing' $null ($C.Label + ': no "' + $script:L.Load.Label + '" line after the first "' + $script:L.LoadMoreIn.Label + '" line in ' + $C.LogName))
    }
    $req = (Get-Hits $C $script:L.SendLoadMore).Items
    if ($req.Count -gt 0) {
        if ($loads.Count -eq 0) { return (New-Res 'missing' $null ($C.Label + ': no "' + $script:L.Load.Label + '" line in the window although a "' + $script:L.SendLoadMore.Label + '" line is there, in ' + $C.LogName)) }
        if ($loads.Count -ne $req.Count) { return (New-Res 'missing' $null ($C.Label + ': ' + $loads.Count.ToString($script:Inv) + ' chat load lines for ' + $req.Count.ToString($script:Inv) + ' page requests in the window (cannot pair; ' + $C.LogName + ')')) }
        return (New-Res 'value' (($loads[0].Stamp - $C.T0).Ticks / 10000.0) '')
    }
    return (New-Res 'missing' $null ($C.Label + ': no "' + $script:L.LoadMoreIn.Label + '" line and no "' + $script:L.SendLoadMore.Label + '" line (no page request is proven) in ' + $C.LogName))
}

function X-PageGate {
    # Batch walktools (item 3): the per-page rows of history-seed-kNN stand behind the SAME gate as every other row of that step (pages >= 1).
    # $Seed = $false (the step history): no gate, $null.
    param($C, [bool]$Seed)
    if (-not $Seed) { return $null }
    return (X-SeedPagesGate $C)
}

function Get-NoPair {
    # Batch walktools (review round 1, M2): the "missing" result of a page row whose lines cannot be paired with the page requests.
    param($C, $LineDef, [int]$N, [int]$M)
    return (New-Res 'missing' $null ($C.Label + ': ' + $N.ToString($script:Inv) + ' "' + $LineDef.Label + '" lines for ' + $M.ToString($script:Inv) + ' page requests (cannot pair) in ' + $C.LogName))
}

function X-PageTok {
    # Batch walktools (item 3): key= of the K-th (1 = first) line of its kind in the window. Kind = int (a non-negative integer) | mode (the
    # word of key=, [a-z]{1,16}: 1 for `insert`, 0 for any other such word). A line that is absent, a token that is not readable = missing
    # with the reason (the rows are optional, so a missing value is n/a, never "no data").
    # Review round 1 (M2): "the K-th line" is the K-th page ONLY when no line was lost or added: the row has a value only when the number of
    # lines of this kind in the window equals the number of page requests (`[P1] shell send loadmore` lines), and for the two C# kinds
    # (read, push) the number of `[P1] chat loadmore in` lines too when that line exists; else missing "<n> <kind> lines for <m> page requests
    # (cannot pair)" - a lost or an extra line would shift every later page silently.
    param($C, $LineDef, [int]$K, [string]$Key, [string]$Kind, [bool]$Seed)
    $g = X-PageGate $C $Seed
    if ($null -ne $g) { return $g }
    $r = Test-Ready $C
    if ($null -ne $r) { return $r }
    $hits = (Get-Hits $C $LineDef).Items
    if ($hits.Count -eq 0) { return (Get-MissingLine $C $LineDef) }
    $reqN = ((Get-Hits $C $script:L.SendLoadMore).Items).Count
    if ($hits.Count -ne $reqN) { return (Get-NoPair $C $LineDef $hits.Count $reqN) }
    if ((Test-Same $LineDef.Label $script:L.OlderRead.Label) -or (Test-Same $LineDef.Label $script:L.OlderPush.Label)) {
        $inN = ((Get-Hits $C $script:L.LoadMoreIn).Items).Count
        if (($inN -gt 0) -and ($inN -ne $reqN)) { return (Get-NoPair $C $script:L.LoadMoreIn $inN $reqN) }
    }
    if ($hits.Count -lt $K) { return (Get-MissingCount $C $LineDef $hits.Count $K) }
    $tail = $hits[$K - 1].Tail
    if ($Kind -eq 'mode') {
        $w = Get-WordTok $tail $Key
        if ($null -eq $w) { return (Get-MissingTok $C $LineDef $Key) }
        if (Test-Same $w 'insert') { return (New-Res 'value' 1.0 '') }
        return (New-Res 'value' 0.0 '')
    }
    $v = Get-Tok $tail $Key
    if (($null -eq $v) -or ($v -lt 0)) { return (Get-MissingTok $C $LineDef $Key) }
    return (New-Res 'value' ([double]$v) '')
}

function X-PagePush {
    # Batch walktools (item 3): the C# answer time of page K = the stamp of the K-th `[P1] chat older push` line minus the stamp of the K-th
    # `[P1] chat loadmore in` line, in ms. Either line absent = missing with the reason.
    # Review round 1 (M2): a value only when BOTH counts equal the number of page requests (`[P1] shell send loadmore` lines) AND the K-th push
    # is not before the K-th loadmore AND (K < the count) it is before the (K+1)-th loadmore (the push belongs to its own request); else missing
    # with the reason - a lost push or loadmore line would pair every later page with the wrong partner.
    param($C, [int]$K, [bool]$Seed)
    $g = X-PageGate $C $Seed
    if ($null -ne $g) { return $g }
    $r = Test-Ready $C
    if ($null -ne $r) { return $r }
    $ins = (Get-Hits $C $script:L.LoadMoreIn).Items
    if ($ins.Count -eq 0) { return (Get-MissingLine $C $script:L.LoadMoreIn) }
    $push = (Get-Hits $C $script:L.OlderPush).Items
    if ($push.Count -eq 0) { return (Get-MissingLine $C $script:L.OlderPush) }
    $reqN = ((Get-Hits $C $script:L.SendLoadMore).Items).Count
    if ($ins.Count -ne $reqN) { return (Get-NoPair $C $script:L.LoadMoreIn $ins.Count $reqN) }
    if ($push.Count -ne $reqN) { return (Get-NoPair $C $script:L.OlderPush $push.Count $reqN) }
    if ($ins.Count -lt $K) { return (Get-MissingCount $C $script:L.LoadMoreIn $ins.Count $K) }
    $ms = ($push[$K - 1].Stamp - $ins[$K - 1].Stamp).Ticks / 10000.0
    if ($ms -lt 0) { return (New-Res 'missing' $null ($C.Label + ': the "' + $script:L.OlderPush.Label + '" line is before its "' + $script:L.LoadMoreIn.Label + '" line in ' + $C.LogName)) }
    if (($K -lt $ins.Count) -and ($push[$K - 1].Stamp -ge $ins[$K].Stamp)) { return (New-Res 'missing' $null ($C.Label + ': the "' + $script:L.OlderPush.Label + '" line of page ' + $K.ToString($script:Inv) + ' is not before the next "' + $script:L.LoadMoreIn.Label + '" line in ' + $C.LogName)) }
    return (New-Res 'value' $ms '')
}

function X-Page {
    # Batch walktools (item 3): one per-page row. $A = { K = page; Spec = one entry of $script:PageRows; Seed = history-seed (the gate) }.
    param($C, $A)
    $sp = $A.Spec
    if ($sp.T -eq 'pair') { return (X-PagePush $C $A.K $A.Seed) }
    return (X-PageTok $C $script:L[$sp.Line] $A.K $sp.Key $sp.T $A.Seed)
}

function X-Scroll {
    # ALL "shell scroll" lines of the window; Kind = drops (sum), gap (max), frames (sum).
    param($C, [string]$Kind)
    $r = Test-Ready $C
    if ($null -ne $r) { return $r }
    $hits = (Get-Hits $C $script:L.Scroll).Items
    if ($hits.Count -eq 0) { return (Get-MissingLine $C $script:L.Scroll) }
    $sum = 0.0
    $max = 0.0
    foreach ($h in $hits) {
        $n = Get-Tok $h.Tail 'n'
        $drop = Get-Tok $h.Tail 'drop'
        $gap = Get-Tok $h.Tail 'max'
        if (($null -eq $n) -or ($null -eq $drop) -or ($null -eq $gap) -or ($n -lt 0) -or ($drop -lt 0) -or ($gap -lt 0)) {
            return (Get-MissingTok $C $script:L.Scroll 'n/drop/max')
        }
        if ($Kind -eq 'drops') { $sum += [double]$drop }
        elseif ($Kind -eq 'frames') { $sum += [double]$n }
        elseif ([double]$gap -gt $max) { $max = [double]$gap }
    }
    if ($Kind -eq 'gap') { return (New-Res 'value' $max '') }
    return (New-Res 'value' $sum '')
}

function X-Long {
    # "shell longtask" lines: Kind = count (zero is a real value), longest (no lines = nothing to report).
    param($C, [string]$Kind)
    $r = Test-Ready $C
    if ($null -ne $r) { return $r }
    $hits = (Get-Hits $C $script:L.Long).Items
    $max = 0.0
    foreach ($h in $hits) {
        $v = Get-Tok $h.Tail 'ms'
        if (($null -eq $v) -or ($v -lt 0)) { return (Get-MissingTok $C $script:L.Long 'ms') }
        if ([double]$v -gt $max) { $max = [double]$v }
    }
    if ($Kind -eq 'count') { return (New-Res 'value' ([double]$hits.Count) '') }
    if ($hits.Count -eq 0) { return (New-Res 'empty' $null '') }
    return (New-Res 'value' $max '')
}

function Get-HitsFrom {
    # Like Get-Hits, but only the lines whose own stamp is >= the rep's stamp2 (callers check that T2 exists).
    param($C, $LineDef)
    $hits = New-Object System.Collections.Generic.List[object]
    foreach ($h in (Get-Hits $C $LineDef).Items) {
        if ($h.Stamp -ge $C.T2) { $hits.Add($h) }
    }
    return [pscustomobject]@{ Items = $hits }
}

function Test-ReadyT2 {
    # Test-Ready, and in addition a readable stamp2 (the windowed rows of the filewalk steps).
    param($C)
    $r = Test-Ready $C
    if ($null -ne $r) { return $r }
    if ($null -eq $C.T2) { return (New-Res 'missing' $null $C.T2Why) }
    return $null
}

function X-FirstNonNeg {
    # key=<int> of the FIRST such line whose value is >= 0 (the shell writes -1 when it saw no tap: no value, as X-Send).
    param($C, $LineDef, [string]$Key)
    $r = Test-Ready $C
    if ($null -ne $r) { return $r }
    foreach ($h in (Get-Hits $C $LineDef).Items) {
        $v = Get-Tok $h.Tail $Key
        if (($null -ne $v) -and ($v -ge 0)) { return (New-Res 'value' ([double]$v) '') }
    }
    return (New-Res 'missing' $null ($C.Label + ': no "' + $LineDef.Label + '" line with ' + $Key + '>=0 in ' + $C.LogName))
}

function X-TokenW {
    # key=<int> of the FIRST such line from stamp2 on.
    param($C, $LineDef, [string]$Key)
    $r = Test-ReadyT2 $C
    if ($null -ne $r) { return $r }
    $hits = (Get-HitsFrom $C $LineDef).Items
    if ($hits.Count -eq 0) { return (New-Res 'missing' $null ($C.Label + ': no "' + $LineDef.Label + '" line from stamp2 on in ' + $C.LogName)) }
    $v = Get-Tok $hits[0].Tail $Key
    if (($null -eq $v) -or ($v -lt 0)) { return (Get-MissingTok $C $LineDef $Key) }
    return (New-Res 'value' ([double]$v) '')
}

function X-ScrollW {
    # X-Scroll over the "shell scroll" lines from stamp2 on only.
    param($C, [string]$Kind)
    $r = Test-ReadyT2 $C
    if ($null -ne $r) { return $r }
    $hits = (Get-HitsFrom $C $script:L.Scroll).Items
    # #46 r2 (B2-3): the rep does two swipes after stamp2, each with its own scroll line: fewer than two = the pull came too
    # early, a partial sum is no value (the rep counts as a rep without a value, as one with no line).
    if ($hits.Count -lt 2) { return (New-Res 'missing' $null ($C.Label + ': fewer than two "' + $script:L.Scroll.Label + '" lines from stamp2 on in ' + $C.LogName + ' (the two swipes)')) }
    $sum = 0.0
    $max = 0.0
    foreach ($h in $hits) {
        $n = Get-Tok $h.Tail 'n'
        $drop = Get-Tok $h.Tail 'drop'
        $gap = Get-Tok $h.Tail 'max'
        if (($null -eq $n) -or ($null -eq $drop) -or ($null -eq $gap) -or ($n -lt 0) -or ($drop -lt 0) -or ($gap -lt 0)) {
            return (Get-MissingTok $C $script:L.Scroll 'n/drop/max')
        }
        if ($Kind -eq 'drops') { $sum += [double]$drop }
        elseif ($Kind -eq 'frames') { $sum += [double]$n }
        elseif ([double]$gap -gt $max) { $max = [double]$gap }
    }
    if ($Kind -eq 'gap') { return (New-Res 'value' $max '') }
    return (New-Res 'value' $sum '')
}

function X-LongW {
    # X-Long over the "shell longtask" lines from stamp2 on only (zero is a real value; no stamp2 = missing).
    param($C, [string]$Kind)
    $r = Test-ReadyT2 $C
    if ($null -ne $r) { return $r }
    # #46 r3 (B3-4): a pull before both swipes' scroll lines were in the log also misses their long tasks: the same rule as
    # X-ScrollW (fewer than two scroll lines from stamp2 on = no value for this rep).
    if (((Get-HitsFrom $C $script:L.Scroll).Items).Count -lt 2) { return (New-Res 'missing' $null ($C.Label + ': fewer than two "' + $script:L.Scroll.Label + '" lines from stamp2 on in ' + $C.LogName + ' (the two swipes): no long-task value')) }
    $hits = (Get-HitsFrom $C $script:L.Long).Items
    $max = 0.0
    foreach ($h in $hits) {
        $v = Get-Tok $h.Tail 'ms'
        if (($null -eq $v) -or ($v -lt 0)) { return (Get-MissingTok $C $script:L.Long 'ms') }
        if ([double]$v -gt $max) { $max = [double]$v }
    }
    if ($Kind -eq 'count') { return (New-Res 'value' ([double]$hits.Count) '') }
    if ($hits.Count -eq 0) { return (New-Res 'empty' $null '') }
    return (New-Res 'value' $max '')
}

function X-Am {
    # am.totalTime from run.json (no log needed). EmptyOk = the field is optional for this step.
    param($C, [bool]$EmptyOk)
    if (-not $C.Usable) { return (New-Res 'missing' $null $C.Why) }
    if ($null -eq $C.Am) {
        if ($EmptyOk) { return (New-Res 'empty' $null '') }
        return (New-Res 'missing' $null ($C.Label + ': no am.totalTime in run.json'))
    }
    return (New-Res 'value' $C.Am '')
}

function X-Mem {
    # Kind = app | rend | sum. The memory context holds the already parsed app / renderer results.
    param($C, [string]$Kind)
    if (-not $C.Usable) { return (New-Res 'missing' $null $C.Why) }
    if ($Kind -eq 'app') { return $C.MemApp }
    if ($Kind -eq 'rend') { return $C.MemRend }
    if ($C.MemApp.State -ne 'value') { return $C.MemApp }
    if ($C.MemRend.State -ne 'value') { return $C.MemRend }
    return (New-Res 'value' ($C.MemApp.Value + $C.MemRend.Value) '')
}

# ---------------------------------------------------------------------------------------------------------------
# The metric table (3.5). One definition = one row. To add a metric: add a New-Def line to the step's list.
#   Src = which file(s) the row names: log | run | memapp | memrend | membot
# ---------------------------------------------------------------------------------------------------------------
function New-Def {
    # $Arg (batch walktools): one optional argument handed to the extractor as its second parameter (the per-page rows use it; the old
    # extractors take one parameter and ignore it).
    param([string]$Name, [string]$Unit, [bool]$Required, [string]$Src, [scriptblock]$Extract, [string]$Agg = 'stats', $Arg = $null)
    return @{ Name = $Name; Unit = $Unit; Required = $Required; Src = $Src; Extract = $Extract; Agg = $Agg; Arg = $Arg }
}

$script:OpenDefs = @(
    (New-Def 'present ms=' 'ms' $true 'log' { param($c) X-Token $c $script:L.Present 'ms' }),
    (New-Def 'frames drop' 'count' $true 'log' { param($c) X-Token $c $script:L.Frames 'drop' }),
    (New-Def 'frames max gap' 'ms' $true 'log' { param($c) X-Token $c $script:L.Frames 'max' }),
    (New-Def 'spare used' '0/1' $true 'log' { param($c) X-Spare $c } 'spare')
)
$script:SendDef = (New-Def 'tap -> send dt=' 'ms' $true 'log' { param($c) X-Send $c })
$script:AmOptDef = (New-Def 'am TotalTime' 'ms' $false 'run' { param($c) X-Am $c $true })
# Scroll and long-task rows for the steps added in walksteps2 (the old 'scroll' entry below keeps its own copy).
$script:ScrollDropDef = (New-Def 'scroll drops (sum)' 'count' $true 'log' { param($c) X-Scroll $c 'drops' })
$script:ScrollGapDef = (New-Def 'scroll max gap (max)' 'ms' $true 'log' { param($c) X-Scroll $c 'gap' })
$script:ScrollFramesDef = (New-Def 'scroll frames n (sum)' 'count' $true 'log' { param($c) X-Scroll $c 'frames' })
$script:LongCountDef = (New-Def 'long tasks' 'count' $false 'log' { param($c) X-Long $c 'count' })
$script:LongMaxDef = (New-Def 'longest long task' 'ms' $false 'log' { param($c) X-Long $c 'longest' })
# Windowed variants for the filewalk steps: only lines from the rep's stamp2 on.
$script:ScrollDropWDef = (New-Def 'scroll drops (sum)' 'count' $true 'log' { param($c) X-ScrollW $c 'drops' })
$script:ScrollGapWDef = (New-Def 'scroll max gap (max)' 'ms' $true 'log' { param($c) X-ScrollW $c 'gap' })
$script:ScrollFramesWDef = (New-Def 'scroll frames n (sum)' 'count' $true 'log' { param($c) X-ScrollW $c 'frames' })
$script:LongCountWDef = (New-Def 'long tasks' 'count' $false 'log' { param($c) X-LongW $c 'count' })
$script:LongMaxWDef = (New-Def 'longest long task' 'ms' $false 'log' { param($c) X-LongW $c 'longest' })
# The three file / voice / photo chats: open rows of the chat intent (no spare, no send row), then the windowed scroll rows.
$script:ChatScrollDefs = @(
    (New-Def 'intent -> present' 'ms' $true 'log' { param($c) X-Delta $c $script:L.Present }),
    (New-Def 'present ms=' 'ms' $true 'log' { param($c) X-Token $c $script:L.Present 'ms' }),
    (New-Def 'frames drop' 'count' $true 'log' { param($c) X-Token $c $script:L.Frames 'drop' }),
    (New-Def 'frames max gap' 'ms' $true 'log' { param($c) X-Token $c $script:L.Frames 'max' }),
    $script:ScrollDropWDef,
    $script:ScrollGapWDef,
    $script:ScrollFramesWDef,
    $script:LongCountWDef,
    $script:LongMaxWDef
)

# Batch photo1a: the rows of one open-seed index. $Prefix = '' for the warm reps, 'cold ' for the one cold rep. The first three
# rows are the old lines (required, as in chat-intent); every row that reads a line of the chat open that a base build may not
# write (the new [P1] chat lines) or that is not always written (chat batch, chat-shell) is OPTIONAL: no value = n/a, not
# "no data", not exit 2.
function New-OpenSeedDefs {
    param([string]$Prefix)
    return @(
        (New-Def ($Prefix + 'intent -> present') 'ms' $true 'log' { param($c) X-Delta $c $script:L.Present }),
        (New-Def ($Prefix + 'present ms=') 'ms' $true 'log' { param($c) X-Token $c $script:L.Present 'ms' }),
        (New-Def ($Prefix + 'attach spare=') '0/1' $true 'log' { param($c) X-Spare $c } 'spare'),
        (New-Def ($Prefix + 'onload-main ms=') 'ms' $false 'log' { param($c) X-Token $c $script:L.ChatOnloadMain 'ms' }),
        (New-Def ($Prefix + 'read ms=') 'ms' $false 'log' { param($c) X-Token $c $script:L.ChatRead 'ms' }),
        (New-Def ($Prefix + 'read passes') 'count' $false 'log' { param($c) X-Token $c $script:L.ChatRead 'passes' }),
        (New-Def ($Prefix + 'read rows') 'count' $false 'log' { param($c) X-Token $c $script:L.ChatRead 'rows' }),
        (New-Def ($Prefix + 'batch json=') 'chars' $false 'log' { param($c) X-Token $c $script:L.ChatBatch 'json' }),
        (New-Def ($Prefix + 'shell paint=') 'ms' $false 'log' { param($c) X-TokenMs $c $script:L.ChatShell 'paint' }),
        (New-Def ($Prefix + 'shell glass=') 'ms' $false 'log' { param($c) X-TokenMs $c $script:L.ChatShell 'glass' }),
        (New-Def ($Prefix + 'media thumbs') 'count' $false 'log' { param($c) X-Token $c $script:L.ChatMedia 'thumbs' }),
        (New-Def ($Prefix + 'media hit') 'count' $false 'log' { param($c) X-Token $c $script:L.ChatMedia 'hit' }),
        (New-Def ($Prefix + 'media pre') 'count' $false 'log' { param($c) X-Token $c $script:L.ChatMedia 'pre' }),
        (New-Def ($Prefix + 'media voice') 'count' $false 'log' { param($c) X-Token $c $script:L.ChatMedia 'voice' }),
        (New-Def ($Prefix + 'media vpre') 'count' $false 'log' { param($c) X-Token $c $script:L.ChatMedia 'vpre' })
    )
}
$script:OpenSeedWarmDefs = New-OpenSeedDefs ''
$script:OpenSeedColdDefs = New-OpenSeedDefs 'cold '

# Batch walktools (item 3): the per-page rows of an older page, ALL optional (a line that is absent = n/a with the reason, never "no data").
# One spec per row: N = the row name after "page <k> ", U = unit, Line = the key of $script:L, Key = the token (pair = the C# answer time),
# T = int | mode | pair, Agg = the aggregate kind (insertmode: the note "insert in n of m"). Page k = the k-th line of that kind in the rep's window.
$script:PageRows = @(
    @{ N = 'insert rows';          U = 'count'; Line = 'OlderInsert'; Key = 'rows';   T = 'int'; Agg = 'stats' },
    @{ N = 'insert mode=insert';   U = '0/1';   Line = 'OlderInsert'; Key = 'mode';   T = 'mode'; Agg = 'insertmode' },
    @{ N = 'insert build=';        U = 'ms';    Line = 'OlderInsert'; Key = 'build';  T = 'int'; Agg = 'stats' },
    @{ N = 'insert swap=';         U = 'ms';    Line = 'OlderInsert'; Key = 'swap';   T = 'int'; Agg = 'stats' },
    @{ N = 'insert fix=';          U = 'ms';    Line = 'OlderInsert'; Key = 'fix';    T = 'int'; Agg = 'stats' },
    @{ N = 'insert fade=';         U = 'ms';    Line = 'OlderInsert'; Key = 'fade';   T = 'int'; Agg = 'stats' },
    @{ N = 'insert ms=';           U = 'ms';    Line = 'OlderInsert'; Key = 'ms';     T = 'int'; Agg = 'stats' },
    @{ N = 'frames n';             U = 'count'; Line = 'OlderFrames'; Key = 'n';      T = 'int'; Agg = 'stats' },
    @{ N = 'frames max';           U = 'ms';    Line = 'OlderFrames'; Key = 'max';    T = 'int'; Agg = 'stats' },
    @{ N = 'C# loadmore in -> push'; U = 'ms';  Line = 'OlderPush';   Key = '';       T = 'pair'; Agg = 'stats' },
    @{ N = 'read passes';          U = 'count'; Line = 'OlderRead';   Key = 'passes'; T = 'int'; Agg = 'stats' },
    @{ N = 'read window';          U = 'count'; Line = 'OlderRead';   Key = 'window'; T = 'int'; Agg = 'stats' },
    @{ N = 'read ms=';             U = 'ms';    Line = 'OlderRead';   Key = 'ms';     T = 'int'; Agg = 'stats' },
    @{ N = 'read flush';           U = 'value'; Line = 'OlderRead';   Key = 'flush';  T = 'int'; Agg = 'stats' },
    @{ N = 'push n';               U = 'count'; Line = 'OlderPush';   Key = 'n';      T = 'int'; Agg = 'stats' },
    @{ N = 'push json=';           U = 'chars'; Line = 'OlderPush';   Key = 'json';   T = 'int'; Agg = 'stats' },
    @{ N = 'push build=';          U = 'ms';    Line = 'OlderPush';   Key = 'build';  T = 'int'; Agg = 'stats' }
)

function New-PageDefs {
    # The rows of pages 1..$Pages (names "page <k> <row>"), all optional. $Seed = history-seed-kNN (behind its pages gate).
    param([int]$Pages, [bool]$Seed)
    $out = New-Object System.Collections.Generic.List[object]
    for ($k = 1; $k -le $Pages; $k++) {
        foreach ($sp in $script:PageRows) {
            $arg = [pscustomobject]@{ K = $k; Spec = $sp; Seed = $Seed }
            $out.Add((New-Def ('page ' + $k.ToString($script:Inv) + ' ' + $sp.N) $sp.U $false 'log' { param($c, $a) X-Page $c $a } $sp.Agg $arg))
        }
    }
    return $out.ToArray()
}
$script:HistoryPageDefs = New-PageDefs 3 $false
$script:HistorySeedPageDefs = New-PageDefs 1 $true

$script:StepTable = [ordered]@{
    'coldstart'   = @{ Kind = 'reps'; Reps = 'repeats'; Defs = @(
            (New-Def 'am TotalTime' 'ms' $true 'run' { param($c) X-Am $c $false }),
            (New-Def 'start -> first shell boot' 'ms' $true 'log' { param($c) X-Delta $c $script:L.Boot }),
            (New-Def 'first shell boot load=' 'ms' $true 'log' { param($c) X-Token $c $script:L.Boot 'load' }),
            (New-Def 'start -> boot hold released' 'ms' $true 'log' { param($c) X-Delta $c $script:L.Hold }),
            (New-Def 'boot hold ms=' 'ms' $true 'log' { param($c) X-Token $c $script:L.Hold 'ms' })
        ) }
    'chat-intent' = @{ Kind = 'reps'; Reps = 'repeats'; Defs = @(
            (New-Def 'intent -> present' 'ms' $true 'log' { param($c) X-Delta $c $script:L.Present })
        ) + $script:OpenDefs }
    'chat-tap'    = @{ Kind = 'reps'; Reps = 'repeats'; Defs = @() + $script:OpenDefs + @($script:SendDef) }
    'scroll'      = @{ Kind = 'reps'; Reps = 'repeats'; Defs = @(
            (New-Def 'scroll drops (sum)' 'count' $true 'log' { param($c) X-Scroll $c 'drops' }),
            (New-Def 'scroll max gap (max)' 'ms' $true 'log' { param($c) X-Scroll $c 'gap' }),
            (New-Def 'scroll frames n (sum)' 'count' $true 'log' { param($c) X-Scroll $c 'frames' }),
            (New-Def 'long tasks' 'count' $false 'log' { param($c) X-Long $c 'count' }),
            (New-Def 'longest long task' 'ms' $false 'log' { param($c) X-Long $c 'longest' })
        ) }
    'resume'      = @{ Kind = 'reps'; Reps = 'repeats'; Defs = @() + $script:OpenDefs + @($script:SendDef, $script:AmOptDef) }
    'resume-long' = @{ Kind = 'reps'; Reps = 'one'; Defs = @() + $script:OpenDefs + @($script:SendDef, $script:AmOptDef) }
    'mem-home'    = @{ Kind = 'mem'; Phase = 'home' }
    'mem-end'     = @{ Kind = 'mem'; Phase = 'end' }
    'mem-trim'    = @{ Kind = 'mem'; Phase = 'trim' }
    'mem-photos'  = @{ Kind = 'mem'; Phase = 'photos' }
    'network'     = @{ Kind = 'reps'; Reps = 'one'; Defs = @(
            (New-Def 'wifi on -> first node connected' 'ms' $true 'log' { param($c) X-Delta $c $script:L.Conn }),
            (New-Def 'wifi on -> first Hello' 'ms' $false 'log' { param($c) X-Delta $c $script:L.Hello })
        ) }
    'killrenderer' = @{ Kind = 'info-kill' }
    'chatinfo'    = @{ Kind = 'reps'; Reps = 'repeats'; Defs = @(
            (New-Def 'tap -> present' 'ms' $true 'log' { param($c) X-Delta $c $script:L.InfoPresent }),
            (New-Def 'present ms=' 'ms' $true 'log' { param($c) X-Token $c $script:L.InfoPresent 'ms' }),
            (New-Def 'frames drop' 'count' $true 'log' { param($c) X-Token $c $script:L.InfoFrames 'drop' }),
            (New-Def 'frames max gap' 'ms' $true 'log' { param($c) X-Token $c $script:L.InfoFrames 'max' }),
            (New-Def 'tap -> send dt=' 'ms' $true 'log' { param($c) X-SendLine $c $script:L.SendDetails })
        ) }
    'tab-apps'    = @{ Kind = 'reps'; Reps = 'repeats'; Defs = @(
            (New-Def 'tap -> tab shown first=' 'ms' $true 'log' { param($c) X-Token $c $script:L.TabApps 'first' }),
            (New-Def 'frames drop' 'count' $true 'log' { param($c) X-Token $c $script:L.TabAppsFr 'drop' }),
            (New-Def 'frames max gap' 'ms' $true 'log' { param($c) X-Token $c $script:L.TabAppsFr 'max' })
        ) }
    'tab-wallet'  = @{ Kind = 'reps'; Reps = 'repeats'; Defs = @(
            (New-Def 'tap -> tab shown first=' 'ms' $true 'log' { param($c) X-Token $c $script:L.TabWallet 'first' }),
            (New-Def 'frames drop' 'count' $true 'log' { param($c) X-Token $c $script:L.TabWalletFr 'drop' }),
            (New-Def 'frames max gap' 'ms' $true 'log' { param($c) X-Token $c $script:L.TabWalletFr 'max' })
        ) }
    'tab-account' = @{ Kind = 'reps'; Reps = 'repeats'; Defs = @(
            (New-Def 'tap -> tab shown first=' 'ms' $true 'log' { param($c) X-Token $c $script:L.TabAccount 'first' }),
            (New-Def 'frames drop' 'count' $true 'log' { param($c) X-Token $c $script:L.TabAccountFr 'drop' }),
            (New-Def 'frames max gap' 'ms' $true 'log' { param($c) X-Token $c $script:L.TabAccountFr 'max' })
        ) }
    'history'     = @{ Kind = 'reps'; Reps = 'repeats'; Defs = @(
            (New-Def 'older pages loaded' 'count' $true 'log' { param($c) X-Count $c $script:L.Load 3 }),
            (New-Def 'first swipe -> 3rd page' 'ms' $true 'log' { param($c) X-NthDelta $c $script:L.Load 3 }),
            $script:ScrollGapDef,
            $script:ScrollDropDef,
            $script:ScrollFramesDef,
            $script:LongCountDef,
            $script:LongMaxDef,
            (New-Def 'swipes' 'count' $true 'run' { param($c) X-Field $c 'swipes' })
        ) + $script:HistoryPageDefs }
    'resume-now'  = @{ Kind = 'reps'; Reps = 'repeats'; Defs = @() + $script:OpenDefs + @($script:SendDef, $script:AmOptDef) }
    'resume-3s'   = @{ Kind = 'reps'; Reps = 'repeats'; Defs = @() + $script:OpenDefs + @($script:SendDef, $script:AmOptDef) }
    'scroll-image' = @{ Kind = 'reps'; Reps = 'repeats'; Defs = @(
            $script:ScrollDropDef,
            $script:ScrollGapDef,
            $script:ScrollFramesDef,
            $script:LongCountDef,
            $script:LongMaxDef
        ) }
    'scroll-files'  = @{ Kind = 'reps'; Reps = 'repeats'; Defs = $script:ChatScrollDefs }
    'scroll-voice'  = @{ Kind = 'reps'; Reps = 'repeats'; Defs = $script:ChatScrollDefs }
    'scroll-photos' = @{ Kind = 'reps'; Reps = 'repeats'; Defs = $script:ChatScrollDefs }
    'viewer'      = @{ Kind = 'reps'; Reps = 'repeats'; Defs = @(
            (New-Def 'tap -> viewimage sent dt=' 'ms' $true 'log' { param($c) X-SendLine $c $script:L.SendViewImage }),
            (New-Def 'tap -> viewer shown first=' 'ms' $true 'log' { param($c) X-FirstNonNeg $c $script:L.OverlayOpen 'first' }),
            (New-Def 'viewer frames drop' 'count' $true 'log' { param($c) X-Token $c $script:L.OverlayOpenFr 'drop' }),
            (New-Def 'viewer frames max gap' 'ms' $true 'log' { param($c) X-Token $c $script:L.OverlayOpenFr 'max' }),
            (New-Def 'close frames drop' 'count' $true 'log' { param($c) X-TokenW $c $script:L.OverlayCloseFr 'drop' }),
            (New-Def 'close frames max gap' 'ms' $true 'log' { param($c) X-TokenW $c $script:L.OverlayCloseFr 'max' })
        ) }
    'downloads'   = @{ Kind = 'reps'; Reps = 'repeats'; Defs = @(
            (New-Def 'tap -> loaddownloads sent dt=' 'ms' $true 'log' { param($c) X-SendLine $c $script:L.SendLoadDl }),
            (New-Def 'tap -> list shown first=' 'ms' $true 'log' { param($c) X-FirstNonNeg $c $script:L.SubOpen 'first' }),
            (New-Def 'list frames drop' 'count' $true 'log' { param($c) X-Token $c $script:L.SubOpenFr 'drop' }),
            (New-Def 'list frames max gap' 'ms' $true 'log' { param($c) X-Token $c $script:L.SubOpenFr 'max' }),
            $script:ScrollDropWDef,
            $script:ScrollGapWDef,
            $script:ScrollFramesWDef,
            $script:LongCountWDef,
            $script:LongMaxWDef
        ) }
    # Batch photo1a: the rows are built per index in Invoke-Main (the step names of the reps are open-seed-kNN[-cold]).
    'open-seed'   = @{ Kind = 'open-seed' }
    # Batch walktools2 (item 2): the rows are COUNTS over the reps, built in Invoke-Main (Get-WatchRep per rep).
    'coldstart-watch' = @{ Kind = 'coldwatch' }
}

# Batch fixb3 (item 4): the rows of history-seed-kNN = the rows of history with their own step name. The dev-seed chat has ONE older page
# (Seed 56: 100 messages), so the page rows ask for the FIRST page request (history asks for three): older pages loaded needs at least
# one `[P1] chat load` line, first swipe -> 1st page follows the three-branch rule of X-SeedFirstPage (walktools #1827 (3): the load after the first `chat loadmore in` line; else the window's load when the number of loads equals the number of `shell send loadmore` lines; else no data) minus t0.
# Review round 3 (m1): EVERY row is behind the gate pages >= 1 (X-SeedPagesGate: the page rows through X-SeedPage, the others through
# X-SeedGated): a rep with no page request (zero pages, or no `pages` in run.json) is "no data" in every row, not only in the two page rows.
# The scroll and long-task rows repeat the old defs by name, unit and flag (the old defs are not shared: they have no gate).
$script:HistorySeedDefs = @(
    (New-Def 'older pages loaded' 'count' $true 'log' { param($c) X-SeedPage $c 'count' }),
    (New-Def 'first swipe -> 1st page' 'ms' $true 'log' { param($c) X-SeedPage $c 'first' }),
    (New-Def 'scroll max gap (max)' 'ms' $true 'log' { param($c) X-SeedGated $c 'X-Scroll' 'gap' }),
    (New-Def 'scroll drops (sum)' 'count' $true 'log' { param($c) X-SeedGated $c 'X-Scroll' 'drops' }),
    (New-Def 'scroll frames n (sum)' 'count' $true 'log' { param($c) X-SeedGated $c 'X-Scroll' 'frames' }),
    (New-Def 'long tasks' 'count' $false 'log' { param($c) X-SeedGated $c 'X-Long' 'count' }),
    (New-Def 'longest long task' 'ms' $false 'log' { param($c) X-SeedGated $c 'X-Long' 'longest' }),
    (New-Def 'swipes' 'count' $true 'run' { param($c) X-SeedGated $c 'X-Field' 'swipes' })
) + $script:HistorySeedPageDefs

$script:MemDefs = @(
    (New-Def 'app PSS' 'kB' $true 'memapp' { param($c) X-Mem $c 'app' }),
    (New-Def 'renderer PSS' 'kB' $true 'memrend' { param($c) X-Mem $c 'rend' }),
    (New-Def 'app + renderer PSS' 'kB' $true 'membot' { param($c) X-Mem $c 'sum' })
)

# ---------------------------------------------------------------------------------------------------------------
# Statistics and rows
# ---------------------------------------------------------------------------------------------------------------
function Get-HistorySeedIndex {
    # Batch fixb3 (item 4): run.json historySeed = ONE whole number 0..55 (the dev-seed index of -HistorySeed); anything else = -1 (none).
    param($M)
    $n = Get-Num (Get-Prop $M 'historySeed')
    if (($null -eq $n) -or ($n -ne [Math]::Floor($n)) -or ($n -lt 0) -or ($n -gt 55)) { return -1 }
    return [int]$n
}

function Get-SeedIndexes {
    # Batch photo1a: run.json seedIndex = 1 to 8 distinct whole numbers 0..55 (round 1 F4: a negative number is none too); anything else = none (the step shows "no data").
    param($M)
    $raw = Get-Prop $M 'seedIndex'
    if ($null -eq $raw) { return @() }
    $out = New-Object System.Collections.Generic.List[int]
    foreach ($v in @($raw)) {
        $n = Get-Num $v
        if (($null -eq $n) -or ($n -ne [Math]::Floor($n)) -or ($n -lt 0) -or ($n -gt 55)) { return @() }
        if ($out.Contains([int]$n)) { return @() }
        $out.Add([int]$n)
    }
    if (($out.Count -lt 1) -or ($out.Count -gt 8)) { return @() }
    return $out.ToArray()
}

function Get-Median {
    param([double[]]$Values)
    $s = [double[]]$Values.Clone()
    [Array]::Sort($s)
    $n = $s.Length
    if (($n % 2) -eq 1) { return $s[[int](($n - 1) / 2)] }
    return (($s[[int]($n / 2) - 1] + $s[[int]($n / 2)]) / 2.0)
}

function Get-StepDef {
    # Step names are case-sensitive and compared ordinally: COLDSTART is an unknown step.
    param([string]$Name)
    $k = Get-StepKey $Name
    if ($null -eq $k) { return $null }
    # Batch photo1a: a per-index open-seed name is a rep step with the rows of one index (cold = one rep, warm = repeats).
    if (Test-OpenSeedName $k) {
        if ($k.EndsWith('-cold', [StringComparison]::Ordinal)) { return @{ Kind = 'reps'; Reps = 'one'; Defs = $script:OpenSeedColdDefs } }
        return @{ Kind = 'reps'; Reps = 'repeats'; Defs = $script:OpenSeedWarmDefs }
    }
    # Batch fixb3 (item 4): history-seed-kNN has the metric rows of history, its own step name (page threshold 1, see HistorySeedDefs).
    if (Test-HistorySeedName $k) { return @{ Kind = 'reps'; Reps = 'repeats'; Defs = $script:HistorySeedDefs } }
    return $script:StepTable[$k]
}

function New-Row {
    param([string]$Step, [string]$Metric, [string]$N, [string]$Median, [string]$Min, [string]$Max, [string]$Unit, [string]$Note, [string]$Files, [string]$Kind)
    return [pscustomobject]@{ Step = $Step; Metric = $Metric; N = $N; Median = $Median; Min = $Min; Max = $Max; Unit = $Unit; Note = $Note; Files = $Files; Kind = $Kind }
}

function Get-RowFiles {
    # The files a row was computed from (names only, accepted names only), joined by a space.
    param($Def, $Ctxs)
    $names = New-Object System.Collections.Generic.List[string]
    if ($Def.Src -eq 'run') { $names.Add('run.json') }
    else {
        foreach ($c in $Ctxs) {
            $cand = @()
            if ($Def.Src -eq 'log') { $cand = @($c.LogName) }
            elseif ($Def.Src -eq 'memapp') { $cand = @($c.AppName) }
            elseif ($Def.Src -eq 'memrend') { $cand = @($c.RendName) }
            else { $cand = @($c.AppName, $c.RendName) }
            foreach ($n in $cand) {
                if ((Test-SafeName $n) -and (-not $names.Contains($n))) { $names.Add($n) }
            }
        }
    }
    return ($names.ToArray() -join ' ')
}

function Get-DataRow {
    param([string]$Step, $Def, $Ctxs)
    $vals = New-Object System.Collections.Generic.List[double]
    $why = New-Object System.Collections.Generic.List[string]
    $total = @($Ctxs).Count
    foreach ($c in $Ctxs) {
        $r = & $Def.Extract $c $Def.Arg
        if ($r.State -eq 'value') { $vals.Add([double]$r.Value) }
        elseif ($r.State -eq 'missing') { $why.Add([string]$r.Why) }
        elseif ($Def.Required) { $why.Add($c.Label + ': no value') }
    }
    $files = Get-RowFiles $Def $Ctxs
    $noData = $false
    $note = ''
    if ($Def.Required) {
        if ($why.Count -gt 0) {
            $noData = $true
            $note = $why[0]
            if ($why.Count -gt 1) { $note = $note + '; ' + ($why.Count - 1).ToString($script:Inv) + ' more rep(s) lack it' }
        }
    }
    elseif ($vals.Count -eq 0) {
        # Optional metric with nothing to report: not counted, not a zero.
        $noteNa = 'no value in any rep'
        if ($why.Count -gt 0) { $noteNa = $why[0] }
        return (New-Row $Step $Def.Name '' $script:NotAvail $script:NotAvail $script:NotAvail $Def.Unit $noteNa $files 'optional')
    }
    if ($noData) {
        return (New-Row $Step $Def.Name '' $script:NoData $script:NoData $script:NoData $Def.Unit $note $files 'nodata')
    }
    $arr = $vals.ToArray()
    $med = Get-Median $arr
    $mn = ($arr | Measure-Object -Minimum).Minimum
    $mx = ($arr | Measure-Object -Maximum).Maximum
    $notes = New-Object System.Collections.Generic.List[string]
    if ($Def.Agg -eq 'spare') {
        $k = 0
        foreach ($v in $arr) { if ($v -eq 1) { $k++ } }
        $notes.Add('spare=1 in ' + $k.ToString($script:Inv) + ' of ' + $arr.Length.ToString($script:Inv))
    }
    if ($Def.Agg -eq 'insertmode') {
        # Batch walktools (item 3): the 0/1 rows of mode=insert: how many reps wrote the word `insert` (the other word is `full`).
        $k = 0
        foreach ($v in $arr) { if ($v -eq 1) { $k++ } }
        $notes.Add('insert in ' + $k.ToString($script:Inv) + ' of ' + $arr.Length.ToString($script:Inv))
    }
    if ((-not $Def.Required) -and ($arr.Length -lt $total)) {
        $notes.Add('value in ' + $arr.Length.ToString($script:Inv) + ' of ' + $total.ToString($script:Inv) + ' reps')
        if ($why.Count -gt 0) { $notes.Add($why[0]) }
    }
    if ($arr.Length -eq 1) { $notes.Add('single sample') }
    return (New-Row $Step $Def.Name $arr.Length.ToString($script:Inv) (Format-Num $med) (Format-Num $mn) (Format-Num $mx) $Def.Unit ($notes.ToArray() -join '; ') $files 'data')
}

# ---------------------------------------------------------------------------------------------------------------
# Contexts: one per rep (and one per memory phase). All properties always exist.
# ---------------------------------------------------------------------------------------------------------------
function New-Ctx {
    param([string]$Label, [bool]$Present, [bool]$Usable, [string]$Why)
    return [pscustomobject]@{
        Label = $Label; Present = $Present; Usable = $Usable; Why = $Why
        Am = $null
        Swipes = $null
        Pages = $null
        T0 = $null; T0Why = ''
        T2 = $null; T2Why = ''
        LogName = ''; LogWhy = $null; Window = @()
        AppName = ''; RendName = ''
        MemApp = $null; MemRend = $null
        Status = ''; Note = ''
    }
}

function Get-StatusWhy {
    param([string]$Label, [string]$Status, [string]$Note)
    $s = $Label + ': status ' + (Format-Safe $Status 20)
    $n = Format-Safe $Note 80
    if ($n.Length -gt 0) { $s = $s + ' (' + $n + ')' }
    return $s
}

function Get-LogWhy {
    param([string]$Label, [string]$State, [string]$Name)
    if ($State -eq 'ok') { return $null }
    if ($State -eq 'noname') { return ($Label + ': no log file named in run.json') }
    if ($State -eq 'badname') { return ($Label + ': log file name not accepted') }
    if ($State -eq 'toolarge') { return ($Label + ': log file too large') }
    if ($State -eq 'missing') { return ($Label + ': log file ' + $Name + ' missing') }
    return ($Label + ': log file ' + $Name + ' unreadable')
}

function New-RepCtx {
    # $Entry = the manifest rep; $T0 / $Upper = DateTime or $null; the window is built here.
    param($Entry, [string]$Step, [string]$RepText, $T0, $T0Why, $Upper, [string]$RunPath)
    $label = 'rep ' + $RepText
    $status = [string](Get-Prop $Entry 'status')
    $note = [string](Get-Prop $Entry 'note')
    $usable = (Test-Same $status 'ok')
    $why = ''
    if (-not $usable) { $why = Get-StatusWhy $label $status $note }
    $c = New-Ctx $label $true $usable $why
    $c.Status = $status
    $c.Note = $note
    $am = Get-Prop $Entry 'am'
    $c.Am = Get-Num (Get-Prop $am 'totalTime')
    # swipes (history step): a whole number 0..1000, else $null.
    $sw = Get-Num (Get-Prop $Entry 'swipes')
    if (($null -ne $sw) -and (($sw -gt 1000) -or ($sw -ne [Math]::Floor($sw)))) { $sw = $null }
    $c.Swipes = $sw
    # Batch fixb3 (item 4): pages = the page requests the driver counted in a history-seed rep (a whole number 0..1000, else $null).
    $pg = Get-Num (Get-Prop $Entry 'pages')
    if (($null -ne $pg) -and (($pg -gt 1000) -or ($pg -ne [Math]::Floor($pg)))) { $pg = $null }
    $c.Pages = $pg
    $c.T0 = $T0
    $c.T0Why = $T0Why
    # stamp2 (filewalk steps): the device time of the second stamp, same format as t0; only read when a row asks for it.
    $s2 = Get-Prop $Entry 'stamp2'
    if (($null -eq $s2) -or ([string]$s2 -eq '')) { $c.T2Why = $label + ': no stamp2 in run.json' }
    elseif ($null -eq $T0) { $c.T2Why = $label + ': stamp2 needs a readable t0' }
    else {
        $t2 = Convert-T0 ([string]$s2) $T0 $T0
        if (($null -eq $t2) -or ($t2 -le $T0)) { $c.T2Why = $label + ': stamp2 not readable' }
        else { $c.T2 = $t2 }
    }
    $logName = Get-Prop $Entry 'log'
    $expLog = Get-RepFileName $Step ([double]$RepText) 'log'
    $raw = $null
    if (($null -eq $logName) -or ([string]$logName).Length -eq 0) { $c.LogWhy = Get-LogWhy $label 'noname' '' }
    elseif (-not (Test-Same ([string]$logName) $expLog)) { $c.LogWhy = Get-LogWhy $label 'badname' '' }
    else {
        $c.LogName = $expLog
        $raw = Get-LogRaw $expLog $RunPath
        $c.LogWhy = Get-LogWhy $label $raw.State $expLog
    }
    if ($usable -and ($null -eq $c.LogWhy) -and ($null -ne $T0)) {
        $win = New-Object System.Collections.Generic.List[object]
        foreach ($ev in $raw.Events) {
            $dt = Convert-LineStamp $ev $T0
            if ($null -eq $dt) { continue }
            if ($dt -lt $T0) { continue }
            if (($null -ne $Upper) -and ($dt -ge $Upper)) { continue }
            $win.Add([pscustomobject]@{ Stamp = $dt; Msg = $ev.Msg })
        }
        $c.Window = $win.ToArray()
    }
    return $c
}

function Read-TotalPss {
    # App Summary "TOTAL PSS:" first; fallback = first number of the "TOTAL" table row. kB, as a result object.
    param([string]$Label, [string]$Name, [string]$Kind, [string]$RunPath, [string]$Expected)
    if ([string]::IsNullOrEmpty($Name)) { return (New-Res 'missing' $null ($Label + ': no ' + $Kind + ' meminfo file named in run.json')) }
    if (-not (Test-Same $Name $Expected)) { return (New-Res 'missing' $null ($Label + ': ' + $Kind + ' meminfo file name not accepted')) }
    $path = Join-Path $RunPath $Name
    if (-not (Test-Path -LiteralPath $path -PathType Leaf)) { return (New-Res 'missing' $null ($Label + ': file ' + $Name + ' missing')) }
    try { $text = Read-TextFile $path }
    catch { return (New-Res 'missing' $null ($Label + ': file ' + $Name + ' unreadable')) }
    $m = $script:RxTotalPss.Match($text)
    if (-not $m.Success) { $m = $script:RxTotalRow.Match($text) }
    if (-not $m.Success) { return (New-Res 'missing' $null ($Label + ': no TOTAL PSS in ' + $Name)) }
    $kb = [long]::Parse($m.Groups[1].Value, $script:Inv)
    if ($kb -gt 1000000000) { return (New-Res 'missing' $null ($Label + ': TOTAL PSS in ' + $Name + ' is not a readable number')) }
    return (New-Res 'value' ([double]$kb) '')
}

function New-MemCtx {
    param($Entry, [string]$Phase, [string]$RunPath)
    $label = 'mem ' + $Phase
    if ($null -eq $Entry) {
        $c = New-Ctx $label $false $false 'no memory entry in run.json'
        return $c
    }
    $status = [string](Get-Prop $Entry 'status')
    $note = [string](Get-Prop $Entry 'note')
    $usable = (Test-Same $status 'ok')
    $why = ''
    if (-not $usable) { $why = Get-StatusWhy $label $status $note }
    $c = New-Ctx $label $true $usable $why
    $c.Status = $status
    $expApp = 'meminfo-' + $Phase + '-app.txt'
    $expRend = 'meminfo-' + $Phase + '-renderer.txt'
    $appFile = Get-Prop $Entry 'appFile'
    $rendFile = Get-Prop $Entry 'rendererFile'
    if ($null -ne $appFile) { $c.AppName = [string]$appFile }
    if ($null -ne $rendFile) { $c.RendName = [string]$rendFile }
    $c.MemApp = Read-TotalPss $label $c.AppName 'app' $RunPath $expApp
    # No renderer pid / file = no renderer value (and so no sum); the app value stays.
    $rendPid = Get-Prop $Entry 'rendererPid'
    if (($null -eq $rendPid) -or ($null -eq (Get-Prop $Entry 'rendererFile'))) {
        $why2 = $label + ': no renderer process in run.json'
        $n2 = Format-Safe $note 60
        if ($n2.Length -gt 0) { $why2 = $why2 + ' (' + $n2 + ')' }
        $c.MemRend = New-Res 'missing' $null $why2
    }
    else {
        $c.MemRend = Read-TotalPss $label $c.RendName 'renderer' $RunPath $expRend
    }
    if (-not (Test-Same $c.AppName $expApp)) { $c.AppName = '' }
    if (-not (Test-Same $c.RendName $expRend)) { $c.RendName = '' }
    return $c
}

# ---------------------------------------------------------------------------------------------------------------
# The switch state (batch perfb1toggle): the app's own start-up line "[FLAGS] warmidle=N sparerearm=N sparekeep=N
# noemptydetail=N" after the Core log stamp. Anchored, case-sensitive; only the four digits are kept.
# ---------------------------------------------------------------------------------------------------------------
$script:FlagsPullName = 'android-walk-flags-00.txt'
$script:RxFlagState = New-Rx '^[0-9]{2}-[0-9]{2} [0-9:.]{12} +[0-9]+ +[0-9]+ [A-Z] DOTNET *: [0-9]{2}-[0-9]{2} [0-9:.]{8,16}\|[A-Za-z]{1,10}\|[0-9]{1,6}: \[FLAGS\] warmidle=([01]) sparerearm=([01]) sparekeep=([01]) noemptydetail=([01])\z'
$script:RxFlagAsked = New-Rx '^warmidle=([01]),sparerearm=([01]),sparekeep=([01]),noemptydetail=([01])\z'
$script:FlagsStopWords = [ordered]@{
    'start-failed' = 'the start with the perfb1flags extra failed'
    'not-stored' = 'the app did not store the switch state (Developer mode off, or the build on the phone does not have this batch)'
    'no-state-line' = 'the app logged no switch state line after the cold start'
    'pull-failed' = 'the log pull of the switch state failed'
    'state-differs' = 'the app logged a switch state that differs from the asked state'
    'unproven-process' = 'the app process changed after the switch state was proven (a restart inside the run): the state of the new process is not proven'
}

function Read-FlagStates {
    # State lines of one log file, each RE-BUILT from the four captured digits. State: ok | missing | unreadable.
    param([string]$Name, [string]$RunPath)
    $lines = New-Object System.Collections.Generic.List[string]
    $state = 'ok'
    $path = Join-Path $RunPath $Name
    if (-not (Test-Path -LiteralPath $path -PathType Leaf)) { $state = 'missing' }
    else {
        try {
            if ((New-Object System.IO.FileInfo -ArgumentList $path).Length -gt 4194304) { throw 'toolarge' }
            foreach ($line in [regex]::Split((Read-TextFile $path), '\r\n|\n|\r')) {
                if ($line.Length -gt 1000) { continue }
                $mm = $script:RxFlagState.Match($line)
                if ($mm.Success) {
                    $lines.Add('warmidle=' + $mm.Groups[1].Value + ' sparerearm=' + $mm.Groups[2].Value + ' sparekeep=' + $mm.Groups[3].Value + ' noemptydetail=' + $mm.Groups[4].Value)
                }
            }
        }
        catch { $state = 'unreadable'; $lines.Clear() }
    }
    return [pscustomobject]@{ State = $state; Lines = $lines.ToArray() }
}

function Get-FlagsStatus {
    # Mode: asked (run.json flags.asked is a string) | free. Problem: '' | nodata | differs | badasked.
    param($Manifest, $Reps, [string]$RunPath)
    $fm = Get-Prop $Manifest 'flags'
    $askedRaw = Get-Prop $fm 'asked'
    $stopRaw = Get-Prop $fm 'stop'
    $st = [pscustomobject]@{ Mode = 'free'; Asked = ''; Logged = ''; Problem = ''; Why = ''; Stop = ''; Mixed = @() }
    if ($null -ne $stopRaw) {
        # Any stop value counts as a stop; a code that is not known prints fixed words, never the raw value.
        $st.Stop = 'the driver stopped the run (an unknown stop code)'
        if ($stopRaw -is [string]) {
            foreach ($k in $script:FlagsStopWords.Keys) { if (Test-Same $k $stopRaw) { $st.Stop = [string]$script:FlagsStopWords[$k] } }
        }
    }
    if ($null -ne $askedRaw) {
        $st.Mode = 'asked'
        $am = $null
        if ($askedRaw -is [string]) { $am = $script:RxFlagAsked.Match($askedRaw) }
        if (($null -eq $am) -or (-not $am.Success)) {
            $st.Problem = 'badasked'
            $st.Why = 'run.json flags.asked is not a valid state'
            return $st
        }
        $st.Asked = 'warmidle=' + $am.Groups[1].Value + ' sparerearm=' + $am.Groups[2].Value + ' sparekeep=' + $am.Groups[3].Value + ' noemptydetail=' + $am.Groups[4].Value
    }
    # The files to read: the flags pull (asked runs), then every rep log named by its own derived name.
    $files = New-Object System.Collections.Generic.List[object]
    $coldNone = $false
    if ($st.Mode -eq 'asked') { $files.Add(@{ Name = $script:FlagsPullName; Pull = $true; Cold = $false }) }
    foreach ($r in $Reps) {
        $key = Get-StepKey ([string](Get-Prop $r 'step'))
        $rn = Get-Num (Get-Prop $r 'rep')
        if (($null -eq $key) -or ($null -eq $rn)) { continue }
        $exp = Get-RepFileName $key $rn 'log'
        if (($null -eq $exp) -or (-not (Test-Same ([string](Get-Prop $r 'log')) $exp))) {
            # An ok coldstart rep without its own log name has no state line to read: not proven (asked runs).
            if (($st.Mode -eq 'asked') -and (Test-Same $key 'coldstart') -and (Test-Same ([string](Get-Prop $r 'status')) 'ok')) { $coldNone = $true }
            continue
        }
        $dup = $false
        foreach ($f in $files) { if (Test-Same $f.Name $exp) { $dup = $true } }
        if (-not $dup) { $files.Add(@{ Name = $exp; Pull = $false; Cold = (Test-Same $key 'coldstart') }) }
    }
    $lastLogged = ''
    $firstBad = ''
    $pullRes = $null
    $unread = $false
    $distinct = New-Object System.Collections.Generic.List[string]
    foreach ($f in $files) {
        $res = Read-FlagStates $f.Name $RunPath
        if ($f.Pull) { $pullRes = $res }
        else {
            # A rep log that cannot be read, or a coldstart log (a new process) without its own state line, proves nothing.
            if (($res.State -ne 'ok') -and ($res.State -ne 'missing')) { $unread = $true }
            if ($f.Cold -and ($res.Lines.Count -eq 0)) { $coldNone = $true }
        }
        foreach ($ln in $res.Lines) {
            if (-not $distinct.Contains($ln)) { $distinct.Add($ln) }
            if (($st.Mode -eq 'asked') -and ($firstBad -eq '') -and (-not (Test-Same $ln $st.Asked))) { $firstBad = $ln }
            if ($f.Pull -or $f.Cold) { $lastLogged = $ln }
        }
    }
    if ($st.Mode -eq 'free') {
        # Free mode: the state lines of ALL rep logs. One distinct state = read; more than one = a warning (mixed).
        if ($distinct.Count -eq 1) { $st.Logged = $distinct[0] }
        elseif ($distinct.Count -gt 1) { $st.Mixed = @($distinct.ToArray() | Select-Object -First 4) }
        return $st
    }
    if ($firstBad -ne '') { $st.Problem = 'differs'; $st.Logged = $firstBad; return $st }
    if (($null -eq $pullRes) -or ($pullRes.Lines.Count -eq 0)) {
        $st.Problem = 'nodata'
        if ($pullRes.State -eq 'ok') { $st.Why = 'the flags log pull has no [FLAGS] state line' }
        else { $st.Why = 'the flags log pull is ' + $pullRes.State }
        return $st
    }
    if ($unread -or $coldNone) {
        $st.Problem = 'nodata'
        if ($unread) { $st.Why = 'a rep log is unreadable or too large' } else { $st.Why = 'a coldstart log has no [FLAGS] state line' }
        return $st
    }
    if ($st.Stop -ne '') {
        # The driver stopped this run (flags.stop): the state is not proven, whatever the files hold.
        $st.Problem = 'nodata'
        $st.Why = 'the driver stopped the run (see the stop reason)'
        return $st
    }
    $st.Logged = $lastLogged
    return $st
}

# ---------------------------------------------------------------------------------------------------------------
# Batch walktools2 (item 2): the cold start watch. Per rep run.json holds the proof facts (watch: pid, pidsAfter, samePid, front,
# proven, eventsPull, events, logPull); a start that was not proven has its events pull (android-walk-coldstart-watch-NN-events.txt,
# the phone kept only times, pids, the tags and the numeric fields) and the app log of its pid (android-walk-coldstart-watch-NN.txt).
# An event counts only when its OWN time is >= the rep's t0 and <= stamp2 + 60 s (logcat -c does not clear the events buffer: an older
# record of an earlier start must not count) and its pid is the pid of the start (no pid read: a pid that an am_proc_start of the
# package in the window names; killinfo names no package, so it counts by that pid). No raw line is copied: the facts line is built
# from numbers and fixed words.
# ---------------------------------------------------------------------------------------------------------------
$script:WatchStep = 'coldstart-watch'
$script:WatchAfterSec = 60
$script:RxWatchAm = New-Rx '^([0-9]{2})-([0-9]{2}) ([0-9]{2}):([0-9]{2}):([0-9]{2})\.([0-9]{3}) +[0-9]{1,9} +[0-9]{1,9} [A-Z] (am_proc_start|am_proc_died|am_kill|am_crash|am_anr|am_wtf) *: \[([0-9]{1,10}(?:,[0-9]{1,10})*),com\.ixilabs\.spixi\.dev((?:,-?[0-9]{1,10})*)[\],]\z'
$script:RxWatchKill = New-Rx '^([0-9]{2})-([0-9]{2}) ([0-9]{2}):([0-9]{2}):([0-9]{2})\.([0-9]{3}) +[0-9]{1,9} +[0-9]{1,9} [A-Z] killinfo *: \[(-?[0-9]{1,10}(?:,-?[0-9]{1,10})*)\z'

function Get-WatchFileName {
    # The ONLY names of the evidence of rep NN: the events pull and the app log.
    param($Rep, [string]$Kind)
    if ($null -eq $Rep) { return $null }
    $n = [long][Math]::Floor([double]$Rep)
    if (($n -lt 1) -or ($n -gt 99)) { return $null }
    $nn = $n.ToString('00', $script:Inv)
    if ($Kind -eq 'events') { return ('android-walk-coldstart-watch-' + $nn + '-events.txt') }
    return ('android-walk-coldstart-watch-' + $nn + '.txt')
}

function Get-WatchNumList {
    # "0,12216,-3" -> long[]; $null when a field is not a number of at most 10 digits.
    param([string]$Text)
    $out = New-Object System.Collections.Generic.List[long]
    if ([string]::IsNullOrEmpty($Text)) { return ,$out.ToArray() }
    foreach ($f in $Text.Split(',')) {
        if ($f -eq '') { continue }
        $v = 0L
        if (-not [long]::TryParse($f, [System.Globalization.NumberStyles]::AllowLeadingSign, $script:Inv, [ref]$v)) { return $null }
        $out.Add($v)
    }
    return ,$out.ToArray()
}

function Read-WatchEvents {
    # The events pull of one rep. State: ok | missing | toolarge | unreadable. A line that is not exactly one of the two shapes is skipped.
    param([string]$Name, [string]$RunPath)
    $events = New-Object System.Collections.Generic.List[object]
    $state = 'ok'
    $path = Join-Path $RunPath $Name
    if (-not (Test-Path -LiteralPath $path -PathType Leaf)) { $state = 'missing' }
    else {
        try {
            if ((New-Object System.IO.FileInfo -ArgumentList $path).Length -gt 4194304) { throw 'toolarge' }
            foreach ($line in [regex]::Split((Read-TextFile $path), '\r\n|\n|\r')) {
                if (($line.Length -eq 0) -or ($line.Length -gt 1000)) { continue }
                $tag = ''
                $pidV = $null
                $oom = $null
                $proc = $null
                $g = $null
                $m = $script:RxWatchAm.Match($line)
                if ($m.Success) {
                    $g = $m.Groups
                    $lead = Get-WatchNumList $g[8].Value
                    $tail = Get-WatchNumList $g[9].Value
                    if (($null -eq $lead) -or ($null -eq $tail) -or (@($lead).Count -lt 2)) { continue }
                    $tag = $g[7].Value
                    $pidV = $lead[1]
                    if ((Test-Same $tag 'am_proc_died') -and (@($tail).Count -ge 2)) { $oom = $tail[0]; $proc = $tail[1] }
                }
                else {
                    $m = $script:RxWatchKill.Match($line)
                    if (-not $m.Success) { continue }
                    $g = $m.Groups
                    $nums = Get-WatchNumList $g[7].Value
                    if (($null -eq $nums) -or (@($nums).Count -lt 1)) { continue }
                    $tag = 'killinfo'
                    $pidV = $nums[0]
                }
                $events.Add([pscustomobject]@{
                    Mo = [int]$g[1].Value; Dy = [int]$g[2].Value; H = [int]$g[3].Value; Mi = [int]$g[4].Value; S = [int]$g[5].Value
                    Ticks = (Get-FracTicks $g[6].Value); Tag = $tag; Pid = $pidV; Pkg = (-not (Test-Same $tag 'killinfo')); Oom = $oom; Proc = $proc
                })
            }
        }
        catch {
            if ($_.Exception.Message -eq 'toolarge') { $state = 'toolarge' } else { $state = 'unreadable' }
            $events.Clear()
        }
    }
    return [pscustomobject]@{ State = $state; Events = $events.ToArray() }
}

function Get-WatchShape {
    # The emitter shape WORD of one app-log message (after the Core stamp): fixed words only, never text of the line.
    param([string]$Msg)
    if ($Msg -cmatch ($script:Cm + '\[P1\] ')) {
        if ($Msg -cmatch '^[A-Za-z]{1,10}\|[0-9]{1,6}: \[WEBVIEW\] ') { return 'WEBVIEW P1' }
        return 'P1'
    }
    if ($Msg -cmatch ($script:Cm + '\[CDPERF\] ')) {
        if ($Msg -cmatch '^[A-Za-z]{1,10}\|[0-9]{1,6}: \[WEBVIEW\] ') { return 'WEBVIEW CDPERF' }
        return 'CDPERF'
    }
    if ($Msg -cmatch '^[A-Za-z]{1,10}\|[0-9]{1,6}: Starting Spixi ') { return 'Starting Spixi' }
    if ($Msg -cmatch '^[A-Za-z]{1,10}\|[0-9]{1,6}: Network client connected to ') { return 'connect' }
    if ($Msg -cmatch '^[A-Za-z]{1,10}\|[0-9]{1,6}: Received Hello: ') { return 'Hello' }
    if ($Msg -cmatch '^[A-Za-z]{1,10}\|[0-9]{1,6}: \[FLAGS\] ') { return 'FLAGS' }
    return 'other'
}

function Read-WatchAppLog {
    # The app log of the pid of the start: the number of lines with the Core stamp, and the LAST one's shape word and stamp.
    param([string]$Name, [string]$RunPath)
    $state = 'ok'
    $count = 0
    $last = $null
    $shape = ''
    $path = Join-Path $RunPath $Name
    if (-not (Test-Path -LiteralPath $path -PathType Leaf)) { $state = 'missing' }
    else {
        try {
            if ((New-Object System.IO.FileInfo -ArgumentList $path).Length -gt 4194304) { throw 'toolarge' }
            foreach ($line in [regex]::Split((Read-TextFile $path), '\r\n|\n|\r')) {
                if (($line.Length -eq 0) -or ($line.Length -gt 1000)) { continue }
                $m = $script:RxStamp.Match($line)
                if (-not $m.Success) { continue }
                $g = $m.Groups
                $count++
                $last = [pscustomobject]@{ Mo = [int]$g[1].Value; Dy = [int]$g[2].Value; H = [int]$g[3].Value; Mi = [int]$g[4].Value; S = [int]$g[5].Value; Ticks = (Get-FracTicks $g[6].Value) }
                $shape = Get-WatchShape ($line.Substring($m.Index + $m.Length))
            }
        }
        catch {
            if ($_.Exception.Message -eq 'toolarge') { $state = 'toolarge' } else { $state = 'unreadable' }
            $count = 0; $last = $null; $shape = ''
        }
    }
    return [pscustomobject]@{ State = $state; Count = $count; Last = $last; Shape = $shape }
}

function Format-WatchSec {
    # An offset in seconds from the rep's t0, as "+1.25 s" (invariant culture).
    param([double]$Sec)
    $sign = '+'
    if ($Sec -lt 0) { $sign = '-'; $Sec = -$Sec }
    return ($sign + (Format-Num $Sec) + ' s')
}

function Get-WatchRep {
    # One rep of coldstart-watch -> Class (front | nokill | kill | alive) or Class '' with Why (the row note) and Word (a FIXED reason
    # word for the facts line); Line = the rep gets a facts line (every start that run.json does not mark proven, #46 r1 F-6); Facts =
    # the facts line text of a start that was not proven (numbers and fixed words only); Files = the evidence files it read.
    param($Entry, $T0, [string]$T0Why, [string]$RunPath)
    $repN = Get-Num (Get-Prop $Entry 'rep')
    $repText = '?'
    if ($null -ne $repN) { $repText = ([long][Math]::Floor($repN)).ToString($script:Inv) }
    $label = 'rep ' + $repText
    $w = Get-Prop $Entry 'watch'
    $wp = Get-Prop $w 'proven'
    $o = [pscustomobject]@{ Rep = $repText; Class = ''; Why = ''; Word = ''; Line = (-not (($wp -is [bool]) -and ($wp -eq $true))); Facts = ''; Files = @() }
    $status = [string](Get-Prop $Entry 'status')
    if (-not (Test-Same $status 'ok')) {
        $o.Why = Get-StatusWhy $label $status ([string](Get-Prop $Entry 'note'))
        $o.Word = 'status not ok'
        foreach ($st in @('error', 'skipped', 'no-screen')) { if (Test-Same $status $st) { $o.Word = 'status ' + $st } }
        return $o
    }
    if (($null -eq $w) -or ($w -isnot [System.Management.Automation.PSCustomObject])) { $o.Why = $label + ': no watch facts in run.json'; $o.Word = 'no watch facts'; return $o }
    if ($null -eq $T0) { $o.Why = $T0Why; if ($o.Why -eq '') { $o.Why = $label + ': no t0 in run.json' }; $o.Word = 'no t0'; return $o }
    $pidRaw = Get-Prop $w 'pid'
    $pidV = $null
    if ($null -ne $pidRaw) {
        $pn = Get-Num $pidRaw
        if (($null -eq $pn) -or ($pn -ne [Math]::Floor($pn)) -or ($pn -lt 1) -or ($pn -gt 999999999)) { $o.Why = $label + ': watch.pid is not a pid'; $o.Word = 'watch facts not readable'; return $o }
        $pidV = [long]$pn
    }
    $same = ((Get-Prop $w 'samePid') -is [bool]) -and ((Get-Prop $w 'samePid') -eq $true)
    $front = ((Get-Prop $w 'front') -is [bool]) -and ((Get-Prop $w 'front') -eq $true)
    $inAfter = ((Get-Prop $w 'pidInAfter') -is [bool]) -and ((Get-Prop $w 'pidInAfter') -eq $true)
    $nAfter = Get-Num (Get-Prop $w 'pidsAfter')
    $stated = Get-Prop $w 'proven'
    if (($stated -isnot [bool]) -or ((Get-Prop $w 'front') -isnot [bool]) -or ((Get-Prop $w 'samePid') -isnot [bool]) -or ((Get-Prop $w 'pidInAfter') -isnot [bool]) -or ($null -eq $nAfter) -or ($nAfter -ne [Math]::Floor($nAfter)) -or ($nAfter -lt 0) -or ($nAfter -gt 99)) { $o.Why = $label + ': watch facts are not readable'; $o.Word = 'watch facts not readable'; return $o }
    # #46 r1 F-2: the facts must agree: one pid = P means P is among the pids after the wait; P among them needs a pid and at least one.
    if (($same -and (($null -eq $pidV) -or (-not $inAfter) -or ($nAfter -ne 1))) -or ($inAfter -and (($null -eq $pidV) -or ($nAfter -lt 1)))) { $o.Why = $label + ': watch facts do not agree (samePid / pidInAfter / pidsAfter)'; $o.Word = 'watch facts do not agree'; return $o }
    $proven = ($null -ne $pidV) -and $same -and $front
    if ($proven -ne $stated) { $o.Why = $label + ': watch facts do not agree (proven)'; $o.Word = 'watch facts do not agree'; return $o }
    if ($proven) { $o.Class = 'front'; return $o }

    # Not proven: the evidence must be complete.
    $s2 = Get-Prop $Entry 'stamp2'
    $t2 = $null
    if (($null -ne $s2) -and ([string]$s2 -ne '')) { $t2 = Convert-T0 ([string]$s2) $T0 $T0 }
    if (($null -eq $t2) -or ($t2 -lt $T0)) { $o.Why = $label + ': no readable stamp2 in run.json'; $o.Word = 'no stamp2'; return $o }
    $expEv = Get-WatchFileName $repN 'events'
    if (-not (Test-Same ([string](Get-Prop $w 'eventsPull')) 'ok')) { $o.Why = $label + ': the events pull failed'; $o.Word = 'events pull failed'; return $o }
    if (-not (Test-Same ([string](Get-Prop $w 'events')) $expEv)) { $o.Why = $label + ': events file name not accepted'; $o.Word = 'events file name not accepted'; return $o }
    $ev = Read-WatchEvents $expEv $RunPath
    if ($ev.State -ne 'ok') { $o.Why = $label + ': events file ' + $expEv + ' ' + $ev.State; $o.Word = 'events file ' + $ev.State; return $o }
    $files = New-Object System.Collections.Generic.List[string]
    $files.Add($expEv)
    $logPull = [string](Get-Prop $w 'logPull')
    $app = $null
    if (Test-Same $logPull 'ok') {
        $expLog = Get-WatchFileName $repN 'log'
        if (-not (Test-Same ([string](Get-Prop $Entry 'log')) $expLog)) { $o.Why = $label + ': app log file name not accepted'; $o.Word = 'app log file name not accepted'; return $o }
        $app = Read-WatchAppLog $expLog $RunPath
        if ($app.State -ne 'ok') { $o.Why = $label + ': app log file ' + $expLog + ' ' + $app.State; $o.Word = 'app log file ' + $app.State; return $o }
        $files.Add($expLog)
    }
    elseif (Test-Same $logPull 'nopid') {
        if ($null -ne $pidV) { $o.Why = $label + ': watch facts do not agree (no app log with a pid)'; $o.Word = 'watch facts do not agree'; return $o }
    }
    else { $o.Why = $label + ': the app log pull failed'; $o.Word = 'app log pull failed'; return $o }

    # The events of THIS start: own time in [t0, stamp2 + 60 s] and a pid of the start. With a pid read: P. With no pid read (#46 r1
    # F-1, F-3): the pids that an am_proc_start of the package in the window names; their am_* events and their killinfo count.
    $upper = $t2.AddSeconds($script:WatchAfterSec)
    $inWin = New-Object System.Collections.Generic.List[object]
    foreach ($e in $ev.Events) {
        $dt = Convert-LineStamp $e $T0
        if ($null -eq $dt) { continue }
        if (($dt -lt $T0) -or ($dt -gt $upper)) { continue }
        $inWin.Add([pscustomobject]@{ Stamp = $dt; Tag = $e.Tag; Pid = $e.Pid; Pkg = $e.Pkg; Oom = $e.Oom; Proc = $e.Proc })
    }
    $ours = New-Object System.Collections.Generic.List[long]
    if ($null -ne $pidV) { $ours.Add($pidV) }
    else { foreach ($x in $inWin) { if ($x.Pkg -and (Test-Same $x.Tag 'am_proc_start') -and (-not $ours.Contains([long]$x.Pid))) { $ours.Add([long]$x.Pid) } } }
    $mine = New-Object System.Collections.Generic.List[object]
    foreach ($x in $inWin) { if ($ours.Contains([long]$x.Pid)) { $mine.Add($x) } }
    $sorted = @($mine.ToArray() | Sort-Object -Property Stamp)
    $started = $false
    $kill = $false
    $died = $false
    foreach ($x in $sorted) {
        if (Test-Same $x.Tag 'am_proc_start') { $started = $true }
        if (Test-Same $x.Tag 'am_proc_died') { $died = $true }
        if ((Test-Same $x.Tag 'am_kill') -or (Test-Same $x.Tag 'killinfo')) { $kill = $true }
    }
    # The evidence proves that the buffer was read for this start: a cold start writes am_proc_start of the new process.
    if (-not $started) { $o.Why = $label + ': no am_proc_start of this start in ' + $expEv; $o.Word = 'no am_proc_start of the start'; return $o }
    # The class. An end needs proof: with a pid, P is not among the pids after the wait, or an am_proc_died / am_kill / killinfo of P
    # overrides "alive" (F-2: P died between pidof and the focus check); with no pid read, such an event of a started pid (F-1).
    $ended = $died -or $kill
    if ($null -ne $pidV) {
        if ((-not $inAfter) -or $ended) { if ($kill) { $o.Class = 'kill' } else { $o.Class = 'nokill' } }
        elseif (-not $front) { $o.Class = 'alive' }
        else { $o.Why = $label + ': the pid of the start and another pid after the wait, our app in front'; $o.Word = 'more than one pid after the wait, in front'; return $o }
    }
    elseif ($ended) { if ($kill) { $o.Class = 'kill' } else { $o.Class = 'nokill' } }
    elseif (($nAfter -eq 1) -and $front) { $o.Why = $label + ': no pid right after the start, one pid after the wait and our app in front, no end event'; $o.Word = 'no pid at the start, one pid in front after the wait'; return $o }
    else { $o.Why = $label + ': no pid right after the start and no end event of a started pid'; $o.Word = 'no pid at the start, no end event'; return $o }
    $words = ''
    if ($o.Class -eq 'alive') { $words = 'not in front, process alive' }
    elseif ($o.Class -eq 'kill') { $words = 'ends with a kill' }
    else { $words = 'ends with no kill' }
    $parts = New-Object System.Collections.Generic.List[string]
    $k = 0
    foreach ($x in $sorted) {
        $k++
        if ($k -gt 12) { break }
        $t = $x.Tag + ' ' + (Format-WatchSec (($x.Stamp - $T0).TotalSeconds))
        if ((Test-Same $x.Tag 'am_proc_died') -and ($null -ne $x.Oom)) { $t = $t + ' (oom_adj ' + $x.Oom.ToString($script:Inv) + ', procstate ' + $x.Proc.ToString($script:Inv) + ')' }
        $parts.Add($t)
    }
    if ($sorted.Count -gt 12) { $parts.Add('and ' + ($sorted.Count - 12).ToString($script:Inv) + ' more') }
    $f = $label + ': ' + $words
    if ($null -eq $pidV) { $f = $f + ' (no single pid right after the start: the events of the pids of the am_proc_start of the package)' }
    elseif ($inAfter -and ($o.Class -ne 'alive')) { $f = $f + ' (the pid of the start was still listed after the wait)' }
    $f = $f + '; events after the start: ' + ($parts.ToArray() -join ', ')
    if ($null -eq $app) { $f = $f + '; app log: not pulled (no pid)' }
    else {
        $f = $f + '; app log: ' + $app.Count.ToString($script:Inv) + ' lines'
        if ($null -ne $app.Last) {
            $lt = Convert-LineStamp $app.Last $T0
            $f = $f + ', the last a ' + $app.Shape + ' line'
            if ($null -ne $lt) { $f = $f + ' at ' + (Format-WatchSec (($lt - $T0).TotalSeconds)) }
        }
    }
    $o.Facts = $f
    $o.Files = $files.ToArray()
    return $o
}

function Get-WatchRows {
    # The five rows of coldstart-watch (COUNTS over the reps: n = the reps, median = min = max = the count) and the facts lines.
    # Any rep that is not readable (status, facts, evidence) or missing = EVERY row "no data" (the counts would be over fewer starts).
    param($Manifest, $Reps, $T0s, $T0Why, [long]$Repeats, [string]$RunPath)
    $waitRaw = Get-Num (Get-Prop (Get-Prop $Manifest 'coldstartWatch') 'waitSec')
    $waitOk = ($null -ne $waitRaw) -and ($waitRaw -eq [Math]::Floor($waitRaw)) -and ($waitRaw -ge 1) -and ($waitRaw -le 600)
    $frontName = 'in front after ? s'
    if ($waitOk) { $frontName = 'in front after ' + ([long]$waitRaw).ToString($script:Inv) + ' s' }
    $byRep = New-Object System.Collections.Hashtable -ArgumentList ([StringComparer]::Ordinal)
    for ($i = 0; $i -lt $Reps.Count; $i++) {
        if (-not (Test-Same ([string](Get-Prop $Reps[$i] 'step')) $script:WatchStep)) { continue }
        $res = Get-WatchRep $Reps[$i] $T0s[$i] $T0Why[$i] $RunPath
        if (-not $byRep.ContainsKey($res.Rep)) { $byRep[$res.Rep] = $res }
    }
    $why = New-Object System.Collections.Generic.List[string]
    $facts = New-Object System.Collections.Generic.List[string]
    $counts = @{ front = 0; nokill = 0; kill = 0; alive = 0 }
    $repsOf = @{ nokill = (New-Object System.Collections.Generic.List[string]); kill = (New-Object System.Collections.Generic.List[string]); alive = (New-Object System.Collections.Generic.List[string]) }
    $filesOf = @{ nokill = (New-Object System.Collections.Generic.List[string]); kill = (New-Object System.Collections.Generic.List[string]); alive = (New-Object System.Collections.Generic.List[string]) }
    if (-not $waitOk) { $why.Add('run.json has no valid coldstartWatch.waitSec') }
    if ($byRep.Count -eq 0) { $why.Add('no reps in run.json') }
    else {
        for ($k = 1; $k -le $Repeats; $k++) {
            $kt = $k.ToString($script:Inv)
            if (-not $byRep.ContainsKey($kt)) { $why.Add('rep ' + $kt + ': not in run.json'); continue }
            $res = $byRep[$kt]
            # #46 r1 F-6: a facts line only for a start that run.json does not mark proven, with a FIXED reason word (never a note).
            if ($res.Class -eq '') { $why.Add($res.Why); if ($res.Line) { $facts.Add('rep ' + $res.Rep + ': no data (' + $res.Word + ')') }; continue }
            $counts[$res.Class] = $counts[$res.Class] + 1
            if ($res.Class -ne 'front') {
                $repsOf[$res.Class].Add($kt)
                foreach ($fn in $res.Files) { $filesOf[$res.Class].Add($fn) }
                $facts.Add($res.Facts)
            }
        }
    }
    $rows = New-Object System.Collections.Generic.List[object]
    $specs = @(
        @{ N = 'starts'; C = 'all' },
        @{ N = $frontName; C = 'front' },
        @{ N = 'ends with no kill'; C = 'nokill' },
        @{ N = 'ends with a kill'; C = 'kill' },
        @{ N = 'not in front, process alive'; C = 'alive' }
    )
    foreach ($sp in $specs) {
        if ($why.Count -gt 0) {
            $note = $why[0]
            if ($why.Count -gt 1) { $note = $note + '; ' + ($why.Count - 1).ToString($script:Inv) + ' more rep(s) lack it' }
            $rows.Add((New-Row $script:WatchStep $sp.N '' $script:NoData $script:NoData $script:NoData 'count' $note 'run.json' 'nodata'))
            continue
        }
        $v = $Repeats
        $note = 'count over the reps'
        $files = 'run.json'
        if ($sp.C -ne 'all') {
            $v = $counts[$sp.C]
            if (($sp.C -ne 'front') -and ($repsOf[$sp.C].Count -gt 0)) {
                $note = 'reps ' + (@($repsOf[$sp.C].ToArray() | Select-Object -First 20) -join ' ')
                if ($repsOf[$sp.C].Count -gt 20) { $note = $note + ' ...' }
                $files = ($filesOf[$sp.C].ToArray() -join ' ')
            }
        }
        $vt = ([long]$v).ToString($script:Inv)
        $rows.Add((New-Row $script:WatchStep $sp.N $Repeats.ToString($script:Inv) $vt $vt $vt 'count' $note $files 'data'))
    }
    return [pscustomobject]@{ Rows = $rows.ToArray(); Facts = $facts.ToArray() }
}

# ---------------------------------------------------------------------------------------------------------------
# Batch memtour (item C): the step mem-tour (run.json memTour, contract I3) and the hand test (-Hand). Per state the rows of its
# 3 meminfo reads (median / min / max, a value needs all 3), the dev line of the app (I1, optional), the gate rows, the validity of
# the tour and the withholding of a failed state and every later state. The meminfo text is read by FIXED labels of this table
# (a row by its label at the line start, the column by its position among the numbers of that line; a summary value by its key
# with a colon); only the numbers are kept. No raw line of a file reaches an output.
# ---------------------------------------------------------------------------------------------------------------
$script:TourStep = 'mem-tour'
$script:TourPkg = 'com.ixilabs.spixi.dev'
$script:TourStates = @('s0', 's1', 's2', 's3', 's4', 's4t', 's5')
$script:TourOpenLog = 'android-walk-mem-tour-s2-open.txt'
$script:HandReads = @('r0a', 'r0b', 'r0c', 'r1', 'r1b', 'r2', 'r3', 'r4', 'r5')
# One spec per meminfo row: N = the row name, U = unit, F = app | rend (the file), K = tbl (a table row: L = its label, C = the
# column, 0 = Pss Total, 1 = Private Dirty, 2 = Private Clean, 3 = SwapPss Dirty, 4 = Rss Total, 5 = Heap Size, 6 = Heap Alloc,
# 7 = Heap Free) | key (L = the key before the colon, the first number after it).
$script:TourRows = @(
    @{ N = 'Unknown Pss';            U = 'kB';    F = 'app';  K = 'tbl'; L = 'Unknown';        C = 0 },
    @{ N = 'Unknown Private Dirty';  U = 'kB';    F = 'app';  K = 'tbl'; L = 'Unknown';        C = 1 },
    @{ N = 'Unknown SwapPss';        U = 'kB';    F = 'app';  K = 'tbl'; L = 'Unknown';        C = 3 },
    @{ N = 'Native Heap Pss';        U = 'kB';    F = 'app';  K = 'tbl'; L = 'Native Heap';    C = 0 },
    @{ N = 'Native Heap SwapPss';    U = 'kB';    F = 'app';  K = 'tbl'; L = 'Native Heap';    C = 3 },
    @{ N = 'Native Heap Alloc';      U = 'kB';    F = 'app';  K = 'tbl'; L = 'Native Heap';    C = 6 },
    @{ N = 'Dalvik Heap Pss';        U = 'kB';    F = 'app';  K = 'tbl'; L = 'Dalvik Heap';    C = 0 },
    @{ N = 'Stack Pss';              U = 'kB';    F = 'app';  K = 'tbl'; L = 'Stack';          C = 0 },
    @{ N = 'EGL mtrack Pss';         U = 'kB';    F = 'app';  K = 'tbl'; L = 'EGL mtrack';     C = 0 },
    @{ N = 'GL mtrack Pss';          U = 'kB';    F = 'app';  K = 'tbl'; L = 'GL mtrack';      C = 0 },
    @{ N = 'Gfx dev Pss';            U = 'kB';    F = 'app';  K = 'tbl'; L = 'Gfx dev';        C = 0 },
    @{ N = 'Code Pss';               U = 'kB';    F = 'app';  K = 'key'; L = 'Code';           C = 0 },
    @{ N = 'TOTAL PSS';              U = 'kB';    F = 'app';  K = 'key'; L = 'TOTAL PSS';      C = 0 },
    @{ N = 'TOTAL SWAP PSS';         U = 'kB';    F = 'app';  K = 'key'; L = 'TOTAL SWAP PSS'; C = 0 },
    @{ N = 'TOTAL RSS';              U = 'kB';    F = 'app';  K = 'key'; L = 'TOTAL RSS';      C = 0 },
    @{ N = 'WebViews';               U = 'count'; F = 'app';  K = 'key'; L = 'WebViews';       C = 0 },
    @{ N = 'renderer TOTAL PSS';     U = 'kB';    F = 'rend'; K = 'key'; L = 'TOTAL PSS';      C = 0 },
    @{ N = 'renderer Unknown Pss';   U = 'kB';    F = 'rend'; K = 'tbl'; L = 'Unknown';        C = 0 }
)
# Android 14 dumpsys (ActivityThread.dumpMemInfoTable) prints an "other" row of the table only when one of its values is non-zero; Native
# Heap, Dalvik Heap and Unknown are always printed. A row of THESE labels that is absent from a whole table reads as 0 (Get-MemTbl).
$script:TourZeroLabels = @('Stack', 'Gfx dev', 'EGL mtrack', 'GL mtrack')
$script:TourZeroNote = 'row absent = 0: dumpsys omits a zero row'
# The dev rows: T = the token of the I1 line. OPTIONAL rows (absent = n/a, never "no data"); s4t has none.
$script:DevRows = @(
    @{ N = 'dev up';       U = 's';     T = 'up' },
    @{ N = 'dev gc0';      U = 'count'; T = 'gc0' },
    @{ N = 'dev gc1';      U = 'count'; T = 'gc1' },
    @{ N = 'dev heapkb';   U = 'kB';    T = 'heapkb' },
    @{ N = 'dev allockb';  U = 'kB';    T = 'allockb' },
    @{ N = 'dev commitkb'; U = 'kB';    T = 'commitkb' },
    @{ N = 'dev fragkb';   U = 'kB';    T = 'fragkb' },
    @{ N = 'dev jheapkb';  U = 'kB';    T = 'jheapkb' },
    @{ N = 'dev wv';       U = 'count'; T = 'wv' }
)
$script:TourReadingRules = @(
    '- TOTAL PSS includes the zram swap: compare rows, not TOTAL.',
    '- A difference under 30 MB (30,720 kB) counts only if all tours agree.',
    '- S2 counts only with its gates.'
)
$script:Dash = [string][char]0x2014
$script:Minus = [string][char]0x2212
$script:NotValid = 'not valid'
$script:RxMemHead = New-Rx '^\*\* MEMINFO in pid ([0-9]{1,9}) \[([A-Za-z0-9_.:-]{1,200})\] \*\*\z'
# I1: exactly these 11 tokens in this order, whole numbers in invariant digits, -1 only for up, wv and jheapkb.
$script:RxMemLine = New-Rx '^[A-Za-z]{1,10}\|[0-9]{1,6}: \[P1\] mem tag=(?<tag>s[0-5]|tick) up=(?<up>-1|0|[1-9][0-9]{0,11}) gc0=(?<gc0>0|[1-9][0-9]{0,11}) gc1=(?<gc1>0|[1-9][0-9]{0,11}) heapkb=(?<heapkb>0|[1-9][0-9]{0,11}) allockb=(?<allockb>0|[1-9][0-9]{0,11}) commitkb=(?<commitkb>0|[1-9][0-9]{0,11}) fragkb=(?<fragkb>0|[1-9][0-9]{0,11}) wv=(?<wv>-1|0|[1-9][0-9]{0,11}) jheapkb=(?<jheapkb>-1|0|[1-9][0-9]{0,11})[ \t]*\z'
# Any other [P1] mem line is ignored (and counted in the note of the dev rows).
$script:RxMemAny = New-Rx '^[A-Za-z]{1,10}\|[0-9]{1,6}: (?:\[WEBVIEW\] [A-Z]{1,12} )?\[P1\] mem(?: |\z)'
$script:MemCache = New-Object System.Collections.Hashtable -ArgumentList ([StringComparer]::Ordinal)

function Read-MemText {
    # A meminfo file, BOM-aware: UTF-16 LE / BE with a BOM (the hand test writes its files with PowerShell), else UTF-8 (BOM dropped,
    # invalid bytes replaced; never throws on content).
    param([string]$Path)
    $bytes = [System.IO.File]::ReadAllBytes($Path)
    if (($bytes.Length -ge 2) -and ($bytes[0] -eq 0xFF) -and ($bytes[1] -eq 0xFE)) { return [System.Text.Encoding]::Unicode.GetString($bytes, 2, $bytes.Length - 2) }
    if (($bytes.Length -ge 2) -and ($bytes[0] -eq 0xFE) -and ($bytes[1] -eq 0xFF)) { return [System.Text.Encoding]::BigEndianUnicode.GetString($bytes, 2, $bytes.Length - 2) }
    $start = 0
    if (($bytes.Length -ge 3) -and ($bytes[0] -eq 0xEF) -and ($bytes[1] -eq 0xBB) -and ($bytes[2] -eq 0xBF)) { $start = 3 }
    $enc = New-Object System.Text.UTF8Encoding($false, $false)
    return $enc.GetString($bytes, $start, $bytes.Length - $start)
}

function Read-MemFile {
    # One meminfo file named $Name, accepted only when it equals the derived name $Expected and Test-SafeName accepts it (else it is
    # never opened). Ok = the file has exactly ONE "** MEMINFO in pid <n> [<process>] **" line. Why holds no label (the caller adds it).
    param($Name, [string]$Expected, [string]$RunPath)
    $o = [pscustomobject]@{ Ok = $false; Why = ''; Name = ''; Lines = @(); HeadPid = $null; Proc = '' }
    if (($null -eq $Name) -or ($Name -isnot [string]) -or ($Name.Length -eq 0)) { $o.Why = 'no meminfo file named'; return $o }
    if ((-not (Test-Same $Name $Expected)) -or (-not (Test-SafeName $Expected))) { $o.Why = 'meminfo file name not accepted'; return $o }
    $path = Join-Path $RunPath $Expected
    if ($script:MemCache.ContainsKey($path)) { return $script:MemCache[$path] }
    $o.Name = $Expected
    if (-not (Test-Path -LiteralPath $path -PathType Leaf)) { $o.Why = 'file ' + $Expected + ' missing' }
    else {
        try {
            if ((New-Object System.IO.FileInfo -ArgumentList $path).Length -gt 4194304) { throw 'toolarge' }
            $keep = New-Object System.Collections.Generic.List[string]
            $heads = 0
            foreach ($line in [regex]::Split((Read-MemText $path), '\r\n|\n|\r')) {
                if ($line.Length -gt 1000) { continue }
                $keep.Add($line)
                $hm = $script:RxMemHead.Match($line.Trim())
                if ($hm.Success) { $heads++; $o.HeadPid = [long]::Parse($hm.Groups[1].Value, $script:Inv); $o.Proc = $hm.Groups[2].Value }
            }
            $o.Lines = $keep.ToArray()
            if ($heads -ne 1) { $o.Why = 'no single MEMINFO header line in ' + $Expected; $o.HeadPid = $null; $o.Proc = '' }
            else { $o.Ok = $true }
        }
        catch {
            if ($_.Exception.Message -eq 'toolarge') { $o.Why = 'file ' + $Expected + ' too large' } else { $o.Why = 'file ' + $Expected + ' unreadable' }
            $o.Lines = @()
        }
    }
    $script:MemCache[$path] = $o
    return $o
}

function Get-MemTbl {
    # A table row: the line that is only the label (at the line start, after spaces) and 1 to 8 numbers; the column by its position.
    # No such line, the line twice, or no such column = missing with the reason (fixed words, the label of MY table, the file name).
    param($F, [string]$Label, [int]$Col)
    $rx = New-Rx ('^[ \t]*' + [regex]::Escape($Label) + '((?:[ \t]+[0-9]{1,12}){1,8})[ \t]*\z')
    $found = 0
    $nums = ''
    foreach ($line in $F.Lines) {
        $mm = $rx.Match($line)
        if ($mm.Success) { $found++; $nums = $mm.Groups[1].Value }
    }
    if ($found -eq 0) {
        # A conditional row (TourZeroLabels) absent = 0 with the fixed note, ONLY in a whole table: the file has its single MEMINFO header
        # (Read-MemFile) and exactly one TOTAL row of the table. A cut-off file, or any other label, stays missing.
        $zero = $false
        foreach ($zl in $script:TourZeroLabels) { if (Test-Same $zl $Label) { $zero = $true } }
        if (-not $zero) { return (New-Res 'missing' $null ('no ' + $Label + ' row in ' + $F.Name)) }
        $trx = New-Rx '^[ \t]*TOTAL(?:[ \t]+[0-9]{1,12}){1,8}[ \t]*\z'
        $totals = 0
        foreach ($line in $F.Lines) { if ($trx.IsMatch($line)) { $totals++ } }
        if ((-not $F.Ok) -or ($totals -ne 1)) { return (New-Res 'missing' $null ('no ' + $Label + ' row in ' + $F.Name + ' (no single TOTAL row: the table may be cut off)')) }
        return (New-Res 'value' ([double]0) $script:TourZeroNote)
    }
    if ($found -gt 1) { return (New-Res 'missing' $null ('the ' + $Label + ' row appears ' + $found.ToString($script:Inv) + ' times in ' + $F.Name + ' (not readable)')) }
    $parts = [regex]::Split($nums.Trim(), '[ \t]+')
    if ($Col -ge $parts.Length) { return (New-Res 'missing' $null ('the ' + $Label + ' row has no column ' + ($Col + 1).ToString($script:Inv) + ' in ' + $F.Name)) }
    $v = [long]::Parse($parts[$Col], $script:Inv)
    if ($v -gt 1000000000) { return (New-Res 'missing' $null ('the ' + $Label + ' row of ' + $F.Name + ' is not a readable number')) }
    return (New-Res 'value' ([double]$v) '')
}

function Get-MemKey {
    # A summary value: "<key>:" at the line start or after a space or tab, then the first number. Exactly once in the file.
    param($F, [string]$Key)
    $rx = New-Rx ('(?:^|[ \t])' + [regex]::Escape($Key) + ':[ \t]+([0-9]{1,12})(?![0-9])')
    $found = 0
    $num = ''
    foreach ($line in $F.Lines) {
        foreach ($mm in $rx.Matches($line)) { $found++; $num = $mm.Groups[1].Value }
    }
    if ($found -eq 0) { return (New-Res 'missing' $null ('no ' + $Key + ': in ' + $F.Name)) }
    if ($found -gt 1) { return (New-Res 'missing' $null ($Key + ': appears ' + $found.ToString($script:Inv) + ' times in ' + $F.Name + ' (not readable)')) }
    $v = [long]::Parse($num, $script:Inv)
    if ($v -gt 1000000000) { return (New-Res 'missing' $null ($Key + ': in ' + $F.Name + ' is not a readable number')) }
    return (New-Res 'value' ([double]$v) '')
}

function Get-MemVal {
    # The value of one row spec in one read: $Rd = { App; Rend; AppWhy; RendWhy } (files of Read-MemFile or $null with the reason).
    param($Rd, $Spec)
    $f = $Rd.App
    $why = $Rd.AppWhy
    if ($Spec.F -eq 'rend') { $f = $Rd.Rend; $why = $Rd.RendWhy }
    if ($null -eq $f) { return (New-Res 'missing' $null $why) }
    if ($Spec.K -eq 'tbl') { return (Get-MemTbl $f $Spec.L $Spec.C) }
    return (Get-MemKey $f $Spec.L)
}

function Read-TourLog {
    # A pulled log of the tour, named $Name; accepted only when it equals $Expected and Test-SafeName accepts it (else never opened).
    # Keeps the message part (after the app's own stamp) of the [P1] lines only, in file order. Never cached (-Compare reads a second run).
    param($Name, [string]$Expected, [string]$RunPath)
    $o = [pscustomobject]@{ Ok = $false; Why = ''; Name = ''; Msgs = @() }
    if (($null -eq $Name) -or ($Name -isnot [string]) -or ($Name.Length -eq 0)) { $o.Why = 'no log file named in run.json'; return $o }
    if ((-not (Test-Same $Name $Expected)) -or (-not (Test-SafeName $Expected))) { $o.Why = 'log file name not accepted'; return $o }
    $o.Name = $Expected
    $path = Join-Path $RunPath $Expected
    if (-not (Test-Path -LiteralPath $path -PathType Leaf)) { $o.Why = 'log file ' + $Expected + ' missing'; return $o }
    try {
        if ((New-Object System.IO.FileInfo -ArgumentList $path).Length -gt 4194304) { throw 'toolarge' }
        $msgs = New-Object System.Collections.Generic.List[string]
        foreach ($line in [regex]::Split((Read-TextFile $path), '\r\n|\n|\r')) {
            if ($line.Length -gt 1000) { continue }
            if ($line.IndexOf('[P1]', [StringComparison]::Ordinal) -lt 0) { continue }
            $m = $script:RxStamp.Match($line)
            if (-not $m.Success) { continue }
            $msgs.Add($line.Substring($m.Index + $m.Length))
        }
        $o.Msgs = $msgs.ToArray()
        $o.Ok = $true
    }
    catch {
        if ($_.Exception.Message -eq 'toolarge') { $o.Why = 'log file ' + $Expected + ' too large' } else { $o.Why = 'log file ' + $Expected + ' unreadable' }
    }
    return $o
}

function Get-TourPartPlan {
    # Batch tourfix (contract I5): the log parts that one state of the tour must have. N = the expected count: s1 = floor((s1.asked - 1) /
    # partOpens); s2 = floor(min(s2.viewerOpened, s2.viewerAsked - 1) / partViewer); 0 when a count is missing or < 1; every other state 0;
    # 0 everywhere when memTour has neither partOpens nor partViewer. Names = android-walk-mem-tour-<state>-p1.txt .. -p<N>.txt.
    # Why = '' or the NO DATA reason: the part keys not readable (one key alone, or a key that is not a whole number >= 1; for s1, s2 and
    # every state that lists parts), or the run.json parts list of the state (absent = empty) not equal to Names.
    param($Tour, $Entry, [string]$State)
    $o = [pscustomobject]@{ N = 0; Names = @(); Why = '' }
    $got = New-Object System.Collections.Generic.List[object]
    $pp = $null
    if ($null -ne $Entry) { $pp = $Entry.PSObject.Properties['parts'] }
    if (($null -ne $pp) -and ($null -ne $pp.Value)) {
        if ($pp.Value -is [System.Array]) { foreach ($v in $pp.Value) { $got.Add($v) } } else { $got.Add($pp.Value) }
    }
    $takes = (Test-Same $State 's1') -or (Test-Same $State 's2')
    $po = $null
    $pv = $null
    if ($null -ne $Tour) { $po = $Tour.PSObject.Properties['partOpens']; $pv = $Tour.PSObject.Properties['partViewer'] }
    if (($null -ne $po) -or ($null -ne $pv)) {
        $kOpen = $null
        $kView = $null
        if ($null -ne $po) { $kOpen = Get-TourInt $po.Value }
        if ($null -ne $pv) { $kView = Get-TourInt $pv.Value }
        if (($null -eq $kOpen) -or ($null -eq $kView) -or ($kOpen -lt 1) -or ($kView -lt 1)) {
            if ($takes -or ($got.Count -gt 0)) { $o.Why = 'memTour part keys not readable' }
            return $o
        }
        if (Test-Same $State 's1') {
            $asked = Get-TourInt (Get-Prop (Get-Prop $Tour 's1') 'asked')
            if (($null -ne $asked) -and ($asked -ge 1)) { $o.N = [long][Math]::Floor([double]($asked - 1) / [double]$kOpen) }
        }
        if (Test-Same $State 's2') {
            $s2 = Get-Prop $Tour 's2'
            $vo = Get-TourInt (Get-Prop $s2 'viewerOpened')
            $va = Get-TourInt (Get-Prop $s2 'viewerAsked')
            if (($null -ne $vo) -and ($null -ne $va) -and ($vo -ge 1) -and ($va -ge 1)) {
                $top = [Math]::Min([long]$vo, [long]$va - 1)
                $o.N = [long][Math]::Floor([double]$top / [double]$kView)
            }
        }
    }
    $bad = $State + ': the log parts are not the expected parts (' + $got.Count.ToString($script:Inv) + ' of ' + $o.N.ToString($script:Inv) + ')'
    # A part name has at most two digits (Test-SafeName): more than 99 expected parts cannot be named.
    if ($o.N -gt 99) { $o.Why = $bad; return $o }
    $names = New-Object System.Collections.Generic.List[string]
    for ($k = 1; $k -le $o.N; $k++) { $names.Add('android-walk-mem-tour-' + $State + '-p' + $k.ToString($script:Inv) + '.txt') }
    $o.Names = $names.ToArray()
    if ($got.Count -ne $names.Count) { $o.Why = $bad; return $o }
    for ($k = 0; $k -lt $names.Count; $k++) {
        if (-not (Test-Same $got[$k] $names[$k])) { $o.Why = $bad; return $o }
    }
    return $o
}

function Read-TourStateLog {
    # Batch tourfix (contract I5): the log of one state = its parts in order (Get-TourPartPlan), then its own pull, each read by
    # Read-TourLog (the same name checks, the 4 MB limit and the [P1]-only messages), as ONE log object: Msgs = the messages of the parts
    # in order, then those of the own pull; Name = the own pull's name. Files = the part names that were read; OwnOk = the own pull was read.
    # PartWhy = '' or the NO DATA reason of the parts: the plan's reason, or "<state>: log part <k> missing | too large | unreadable" (the
    # first part that failed); then Ok is false and Msgs empty. With no part this is the Read-TourLog object of the own pull (Ok, Why, Name,
    # Msgs) plus Files, PartWhy and OwnOk.
    param($Plan, [string]$State, $Name, [string]$Expected, [string]$RunPath)
    $own = Read-TourLog $Name $Expected $RunPath
    $o = [pscustomobject]@{ Ok = $own.Ok; Why = $own.Why; Name = $own.Name; Msgs = $own.Msgs; Files = (New-Object System.Collections.Generic.List[string]); PartWhy = ''; OwnOk = $own.Ok }
    if ($Plan.Why -ne '') { $o.PartWhy = $Plan.Why }
    elseif ($Plan.Names.Length -gt 0) {
        $joined = New-Object System.Collections.Generic.List[string]
        for ($k = 0; $k -lt $Plan.Names.Length; $k++) {
            $pn = $Plan.Names[$k]
            $p = Read-TourLog $pn $pn $RunPath
            if ($p.Ok) {
                $o.Files.Add($p.Name)
                foreach ($mg in $p.Msgs) { $joined.Add($mg) }
                continue
            }
            if ($o.PartWhy -ne '') { continue }
            $w = 'unreadable'
            if ($p.Why.EndsWith(' missing', [StringComparison]::Ordinal)) { $w = 'missing' }
            elseif ($p.Why.EndsWith(' too large', [StringComparison]::Ordinal)) { $w = 'too large' }
            $o.PartWhy = $State + ': log part ' + ($k + 1).ToString($script:Inv) + ' ' + $w
        }
        foreach ($mg in $own.Msgs) { $joined.Add($mg) }
        $o.Msgs = $joined.ToArray()
    }
    if ($o.PartWhy -ne '') { $o.Ok = $false; $o.Msgs = @() }
    return $o
}

function Format-TourWhole {
    # Batch tourfix: a whole number 0..1e12 of run.json (a JSON number) as invariant digits, else 'not readable'.
    param($V)
    if (-not (($V -is [int]) -or ($V -is [long]) -or ($V -is [double]) -or ($V -is [decimal]))) { return 'not readable' }
    $d = [double]$V
    if ([double]::IsNaN($d) -or [double]::IsInfinity($d) -or ($d -lt 0) -or ($d -gt 1e12) -or ($d -ne [Math]::Floor($d))) { return 'not readable' }
    return ([long]$d).ToString($script:Inv)
}

function Format-TourPullRow {
    # Batch tourfix: one row of the table "Log pulls (the tour)" from one run.json pulls entry of a state. The file is printed only when it
    # equals a name derived for that state (its parts p1 .. p99 for s1 and s2, its own pull, the s4 pull for s4t, the s2 open pull for s2);
    # the six numbers only as whole numbers 0..1e12 (Format-TourWhole). Else 'not readable'.
    param([string]$State, $Pull)
    $names = New-Object System.Collections.Generic.List[string]
    $names.Add('android-walk-mem-tour-' + $State + '.txt')
    if (Test-Same $State 's4t') { $names.Add('android-walk-mem-tour-s4.txt') }
    if (Test-Same $State 's2') { $names.Add($script:TourOpenLog) }
    if ((Test-Same $State 's1') -or (Test-Same $State 's2')) {
        for ($k = 1; $k -le 99; $k++) { $names.Add('android-walk-mem-tour-' + $State + '-p' + $k.ToString($script:Inv) + '.txt') }
    }
    $fv = Get-Prop $Pull 'file'
    $file = 'not readable'
    foreach ($nm in $names) { if (Test-Same $fv $nm) { $file = Format-Span $nm } }
    $cells = New-Object System.Collections.Generic.List[string]
    $cells.Add((Format-Span $State))
    $cells.Add($file)
    foreach ($key in @('phoneLines', 'candidates', 'lines', 'logcatMs', 'prefilterMs', 'filterMs')) { $cells.Add((Format-TourWhole (Get-Prop $Pull $key))) }
    return ('| ' + ($cells.ToArray() -join ' | ') + ' |')
}

function Format-TourPulls {
    # Batch tourfix: the section "### Log pulls (the tour)" of summary.md (one row per run.json pulls entry, in state order); '' when the run
    # has no memory tour or no state has pulls (the summary is then what it is without this section).
    param($T)
    if (($null -eq $T) -or (-not $T.Present) -or ($T.Pulls.Count -eq 0)) { return '' }
    $sb = New-Object System.Text.StringBuilder
    [void]$sb.Append("`n### Log pulls (the tour)`n`n")
    [void]$sb.Append("| state | file | lines on the phone | candidates | pulled lines | logcat ms | prefilter ms | filter ms |`n")
    [void]$sb.Append("|---|---|---|---|---|---|---|---|`n")
    foreach ($row in $T.Pulls) { [void]$sb.Append($row + "`n") }
    return $sb.ToString()
}

function Get-TourHits {
    # The tails of the messages of $Log that are lines of $LineDef (the same test as Get-Hits: the prefix and the token grammar).
    param($Log, $LineDef)
    $tails = New-Object System.Collections.Generic.List[string]
    foreach ($msg in $Log.Msgs) {
        $m = $LineDef.Rx.Match($msg)
        if (-not $m.Success) { continue }
        if ($LineDef.Gram) {
            $tm = $script:RxTag.Match($msg)
            if ((-not $tm.Success) -or (-not $script:RxGrammar.IsMatch($msg.Substring($tm.Length)))) { continue }
        }
        $tails.Add($msg.Substring($m.Index + $m.Length))
    }
    return ,$tails.ToArray()
}

function Get-TourLastTok {
    # key=<int> (>= 0) of the LAST $LineDef line of $Log; $null when there is no such line or the token is not readable.
    param($Log, $LineDef, [string]$Key)
    $hits = Get-TourHits $Log $LineDef
    if ($hits.Length -eq 0) { return $null }
    $v = Get-Tok $hits[$hits.Length - 1] $Key
    if (($null -eq $v) -or ($v -lt 0)) { return $null }
    return [long]$v
}

function Get-TourDev {
    # The LAST valid I1 line with tag=<state> in the state's pull. Ignored = the [P1] mem lines that are not the I1 shape.
    param($Log, [string]$State)
    $o = [pscustomobject]@{ Line = $null; Count = 0; Ignored = 0 }
    foreach ($msg in $Log.Msgs) {
        if (-not $script:RxMemAny.IsMatch($msg)) { continue }
        $mm = $script:RxMemLine.Match($msg)
        if (-not $mm.Success) { $o.Ignored++; continue }
        if (-not (Test-Same $mm.Groups['tag'].Value $State)) { continue }
        $o.Count++
        $o.Line = $mm
    }
    return $o
}

function Get-TourInt {
    # A whole number 0..1e9 of run.json, else $null.
    param($V)
    $n = Get-Num $V
    if (($null -eq $n) -or ($n -ne [Math]::Floor($n))) { return $null }
    return [long]$n
}

function Format-TourWord {
    # A run.json status word as a FIXED word of this list, never the raw value.
    param($V, [string[]]$Words)
    foreach ($w in $Words) { if (Test-Same $V $w) { return $w } }
    return 'not readable'
}

function Get-TourFlagsDiffer {
    # -Flags: the first [FLAGS] state line in a pull of the tour that differs from the asked state ('' = none). The names are derived.
    # Batch tourfix: a state's log parts (the names derived by Get-TourPartPlan, also when the run.json parts list differs) are read before
    # its own pull.
    param($Tour, [string]$Asked, [string]$RunPath)
    foreach ($e in @(Get-Prop $Tour 'states')) {
        if ($null -eq $e) { continue }
        $st = Get-Prop $e 'state'
        foreach ($s in $script:TourStates) {
            if (-not (Test-Same $st $s)) { continue }
            $exp = 'android-walk-mem-tour-' + $s + '.txt'
            if (-not (Test-Same ([string](Get-Prop $e 'log')) $exp)) { continue }
            $plan = Get-TourPartPlan $Tour $e $s
            foreach ($pn in $plan.Names) {
                $pres = Read-FlagStates $pn $RunPath
                foreach ($ln in $pres.Lines) { if (-not (Test-Same $ln $Asked)) { return $ln } }
            }
            $res = Read-FlagStates $exp $RunPath
            foreach ($ln in $res.Lines) { if (-not (Test-Same $ln $Asked)) { return $ln } }
        }
    }
    return ''
}

function New-TourRowsOf {
    # The rows of one state: the meminfo rows (median / min / max over the 3 reads), then the dev rows (not s4t).
    # $Mode = data | nodata (reads not usable: $Why) | withheld ($Why). $Reads = 3 read objects; $Dev = Get-TourDev or $null ($DevWhy).
    param([string]$Step, [string]$Mode, [string]$Why, $Reads, [bool]$WithDev, $Dev, [string]$DevWhy, [string]$DevFile)
    $out = New-Object System.Collections.Generic.List[object]
    foreach ($sp in $script:TourRows) {
        if ($Mode -eq 'withheld') { $out.Add((New-Row $Step $sp.N '' $script:NotValid $script:NotValid $script:NotValid $sp.U ('withheld: ' + $Why) '' 'notvalid')); continue }
        if ($Mode -eq 'nodata') { $out.Add((New-Row $Step $sp.N '' $script:NoData $script:NoData $script:NoData $sp.U $Why '' 'nodata')); continue }
        $vals = New-Object System.Collections.Generic.List[double]
        $whys = New-Object System.Collections.Generic.List[string]
        $names = New-Object System.Collections.Generic.List[string]
        $zeroReads = New-Object System.Collections.Generic.List[string]
        for ($k = 0; $k -lt $Reads.Count; $k++) {
            $rd = $Reads[$k]
            $f = $rd.App
            if ($sp.F -eq 'rend') { $f = $rd.Rend }
            if (($null -ne $f) -and (-not $names.Contains($f.Name))) { $names.Add($f.Name) }
            $r = Get-MemVal $rd $sp
            if ($r.State -eq 'value') {
                $vals.Add([double]$r.Value)
                if ($r.Why -ceq $script:TourZeroNote) { $zeroReads.Add(($k + 1).ToString($script:Inv)) }
            }
            else { $whys.Add('read ' + ($k + 1).ToString($script:Inv) + ': ' + $r.Why) }
        }
        $files = ($names.ToArray() -join ' ')
        if (($whys.Count -gt 0) -or ($vals.Count -ne 3)) {
            $note = 'fewer than 3 reads'
            if ($whys.Count -gt 0) { $note = $whys[0] }
            if ($whys.Count -gt 1) { $note = $note + '; ' + ($whys.Count - 1).ToString($script:Inv) + ' more read(s) lack it' }
            $out.Add((New-Row $Step $sp.N '' $script:NoData $script:NoData $script:NoData $sp.U $note $files 'nodata'))
            continue
        }
        $arr = $vals.ToArray()
        $med = Get-Median $arr
        $mn = ($arr | Measure-Object -Minimum).Minimum
        $mx = ($arr | Measure-Object -Maximum).Maximum
        # The note names the reads whose conditional row was absent (= 0); '' when every read had the row.
        $zn = ''
        if ($zeroReads.Count -eq 3) { $zn = $script:TourZeroNote }
        elseif ($zeroReads.Count -eq 1) { $zn = $script:TourZeroNote + ' (read ' + $zeroReads[0] + ')' }
        elseif ($zeroReads.Count -eq 2) { $zn = $script:TourZeroNote + ' (reads ' + $zeroReads[0] + ', ' + $zeroReads[1] + ')' }
        $out.Add((New-Row $Step $sp.N '3' (Format-Num $med) (Format-Num $mn) (Format-Num $mx) $sp.U $zn $files 'data'))
    }
    if (-not $WithDev) { return ,$out.ToArray() }
    foreach ($dr in $script:DevRows) {
        if ($Mode -eq 'withheld') { $out.Add((New-Row $Step $dr.N '' $script:NotValid $script:NotValid $script:NotValid $dr.U ('withheld: ' + $Why) '' 'notvalid')); continue }
        if ($null -eq $Dev) { $out.Add((New-Row $Step $dr.N '' $script:NotAvail $script:NotAvail $script:NotAvail $dr.U $DevWhy '' 'optional')); continue }
        $ign = ''
        if ($Dev.Ignored -gt 0) { $ign = '; ' + $Dev.Ignored.ToString($script:Inv) + ' [P1] mem line(s) not in the I1 shape ignored' }
        if ($null -eq $Dev.Line) { $out.Add((New-Row $Step $dr.N '' $script:NotAvail $script:NotAvail $script:NotAvail $dr.U ('no valid [P1] mem line with this tag in ' + $DevFile + $ign) $DevFile 'optional')); continue }
        $txt = $Dev.Line.Groups[$dr.T].Value
        if (Test-Same $txt '-1') { $out.Add((New-Row $Step $dr.N '' $script:NotAvail $script:NotAvail $script:NotAvail $dr.U ($dr.T + '=-1 (could not be read) in ' + $DevFile + $ign) $DevFile 'optional')); continue }
        $v = Format-Num ([double]([long]::Parse($txt, $script:Inv)))
        $out.Add((New-Row $Step $dr.N '1' $v $v $v $dr.U ('the last of ' + $Dev.Count.ToString($script:Inv) + ' valid line(s) with this tag' + $ign) $DevFile 'data'))
    }
    return ,$out.ToArray()
}

function New-TourGateRow {
    # One gate row (a count, n = 1). $V = $null = "no data" with $Why. $Kind 'notvalid' = withheld (the switch state of the tour).
    param([string]$Step, [string]$Name, $V, [string]$Note, [string]$Files, [bool]$Withheld, [string]$Why)
    if ($Withheld) { return (New-Row $Step $Name '' $script:NotValid $script:NotValid $script:NotValid 'count' ('withheld: ' + $Why) '' 'notvalid') }
    if ($null -eq $V) { return (New-Row $Step $Name '' $script:NoData $script:NoData $script:NoData 'count' $Note $Files 'nodata') }
    $t = ([long]$V).ToString($script:Inv)
    return (New-Row $Step $Name '1' $t $t $t 'count' $Note $Files 'data')
}

function Get-TourModel {
    # The tour of one run: { Present; Valid; Reasons; Rows; Files; Withheld (state -> reason, '' = printed); Tap; Pulls }.
    # $Fs = Get-FlagsStatus of that run; $AllWithheld = the run's numbers are withheld (-Flags not proven / differs).
    # Batch tourfix: Pulls = the rows of the table "Log pulls (the tour)" (Format-TourPullRow; empty when the numbers are withheld).
    param($M, [string]$RunPath, $Fs, [bool]$AllWithheld)
    $o = [pscustomobject]@{ Present = $false; Valid = $false; Reasons = (New-Object System.Collections.Generic.List[string]); Rows = (New-Object System.Collections.Generic.List[object]); Files = (New-Object System.Collections.Generic.List[string]); Withheld = @{}; Tap = ''; Pulls = (New-Object System.Collections.Generic.List[string]) }
    $t = Get-Prop $M 'memTour'
    if (($null -eq $t) -or ($t -isnot [System.Management.Automation.PSCustomObject])) {
        $o.Reasons.Add('the tour did not run (no memTour in run.json)')
        $o.Rows.Add((New-Row $script:TourStep 'tour' '' $script:NoData $script:NoData $script:NoData '' 'no memTour in run.json' 'run.json' 'nodata'))
        foreach ($s in $script:TourStates) { $o.Withheld[$s] = 'the tour did not run' }
        return $o
    }
    $o.Present = $true
    $tap = Get-Prop $t 'tap'
    foreach ($w in @('memPhotoTile', 'photoTile')) { if (Test-Same $tap $w) { $o.Tap = $w } }
    if ($AllWithheld) {
        # The switch state asked with -Flags is not proven or differs: no number of the tour is shown (as every other row of the run).
        $why0 = 'the switch state asked with -Flags is not proven or differs'
        $o.Reasons.Add($why0)
        foreach ($s in $script:TourStates) {
            $o.Withheld[$s] = $why0
            foreach ($row in (New-TourRowsOf ($script:TourStep + ' ' + $s) 'nodata' ('numbers withheld: ' + $why0) @() (-not (Test-Same $s 's4t')) $null ('numbers withheld: ' + $why0) '')) {
                if ($row.Kind -eq 'optional') { $row.Median = $script:NoData; $row.Min = $script:NoData; $row.Max = $script:NoData; $row.Kind = 'nodata' }
                $o.Rows.Add($row)
            }
        }
        return $o
    }
    $tst = Get-Prop $t 'status'
    if (-not (Test-Same $tst 'ok')) { $o.Reasons.Add('memTour status ' + (Format-TourWord $tst @('error', 'skipped', 'stopped'))) }
    $tourPid = Get-TourInt (Get-Prop $t 'pid')
    if (($null -ne $tourPid) -and ($tourPid -lt 1)) { $tourPid = $null }
    if ($null -eq $tourPid) { $o.Reasons.Add('no tour pid in run.json') }
    # The states of run.json, by name (each known name exactly once).
    $byName = @{}
    $dupes = @{}
    foreach ($e in @(Get-Prop $t 'states')) {
        if ($null -eq $e) { continue }
        $sn = Get-Prop $e 'state'
        foreach ($s in $script:TourStates) {
            if (Test-Same $sn $s) { if ($byName.ContainsKey($s)) { $dupes[$s] = $true } else { $byName[$s] = $e } }
        }
    }
    # Per state: the reads (3, n = 1..3, the app pid = the tour pid, the derived names, readable files of that pid).
    $info = @{}
    $withFrom = $script:TourStates.Count
    $withWhy = ''
    for ($i = 0; $i -lt $script:TourStates.Count; $i++) {
        $s = $script:TourStates[$i]
        $x = [pscustomobject]@{ Why = ''; PidBad = $false; Reads = (New-Object System.Collections.Generic.List[object]); Log = $null; LogWhy = ''; PartBad = $false }
        $info[$s] = $x
        $e = $null
        if ($dupes.ContainsKey($s)) { $x.Why = $s + ': the state appears more than once in run.json' }
        elseif (-not $byName.ContainsKey($s)) { $x.Why = $s + ': not in run.json' }
        else {
            $e = $byName[$s]
            $est = Get-Prop $e 'status'
            if (-not (Test-Same $est 'ok')) { $x.Why = $s + ': status ' + (Format-TourWord $est @('error', 'skipped')) }
        }
        if ($null -ne $e) {
            $expLog = 'android-walk-mem-tour-' + $s + '.txt'
            if (Test-Same $s 's4t') { $expLog = 'android-walk-mem-tour-s4.txt' }
            $lg = Get-Prop $e 'log'
            # Batch tourfix (contract I5): the state's log parts; a parts list that is not the expected one, or a part that cannot be read,
            # makes the state NO DATA (its Why) and leaves it with no log.
            $plan = Get-TourPartPlan $t $e $s
            if (Test-Same $s 's4t') {
                if (Test-Same $lg 'android-walk-mem-tour-s4t.txt') { $expLog = 'android-walk-mem-tour-s4t.txt' }
                if (Test-Same $lg $expLog) { $o.Files.Add($expLog) }
                if ($plan.Why -ne '') { $x.PartBad = $true; if ($x.Why -eq '') { $x.Why = $plan.Why } }
            }
            else {
                $x.Log = Read-TourStateLog $plan $s $lg $expLog $RunPath
                if ($x.Log.PartWhy -eq '') { foreach ($pf in $x.Log.Files) { $o.Files.Add($pf) } }
                if ($x.Log.PartWhy -ne '') {
                    $x.PartBad = $true
                    $x.LogWhy = $x.Log.PartWhy
                    if ($x.Why -eq '') { $x.Why = $x.Log.PartWhy }
                    if ($x.Log.OwnOk) { $o.Files.Add($expLog) }
                    $x.Log = $null
                }
                elseif (-not $x.Log.Ok) { $x.LogWhy = $s + ': ' + $x.Log.Why; $x.Log = $null } else { $o.Files.Add($expLog) }
            }
            foreach ($pe in @(Get-Prop $e 'pulls')) { if ($null -ne $pe) { $o.Pulls.Add((Format-TourPullRow $s $pe)) } }
        }
        if (($x.Why -eq '') -and ($null -ne $e)) {
            $reads = @(Get-Prop $e 'reads')
            $rl = New-Object System.Collections.Generic.List[object]
            foreach ($r in $reads) { if ($null -ne $r) { $rl.Add($r) } }
            if ($rl.Count -ne 3) { $x.Why = $s + ': ' + $rl.Count.ToString($script:Inv) + ' reads in run.json (needs 3)' }
            for ($n = 1; ($n -le 3) -and ($x.Why -eq ''); $n++) {
                $lab = $s + ' read ' + $n.ToString($script:Inv)
                $hit = @($rl | Where-Object { (Get-TourInt (Get-Prop $_ 'n')) -eq $n })
                if ($hit.Count -ne 1) { $x.Why = $lab + ': not in run.json once'; break }
                $r = $hit[0]
                $appPid = Get-TourInt (Get-Prop $r 'appPid')
                if (($null -eq $appPid) -or ($null -eq $tourPid) -or ($appPid -ne $tourPid)) { $x.PidBad = $true; $x.Why = $lab + ': a read of another pid than the tour pid'; break }
                $base = 'meminfo-tour-' + $s + '-' + $n.ToString($script:Inv)
                $app = Read-MemFile (Get-Prop $r 'appFile') ($base + '-app.txt') $RunPath
                if (-not $app.Ok) { $x.Why = $lab + ': ' + $app.Why; break }
                if ($app.HeadPid -ne $tourPid) { $x.PidBad = $true; $x.Why = $lab + ': a read of another pid than the tour pid (the file)'; break }
                if (-not (Test-Same $app.Proc $script:TourPkg)) { $x.Why = $lab + ': the app meminfo file is not of the app package'; break }
                $o.Files.Add($app.Name)
                $rd = [pscustomobject]@{ App = $app; Rend = $null; AppWhy = ''; RendWhy = '' }
                $rPid = Get-TourInt (Get-Prop $r 'rendererPid')
                $rFile = Get-Prop $r 'rendererFile'
                if (($null -eq $rPid) -or ($null -eq $rFile)) { $rd.RendWhy = 'no confirmed renderer in run.json' }
                else {
                    $rend = Read-MemFile $rFile ($base + '-renderer.txt') $RunPath
                    if (-not $rend.Ok) { $rd.RendWhy = $rend.Why }
                    elseif ($rend.HeadPid -ne $rPid) { $rd.RendWhy = 'the renderer meminfo file is of another pid than rendererPid' }
                    else { $rd.Rend = $rend; $o.Files.Add($rend.Name) }
                }
                $x.Reads.Add($rd)
            }
        }
        if (($x.Why -ne '') -and (-not $o.Reasons.Contains($x.Why))) { $o.Reasons.Add($x.Why) }
        if ($x.PidBad -and ($i -lt $withFrom)) { $withFrom = $i; $withWhy = $s + ': a read of another pid than the tour pid' }
    }
    # -Flags: the tour restarts the app in S0; the new process must log the asked state in the S0 pull.
    if ($Fs.Mode -eq 'asked') {
        $proven = $false
        if (Test-Same ([string](Get-Prop $byName['s0'] 'log')) 'android-walk-mem-tour-s0.txt') {
            $fr = Read-FlagStates 'android-walk-mem-tour-s0.txt' $RunPath
            $proven = ($fr.Lines.Count -gt 0)
            foreach ($ln in $fr.Lines) { if (-not (Test-Same $ln $Fs.Asked)) { $proven = $false } }
        }
        if (-not $proven) {
            $fw = 'the switch state of the tour process is not proven (no [FLAGS] line of the asked state in the s0 pull)'
            $o.Reasons.Add($fw)
            $withFrom = 0
            $withWhy = $fw
        }
    }
    # Gate S1: every asked text-chat open passed its chat check.
    $s1 = Get-Prop $t 's1'
    $asked1 = Get-TourInt (Get-Prop $s1 'asked')
    $opened1 = Get-TourInt (Get-Prop $s1 'opened')
    $g1 = ''
    if (($null -eq $asked1) -or ($null -eq $opened1) -or ($asked1 -lt 1)) { $g1 = 's1 gate: the chat opens are not in run.json' }
    elseif ($opened1 -ne $asked1) { $g1 = 's1 gate: ' + $opened1.ToString($script:Inv) + ' of ' + $asked1.ToString($script:Inv) + ' chat opens' }
    if ($g1 -ne '') { $o.Reasons.Add($g1); if ($withFrom -gt 1) { $withFrom = 1; $withWhy = $g1 } }
    # Gate S2: the photo chat has rows and thumbnails (the open pull), one page request and every viewer open (the s2 pull); the
    # parser reads the logs on its own and each value must equal its run.json field.
    $s2 = Get-Prop $t 's2'
    $g2 = New-Object System.Collections.Generic.List[string]
    $open = Read-TourLog (Get-Prop $s2 'openLog') $script:TourOpenLog $RunPath
    $logRows = $null
    $logThumbs = $null
    if ($open.Ok) {
        $o.Files.Add($open.Name)
        $logRows = Get-TourLastTok $open $script:L.ChatRead 'rows'
        $logThumbs = Get-TourLastTok $open $script:L.ChatMedia 'thumbs'
    }
    $s2Log = $info['s2'].Log
    $logPages = $null
    $logViewer = $null
    $whyPages = ''
    if ($null -ne $s2Log) {
        $logViewer = [long](Get-TourHits $s2Log $script:L.SendViewImage).Length
        # The same start as the walk's count (its base is read right after the open pull): the s2 pull holds the whole state (logcat -c at
        # its start), so a loadmore sent during the open is in both pulls and is not counted. This window ends at the s2 pull, the walk's at
        # its last top swipe: a loadmore line after the walk's last top swipe makes them disagree (NOT VALID, never silent).
        if ($open.Ok) {
            $pd = [long](Get-TourHits $s2Log $script:L.SendLoadMore).Length - [long](Get-TourHits $open $script:L.SendLoadMore).Length
            if ($pd -ge 0) { $logPages = $pd }
            else { $whyPages = 'the open pull holds more [P1] shell send loadmore lines than the s2 pull' }
        }
        else { $whyPages = 's2: the open pull: ' + $open.Why }
    }
    $jsRows = Get-TourInt (Get-Prop $s2 'readRows')
    $jsThumbs = Get-TourInt (Get-Prop $s2 'mediaThumbs')
    $jsPages = Get-TourInt (Get-Prop $s2 'pageRequests')
    $jsAsked = Get-TourInt (Get-Prop $s2 'viewerAsked')
    $jsOpened = Get-TourInt (Get-Prop $s2 'viewerOpened')
    $gateWord = Get-Prop $s2 'gate'
    $agree = { param($a, $b) return ((($null -eq $a) -and ($null -eq $b)) -or (($null -ne $a) -and ($null -ne $b) -and ($a -eq $b))) }
    $whyRows = ''
    $whyThumbs = ''
    if (-not $open.Ok) { $whyRows = 's2: the open pull: ' + $open.Why; $whyThumbs = $whyRows; $g2.Add($whyRows) }
    else {
        if ($null -eq $logRows) { $whyRows = 'no [P1] chat read line with rows= in ' + $open.Name; $g2.Add('s2 gate: no read rows') }
        elseif ($logRows -le 0) { $g2.Add('s2 gate: read rows 0') }
        if ($null -eq $logThumbs) { $whyThumbs = 'no [P1] chat media line with thumbs= in ' + $open.Name; $g2.Add('s2 gate: no media thumbs') }
        elseif ($logThumbs -le 0) { $g2.Add('s2 gate: media thumbs 0') }
    }
    if ($open.Ok -and (-not (& $agree $logRows $jsRows))) { $g2.Add('run.json and the log disagree on read rows') }
    if ($open.Ok -and (-not (& $agree $logThumbs $jsThumbs))) { $g2.Add('run.json and the log disagree on media thumbs') }
    $whyS2 = ''
    if ($null -eq $s2Log) {
        $whyS2 = $info['s2'].LogWhy
        if ($whyS2 -eq '') { $whyS2 = 's2: no log pull' }
        # Batch tourfix: a part failure of s2 is already its NO DATA reason (no second reason, no withholding from s2), but gate S2 is not
        # proven: s3 and every later state are withheld with that reason.
        if (-not $info['s2'].PartBad) { $g2.Add($whyS2) }
        elseif ($withFrom -gt 3) { $withFrom = 3; $withWhy = $whyS2 }
    }
    else {
        if ($null -eq $logPages) { if ($open.Ok) { $g2.Add('s2 gate: page requests not readable (' + $whyPages + ')') } }
        elseif ($logPages -lt 1) { $g2.Add('s2 gate: no page request') }
        if (($null -eq $jsAsked) -or ($jsAsked -lt 1)) { $g2.Add('s2 gate: the viewer opens asked are not in run.json') }
        elseif ($logViewer -ne $jsAsked) { $g2.Add('s2 gate: ' + $logViewer.ToString($script:Inv) + ' of ' + $jsAsked.ToString($script:Inv) + ' viewer opens') }
    }
    if (($null -ne $logPages) -and (-not (& $agree $logPages $jsPages))) { $g2.Add('run.json and the log disagree on page requests') }
    if (($null -ne $s2Log) -and (-not (& $agree $logViewer $jsOpened))) { $g2.Add('run.json and the log disagree on viewer opens') }
    if (-not (Test-Same $gateWord 'ok')) { $g2.Add('s2 gate: the walk says ' + (Format-TourWord $gateWord @('empty', 'nopage', 'viewer', 'chat'))) }
    foreach ($gw in $g2) { $o.Reasons.Add($gw) }
    if (($g2.Count -gt 0) -and ($withFrom -gt 2)) { $withFrom = 2; $withWhy = $g2[0] }
    # The rows, state by state; a withheld state prints "not valid" in every metric row (the gate rows stay: they show why).
    $flagsOut = ($withFrom -eq 0) -and ($withWhy.StartsWith('the switch state', [StringComparison]::Ordinal))
    for ($i = 0; $i -lt $script:TourStates.Count; $i++) {
        $s = $script:TourStates[$i]
        $x = $info[$s]
        $step = $script:TourStep + ' ' + $s
        $withDev = -not (Test-Same $s 's4t')
        $devFile = ''
        $dev = $null
        $devWhy = $x.LogWhy
        if ($null -ne $x.Log) { $dev = Get-TourDev $x.Log $s; $devFile = $x.Log.Name }
        elseif ($devWhy -eq '') { $devWhy = $s + ': no log pull' }
        $mode = 'data'
        $why = ''
        if ($i -ge $withFrom) { $mode = 'withheld'; $why = $withWhy; $o.Withheld[$s] = $withWhy }
        else {
            $o.Withheld[$s] = ''
            if ($x.Why -ne '') { $mode = 'nodata'; $why = $x.Why }
        }
        foreach ($row in (New-TourRowsOf $step $mode $why $x.Reads.ToArray() $withDev $dev $devWhy $devFile)) { $o.Rows.Add($row) }
        if (Test-Same $s 's1') {
            $n1 = ''
            if ($null -ne $asked1) { $n1 = 'of ' + $asked1.ToString($script:Inv) + ' asked (run.json)' }
            if ($null -eq $opened1) { $n1 = 's1: no chat opens in run.json' }
            $o.Rows.Add((New-TourGateRow $step 'chat opens' $opened1 $n1 'run.json' $flagsOut $withWhy))
        }
        if (Test-Same $s 's2') {
            $of = $open.Name
            $sf = ''
            if ($null -ne $s2Log) { $sf = $s2Log.Name }
            $nr = $whyRows
            if ($nr -eq '') { $nr = 'the last [P1] chat read line of the open pull' }
            $nt = $whyThumbs
            if ($nt -eq '') { $nt = 'the last [P1] chat media line of the open pull' }
            $np = 'the [P1] shell send loadmore lines of the s2 pull after the open (s2 pull minus open pull)'
            $nv = 'the [P1] shell send viewimage lines of the s2 pull'
            if ($null -ne $jsAsked) { $nv = $nv + ', of ' + $jsAsked.ToString($script:Inv) + ' asked (run.json)' }
            if ($null -eq $s2Log) { $np = $whyS2; $nv = $whyS2 }
            elseif ($null -eq $logPages) { $np = $whyPages }
            $pf = $sf
            if (($sf -ne '') -and $open.Ok) { $pf = $sf + ' ' + $of }
            $o.Rows.Add((New-TourGateRow $step 'read rows' $logRows $nr $of $flagsOut $withWhy))
            $o.Rows.Add((New-TourGateRow $step 'media thumbs' $logThumbs $nt $of $flagsOut $withWhy))
            $o.Rows.Add((New-TourGateRow $step 'page requests' $logPages $np $pf $flagsOut $withWhy))
            $o.Rows.Add((New-TourGateRow $step 'viewer opens' $logViewer $nv $sf $flagsOut $withWhy))
        }
    }
    $o.Valid = ($o.Reasons.Count -eq 0)
    return $o
}

function Format-TourVerdict {
    # "Tour: VALID" or "Tour: NOT VALID <em dash> <reasons>" (at most 8 reasons, then the number of the others).
    param($T)
    if ($T.Valid) { return 'Tour: VALID' }
    $rs = @($T.Reasons.ToArray() | Select-Object -First 8)
    $txt = ($rs -join '; ')
    if ($T.Reasons.Count -gt 8) { $txt = $txt + '; and ' + ($T.Reasons.Count - 8).ToString($script:Inv) + ' more' }
    return ('Tour: NOT VALID ' + $script:Dash + ' ' + $txt)
}

function Get-TourCompare {
    # -Compare: the tour of the other run folder, read with the same rules (run.json and the derived file names only; nothing is
    # written there). Returns { Ok; Why; Run; Model }.
    param([string]$Other)
    $o = [pscustomobject]@{ Ok = $false; Why = ''; Run = ''; Model = $null }
    $op = $ExecutionContext.SessionState.Path.GetUnresolvedProviderPathFromPSPath($Other)
    if (-not (Test-Path -LiteralPath $op -PathType Container)) { $o.Why = 'the other run folder is not found'; return $o }
    $mp = Join-Path $op 'run.json'
    if (-not (Test-Path -LiteralPath $mp -PathType Leaf)) { $o.Why = 'the other run has no run.json'; return $o }
    $om = $null
    try { $om = (Read-TextFile $mp) | ConvertFrom-Json }
    catch { $o.Why = 'the run.json of the other run cannot be read as JSON'; return $o }
    if (($null -eq $om) -or ($om -isnot [System.Management.Automation.PSCustomObject])) { $o.Why = 'the run.json of the other run is not a JSON object'; return $o }
    $sch = Get-Num (Get-Prop $om 'schema')
    if (($null -eq $sch) -or ($sch -ne 1)) { $o.Why = 'the run.json of the other run has no schema 1'; return $o }
    $oreps = New-Object System.Collections.Generic.List[object]
    foreach ($r in @(Get-Prop $om 'reps')) { if ($null -ne $r) { $oreps.Add($r) } }
    $ofs = Get-FlagsStatus $om $oreps $op
    $ot = Get-Prop $om 'memTour'
    if (($null -ne $ot) -and ($ofs.Mode -eq 'asked') -and ($ofs.Problem -eq '')) {
        $odl = Get-TourFlagsDiffer $ot $ofs.Asked $op
        if ($odl -ne '') { $ofs.Problem = 'differs' }
    }
    $ow = (($ofs.Mode -eq 'asked') -and ($ofs.Problem -ne ''))
    $o.Model = Get-TourModel $om $op $ofs $ow
    $o.Run = Format-Safe (Get-Prop $om 'run') 60
    $o.Ok = $true
    return $o
}

function Format-TourCompare {
    # The section "Difference (this run - the other run)" of summary.md: per state and metric row the difference of the medians;
    # "not valid" when the state is withheld in either run; "no data" / "n/a" when either median is missing.
    param($This, $Cmp)
    $sb = New-Object System.Text.StringBuilder
    [void]$sb.Append("`nDifference (this run " + $script:Minus + " the other run)`n`n")
    if (-not $Cmp.Ok) { [void]$sb.Append('- The other run cannot be compared: ' + $Cmp.Why + "`n"); return $sb.ToString() }
    $runTxt = '`not in run.json`'
    if ($Cmp.Run.Length -gt 0) { $runTxt = Format-Span $Cmp.Run }
    [void]$sb.Append('- Other run: ' + $runTxt + ' (' + (Format-TourVerdict $Cmp.Model) + ")`n")
    if (($null -eq $This) -or (-not $This.Present)) { [void]$sb.Append("- This run has no memory tour: nothing to compare`n"); return $sb.ToString() }
    if (-not $Cmp.Model.Present) { [void]$sb.Append("- The other run has no memory tour: nothing to compare`n"); return $sb.ToString() }
    [void]$sb.Append("`n| Step | Metric | This run | Other run | Difference | Unit |`n|---|---|---|---|---|---|`n")
    $idx = @{}
    foreach ($r in $Cmp.Model.Rows) { $idx[$r.Step + '|' + $r.Metric] = $r }
    $metricNames = New-Object System.Collections.Generic.List[string]
    foreach ($sp in $script:TourRows) { $metricNames.Add($sp.N) }
    foreach ($dr in $script:DevRows) { $metricNames.Add($dr.N) }
    foreach ($r in $This.Rows) {
        if (-not $metricNames.Contains($r.Metric)) { continue }
        $st = $r.Step.Substring($script:TourStep.Length + 1)
        $other = $null
        if ($idx.ContainsKey($r.Step + '|' + $r.Metric)) { $other = $idx[$r.Step + '|' + $r.Metric] }
        $a = $r.Median
        $b = $script:NoData
        if ($null -ne $other) { $b = $other.Median }
        $d = ''
        $wThis = [string]$This.Withheld[$st]
        $wOther = [string]$Cmp.Model.Withheld[$st]
        if (($wThis -ne '') -or ($wOther -ne '') -or ($r.Kind -eq 'notvalid') -or (($null -ne $other) -and ($other.Kind -eq 'notvalid'))) { $d = $script:NotValid }
        elseif (($r.Kind -eq 'data') -and ($null -ne $other) -and ($other.Kind -eq 'data')) {
            $d = Format-Num ([double]::Parse($a, $script:Inv) - [double]::Parse($b, $script:Inv))
        }
        elseif (($r.Kind -eq 'nodata') -or ($null -eq $other) -or ($other.Kind -eq 'nodata')) { $d = $script:NoData }
        else { $d = $script:NotAvail }
        [void]$sb.Append('| ' + (Format-Span $r.Step) + ' | ' + $r.Metric + ' | ' + $a + ' | ' + $b + ' | ' + $d + ' | ' + $r.Unit + " |`n")
    }
    return $sb.ToString()
}

function Write-SummaryPair {
    # Writes summary.csv and summary.md into the folder (the same refusal as Invoke-Main: an existing link or folder = exit 3).
    param([string]$RunPath, [string]$Csv, [string]$Md, [string]$Result, [int]$Code)
    $mdPath = Join-Path $RunPath 'summary.md'
    $csvPath = Join-Path $RunPath 'summary.csv'
    foreach ($target in @($mdPath, $csvPath)) {
        $item = Get-Item -LiteralPath $target -Force -ErrorAction SilentlyContinue
        if ($null -ne $item) {
            if ((($item.Attributes -band [System.IO.FileAttributes]::ReparsePoint) -ne 0) -or $item.PSIsContainer) {
                Write-Host ('refused: ' + (Split-Path -Leaf $target) + ' exists and is a link or a folder')
                Write-Host 'RESULT: REFUSED TO WRITE (exit 3)'
                return 3
            }
        }
    }
    foreach ($target in @($mdPath, $csvPath)) {
        if (Test-Path -LiteralPath $target) { Remove-Item -LiteralPath $target -Force }
    }
    Write-Utf8 $csvPath $Csv
    Write-Utf8 $mdPath $Md
    Write-Host $mdPath
    Write-Host $Result
    return $Code
}

function Format-RowsCsv {
    # The csv text of rows (the same columns and cell rules as Invoke-Main).
    param($Rows)
    $csv = New-Object System.Text.StringBuilder
    [void]$csv.Append("step,metric,n,median,min,max,unit,note,files`n")
    foreach ($r in $Rows) {
        $cells = @((Protect-Csv $r.Step), (Protect-Csv $r.Metric), $r.N, $r.Median, $r.Min, $r.Max, (Protect-Csv $r.Unit), (Protect-Csv $r.Note), (Protect-Csv $r.Files))
        $out = New-Object System.Collections.Generic.List[string]
        foreach ($cell in $cells) { $out.Add((Format-CsvCell ([string]$cell))) }
        [void]$csv.Append(($out.ToArray() -join ',') + "`n")
    }
    return $csv.ToString()
}

function Invoke-Hand {
    # -Hand: the folder of the 10-minute hand test: meminfo-hand-<read>-app.txt (+ optional -renderer.txt), no run.json. The rows of
    # each read that is there (Step "mem-hand <read>", n = 1); an absent read = no rows; the names are derived, never listed.
    param([string]$RunPath)
    $rows = New-Object System.Collections.Generic.List[object]
    $files = New-Object System.Collections.Generic.List[string]
    $readsFound = 0
    foreach ($rn in $script:HandReads) {
        $appName = 'meminfo-hand-' + $rn + '-app.txt'
        if (-not (Test-Path -LiteralPath (Join-Path $RunPath $appName) -PathType Leaf)) { continue }
        $readsFound++
        $step = 'mem-hand ' + $rn
        $app = Read-MemFile $appName $appName $RunPath
        $rd = [pscustomobject]@{ App = $null; Rend = $null; AppWhy = ''; RendWhy = '' }
        if (-not $app.Ok) { $rd.AppWhy = $app.Why }
        elseif (-not (Test-Same $app.Proc $script:TourPkg)) { $rd.AppWhy = 'the app meminfo file ' + $appName + ' is not of the app package' }
        else { $rd.App = $app }
        $files.Add($appName)
        $rendName = 'meminfo-hand-' + $rn + '-renderer.txt'
        $hasRend = Test-Path -LiteralPath (Join-Path $RunPath $rendName) -PathType Leaf
        if ($hasRend) {
            $files.Add($rendName)
            $rend = Read-MemFile $rendName $rendName $RunPath
            if ($rend.Ok) { $rd.Rend = $rend } else { $rd.RendWhy = $rend.Why }
        }
        foreach ($sp in $script:TourRows) {
            if (($sp.F -eq 'rend') -and (-not $hasRend)) { $rows.Add((New-Row $step $sp.N '' $script:NotAvail $script:NotAvail $script:NotAvail $sp.U 'no renderer file for this read' '' 'optional')); continue }
            $r = Get-MemVal $rd $sp
            $fn = $appName
            if ($sp.F -eq 'rend') { $fn = $rendName }
            if ($r.State -ne 'value') { $rows.Add((New-Row $step $sp.N '' $script:NoData $script:NoData $script:NoData $sp.U $r.Why $fn 'nodata')); continue }
            $v = Format-Num $r.Value
            $rows.Add((New-Row $step $sp.N '1' $v $v $v $sp.U $r.Why $fn 'data'))
        }
    }
    $noData = 0
    foreach ($r in $rows) { if ($r.Kind -eq 'nodata') { $noData++ } }
    $result = 'RESULT: OK'
    $code = 0
    if ($readsFound -eq 0) { $result = 'RESULT: NO DATA - no hand read file in the folder'; $code = 2 }
    elseif ($noData -gt 0) { $result = 'RESULT: NO DATA in ' + $noData.ToString($script:Inv) + ' rows'; $code = 2 }
    $now = Get-Date
    $md = New-Object System.Text.StringBuilder
    [void]$md.Append("# Hand memory test summary`n`n")
    [void]$md.Append("- Folder: the hand test (-Hand; no run.json, the reads meminfo-hand-<read>-app.txt / -renderer.txt)`n")
    [void]$md.Append('- Reads found: ' + $readsFound.ToString($script:Inv) + ' of ' + $script:HandReads.Count.ToString($script:Inv) + "`n")
    [void]$md.Append('- Parsed (PC time): ' + $now.ToString('yyyy-MM-dd HH:mm:ss', $script:Inv) + "`n`n")
    [void]$md.Append($result + "`n`n")
    [void]$md.Append("| Step | Metric | n | Median | Min | Max | Unit | Note | Files |`n")
    [void]$md.Append("|---|---|---|---|---|---|---|---|---|`n")
    foreach ($r in $rows) {
        $cells = @((Format-Span $r.Step), $r.Metric, $r.N, $r.Median, $r.Min, $r.Max, $r.Unit, (Format-Span $r.Note), (Format-Span (Format-MdFiles $r.Files)))
        $out = New-Object System.Collections.Generic.List[string]
        foreach ($cell in $cells) { $out.Add((Format-MdCell ([string]$cell))) }
        [void]$md.Append('| ' + ($out.ToArray() -join ' | ') + " |`n")
    }
    [void]$md.Append("`nReading rules`n`n")
    foreach ($l in $script:TourReadingRules) { [void]$md.Append($l + "`n") }
    [void]$md.Append("`nEvery row is one read (n = 1); an absent read has no rows; the renderer rows are n/a for a read without a renderer file.`n")
    [void]$md.Append("`nFiles`n`n")
    if ($files.Count -eq 0) { [void]$md.Append("- (none)`n") }
    foreach ($f in $files) { [void]$md.Append('- ' + (Format-Span $f) + "`n") }
    return (Write-SummaryPair $RunPath (Format-RowsCsv $rows) $md.ToString() $result $code)
}

# ---------------------------------------------------------------------------------------------------------------
# Output
# ---------------------------------------------------------------------------------------------------------------
function Format-MdCell {
    param([string]$Text)
    return ($Text -replace '\|', '/')
}

function Format-MdFiles {
    param([string]$Files)
    if ([string]::IsNullOrEmpty($Files)) { return '' }
    $parts = $Files.Split(' ')
    if ($parts.Length -le 2) { return $Files }
    return ($parts[0] + ' .. ' + $parts[$parts.Length - 1] + ' (' + $parts.Length.ToString($script:Inv) + ' files)')
}

function Format-CsvCell {
    param([string]$Text)
    if ($null -eq $Text) { return '' }
    if ($Text.IndexOfAny([char[]]@(',', '"', "`r", "`n")) -ge 0) { return ('"' + $Text.Replace('"', '""') + '"') }
    return $Text
}

function Protect-Csv {
    # Spreadsheet formula injection: a text cell that starts with = + - @ gets a leading apostrophe.
    param([string]$Text)
    if ([string]::IsNullOrEmpty($Text)) { return '' }
    if ('=+-@'.IndexOf($Text[0]) -ge 0) { return ("'" + $Text) }
    return $Text
}

function Write-Utf8 {
    param([string]$Path, [string]$Text)
    [System.IO.File]::WriteAllText($Path, $Text, $script:Utf8NoBom)
}

# ---------------------------------------------------------------------------------------------------------------
# Main
# ---------------------------------------------------------------------------------------------------------------
function Invoke-Main {
    $runPath = $ExecutionContext.SessionState.Path.GetUnresolvedProviderPathFromPSPath($RunDir)
    if (-not (Test-Path -LiteralPath $runPath -PathType Container)) {
        Write-Host ('run folder not found: ' + $RunDir)
        Write-Host 'RESULT: RUN.JSON UNUSABLE (exit 3)'
        return 3
    }
    # Batch memtour: -Hand reads the hand-test folder (no run.json); -Compare is for a tour only.
    if ($Hand -and ($Compare -ne '')) {
        Write-Host 'usage: -Compare cannot be combined with -Hand'
        Write-Host 'RESULT: USAGE ERROR (exit 3)'
        return 3
    }
    if ($Hand) { return (Invoke-Hand $runPath) }

    # --- the manifest -----------------------------------------------------------------------------------------
    $manifestPath = Join-Path $runPath 'run.json'
    $m = $null
    $problem = ''
    if (-not (Test-Path -LiteralPath $manifestPath -PathType Leaf)) { $problem = 'run.json is missing' }
    else {
        try { $m = (Read-TextFile $manifestPath) | ConvertFrom-Json }
        catch { $problem = 'run.json cannot be read as JSON' }
    }
    if (($problem -eq '') -and (($null -eq $m) -or ($m -isnot [System.Management.Automation.PSCustomObject]))) { $problem = 'run.json is not a JSON object' }
    if ($problem -eq '') {
        $schema = Get-Num (Get-Prop $m 'schema')
        if (($null -eq $schema) -or ($schema -ne 1)) { $problem = 'run.json has no schema 1' }
        elseif ($null -eq $m.PSObject.Properties['stepsRequested']) { $problem = 'run.json has no stepsRequested' }
        elseif ($null -eq (Get-Num (Get-Prop $m 'repeats'))) { $problem = 'run.json has no valid repeats' }
    }
    if ($problem -ne '') {
        Write-Host ($problem + ' in ' + $RunDir)
        Write-Host 'RESULT: RUN.JSON UNUSABLE (exit 3)'
        return 3
    }

    $repeats = [long][Math]::Floor((Get-Num (Get-Prop $m 'repeats')))
    if (($repeats -lt 1) -or ($repeats -gt 50)) {
        Write-Host 'run.json has repeats outside 1..50'
        Write-Host 'RESULT: RUN.JSON UNUSABLE (exit 3)'
        return 3
    }
    $finished = ((Get-Prop $m 'finished') -is [bool]) -and ((Get-Prop $m 'finished') -eq $true)

    # --- steps, reps -------------------------------------------------------------------------------------------
    $steps = New-Object System.Collections.Generic.List[string]
    foreach ($s in @(Get-Prop $m 'stepsRequested')) {
        if ($null -eq $s) { continue }
        $name = [string]$s
        if (-not $steps.Contains($name)) { $steps.Add($name) }
    }
    # Batch fixb3 (item 4): a run with -HistorySeed (run.json historySeed): the step history is read from the reps named history-seed-kNN.
    $histSeedK = Get-HistorySeedIndex $m
    if (($histSeedK -ge 0) -and $steps.Contains('history')) { $steps[$steps.IndexOf('history')] = 'history-seed-k' + $histSeedK.ToString('00', $script:Inv) }
    $reps = New-Object System.Collections.Generic.List[object]
    foreach ($r in @(Get-Prop $m 'reps')) { if ($null -ne $r) { $reps.Add($r) } }
    $memEntries = New-Object System.Collections.Generic.List[object]
    foreach ($r in @(Get-Prop $m 'memory')) { if ($null -ne $r) { $memEntries.Add($r) } }

    # The switch state (batch perfb1toggle) is judged BEFORE any row is computed: in a run with flags.asked whose state is
    # not proven or differs, no number is shown. The reps and the memory entries are emptied, so every metric row takes the
    # existing "no data" form (a run that stopped before its steps looks the same).
    $fs = Get-FlagsStatus $m $reps $runPath
    # Batch memtour: with -Flags, a [FLAGS] line of another state in a pull of the tour = the state differs (exit 4).
    $tourObj = Get-Prop $m 'memTour'
    if (($null -ne $tourObj) -and ($fs.Mode -eq 'asked') -and ($fs.Problem -eq '')) {
        $tourDiff = Get-TourFlagsDiffer $tourObj $fs.Asked $runPath
        if ($tourDiff -ne '') { $fs.Problem = 'differs'; $fs.Logged = $tourDiff }
    }
    $withheld = (($fs.Mode -eq 'asked') -and ($fs.Problem -ne ''))
    if ($withheld) { $reps.Clear(); $memEntries.Clear() }

    # -RunDir time reference: parse time. t0 chain in manifest order (a New Year in the middle keeps its order).
    $now = Get-Date
    $t0s = New-Object 'System.Collections.Generic.List[object]'
    $t0Why = New-Object 'System.Collections.Generic.List[string]'
    $prev = $null
    for ($i = 0; $i -lt $reps.Count; $i++) {
        $text = Get-Prop $reps[$i] 't0'
        $repText = [string](Get-Prop $reps[$i] 'rep')
        $dt = $null
        $why = ''
        if (($null -eq $text) -or ([string]$text -eq '')) { $why = 'rep ' + (Format-Safe $repText 10) + ': no t0 in run.json' }
        else {
            $dt = Convert-T0 ([string]$text) $prev $now
            if ($null -eq $dt) { $why = 'rep ' + (Format-Safe $repText 10) + ': t0 not readable' }
        }
        if ($null -ne $dt) { $prev = $dt }
        $t0s.Add($dt)
        $t0Why.Add($why)
    }

    # Contexts for the reps of requested steps, keyed "step|rep".
    $repCtx = New-Object System.Collections.Hashtable -ArgumentList ([StringComparer]::Ordinal)
    $stepRepCount = New-Object System.Collections.Hashtable -ArgumentList ([StringComparer]::Ordinal)
    for ($i = 0; $i -lt $reps.Count; $i++) {
        $e = $reps[$i]
        $step = [string](Get-Prop $e 'step')
        if (-not $stepRepCount.ContainsKey($step)) { $stepRepCount[$step] = 0 }
        $stepRepCount[$step] = $stepRepCount[$step] + 1
        # Batch photo1a: the reps of open-seed carry per-index step names; they count when open-seed was requested.
        if ((-not $steps.Contains($step)) -and (-not ((Test-OpenSeedName $step) -and $steps.Contains('open-seed')))) { continue }
        $def = Get-StepDef $step
        if (($null -eq $def) -or ($def.Kind -ne 'reps')) { continue }
        $repNum = Get-Num (Get-Prop $e 'rep')
        if ($null -eq $repNum) { continue }
        $repText = ([long][Math]::Floor($repNum)).ToString($script:Inv)
        $upper = $null
        for ($j = $i + 1; $j -lt $reps.Count; $j++) {
            if ($null -ne $t0s[$j]) { $upper = $t0s[$j]; break }
        }
        $repCtx[$step + '|' + $repText] = New-RepCtx $e $step $repText $t0s[$i] $t0Why[$i] $upper $runPath
    }

    # --- rows --------------------------------------------------------------------------------------------------
    $rows = New-Object System.Collections.Generic.List[object]
    $stepList = New-Object System.Collections.Generic.List[string]
    foreach ($s in $steps) { $stepList.Add($s) }
    # -KillRenderer is a switch of the driver, not a step: show it when the manifest has such a rep.
    if ((-not $stepList.Contains('killrenderer')) -and $stepRepCount.ContainsKey('killrenderer')) { $stepList.Add('killrenderer') }
    # Batch memtour: the tour is shown when run.json has memTour, also when mem-tour is not in stepsRequested.
    if (($null -ne $tourObj) -and (-not $stepList.Contains($script:TourStep))) { $stepList.Add($script:TourStep) }
    $tour = $null
    # Batch walktools2 (item 2): the facts lines of the cold start watch (only a run that asked for the step prints them).
    $watchRan = $false
    $watchFacts = @()

    foreach ($step in $stepList) {
        if (Test-Same $step $script:TourStep) {
            # Batch memtour: the rows of the tour, state by state (Get-TourModel).
            $tour = Get-TourModel $m $runPath $fs $withheld
            foreach ($trow in $tour.Rows) { $rows.Add($trow) }
            continue
        }
        $safeStep = Format-Safe $step 40
        $def = Get-StepDef $step
        if ($null -eq $def) {
            # An unknown requested step is a "no data" row: nothing was measured for it.
            $rows.Add((New-Row $safeStep 'unknown step' '' $script:NoData $script:NoData $script:NoData '' 'not a known step' '' 'nodata'))
            continue
        }
        $step = Get-StepKey $step
        if ($def.Kind -eq 'coldwatch') {
            # Batch walktools2 (item 2): five count rows over the reps of the step (Get-WatchRows), and one facts line per start that was not proven.
            $wr = Get-WatchRows $m $reps $t0s $t0Why $repeats $runPath
            foreach ($wrow in $wr.Rows) { $rows.Add($wrow) }
            $watchRan = $true
            $watchFacts = @($wr.Facts)
            continue
        }
        if ($def.Kind -eq 'open-seed') {
            # Batch photo1a: per index k of run.json seedIndex, the warm rows (n = repeats) and then the cold rows (n = 1).
            $seedIdx = @(Get-SeedIndexes $m)
            if ($seedIdx.Count -eq 0) {
                $osNote = 'no seedIndex in run.json'
                for ($i = $reps.Count - 1; $i -ge 0; $i--) {
                    if (Test-Same ([string](Get-Prop $reps[$i] 'step')) 'open-seed') {
                        $osNote = 'status ' + (Format-Safe ([string](Get-Prop $reps[$i] 'status')) 20)
                        $osNt = Format-Safe ([string](Get-Prop $reps[$i] 'note')) 80
                        if ($osNt.Length -gt 0) { $osNote = $osNote + '; ' + $osNt }
                        break
                    }
                }
                $rows.Add((New-Row $step 'seed chats' '' $script:NoData $script:NoData $script:NoData '' $osNote '' 'nodata'))
                continue
            }
            foreach ($seedK in $seedIdx) {
                $nnK = ([int]$seedK).ToString('00', $script:Inv)
                $labelK = 'open-seed k=' + ([int]$seedK).ToString($script:Inv)
                foreach ($cold in @($false, $true)) {
                    $sk = 'open-seed-k' + $nnK
                    $countK = $repeats
                    $defsK = $script:OpenSeedWarmDefs
                    if ($cold) { $sk = $sk + '-cold'; $countK = 1; $defsK = $script:OpenSeedColdDefs }
                    $ctxK = New-Object System.Collections.Generic.List[object]
                    if (-not $stepRepCount.ContainsKey($sk)) { $ctxK.Add((New-Ctx 'step' $false $false 'no reps in run.json')) }
                    else {
                        for ($k = 1; $k -le $countK; $k++) {
                            $keyK = $sk + '|' + $k.ToString($script:Inv)
                            if ($repCtx.ContainsKey($keyK)) { $ctxK.Add($repCtx[$keyK]) }
                            else {
                                $labelR = 'rep ' + $k.ToString($script:Inv)
                                $ctxK.Add((New-Ctx $labelR $false $false ($labelR + ': not in run.json')))
                            }
                        }
                    }
                    foreach ($dK in $defsK) { $rows.Add((Get-DataRow $labelK $dK $ctxK.ToArray())) }
                }
            }
            continue
        }
        if ($def.Kind -eq 'info-kill') {
            $note = 'no reps in run.json'
            for ($i = $reps.Count - 1; $i -ge 0; $i--) {
                if (Test-Same ([string](Get-Prop $reps[$i] 'step')) 'killrenderer') {
                    $st = Format-Safe ([string](Get-Prop $reps[$i] 'status')) 20
                    $nt = Format-Safe ([string](Get-Prop $reps[$i] 'note')) 80
                    $note = 'status ' + $st
                    if ($nt.Length -gt 0) { $note = $note + '; ' + $nt }
                    break
                }
            }
            $rows.Add((New-Row $step 'kill renderer (info only)' '' '' '' '' '' $note '' 'info'))
            continue
        }

        # expected contexts
        $ctxs = New-Object System.Collections.Generic.List[object]
        if ($def.Kind -eq 'mem') {
            $entry = $null
            foreach ($me in $memEntries) {
                if (Test-Same ([string](Get-Prop $me 'phase')) $def.Phase) { $entry = $me }
            }
            $ctxs.Add((New-MemCtx $entry $def.Phase $runPath))
            $defs = $script:MemDefs
        }
        else {
            $count = $repeats
            if ($def.Reps -eq 'one') { $count = 1 }
            if (-not $stepRepCount.ContainsKey($step)) {
                # The run stopped before this step: one placeholder, one note.
                $ctxs.Add((New-Ctx 'step' $false $false 'no reps in run.json'))
            }
            else {
                for ($k = 1; $k -le $count; $k++) {
                    $key = $step + '|' + $k.ToString($script:Inv)
                    if ($repCtx.ContainsKey($key)) { $ctxs.Add($repCtx[$key]) }
                    else {
                        $label = 'rep ' + $k.ToString($script:Inv)
                        $ctxs.Add((New-Ctx $label $false $false ($label + ': not in run.json')))
                    }
                }
            }
            $defs = $def.Defs
        }
        foreach ($d in $defs) {
            $rows.Add((Get-DataRow $step $d $ctxs.ToArray()))
        }
    }

    $noDataRows = 0
    $dataRows = 0
    foreach ($r in $rows) {
        if ($r.Kind -eq 'nodata') { $noDataRows++ }
        elseif ($r.Kind -eq 'data') { $dataRows++ }
    }
    $hook = ((Get-Prop $m 'adbHook') -is [bool]) -and ((Get-Prop $m 'adbHook') -eq $true)
    $resPrefix = 'RESULT: '
    if ($hook) { $resPrefix = 'RESULT: TEST HOOK ' }
    $result = $resPrefix + 'OK'
    $exitCode = 0
    if ($noDataRows -gt 0) {
        $result = $resPrefix + 'NO DATA in ' + $noDataRows.ToString($script:Inv) + ' rows'
        $exitCode = 2
    }
    elseif ($dataRows -eq 0) {
        # Nothing was measured at all (empty stepsRequested, only informational steps): never "OK".
        $result = $resPrefix + 'NO DATA - no step produced a value'
        $exitCode = 2
    }
    # Batch memtour: a tour that is NOT VALID is exit 2.
    if (($null -ne $tour) -and (-not $tour.Valid)) {
        if ($exitCode -eq 0) { $result = $resPrefix + 'TOUR NOT VALID' }
        else { $result = $result + '; the memory tour is NOT VALID' }
        $exitCode = 2
    }
    # The switch state (batch perfb1toggle): a different state is exit 4; an unproven asked state is "no data".
    if ($fs.Problem -eq 'differs') {
        $result = $resPrefix + 'SWITCH STATE DIFFERS from the state asked with -Flags (exit 4)'
        $exitCode = 4
    }
    elseif ($fs.Problem -eq 'badasked') {
        $result = $resPrefix + 'SWITCH STATE NOT VALID: run.json flags.asked is not a state (exit 4)'
        $exitCode = 4
    }
    elseif ($fs.Problem -eq 'nodata') {
        if ($exitCode -eq 0) { $result = $resPrefix + 'NO DATA - the switch state asked with -Flags is not proven' }
        else { $result = $result + '; the switch state asked with -Flags is not proven' }
        $exitCode = 2
    }

    # --- summary.csv -------------------------------------------------------------------------------------------
    $csv = New-Object System.Text.StringBuilder
    [void]$csv.Append("step,metric,n,median,min,max,unit,note,files`n")
    foreach ($r in $rows) {
        $cells = @((Protect-Csv $r.Step), (Protect-Csv $r.Metric), $r.N, $r.Median, $r.Min, $r.Max, (Protect-Csv $r.Unit), (Protect-Csv $r.Note), (Protect-Csv $r.Files))
        $out = New-Object System.Collections.Generic.List[string]
        foreach ($cell in $cells) { $out.Add((Format-CsvCell ([string]$cell))) }
        [void]$csv.Append(($out.ToArray() -join ',') + "`n")
    }

    # --- summary.md --------------------------------------------------------------------------------------------
    $device = Get-Prop $m 'device'
    $app = Get-Prop $m 'app'
    $fld = {
        param($v, [int]$max)
        $t = Format-Safe $v $max
        if ($t.Length -eq 0) { return '`not in run.json`' }
        return (Format-Span $t)
    }
    $ver = (& $fld (Get-Prop $app 'versionName') 40)
    $verCode = Format-Safe (Get-Prop $app 'versionCode') 20
    if ($verCode.Length -gt 0) { $ver = $ver + ' (' + (Format-Span $verCode) + ')' }
    $md = New-Object System.Text.StringBuilder
    [void]$md.Append("# Device walk summary`n`n")
    if ($hook) { [void]$md.Append("TEST HOOK RUN - adb was replaced, these are NOT device numbers`n`n") }
    if (-not $finished) { [void]$md.Append("RUN NOT FINISHED`n`n") }
    [void]$md.Append('- Run: ' + (& $fld (Get-Prop $m 'run') 60) + "`n")
    [void]$md.Append('- Mode: ' + (& $fld (Get-Prop $m 'mode') 60) + "`n")
    [void]$md.Append('- Device model: ' + (& $fld (Get-Prop $device 'model') 60) + "`n")
    [void]$md.Append('- Android release: ' + (& $fld (Get-Prop $device 'release') 60) + "`n")
    [void]$md.Append('- App: ' + (& $fld (Get-Prop $app 'package') 60) + ', version ' + $ver + "`n")
    [void]$md.Append('- Repeats: ' + $repeats.ToString($script:Inv) + "`n")
    [void]$md.Append('- Refresh: ' + (& $fld (Get-Prop $device 'refresh') 60) + "`n")
    $dnd = Format-Safe (Get-Prop $device 'dnd') 20
    if ($dnd.Length -eq 0) { $dnd = 'unknown' }
    [void]$md.Append('- Do not disturb: ' + (Format-Span $dnd) + "`n")
    if ($fs.Problem -eq 'differs') { [void]$md.Append('- Switch state: DIFFERS - asked ' + (Format-Span $fs.Asked) + ' with -Flags, the app logged ' + (Format-Span $fs.Logged) + " (the run is not OK, exit 4)`n") }
    elseif ($fs.Problem -eq 'badasked') { [void]$md.Append("- Switch state: not valid (run.json flags.asked is not a state; the run is not OK, exit 4)`n") }
    elseif ($fs.Problem -eq 'nodata') { [void]$md.Append('- Switch state: not read (asked ' + (Format-Span $fs.Asked) + ' with -Flags, but ' + $fs.Why + ': the state is NOT proven)' + "`n") }
    elseif ($fs.Mode -eq 'asked') { [void]$md.Append('- Switch state: ' + (Format-Span $fs.Logged) + " (asked with -Flags; proven by the app's own [FLAGS] line)`n") }
    elseif ($fs.Mixed.Count -gt 1) { [void]$md.Append('- Switch state: mixed (no -Flags; the logs of this run hold more than one state: ' + (($fs.Mixed | ForEach-Object { Format-Span $_ }) -join '; ') + ")`n") }
    elseif ($fs.Logged -ne '') { [void]$md.Append('- Switch state: ' + (Format-Span $fs.Logged) + " (no -Flags; read from the app's own [FLAGS] line)`n") }
    else { [void]$md.Append("- Switch state: not read (no -Flags, and the run pulled no [FLAGS] line)`n") }
    if ($fs.Stop -ne '') { [void]$md.Append('- Switch run stopped: ' + $fs.Stop + "`n") }
    if ($withheld) { [void]$md.Append('- Numbers withheld: the switch state asked with -Flags is not proven or differs, so this run shows no number (every metric row is no data)' + "`n") }
    [void]$md.Append('- Parsed (PC time): ' + $now.ToString('yyyy-MM-dd HH:mm:ss', $script:Inv) + "`n`n")
    if (Test-Same $dnd 'off') { [void]$md.Append("Note: Do not disturb was off - a notification of another app can be in a screenshot`n`n") }
    [void]$md.Append($result + "`n`n")
    if ($null -ne $tour) {
        [void]$md.Append((Format-TourVerdict $tour) + "`n`n")
        if ($tour.Tap -ne '') { [void]$md.Append('Photo tap of the tour: `' + $tour.Tap + '`' + "`n`n") }
    }
    [void]$md.Append("| Step | Metric | n | Median | Min | Max | Unit | Note | Files |`n")
    [void]$md.Append("|---|---|---|---|---|---|---|---|---|`n")
    foreach ($r in $rows) {
        $cells = @((Format-Span $r.Step), $r.Metric, $r.N, $r.Median, $r.Min, $r.Max, $r.Unit, (Format-Span $r.Note), (Format-Span (Format-MdFiles $r.Files)))
        $out = New-Object System.Collections.Generic.List[string]
        foreach ($cell in $cells) { $out.Add((Format-MdCell ([string]$cell))) }
        [void]$md.Append('| ' + ($out.ToArray() -join ' | ') + " |`n")
    }
    if ($null -ne $tour) {
        [void]$md.Append("`nReading rules of the memory tour`n`n")
        foreach ($l in $script:TourReadingRules) { [void]$md.Append($l + "`n") }
    }
    # Batch tourfix: the table "Log pulls (the tour)" ('' when no state of the tour has pulls).
    if ($null -ne $tour) { [void]$md.Append((Format-TourPulls $tour)) }
    if ($Compare -ne '') { [void]$md.Append((Format-TourCompare $tour (Get-TourCompare $Compare))) }
    [void]$md.Append("`nEvery metric is one value per rep (median / min / max over the reps); times are the phone clock.`n`n")
    [void]$md.Append("Legend`n`n")
    $legend = @(
        '- am TotalTime: `am start -W` TotalTime, from run.json (am.totalTime).',
        '- start -> first shell boot: own stamp of the first `[P1] shell boot <name> load=` line minus the rep t0.',
        '- first shell boot load=: the `load=` of that line.',
        '- start -> boot hold released: own stamp of the first `[P1] boot hold ms= why=` line minus t0; boot hold ms= is its `ms=`.',
        '- intent -> present: own stamp of the first `[P1] open singlechatpage present` line minus t0.',
        '- present ms=: the `ms=` of that line (the chat page is visible).',
        '- frames drop / frames max gap: `drop=` / `max=` of the first `[P1] frames open-singlechatpage n= drop= max=` line.',
        '- spare used: `[CDPERF] chat attach spare=1` (a ready spare was used) or `spare=0 why=...`; the note counts the 1s.',
        '- tap -> send dt=: `dt=` of the first `[P1] shell send chat dt=` line with dt >= 0.',
        '- scroll drops / scroll frames n: sums of `drop=` / `n=` over all `[P1] shell scroll <name> ms= n= drop= max=` lines of the rep; scroll max gap: the largest `max=`.',
        '- long tasks: count of `[P1] shell longtask <name> ms=` lines per rep (0 is a real value); longest long task: the largest `ms=` (no value for a rep without such a line).',
        '- app PSS / renderer PSS: `TOTAL PSS:` of the `dumpsys meminfo` file (fallback: first number of the TOTAL row); the sum is both.',
        '- network rows (t0 = phone stamp taken with `svc wifi enable`): wifi on -> first node connected = own stamp of the first `Network client connected to` line minus t0; wifi on -> first Hello = the first `Received Hello:` line (optional). The address after "connected to" is never copied.',
        '- Log files are filtered on the phone to timing lines (`[P1] `, `[CDPERF] `, `Starting Spixi`, `Network client connected to`, `Received Hello`, and the exact state line `[FLAGS] warmidle= sparerearm= sparekeep= noemptydetail=`); an empty file means nothing matched.',
        '- A rep window = lines whose own app stamp is >= the rep t0 and < the t0 of the next rep of the run. "no data" = a required value is missing for some rep; n/a = an optional value that no rep had.',
        '- chat info: t0 = the tap on the chat header; the rows read the first `[P1] open contactdetails present ms=` line, the first `[P1] frames open-contactdetails n= drop= max=` line and `[P1] shell send details dt=`.',
        '- tab-apps / tab-wallet / tab-account: t0 = the tap on the tab; `first=` of the shell line `[P1] shell tab-<name> first=` (ms from the tap to the second frame after the tab is shown, on the tap clock of the shell) and `drop=` / `max=` of `[P1] shell frames-tab-<name>`. Screenshots are taken only on the Chats tab.',
        '- history: t0 = the first swipe to older messages; older pages loaded = number of `[P1] chat load` lines in the rep (C# answers one page request each; at least 3 are required); first swipe -> 3rd page = own stamp of the third such line minus t0; the scroll and long-task rows as for scroll; swipes = from run.json. A visible jump is NOT measured (no log line shows it).',
        '- resume (unchanged since 2026-11-12): the chat tap goes 2 s after the resume. resume-now: at once (after the focus check). resume-3s: after 3 s. Neither new row replaces the resume row.',
        '- scroll-image: the scroll rows in a chat with images (opened by the notification intent with the address of the local key imageChatAddress).',
        '- Switch state: the four digits of the app''s own `[FLAGS] warmidle= sparerearm= sparekeep= noemptydetail=` line (printed re-built, never the raw line). With -Flags the flags pull must show the asked state (none = no data, exit 2) and no pulled log may show another (exit 4).'
    )
    foreach ($l in $legend) { [void]$md.Append($l + "`n") }
    # One note line per filewalk step, only for a step that is in this run (an old run prints none of them).
    $legendNew = [ordered]@{
        'scroll-files'  = '- scroll-files: the chat of the file seed (local key fileChatAddress), opened by the notification intent; t0 = before the intent; the open rows as for chat-intent (no spare, no send row); the scroll and long-task rows count only lines whose own stamp is >= stamp2 (the stamp before the first swipe) from run.json.'
        'scroll-voice'  = '- scroll-voice: the same rows for the chat of the voice seed (local key voiceChatAddress).'
        'scroll-photos' = '- scroll-photos: the same rows for the chat of the photo seed (local key photoChatAddress).'
        'viewer'        = '- viewer: t0 = the tap on the photo tile in the image chat; tap -> viewimage sent dt= = `dt=` of the first `[P1] shell send viewimage` line with dt >= 0; tap -> viewer shown first= = `first=` of the first `[P1] shell overlay-open` line with first >= 0 (-1 = no tap seen = no value); viewer frames = `drop=` / `max=` of the first `[P1] shell frames-overlay-open` line; close frames = the first `[P1] shell frames-overlay-close` line from stamp2 (the BACK) on.'
        'downloads'     = '- downloads: t0 = the tap on Downloads in the Account tab; tap -> loaddownloads sent dt= = `dt=` of the first `[P1] shell send loaddownloads` line with dt >= 0; tap -> list shown first= = `first=` of the first `[P1] shell subscreen-open` line with first >= 0; list frames = `drop=` / `max=` of the first `[P1] shell frames-subscreen-open` line; the scroll and long-task rows (`shell scroll` / `shell longtask` lines) count only lines from stamp2 (the first swipe) on.'
        'open-seed'     = '- open-seed k=<k>: the dev-seed chat of index k (0 = Seed 01), opened by the notification intent (address derived by the script); t0 = before the intent; the warm rows (n = repeats) come first, then the same rows prefixed `cold ` (one rep, after a proven restart of the app). intent -> present / present ms= / attach spare= as for chat-intent (required). Optional rows (n/a on a build without the line, never exit 2): onload-main ms= = `ms=` of the first `[P1] chat onload-main` line; read ms= / passes / rows = the first `[P1] chat read` line; batch json= = `json=` of the first `[CDPERF] chat batch` line; shell paint= / glass= = the first `[CDPERF] chat-shell n=` line; media thumbs / hit / pre / voice / vpre = the first `[P1] chat media` line (written once, 2 s after the present).'
        'mem-photos'    = '- mem-photos: the app and renderer PSS read last (after open-seed), as mem-end.'
        'mem-tour'      = '- mem-tour <state> (s0 fresh start, s1 30 text-chat opens, s2 the photo chat to its top + the viewer opens, s3 trim in the foreground, s4 60 s in the background, s4t after the background trim, s5 the forced collection): per state 3 `dumpsys meminfo` reads of the app (and of the confirmed renderer); median / min / max over the 3 reads, a value needs all 3. Table rows by their label and column (Pss Total, Private Dirty, SwapPss Dirty, Heap Alloc); Code Pss, TOTAL PSS / SWAP PSS / RSS and WebViews from the App Summary and Objects. dev rows (optional, n/a when absent): the last valid `[P1] mem tag=<state>` line of the state pull (n = 1; s4t has none). Gate rows: chat opens (run.json), read rows / media thumbs (the last `[P1] chat read` / `[P1] chat media` line of the open pull), page requests / viewer opens (the `[P1] shell send loadmore` / `[P1] shell send viewimage` lines of the s2 pull); each must equal its run.json field. A failed gate withholds its state and every later state (`not valid`); a NOT VALID tour is exit 2.'
        'coldstart-watch' = '- coldstart-watch: COUNTS over the reps (n = the reps asked; median = min = max = the count). Per rep: am force-stop, the idle, logcat -c, t0 + `am start -W`, pidof at once (the pid of the start), the fixed wait (run.json coldstartWatch.waitSec), stamp2 + pidof, the focus check. starts = the reps; in front after <n> s = exactly one pid after the wait, the pid of the start, and our app in front (proven); a start that was not proven is read from its events pull (only times, pids, tags and numeric fields; an event counts only when its own time is >= t0 and <= stamp2 + 60 s and its pid is the pid of the start, or with no pid read a pid that an `am_proc_start` of the package in the window names) and its app log: not in front, process alive = the pid of the start is among the pids after the wait, not in front, and no `am_proc_died` / `am_kill` / `killinfo` of it; ends with a kill = an `am_kill` or `killinfo` of that pid; ends with no kill = an end with no kill (with a pid: the pid is gone after the wait or an `am_proc_died` of it; with no pid read: an `am_proc_died` of a started pid). A not-proven start whose evidence is missing, failed or holds no `am_proc_start` of the start, a start with no pid read and no end event, and a start whose pid and another pid are there after the wait with the app in front = "no data" in every row (exit 2).'
    }
    foreach ($k in $legendNew.Keys) {
        if ($stepList.Contains([string]$k)) { [void]$md.Append($legendNew[$k] + "`n") }
    }
    if ($histSeedK -ge 0) {
        [void]$md.Append('- history-seed-k' + $histSeedK.ToString('00', $script:Inv) + ': history on the dev-seed chat of index ' + $histSeedK.ToString($script:Inv) + ' (-HistorySeed; the address is derived by the script), after a proven restart of the app in every rep; t0 = the first swipe to older messages; the swipes stop at the FIRST page request (a seed chat has ONE older page), so older pages loaded needs one `[P1] chat load` line AND pages >= 1 in run.json, and first swipe -> 1st page is the stamp of the first `[P1] chat load` line after the first `[P1] chat loadmore in` line when that C# line is in the log, else of the first `[P1] chat load` line of the rep when the rep holds a `[P1] shell send loadmore` line and as many `[P1] chat load` lines as send lines (the send line is the proof of the request; the shell line reaches the log after the C# answer, so its stamp is not an order; another number of loads cannot be paired = no data), else no data, minus t0 (history asks for three pages); a rep with no page line, or with pages 0 / missing in run.json (the driver counted no page request) = "no data" in EVERY row of the step (the scroll, long-task and swipes rows too: such a rep may have hit historyMaxSwipes); the scroll and long-task rows as for history.' + "`n")
    }
    # Batch walktools (item 3): the note of the per-page rows, printed only when one of them has a value (a run without the new lines prints none).
    $pageNote = $false
    foreach ($r in $rows) { if (($r.Kind -eq 'data') -and $r.Metric.StartsWith('page ', [StringComparison]::Ordinal)) { $pageNote = $true } }
    if ($pageNote) {
        [void]$md.Append('- page <k> rows (history pages 1..3, history-seed page 1; optional, n/a when the line is absent; page k = the k-th line of its kind in the rep, only when the lines of that kind and the `[P1] shell send loadmore` lines are equal in number): insert rows / mode=insert (1 = the word `insert`, 0 = any other word; the note counts the 1s) / build / swap / fix / fade / ms= = the `[P1] shell older insert` line; frames n / max = the `[P1] shell older frames` line; C# loadmore in -> push = the k-th `[P1] chat older push` stamp minus the k-th `[P1] chat loadmore in` stamp; read passes / window / ms= / flush = the `[P1] chat older read` line; push n / json= / build= = the `[P1] chat older push` line.' + "`n")
    }
    if ($watchRan) {
        # Batch walktools2 (item 2): one line per start that was not proven; numbers and fixed words only (Get-WatchRep), never a raw line.
        [void]$md.Append("`nCold start watch: one line per start that was not proven in front (numbers and fixed words only)`n`n")
        if ($watchFacts.Count -eq 0) { [void]$md.Append("- none`n") }
        foreach ($wf in $watchFacts) { [void]$md.Append('- ' + (Format-MdCell ([string]$wf)) + "`n") }
    }
    [void]$md.Append("`nFiles`n`n")
    $seen = New-Object System.Collections.Generic.List[string]
    $fileLines = New-Object System.Collections.Generic.List[string]
    $addFile = {
        param($n, $expected)
        if ($null -eq $n) { return }
        $nm = [string]$n
        if ($nm.Length -eq 0) { return }
        # A manifest name is shown only when it equals the name derived for its own entry; else "(name refused)".
        if (($null -eq $expected) -or (-not (Test-Same $nm $expected))) {
            if (-not $seen.Contains('?invalid')) { $seen.Add('?invalid'); $fileLines.Add('- `(name refused)` missing') }
            return
        }
        if ($seen.Contains($nm)) { return }
        $seen.Add($nm)
        if (Test-Path -LiteralPath (Join-Path $runPath $nm) -PathType Leaf) { $fileLines.Add('- ' + (Format-Span $nm)) }
        else { $fileLines.Add('- ' + (Format-Span $nm) + ' missing') }
    }
    foreach ($r in $reps) {
        $rn = Get-Num (Get-Prop $r 'rep')
        $st = [string](Get-Prop $r 'step')
        & $addFile (Get-Prop $r 'log') (Get-RepFileName $st $rn 'log')
        & $addFile (Get-Prop $r 'shot') (Get-RepFileName $st $rn 'shot')
        # Batch walktools2 (item 2): the events pull of a coldstart-watch rep (no other rep has the key).
        if (Test-Same $st $script:WatchStep) { & $addFile (Get-Prop (Get-Prop $r 'watch') 'events') (Get-WatchFileName $rn 'events') }
    }
    if ($fs.Mode -eq 'asked') { & $addFile $script:FlagsPullName $script:FlagsPullName }
    foreach ($me in $memEntries) {
        $ph = [string](Get-Prop $me 'phase')
        $expA = $null
        $expR = $null
        foreach ($known in @('home', 'end', 'trim', 'photos')) {
            if (Test-Same $ph $known) { $expA = 'meminfo-' + $known + '-app.txt'; $expR = 'meminfo-' + $known + '-renderer.txt' }
        }
        & $addFile (Get-Prop $me 'appFile') $expA
        & $addFile (Get-Prop $me 'rendererFile') $expR
    }
    if ($null -ne $tour) { foreach ($tf in $tour.Files) { & $addFile $tf $tf } }
    if ($fileLines.Count -eq 0) { [void]$md.Append("- (none named in run.json)`n") }
    foreach ($l in $fileLines) { [void]$md.Append($l + "`n") }

    # --- write (only these two files) ------------------------------------------------------------------------
    $mdPath = Join-Path $runPath 'summary.md'
    $csvPath = Join-Path $runPath 'summary.csv'
    foreach ($target in @($mdPath, $csvPath)) {
        $item = Get-Item -LiteralPath $target -Force -ErrorAction SilentlyContinue
        if ($null -ne $item) {
            if ((($item.Attributes -band [System.IO.FileAttributes]::ReparsePoint) -ne 0) -or $item.PSIsContainer) {
                Write-Host ('refused: ' + (Split-Path -Leaf $target) + ' exists and is a link or a folder')
                Write-Host 'RESULT: REFUSED TO WRITE (exit 3)'
                return 3
            }
        }
    }
    foreach ($target in @($mdPath, $csvPath)) {
        if (Test-Path -LiteralPath $target) { Remove-Item -LiteralPath $target -Force }
    }
    Write-Utf8 $csvPath $csv.ToString()
    Write-Utf8 $mdPath $md.ToString()
    Write-Host $mdPath
    Write-Host $result
    return $exitCode
}

$code = 1
try {
    $code = Invoke-Main
}
catch {
    Write-Host ('adb-walk-parse failed: ' + $_.Exception.Message)
    Write-Host 'RESULT: PARSER ERROR (exit 1)'
    $code = 1
}
exit $code
