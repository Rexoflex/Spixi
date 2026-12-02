# Review brief — mediagate (#2283–#2292)

Work order for the #46 adversarial loop (`docs/process.md`). Written BEFORE round 1. The verdict goes into § 5.

## 1 · What the batch is
| Item | What landed | Where (files) | DECISIONS |
|---|---|---|---|
| 1 | C# gives its copy of "Load pictures and GIFs" (`SAutoDownload.loadPictures`) to the chat page as ONE cap word of the existing `setCaps` push (`mediaAutoOn` / `mediaAutoOff`), behind its own switch `MediaAutoFlags.AutoWord` (`flagMediaAutoWord`, absent = ON; OFF = no word). The chat shell's gate `mediaAutoloadOn()`: closed before the first `setCaps` of a document; a word → the stricter of the word and the page key; neither word → the page key alone (today); one re-render when the gate's value changes. | `Spixi/Utils/SpixiFlags.cs` (the `MediaAutoFlags` block), `Spixi/Pages/Chat/SingleChatPage.xaml.cs` (ONE changed line, the caps line), `src/shells/chat.html` (the gate, its state, the `setCaps` handler, two comments) + the built `Spixi/Resources/Raw/html/chat.html`; pins `scripts/pins-mediagate/**`, csh `scripts/csh/MediaAutoTests.cs`; re-based pins (§ 2) | #2283–#2286 |

Not built, and why: the Settings-row side (an empty store shows "Load pictures and GIFs" On in Account › Privacy, and its next `ixian:photoAutoDl:` send can flip the C# mirror On) — the settings shell is outside this batch's file areas; a question for Damir (#2286). A Developer row for the switch — DevPage is outside the file areas; the OFF path is held by pins.

## 2 · How to run
- Tree: `/home/claude/spixi` = `work/mediagate` (base `135f2127`, pull request 36) · range `origin/redesign/frontend..HEAD`
- Pipeline: `build-shells` (shell-only) · smoke before round 1: `smoke test CLEAN — 8044 pass` (0 failures; = 8031 of the base + 13) on HEAD `73b218cc` · CSH `pass=1069 fail=0` · Ixian-Core @097341a present at `../Ixian-Core` · CSH `node scripts/run-csh.mjs`
- Pins: `node scripts/run-pins.mjs pins-mediagate/a-shell pins-mediagate/b-page`; the breaks by hand: `node scripts/pins-mediagate/breaks.mjs`
- Known failures: none — 0 failures (`smoke test CLEAN`, #2192)

## 3 · Readers (fresh, read-only; by #1606 and the prompt)
| Reader | Model | Scope (files) | Focus |
|---|---|---|---|
| S — security-only pass | Claude Fable 5.2 | the whole diff | does the batch only CLOSE an exposure? no new fetch, sink, key, verb, push name, log value; can a wrong or missing word open more than today (worst case = today's absent-key behaviour)? can a page value or account data reach a cap word? the frozen bridge (#242 grammar); the security handover gate rows; C# touches no risky parts |
| C — the file where an error costs most: `src/shells/chat.html` (the gate lines) | Claude Fable 5.2 | `src/shells/chat.html` diff + every caller of `mediaAutoloadOn()` + the built shell | the state machine (wait / none / on / off), TDZ / order of `let mediaWord` vs. the first call, the re-render (once, and only when needed), the two REMOTE callers (GIF tile, app icon) and the local ones (offer preview, auto-download moment, render key) before / after setCaps, the tap-to-load path, `loadedMedia`, an in-page flip in an open chat |
| P — pins and C# | Claude Opus | `scripts/pins-mediagate/**`, `scripts/csh/MediaAutoTests.cs`, the re-based pins, `SpixiFlags.cs` block, the caps line | does each pin fail when the behaviour breaks (the break file)? are the re-bases honest (the rule unchanged)? R1/R2/R5/R6; the C# compiles by reading (⚠ UNCOMPILED for MAUI) |
| D — records (export round) | Claude Opus | the export docs: P134, the gate rows, DECISIONS #2283–#2292, the walk sheet, the handoff | the docs say what the code does (file:line), no claim the pins do not prove |

## 4 · Non-negotiables and accepted dials
- Must hold: the PARAMOUNT isolation invariant · WebView composes, C# signs · no WebView path into a file op · no
  URL/address/name/text in logs · bundle BEFORE shells · no new verb, push name or `spixi.*` key (#1312 / #1478: own switch,
  old path = the fallback) · fail closed, never freed by a timer (L157).
- Accepted (do not re-open): ruling #2168 (C# gives the value; its own batch; behind a switch) · the cap-word carrier (#242
  grammar, no new push) · "the stricter source wins" (the lead's option A, contract § 0).

## 5 · Verdict
**Round 1** (HEAD `73b218cc`, smoke `smoke test CLEAN — 8044 pass`; three fresh read-only readers at high effort):

| Reader | Model | MAJOR · MINOR · NIT | Verdict |
|---|---|---|---|
| S security-only | Claude Fable 5.2 | 0 · 1 · 4 | CLEAN |
| C `src/shells/chat.html` | Claude Fable 5.2 | 0 · 2 · 4 | CLEAN |
| P pins and C# | Claude Opus | 0 · 6 · 7 | CLEAN |

Fixed in the fix round (commits "two comments of the chat page …" and "the pins run every pending timer …"; the docs):
S MINOR-1 (the word is only as true as C#'s copy, which the Settings page fills: four routes, in P134, the gate row, #2286) ·
S NIT-2 (the log tag beside `MediaInputGate`'s `mediagate=`: named in P134 and the gate row) · S NIT-3 / P MINOR-6 (the gate-4
message; the GIF-tile comment) · S NIT-4 (a tap in `wait`: held by a1's sweep and a4) · C MINOR-1 (an Off in an open chat holds
for a GIF not loaded yet — contract § 3, P134, the walk sheet) · C MINOR-2 (an On waits for the next open; the offer preview is
dropped meanwhile — same places) · C NIT-1, NIT-2 (the two stale comments, `chat.html:2987`, `:8284`) · P MINOR-1 (a4 runs every
pending timer and frame; break s13) · P MINOR-2 (0 rebuilds when the value does not change; break s14) · P MINOR-3 (the end-state
sweep `noRemote` + its self-test; LIMITS) · P MINOR-4 (b2 narrowed + the key-literal count; break p5) · P MINOR-5 (contract § 6) ·
P NIT-1 (s2 / s10 "one edit") · P NIT-3 (`norm` in b3) · P NIT-4 (`fixr4`'s line after `setChatMode`).
Recorded, not changed: S NIT-1 (a later `mediaAutoOn` turns `off` into `on`: kept for a future re-send, #2284) · C NIT-3 (the
older orphan comment above `voiceInfo`) · C NIT-4 (a tap in `wait`, then an Off re-render before `load`: the inherited gap of
`:2996`) · C's outside note (the double render after `setPhotoPreviews`, inherited) · P NIT-2 (b1 is red for "the text changed",
inherent to a source pin) · P NIT-5 (the trailing comment of the caps line; changing the line again re-bases five pins) · P NIT-6
(the throwing-store test throws at the first read only) · P NIT-7 (the batch word in the log string, the `[FLAGS] imgurl` precedent).

**Round 2** (HEAD `d64f5496`, smoke `smoke test CLEAN — 8044 pass` on that tree, after the last code fix):

| Reader | Model | MAJOR · MINOR · NIT | Verdict |
|---|---|---|---|
| S2 security-only (the fix round + the security records) | Claude Fable 5.2 | 0 · 1 · 8 | CLEAN |
| P2 the pin fixes | Claude Opus | 1 · 1 · 7 | NOT CLEAN |
| D records | Claude Opus | 1 · 6 · 9 | NOT CLEAN |

- P2 MAJOR-1 (a4 runs pending timers with the clock unmoved: a deadline timer stays green) and MINOR-1 (no timer run in the
  Off state): the SAME harness as round 1's P MINOR-1 — two rounds in a row, a new class each. Rule 9 (L325): no third fix round
  on it; its LIMITS state the gap in the pin's own text; the guarantee is the source's one writer of the gate's state, inside
  `setCaps` (`chat.html:7805`); the choice to Damir: #2291. After the statement the class is a NIT (#1735).
- D MAJOR-1 (W-2 could overwrite the only page-store copy on a second run; the remove did not check the copy): fixed — W-2
  stops when a copy exists, copies with `-ErrorAction Stop`, removes a place only when its copy is there; W-END stops when no
  copy exists and removes the copy only after the pins are back. D MINOR: P134's break count (24); lesson cells; S-0 asks for a
  GIPHY link (a keyboard GIF is a Tenor page link: a blue link, never a tile); S-3 says what the wipe does, S-1 notes the value,
  W-END restores it; W-1 / A-1 tap twice when it already shows Off; W-2 "nothing printed = stop", the msedgewebview2 hint. D NITs:
  P134 `:9093`; the README time cell and the switch name; "eight re-bases"; the W-5 blank line; the status-log blank line;
  cs-syntax-check 307 ✓ in the handoff; the ruling quote in #2290. Recorded: `b-page.mjs:23` names breaks p1 … p4 (p5 exists; a
  comment of a pin read by the round-2 reader); the stale lines of `CLAUDE.md` that were stale at the base.
- S2: the fifth route (a chat document opened before an Off keeps its word) in P134, the gate row, the BE row and #2286 with
  option (e); P134's citations, MacCatalyst, the switch-ON condition, the Developer row named `mediagate` (older switch) also on
  W-6 / A-2; the existing type-only log line. Recorded: P2 NIT-1 … NIT-7 (the guards, string handlers, the sweep's regex and its
  other elements, a6 / a5 without the sweep, a8's 250 ms window, `norm` in string literals, a writer through `KEY_LOAD_PICTURES`).

**Cost before round 3** (Damir is not in this session; recorded here and in the status doc): MAJOR per round — round 1: 0;
round 2: 2 (one harness class, now a stated limit by rule 9; one walk-sheet safety fix). Round 3 is ONE fresh Claude Opus reader
over the round-2 corrections (documents and one pin head comment; no code); about 15 minutes; no full smoke is owed (no code
line changed since the smoke of `d64f5496`).

**Round 3** (HEAD `361363ea`; one fresh reader R3, Claude Opus): NOT CLEAN 2 · 3 · 9 — both MAJORs in the walk: (1) the
published page was still the first version (the round-2 sheet fixes were in the Markdown file only; the page is rebuilt from the
file by one script after every sheet change); (2) a partial copy in W-2 counted as whole, and the stop text sent Damir to W-END.
Fixed: W-2 copies each place into a `.part` folder and renames it only after the whole copy; a clean-up step that refuses when a
copied place is already gone; the stop text says only "rename the folder"; W-END refuses an unfinished copy; W-END step 4 removes
the copy with no error when it is absent; S-1 keeps a spare copy of the store beside Spixi.exe before S-3's wipe; the page
republished (version `1796236180-6ca7`) and its 17 commands and 40 "You should see" lines compared one to one with the file; the
card tags no longer split wrongly. MINOR: the a4 row text and comment state the clock limit; the handoff's L373, #2286 options
(a)–(e) and the last-commit line. NITs: the index (a)–(e); P134 cites #2291 and names the three a4 limits; the handoff's tile
wording; S-0 "a GIF tile or picture (not a blue link)" and "the browser, not the GIPHY app"; the S-2 bold; the I-1 sentence.
Recorded: R3 NIT-3 (the precise form of "one writer": `mediaWord` has one writer, `setCaps`; `chat.html` never writes
`spixi.media.autoload`; `loadedMedia` grows only on an image `load` event — true, the shorter form kept).

**Cost before round 4:** MAJOR per round — 0 · 2 · 2; every MAJOR since round 1 is in the walk sheet or a pin's harness, none
in the app code (unchanged since the smoke of `d64f5496`). Round 4 is one fresh Claude Opus reader over the round-3 corrections
and the published page (about 15 minutes). Round 5 is the last permitted round.

**Round 4** (HEAD `eb1a587a`; one fresh reader R4, Claude Opus): NOT CLEAN 1 · 3 · 4 — the clean-up step of W-2 could remove
the only copy once Spixi had re-created the store, and the stop text pointed to it; MINOR: a rename after a finished copy restored
the wrong store; W-END before W-2 with an old copy; S-1's spare copy had no `.part` step. The page equalled the sheet (17 commands,
40 "You should see" lines). Rounds 2, 3 and 4 each found a NEW class of data risk in the same copy-and-restore cards: rule 9 (L325)
— no further fix round on them. They are removed (#2292): no card copies, removes or puts back a page store; Off is set in S-1 in
the walker's current build (Spixi's own copy, outside the page store); the empty store is S-3's standard wipe (or `winstore`'s
first start); W-BUILD's first chat open and W-3 read the tap tile; W-END sets the switch back. S-1's spare copy is gone with them.
Recorded: R4 NIT-2 (a 261-character WebView2 path can stop `Remove-Item` in S-3, as in every sheet's wipe; train 3 had no such
stop), R4 NIT-4 (S-1's data-folder copy has no `-ErrorAction Stop`; nothing in the walk deletes the data folder). The page
republished (version `1796236814-7467`; 11 commands and 33 "You should see" lines compared one to one with the sheet; the only
remove lines left are the two standard build-folder wipes).

**Cost before round 5:** MAJOR per round — 0 · 2 · 2 · 1; none in the app code (unchanged since the smoke of `d64f5496`). Round 5
is the LAST permitted round: one fresh Claude Opus reader over the round-4 corrections and the whole record set. After it no
code changes; a non-MAJOR finding is recorded with its reason; a MAJOR = "CLEAN not claimed", nothing pushed.

**Round 5 — the last permitted round** (HEAD `57a7ce2f`; one fresh reader R5, Claude Opus): **CLEAN** 0 · 1 · 6. The round-4
delta is documents only; pins 13/13, CSH 1069; the page (version `1796236814-7467`) equals the sheet (15 cards, 11 commands, 33
"You should see" lines); no card can lose data beyond the accepted wipe; S-1's Off lives in MAUI `Preferences` under
`%LOCALAPPDATA%` and survives the wipe; every citation checked; commits clean. Corrected after the round (documents only,
permitted): MINOR-1 (with `winstore`, only its FIRST start with this data folder gives an empty store; on a re-walk W-3 proves
only the Off — S-3, the sheet's head, #2292, the handoff); NIT-1 (W-END: "with or without `winstore`"); NIT-2 (L373's wait
with its reference point); NIT-3 (`csh.csproj` is changed only by `winstore`); NIT-4 (the status-log entry names rounds 1–5);
NIT-5 (S-0: a GIF, not a still picture). Recorded: NIT-6 (A-BUILD's wipe of `Spixi\obj` with Visual Studio open fails visibly,
no data risk; the class of R4 NIT-2).

## Verdict
**CLEAN at round 5** (rounds: 0 · 2 · 2 · 1 · 0 MAJOR; no MAJOR in the app code in any round). Two items closed by rule 9 with a
question for Damir: #2291 (pin a4's timer harness: the limit stated) and #2292 (the walk's copy-and-restore cards: removed).
The code files are committed exactly as the round-4 and round-5 readers read them (unchanged since `eb1a587a`; SHA-256, first 16):
`Spixi/Utils/SpixiFlags.cs` eaef5cc30ad946da · `Spixi/Pages/Chat/SingleChatPage.xaml.cs` 2f7b86d53a949f86 · `src/shells/chat.html`
ab9007c8de327957 · `Spixi/Resources/Raw/html/chat.html` a503237047f5cb5c · `scripts/csh/MediaAutoTests.cs` c83ecdf50569e3e1 ·
`scripts/pins-mediagate/a-shell.mjs` 95be348adab7bc2e · `b-page.mjs` 90f09eb3deed495e · `breaks.mjs` b5387876476305c9 ·
`scripts/pins-s4/fixr4.mjs` be5c76bf47513f1c · `scripts/smoke-test.mjs` c15031cd215b0437. The app code is unchanged since the
full smoke of `d64f5496` (`smoke test CLEAN — 8044 pass`); after it only a pin's row text and comments changed (rounds 2–3), so
the full smoke ran once more on the final tree before the push: `smoke test CLEAN — 8044 pass` (0 failures) on `a4b10d12`.
