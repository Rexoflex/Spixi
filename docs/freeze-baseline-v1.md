# The `freeze-v1` tag — the steps and the baseline record (G-1t)

Written by session `freezeprep` (2026-11-29; DECISIONS #2194, #2195). Damir runs § 2 at the freeze call, on the merge commit of
the last train (endgame plan § 1e; no session tags, ★ COMMIT AND PUSH RULE). § 1 is the one-line batch `loglimit` that
comes BEFORE the tag (#2160 (2)). § 3 is the record to fill at the tag; § 4 the rule for walks after it.
Time for Damir: about 5 minutes for § 2, about 2 more for the (PC) rows of § 3.

## 1 · Before the tag: the log limit (batch `loglimit`, the last train — NOT in `freezeprep`)
The checklist row C-1 (`docs/freeze-checklist-v1.md`). It is the LAST change before the tag, so that the walks of the
trains before it keep their rotated logs (#2160 (2) (i)). One file: `Spixi/Meta/Config.cs` (no other file, no pin
edit — gate 23 is written for exactly this flip). One app comment goes stale with it, `Spixi/Utils/Utils.cs:453`
("`maxLogCount` is 5"): change it in the same batch (a comment only) or leave it to the stage-2 comment work.

| | Line (at `b812b7a2`) | Text before | Text after |
|---|---|---|---|
| 1 | `:86` (the first line of the docblock above `maxLogCount`) | `        /* ★ RELEASE BLOCKER — REDUCE TO 1 BEFORE LAUNCH (Damir, 2026-08-22: "yes raise it` | `        /* The released log count: Logging.start rolls the log on every launch, so 1 keeps` |
| 2 | `:87` | `         * for now. but remember to reduce before we launch").` | `         * exactly one previous session (5 is the development value).` |
| 3 | `:105` | `        public static int maxLogCount = 5;` | `        public static int maxLogCount = 1;` |

Find each line by its text (the numbers move if `Config.cs` changes before then). The rest of the docblock stays
(gate 23's second row needs the paragraph "THE PIN CONTRACT"); the new first line must not hold the words
"RELEASE BLOCKER". The file keeps its line count (R6 n/a: 2 + 1 lines replaced, none added).

What gate 23 of the smoke prints (`scripts/smoke-test.mjs`, the row that starts `★★ gate 23 THE CONTRACT AS A PAIR`):
- before (today): `✓ ★★ gate 23 THE CONTRACT AS A PAIR: maxLogCount is 5 and the RELEASE BLOCKER marker is present on the docblock's first line. …`
- after the edit: `✓ ★★ gate 23 THE CONTRACT AS A PAIR: maxLogCount is 1 and the RELEASE BLOCKER marker is absent from the docblock's first line. …`
- the illegal pairs fail (the row turns ✗): the value 1 with the marker still on the first line; the marker removed
  with the value still 5; any other value (3, 7, 10). The rows `★ gate 23: Config.cs states the contract …` and
  `★★ gate 23 THE NEGATIVE …` stay ✓ unchanged.
- the smoke count does not change (the same rows). Checked by `freezeprep` in a scratch copy of `b812b7a2` with the three
  lines replaced: gate 23's logic (copied from the pin) reads the legal pair (1, no marker) and finds the contract
  paragraph; `pins-s14/a1-backup-back` (it models the log roll with the value) stays green (2 / 2). The full smoke of
  the `loglimit` tree is that batch's own run.

## 2 · The tag (Damir, PowerShell, one line at a time, no `&&`)
On the PC clone. `<merge>` = the merge commit of the last train on `redesign/frontend` (the one CI is green on).

```powershell
cd "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Spixi"; git fetch origin
cd "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Spixi"; git ls-remote --tags origin
```
Expected: no line ends in `refs/tags/freeze-v1` and no line ends in `refs/tags/pre-strip` (both names must be free,
G-1t). If one exists: STOP and tell the main chat (never move or delete a tag).

```powershell
cd "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Spixi"; git log -1 --format="%H %s" origin/redesign/frontend
```
Expected: the hash and the message of `<merge>` ("Merge pull request #<n> from Rexoflex/work/<last train>").

```powershell
cd "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Spixi"; git tag -a freeze-v1 <merge> -m "freeze-v1"
cd "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Spixi"; git push origin freeze-v1
cd "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Spixi"; git ls-remote --tags origin "freeze-v1*"
```
Expected: two lines — `<tag object> refs/tags/freeze-v1` and `<merge> refs/tags/freeze-v1^{}`; the hash of the `^{}`
line is `<merge>`. (With the bare name `freeze-v1`, without the `*`, git prints only the first line: the pattern is
matched against the end of the ref name.)

## 3 · The baseline to record at the tag (fill in; the `b812b7a2` column is for comparison only)
Who fills what: the rows marked **(twin)** are filled by the main chat or a cloud session in the cloud twin (`npm ci`,
`../Ixian-Core` @ `097341a`, `TZ=America/Los_Angeles`, a .NET SDK for CSH) on a clone checked out at the tag — or read
from `redesign-ci` — first its run on the push of `<merge>` to `redesign/frontend` (the exact tagged tree), else its run on
the pull request of the last train (job "smoke + CSH + gates": the last line of its smoke log, the CSH line, the two
`--check` steps). Damir runs only the rows marked **(PC)**: PowerShell, one line at a time, on the PC
clone after `cd "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Spixi"; git checkout freeze-v1` (and back
with `cd "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Spixi"; git checkout redesign/frontend`).

| What | How | At `b812b7a2` (freezeprep base) | At `freeze-v1` |
|---|---|---|---|
| HEAD (PC) | `cd "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Spixi"; git rev-parse "freeze-v1^{commit}"` (quoted: PowerShell reads a bare `{}` as a script block) | `b812b7a282c5a457805ad6dd779517fbf35eedf2` | |
| Smoke (twin) | the last line: `smoke test CLEAN — <n> pass` (0 failures, no KNOWN row; since `freezeprep`) | `BASELINE OK — 7657 pass / the 2 KNOWN` (before `freezeprep`) | |
| CSH (twin) | `node scripts/run-csh.mjs` → `CSH pass=<n> fail=0` | 967 (train 2) | |
| Size (app C#) (twin) | `node scripts/size-count.mjs --rev freeze-v1` (reads git objects only) — files · code · comment · blank · store-compiled · switches · files over 1,500 lines | 248 files · 64,791 code · 21,803 comment · 6,152 blank · store-compiled 62,328 · switches 48 · over 1,500 lines: 10 (parse errors 5) | |
| Size (src) (twin) | the same command — files · code · comment · blank | 207 files · 58,445 code · 26,139 comment · 3,847 blank | |
| Built shells (PC) | the first command of § 3b (one line per shell: the hash and the file name) | § 3a | |
| Bundle (PC) | the second and third commands of § 3b | `DE9C827315906DDB3FCB819FCD0739E58725831F6B2F689290BACF493397467A` · 2,240,979 bytes | |
| Gate 23 (twin) | the gate-23 row of the smoke log | `maxLogCount is 5 … present` | (expected: `maxLogCount is 1 … absent`) |
| `build-shells --check` · `build-locales --check` (twin) | `node scripts/build-shells.mjs --check` · `node scripts/build-locales.mjs --check` | ✓ · ✓ | |

### 3b · The (PC) commands (PowerShell, one line at a time)
```powershell
cd "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Spixi"; Get-FileHash -Algorithm SHA256 Spixi\Resources\Raw\html\*.html | ForEach-Object { $_.Hash + "  " + (Split-Path $_.Path -Leaf) }
cd "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Spixi"; Get-FileHash -Algorithm SHA256 Spixi\Resources\Raw\html\spixi.bundle.js | ForEach-Object { $_.Hash }
cd "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Spixi"; (Get-Item Spixi\Resources\Raw\html\spixi.bundle.js).Length
```
(A `Format-Table` of the hash and the full path is wider than a normal console and loses the names.)

### 3a · The built shells at `b812b7a2` (SHA-256; for comparison — a shell whose hash differs at the tag changed after the base)
The files are stored with LF line ends (`.gitattributes`: `* text=auto eol=lf`), so `Get-FileHash` on the Windows clone
gives the SHA-256 of the same bytes as the file's content in git (`git show <rev>:<path> | sha256sum`). 18 shells:

| Shell | SHA-256 |
|---|---|
| `app_details.html` | `FA5060F15566463925DE0A1336C583BC862A2C2243A10D0F8740A897591EEA36` |
| `app_new.html` | `3D8D78C44EA0504DD19703634F6DE4BE69F52AA09F0EED4F06A4EF85733475BF` |
| `call.html` | `069F6D22F8BBEE60CDDABDF755AF514AD804E2FC955D7750E0DA167F4AA4B73E` |
| `chat.html` | `67B893C03B0FCD92DD266D3AC8F2DD066BCDA31D86095F98469281CD9836A788` |
| `contact_details.html` | `BBB748A3E7F9D1B921588E66EC01819516BAF19388EB120E6874F0397939A23F` |
| `contact_new.html` | `2BCA7CB1BADD951A29845E94DAAE19D0A4D80D7BA684E02D8660CF984710EBB7` |
| `contributors.html` | `31658060C01FD3ACBAA16A98E74C8242B84254CF1F9BD1987C7B96AD3D4E929F` |
| `dev.html` | `9730EADB2E829F3303F1A1F52CF2C27255EC07A83061DE138EAF684F39A2B266` |
| `downloads.html` | `53B950899D290BF444505FDF5230BC6F4882A17BFF732E6229B0525C51798623` |
| `empty_detail.html` | `427E997BF2A026E38BCAA813504B321A5BC4A23995E16BF9338F45A3437D83F4` |
| `index.html` | `24ECE364DBEEA35FF7D205E51A200EAA440F32EB0ED5309C0C97876E735A0D56` |
| `intro.html` | `CA815E1975BD9C97CDFB588FDBE1A0AAA84B87C89BFD09D43FEADFA4135BEA0A` |
| `lock.html` | `F70702515FA16A25AF358E2E75FBE75E7FF2C539A1B7B43333BC371860BBABE5` |
| `scan.html` | `9E398AA82D568B9438B2BB7F34E57536B742390973203E40A0B09A33612836AE` |
| `settings.html` | `34275A0ABB1BAD7A13E9883B73622A5436DE3329974C0041D80CB9989A79909C` |
| `settings_backup.html` | `47D16BBA247A88D58EB331039293C8506B888F810B77E0ED503C17ACCFE7D71A` |
| `settings_encryption.html` | `0250B1D37DA8DBD86749DF8D9121B8793B3BCC0C9E1AF0281F3E3122DFBD464B` |
| `wallet_sent.html` | `83CFD167DDA9CB40A56C82EA5B63058E1AA8894C0029C3F1D347C9522D83F66C` |

## 4 · Walks after the tag: the log rule (#2160 (2) (ii))
With `maxLogCount = 1` the app keeps the log of the current session and ONE previous session; every launch rolls it.
So: a walk row that needs a log line copies the log to a file BEFORE any restart of the app (a restart starts a new log
and the second restart loses the first), and promptly in a long session: Ixian-Core also rolls the log when it passes
`maxLogSize` (Ixian-Core `Meta/Logging.cs`), so two size rolls lose the start of the session. ⚠ No template carries this step yet: `docs/templates/walk-sheet.md` has the
"log extract to a file" rule (a file instead of the clipboard), not "before any restart". The step goes into the
walk-sheet template with the batch `loglimit` (owed to the main chat's prompt of that batch; `docs/handoff-2026-11-29-freezeprep.md`
§ 4); until then a walk page written after the tag puts the copy step before each restart step by hand. The adb walk
already cuts its logs per step (#2160 (2) (iii)).
