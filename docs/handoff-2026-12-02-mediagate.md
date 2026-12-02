# Handoff 2026-12-02 — mediagate: the chat page takes C#'s word for "Load pictures and GIFs" (walk-ready)

Read this FIRST, then DECISIONS #2283–#2292. Number block of this session: #2283–#2292 (used: all) · lessons L372–L373 (used: both) · packet P134. The main chat gives the next block; it writes the next prompt.

## 0 · State
- Branch: `work/mediagate` @ its last commit (the review record of the last round, read back after the push) · base: `redesign/frontend` @ "Merge pull request #36 from Rexoflex/work/s1proof"
  (`135f2127`) · push: made AFTER this commit, each commit read back through the GitHub API (#1546 (3)) · pull request: Damir
  opens it with the compare link `https://github.com/Rexoflex/Spixi/compare/redesign/frontend...work/mediagate?expand=1`
  (the title and the description to paste are in the status doc `claude/session-mediagate-status.md`; the session does not
  open it, #1546) · merge = Damir (a merge commit, #1505). It rides merge train 4 with `winstore` (#1979 (2)).
- CI (`redesign-ci`): not run yet at the time of this commit — it runs on the pull request that Damir opens; the main chat reads it.
- Smoke: `smoke test CLEAN — 8044 pass` (0 failures; = 8031 + 13) on the merged tree · cloud twin + Ixian-Core @097341a · jsdom 29.1.1 (`npm ci`), .NET SDK
  10.0.115, `TZ=America/Los_Angeles`, `node --max-old-space-size=4608` · delta = the new pin rows of `pins-mediagate` · CSH 1069 (= 1059 + 10).
- Checks: build-shells --check ✓ · build-locales --check ✓ · cs-syntax-check 307 ✓ (round-2 reader D) · size-check PASS (R2 0 · R5 0 · R6 0) · size-count app C# code +24
  (budget +35), src code +4 (budget +40) · `pins-mediagate/breaks.mjs` `BREAKS: 24/24 red for exactly their reason`. Not run: the Windows / Android builds (CI and the walk).
- Review: rounds 1–5: the brief § 5 and DECISIONS #2289 · brief `docs/review-brief-mediagate.md` · models: lead Claude Opus; builder Claude Fable 5.2; fixer
  Claude Sonnet; readers Claude Fable 5.2 (security, chat.html), Claude Opus (pins and C#, records).
- ⚠ C# UNCOMPILED: `Spixi/Utils/SpixiFlags.cs` (the `MediaAutoFlags` block; the C# harness compiles it against stubs) and
  `Spixi/Pages/Chat/SingleChatPage.xaml.cs:2051` (the caps line). The next build is the first compile; CI compiles Windows.
- Definition of done: no row of `docs/release-readiness.md` changed (the item is Mission Control `n-20261127-remote-media-gate-page-store`).
- Still owed: the walk on Windows + Android (train 4); the Apple rows (I-1) with the next Apple walk; the ruling #2286.

## 1 · What this session did
| Item | Result | Evidence | DoD row |
|---|---|---|---|
| The mechanism | the gate read only the page key (absent = On); C#'s copy `SAutoDownload.loadPictures` has two writers (`SettingsPage.xaml.cs:1132`, `LaunchPage.xaml.cs:815`) and was never sent to the chat page; `setCaps` goes once per document before the history (`SingleChatPage.xaml.cs:2052`, `:2150`) | `docs/contract-mediagate.md` § 0 | — |
| Three graded options | A built (the stricter source wins); B (the word alone) C; C (A + seed the key) B | contract § 0, #2284 | — |
| The gate | two cap words on the existing `setCaps`; the shell's `wait / off / on / none` | `chat.html:9087-9093`, `:7796-7810`; `SpixiFlags.cs:1053`; P134; #2283 | — |
| Proofs | pins `pins-mediagate/a-shell`, `b-page`; breaks; csh `MediaAutoTests` (10); eight re-bases (seven pin files and the smoke's inline gate 4) | #2285 | — |
| Review | rounds 1–5: the brief § 5 and DECISIONS #2289 | #2289, the brief § 5 | — |

The gate's callers (`src/shells/chat.html`): `:1706` offer preview (local data:) · **`:2990` the media tile of an allow-listed host: tenor / giphy media, `apps.spixi.io` (REMOTE)** ·
**`:3464` the app-invite icon (REMOTE)** · `:6095` the render key · `:7798` / `:7809` the handler · `:8213` the auto-download
moment (no fetch) · `:8291` `setOfferPreview` (local data:).

## 2 · Walk
Sheet: `docs/walk-mediagate.md` = the Artifact "Spixi walk — mediagate" (https://claude.ai/artifact/3tJBCbYvu8GaHydPUZyc6T, version
`1796237768-9e22`; rebuild it from the sheet and republish after any change) — 15 cards: S-0 … S-3, W-BUILD, W-3, W-4, W-5,
W-6, W-END, A-0, A-BUILD, A-1, A-2, I-1; Windows + Android; Apple later. Result: owed (train 4). W-6 and A-2 (the switch OFF) are
N/A by design (#2287). No card copies, removes or puts back a page store (#2292): Off is set in S-1, the empty store comes from
S-3's wipe (or `winstore`'s FIRST start with this data folder; on a re-walk W-3 proves only the Off).

## 3 · Proposed next steps (the main chat decides)
Outcome: an account with "Load pictures and GIFs" Off loads no remote GIF, picture or app icon without a tap, also with an empty
page store and also after a visit to Account › Privacy.
1. Rule #2286 (the Settings row and C#'s copy) before `winstore` ships.
2. Train 4: merge `work/mediagate` with `work/winstore` (the shared files: `SpixiFlags.cs`, `smoke-test.mjs` (and `csh.csproj`, where only `winstore` adds lines) —
   each batch its own block / lines), one walk.
3. Later items (recorded, not owed by this batch): a Developer row for `flagMediaAutoWord` (#2287); the double render of
   `setPhotoPreviews` before the history (reader C's note, inherited); `loadedMedia` holds auto-loaded URLs too (an Off in an
   open chat keeps them, inherited).

## 4 · Open questions and dials
| For | Question (with its options) | Blocks |
|---|---|---|
| Damir | #2286: the Settings row on an empty store, and a chat document opened before an Off — (a) the chat shell seeds the key · (b) C# gives the Settings page the word · (c) C# does not raise its copy on a pick-only send · (d) record only · (e) C# re-sends the word to open chat pages when its copy changes; the lead's view: (b) or (c), with (e) | `winstore` shipping (it adds routes to an empty store) |
| Damir | #2287: a Developer row for the switch, so the walk can turn it off? | nothing (the pins hold the OFF path) |
| Damir | #2292: the walk's empty store — (a) S-3's standard wipe (or `winstore`'s first start), no walker-run copy or delete · (b) a rename set-aside in a later batch | nothing |
| Damir | #2291: pin a4's timer harness does not move the clock (a deadline timer is not caught) — (a) accept the stated limit · (b) a moving clock and a one-writer source key in a later batch, with its own review | nothing (the code has one writer of the gate's state, inside setCaps) |

## 5 · Recorded, not changed
- `off` can be turned `on` by a later `setCaps` word (#2284): only C# sends `setCaps`; kept for a future re-send.
- The log tag `[FLAGS] mediagate autoword=` beside the older `mediagate=` token of `[FLAGS] securepass=…` (`MediaInputGate`): two switches, named in P134 and the gate row.
- The orphan comment above `voiceInfo` (`chat.html:7712`), older than this batch.

## 6 · Lessons (also appended to docs/lessons.md)
- L372 — A walk card that turns a switch OFF needs a device input for that switch: check the Developer page (`ixian:devflash:*`) or the adb walk's `-Flags` before a prompt or a sheet promises the card (#2287).
- L373 — A pin that says "no timer opens the gate" must record and run the page's pending timers AND move the page clock with them, then assert: a fixed wait proves only its own length, and a run with the clock unmoved misses a deadline check. Write that limit into the pin before the first reader, or the harness invites rule 9 (#2289, #2291).

## 7 · Repo commands for Damir (PowerShell, one line at a time, no `&&`)
```
cd "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Spixi"; git status -sb
cd "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Spixi"; git fetch origin
cd "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Spixi"; git switch work/mediagate
cd "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Spixi"; git pull --ff-only
```
- Windows: wipe `Spixi\obj` + `Spixi\bin` (C# changed), build in Visual Studio, start with **Ctrl+F5** (#1844 (1)), **never `dotnet build`** (#663).
- Android: wipe `Spixi\obj` and the Android build folder, then the build line of the sheet (A-BUILD), `adb -d install -r`.
- The BUILD rows of the sheet name the `[FLAGS] mediagate autoword=1` line, which only this build writes.

Normal path (#1546): open the compare link of § 0, check "base repository: Rexoflex/Spixi · base: redesign/frontend", click
"Create pull request" with the pasted title and description. Merge with "Create a merge commit" (#1505), after the walk or
before it — Damir decides per pull request (#1502).
