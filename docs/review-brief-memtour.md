# Review brief — memtour (#2150–#2159)

File name: `docs/review-brief-memtour.md`. Work order for the #46 adversarial loop (docs/process.md). Written BEFORE
round 1 by the lead (Claude Opus). The VERDICT is written back into § 5 when the loop closes (#660). At most 4 rounds
(the prompt); not CLEAN → stop, push nothing.

## 1 · What the batch is
| Item | What landed | Where (files) | DECISIONS |
|---|---|---|---|
| A | The developer-build line `[P1] mem tag=… up=… gc0=… gc1=… heapkb=… allockb=… commitkb=… fragkb=… wv=… jheapkb=…` and its door: the intent extras `memtag` (s0 … s5) and `gc` (1) on the running app; a forced collection at most once per 5 s, off the UI thread; a 60 s tick (`tag=tick`) started by the first accepted intent | NEW `Spixi/Utils/MemProbe.cs` (all inside `#if SPIXI_DEV_COEXIST`); ONE line in `Spixi/Platforms/Android/MainActivity.cs` `OnNewIntent` (inside its existing dev group); `scripts/csh/MemProbeTests.cs`; `scripts/pins-memtour/a-probe.mjs` | #2150, #2151 |
| B | The opt-in adb walk step `mem-tour` (S0 … S5 + `s4t`, 3 reads per state, the gates of S1 / S2), two new allowlist entries (`am start -n <comp> --es memtag s[0-5]( --es gc 1)?`, `am send-trim-memory <pkg> HIDDEN`), seven timing keys in `a52s.json` | `scripts/device/adb-walk.ps1`, `scripts/device/a52s.json`, `scripts/pins-memtour/b-walk.mjs`, `b-walk-run.mjs` (by hand, pwsh), fixtures | #2152, #2153, #2154 |
| C | The parser rows (Unknown, Native Heap, Dalvik, Stack, EGL / GL / Gfx, Code, TOTALs, WebViews, renderer, the dev fields), the validity gates (NOT VALID withholds the failed state and every later one), `-Compare`, `-Hand` | `scripts/device/adb-walk-parse.ps1`, `scripts/pins-memtour/c-parser.mjs`, `c-parser-run.mjs` (by hand, pwsh), fixtures | #2155, #2156 |
| E | The re-base of the old walk pins that hold the two scripts / the map / OnNewIntent | the pins named in the handoff | #2157 |

Not built, and why: the levers L1–L13 of the research (another batch); a phone run (Damir's walk).

## 2 · How to run
- Tree: the cloud twin of `work/memtour` · range `e3d69266..HEAD` · Ixian-Core @ `097341a` present · pwsh 7.4.6 present.
- Pipeline: none (no shell, no bundle change) · smoke before: 7657 rows (7656 pass + one timing row, green alone) / the 2 KNOWN.
- Known failures: the 2 KNOWN (#136 · B3).

## 3 · Auditor scopes (disjoint)
| Auditor | Model | Scope (files) | Focus |
|---|---|---|---|
| S | **Claude Fable 5.2**, security only | `Spixi/Utils/MemProbe.cs`, the `OnNewIntent` line of `MainActivity.cs`, `Initialize-Allowlist` and every new caller of the two new shapes in `adb-walk.ps1` | An intent can come from ANY app on the phone (the activity is exported): the handler must be dev-build only (the store build compiles nothing of it), take values only from the fixed list, and do nothing but the log line, the bounded collection and the one tick timer; no value of the intent reaches the log except the list's own literal; no throw reaches the app; no new attack surface. The allowlist: exactly the two shapes, no widening of any other shape, HIDDEN only in the background; no forbidden command (uninstall, pm clear, rm -r, input text, reboot, settings put other than the stay-on restore). |
| T | Claude Opus | the step `mem-tour` in `adb-walk.ps1` (except the allowlist), `a52s.json`, `pins-memtour/b-*` | the state order of contract § 4, the proven restart at S0 only, -Flags (the re-proof and the pid of every pull / read), the gates (empty chat → no tap; the first failed viewer open stops the taps; a restart ends the tour), focus before every input, no PNG kept, PowerShell 5.1 compatibility, the old steps unchanged, the pins fail when the behaviour breaks |
| P | Claude Opus | `adb-walk-parse.ps1`, `pins-memtour/c-*`, the fixtures | every row reads the right column of the right label; the median rule; the gates and the withholding; `-Compare`; `-Hand`; no raw line in an output; old runs byte-identical; PowerShell 5.1 compatibility; the pins fail when the behaviour breaks |

## 4 · Non-negotiables and accepted dials
- Must hold: the PARAMOUNT isolation invariant · C# touches no risky parts · no verb, no WebView setting, no `spixi.*` key,
  no network fetch added · the dev line carries fixed words and integers only (the handover-gate log rule) · R5 (no probe
  outside the dev fence) · L149 (no uninstall, no pm clear, no Delete account) · L157 (a gate never frees itself on a timer).
- Accepted (do not re-open): the spec of `claude/memory-research-2026-11-28.md` § 5 as corrected by #2152 (ONE page
  request for Seed 56) · the tick starts at the first accepted intent (#2151) · `wv` counts ATTACHED WebViews (#2150).

## 5 · Verdict
**CLEAN at round 3** (the prompt's limit is 4 rounds). MAJOR per round: **r1 1 · r2 0 · r3 0** (MINOR r1 7 · r2 1 · r3 1).

| Round | Reader (fresh, read-only, high effort) | Tree | Verdict | MAJOR · MINOR · NIT |
|---|---|---|---|---|
| 1 | S — Claude Fable 5.2, security only | r1 | CLEAN | 0 · 1 · 3 (S-1 HIDDEN failed open on an unproven focus; S-2 no line rate limit; S-3 a foreign `gc 1` can take the 5 s window; S-4 the finalizer wait is unbounded) + 4 outside its row (O-1 a pin gap of `a-probe`, O-2 coverage, O-3 the gate-doc row owed, O-4 uncompiled) |
| 1 | T — Claude Opus, the walk tool | r1 | CLEAN | 0 · 5 · 3 (T-1 s4t ok before the trim; T-2 pin gaps; T-3 a sub-check that could not fail; T-4 "x 5"; T-5 a failed read did not end the tour; N-1 HOME without a focus check; N-2 fake line shapes; N-3 "brought to the front") |
| 1 | P — Claude Opus, the parser | r1 | **NOT CLEAN** | **1** · 3 · 3 (**P-1 an absent zero row read as "no data"**; P-2 the median not pinned; P-3 the renderer pid check not pinned; P-4 the page-request window; P-5 … P-7) |
| — | fix round 1 (Claude Opus × 2): every r1 finding fixed or pinned; S-2 / S-3 / S-4 recorded (gate doc, walk sheet) | | | |
| 2 | S — Claude Fable 5.2 | r2 | not completed: the account's Fable 5.2 limit (17:25 to 23:00); no fallback model; replaced by the fresh round-3 security reader over all fixes since r1 | — |
| 2 | T — Claude Opus | r2 | CLEAN | 0 · 1 · 3 (T2-1 a second `mCurrentFocus=null` line made every s4t an error with an unreadable note; T2-2 contract text; T2-3 a note wording; T2-4 the note at every door) |
| 2 | P — Claude Opus | r2 | CLEAN | 0 · 0 · 3 (P2-1 the window's end; P2-2 a second TOTAL row not run; P2-3 the zero marker) |
| — | fix round 2 (Claude Opus): T2-1, T2-3, P2-1, P2-2, P2-3; contract § 4 / § 5 updated | | | |
| 3 | Claude Opus, the round-2 fixes (walk + parser) | r3 | CLEAN | 0 · 1 · 4 (R3-1 the S1 note cut at 120 characters loses a second failed open; R3-2 fake focus answers; R3-3 contract term; R3-4 a comment; R3-5 "about the same start") |
| 3 | S — Claude Fable 5.2, security only, over every fix since r1 | r3 | CLEAN | 0 · 0 · 3 (S3-1 the focus proof is not a hidden-UI proof — Android refuses the trim for a visible process; S3-2 the gate doc did not name S-4; S3-3 "none of the files exists" wording) |

Recorded, not changed (the last round's findings; code is committed exactly as the round-3 readers read it): R3-1 (MINOR: direction — a short per-open note, or the failed open numbers in `memTour.s1`), R3-2, R3-4, R3-5, S3-1 (NITs; directions in `docs/handoff-2026-11-28-memtour.md` § 5); r1 S-2 / S-3 / S-4 and r2 T2-4 (accepted). Doc corrections made after round 3: R3-3, R3-5 (contract), S3-1, S3-2, S3-3 (gate doc).

The code files as the round-3 readers read them (SHA-256, first 16 hex digits; equal in the committed tree):
| File | SHA-256 |
|---|---|
| `Spixi/Utils/MemProbe.cs` | `f7b0581070f51e00…` |
| `Spixi/Platforms/Android/MainActivity.cs` | `c76e36d873ddbee8…` |
| `scripts/device/adb-walk.ps1` | `9ba69466ef7e7989…` |
| `scripts/device/adb-walk-parse.ps1` | `54e044c1aee31029…` |
| `scripts/device/a52s.json` | `9d9d0aaaf8c1c418…` |
