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

**Round 2:** (pending)
