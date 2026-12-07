# Agent contract — mediagate2

File name: `docs/contract-mediagate2.md`. Written by the lead (Claude Opus) before any agent started (`docs/orchestration.md` § 4).
Scope: rulings #2172 (3) and (4), #2174, #2177 (1) and the addendum's item 0 (the prompt `claude/session-mediagate2-prompt.md`
and its addendum; the rulings are quoted there, not in the repo). Mission Control items `n-20261202-media-gate-settings-row`,
`n-20261203-memlean-switch-door-run-as-refused`, `n-20261203-android-avatars-after-trim-not-tested`. THREE items: 0, A, B.

## 0 · Mechanism (read in the tree at `a522c5c6`) and the three graded options of item A
**Who writes C#'s copy.** `SAutoDownload.loadPictures` (`Spixi/Meta/SAutoDownload.cs`, key `photoAutoDlLoadPictures`, absent =
true, a failed read = true) has two writers: the `ixian:photoAutoDl:<off|wifi|always>:<0|1>` handler
(`Spixi/Pages/Settings/SettingsPage.xaml.cs:1127-1135`, the `:0|1` tail is the PAGE's value) and the new-account default
(`Spixi/Pages/Launch/LaunchPage.xaml.cs:815`, a fixed `false`, during account creation: no chat page exists then — no
account, no contact, no conversation). A third route back to "absent = On": the account wipe's `Preferences.Default.Clear()`
(`SettingsPage.xaml.cs` `wipeEverything`); the parked Settings page is disposed and the next account writes Off. The getter
returns On when its read throws (`SAutoDownload.cs`); the words of this batch read the copy through `loadPicturesRead` (null on
a failed read) and fail closed (review round 1).
**The routes by which the PAGE's value overwrites C#'s copy** (every one ends in the handler above):
| # | Route | Sender (`src/shells/settings.html`) | The page value it carries |
|---|---|---|---|
| R1 | a pick in the "Download photos automatically" sheet | `latchAutoDl` `:1690-1695` → `sendAutoDl` `:1687-1689` | `mediaAutoloadPref()` `:757-759` = the key `spixi.media.autoload`, absent = On, a throwing store = On |
| R2 | the user's flip of "Load pictures and GIFs" | `onMediaAutoload` `:1835-1844` → `sendAutoDl` | the key just written (`next`) |
| R3 | the key changed by another writer, then R1 | the launch shell (`src/shells/launch.html:422`, a new account: `'off'`), a mini-app in a shared partition (MAJOR #4 of the BE review doc), a cleared store | whatever the key now holds; an EMPTY store reads On |
| R4 | an Off set under an exe without the `photoAutoDl` cap | `:1843` sends nothing (no cap) | none: C#'s copy stays absent = On while the key says `'off'` |
No other `ixian:photoAutoDl:` sender exists in `src/` (`grep -rn "photoAutoDl:" src` → `settings.html:1688` only; the component
`src/components/settings-screens.js` takes callbacks and sends nothing itself).
**What the Settings row shows today:** `createPrivacy({ mediaAutoload: mediaAutoloadPref() })` (`settings.html:1828-1829`) — the
key; an empty store shows On while C#'s copy may be Off (#2286).
**The chat page:** `setCaps` once per document in `SingleChatPage.onLoad` (`SingleChatPage.xaml.cs:2051-2052`) with
`MediaAutoFlags.capWord(MediaAutoFlags.AutoWord, SAutoDownload.loadPictures)`; the chat shell (`src/shells/chat.html:7796-7811`,
`:9087-9093`) takes a later word (`off` ↔ `on`), re-renders once when the gate's value changes, and a list without a word never
undoes a word (#2284). Nothing tells an open chat page when C#'s copy changes (#2286 (e)).

| Option | What | Grade | Why |
|---|---|---|---|
| **A1 (built) — the main chat's design** | with its switch ON, C# adds `mediaAutoOn` / `mediaAutoOff` to the SETTINGS document's existing `setCaps`; the row shows the WORD; R1 carries the word's value (a pick can never raise C#'s copy); R2 still writes the key and tells C# (the user's own flip is the only raise); before the first `setCaps` the row shows Off; a list with neither word = today's path | **A** | closes R1 and R3 on every platform; "Settings shows C#'s value" (#2172 (3)) word for word; no verb, push name or key; the chat's "stricter source wins" is untouched |
| A2 — the row shows the stricter of word and key | as A1, but the row (and the value R1 carries) = word On AND key not `'off'` | B | the row would always show what the chat obeys, also in R4 (key `'off'`, C# On) — but then Settings does NOT show C#'s value in that case, against the ruling's text; a pick in that state would lower C#'s copy (closing only) |
| A3 — the settings shell aligns the key to the word | as A1, and on a word the shell writes the key to match | C | one value everywhere, but in R4 it would turn a user's stored `'off'` into `'on'` without a tap: it RAISES an exposure for exactly the user this batch is for; a new automatic write of a `spixi.*` key |
**A1 is built.** Its one stated gap (contract § 3, the packet): in R4 the row shows On (C#'s value) while the chat obeys the key
`'off'` — the chat page loads LESS than the row says; but a pick then sends `:1` and keeps C#'s copy On, where the base sent the
key's `:0` and lowered it, so C#'s own readers of the copy (the photo auto-download decision, the offer previews, the
thumbnails) follow the row. The user's next flip makes both agree. Recorded for Damir in the status doc (option A2 is the
alternative that keeps the base's lowering), not a stop: it is A1 as ruled.

**The re-send (#2286 (e)), its OWN switch:** when the handler changes C#'s copy (old ≠ new, the value read back after the
write; after review round 1: also when a read was unknown), C# sends `setCaps` with the ONE fail-closed word
`MediaWordFlags.resendWord(Resend, before, after, AutoWord)` (On only when the read-back said On; reads through
`SAutoDownload.loadPicturesRead`, null = the read failed) to every chat
page of `Utils.getChatPages()` (the `photoPreviews` loop, `SettingsPage.xaml.cs:1120`; each page catches its own failure). With
`MediaAutoFlags.AutoWord` OFF the word is `""` and nothing is sent. `LaunchPage.xaml.cs:815` is not hooked (no chat page can
be open at account creation; say so in the packet).
**Where an open chat page meets a changed copy.** The only writer that runs while the app has chats is the Settings
document's handler, and opening Account CLOSES the open conversation first while the switch `SpixiFlags.S20G` is ON (the
default: `HomePage.xaml.cs:3021-3033`, `closeChatOverlays(true)`, on the phone path and the desktop rail alike). So with
S20G ON `Utils.getChatPages()` holds no conversation when the handler runs, and the re-send reaches a page only with S20G
OFF (its Developer row `s20g`: the old path, the chat stays under Account) — the walk cards of the re-send turn S20G OFF
first and back ON after. The re-send stays correct for any later route that changes the copy with a chat open.

## 1 · Base
- Tree: `work/mediagate2` @ "Merge pull request #38 from Rexoflex/work/train4" (`a522c5c6`) · baseline: `smoke test CLEAN —
  8113 pass` (0 failures) · CSH 1115 · tools: jsdom 29.1.1 · eslint 10.14.0 · globals 17.14.0 · tree-sitter 0.25.1 ·
  tree-sitter-c-sharp 0.23.5 (from `npm ci`; never `npm audit fix`) · .NET SDK 10.0.115 · `../Ixian-Core` @ `097341a`.
- Must hold for everyone: the PARAMOUNT isolation invariant · C# touches no risky parts · the frozen bridge (#1312, #1478:
  each change its OWN switch, old path = the fallback; NO new `ixian:` verb name, NO new push name, NO new `spixi.*` key) ·
  the security handover gate (no fetch, no sink, no key, no log line with a value) · edit `src/`, never
  `Spixi/Resources/Raw/html` by hand (FULL pipeline: `extract-strings` → `build-locales` → `build-strings-iife` →
  `build-demo-bundle` → `build-shells`, bundle BEFORE shells, #258) · no commit, no push, no full smoke, nothing in
  Ixian-Core, nothing of `codeqlfix` (`scripts/pins-codeqlfix/**`, its helper, `scripts/smoke-test.mjs`) · R2: a comment says
  what or why, never history (no batch or session name — `mediagate2` and `mediagate` are batch names —, no "round", no
  "#46 rN", at most ONE decision number per comment line) · R5: no probe outside the dev fence · R6: no app C# file grows past
  1,500 lines; `SettingsPage.xaml.cs` (2,286) and `SingleChatPage.xaml.cs` (10,685) get NO added line (an edited line that
  keeps the line count is allowed in `SettingsPage.xaml.cs` only).
- Budget (R1, the prompt): app C# code lines **+70** (A ≤ 40, B ≤ 30), `src/**` **+60** (A ≤ 30, B ≤ 30) — measure with
  `node scripts/size-count.mjs --base origin/redesign/frontend --head <your tree>` in your copy (it needs a git tree: commit
  nothing; ask the lead for the count if your copy is not a git tree).
- Each agent works in its OWN full copy of the tree (with `node_modules`) at its scratch folder and runs only its own pins
  (`node scripts/run-pins.mjs --root <copy> pins-mediagate2/<mod>`) and csh (`node scripts/run-csh.mjs` in its copy). A red
  timing row: run the module alone again before you believe it (L153).

## 2 · Items and ownership (file scopes are disjoint)
| Item | Agent | Model (effort high) | Owns (files / folders) | Reads only | Owes | Scratch |
|---|---|---|---|---|---|---|
| 0 | builder-0 | Claude Opus | `scripts/pins-mediagate/a-shell.mjs`, `scripts/pins-mediagate/breaks.mjs` (only if a break must follow the wait) | `scripts/smoke-test.mjs`, `scripts/run-pins.mjs` | the mechanism (what crashes, why, harness or pin); a condition wait with a generous limit; a failed wait = a red row of the pin, never a throw out of the module; every check keeps its verdict; `breaks.mjs` 24 / 24 red for exactly their reason | `/home/claude/agents/w0/` |
| A | builder-a | **Claude Fable 5.2** (bridge code, #1612; #2177 (2)) — the test code that was left (the breaks runner, the csh line, the report): **Claude Opus** (#2331 (1)); a fault in the code of item A itself: a Claude Fable 5.2 builder | `src/shells/settings.html` (the privacy row, `mediaAutoloadPref` callers, `sendAutoDl`, `onMediaAutoload`, the `setCaps` handler) · NEW `Spixi/Pages/Settings/SettingsPage.MediaWord.cs` · in `SettingsPage.xaml.cs` ONLY the lines `:316` (the `setCaps` send), `:1132` (the copy write) and, after review round 2, `:1458` (the re-present call), each edited in place · NEW `Spixi/Pages/Chat/SingleChatPage.MediaWord.cs` · `src/shells/chat.html` ONLY with a pin that proves the need (and the `pins-mediagate` pins stay green) · `Spixi/Utils/SpixiFlags.cs` (ONE new block `MediaWordFlags`, after the last type) · NEW `scripts/csh/MediaWordTests.cs` + its `csh.csproj` lines · NEW `scripts/pins-mediagate2/a-*.mjs`, `scripts/pins-mediagate2/breaks-a.mjs` · the re-base of the hashed / source pins that hold the settings shell, the chat page, the Settings page or `SpixiFlags.cs` (each named, a note, rule unchanged) | `SAutoDownload.cs`, `chat.html`, `pins-mediagate/**`, `S16PassRules.cs`, `Utils.cs` | § 4 below | `/home/claude/agents/wa/` |
| B | builder-b | Claude Opus | `src/shells/dev.html` (the rows) · `Spixi/Pages/Dev/DevPage.xaml.cs` · NEW `Spixi/Utils/SwitchRowRules.cs` · NEW `scripts/csh/SwitchRowTests.cs` + its `csh.csproj` lines · `scripts/pins-memlean/walk-switches.sh` (its head) · NEW `scripts/pins-mediagate2/b-*.mjs`, `scripts/pins-mediagate2/breaks-b.mjs` · the re-base of the pins that hold the dev shell or `DevPage.xaml.cs` | `SpixiFlags.cs` (the keys of § 3 I-1), `SafetyRules.cs`, `PerfB1Rules.cs`, `S16PassRules.cs` | § 4 below | `/home/claude/agents/wb/` |
The lead owns: `scripts/smoke-test.mjs` (ONE registration line for `pins-mediagate2`), the merge of the two `csh.csproj` line sets
and of the two re-bases of `scripts/pins-mediagate/b-page.mjs`, every doc (`docs/**`, `DECISIONS.md`, `CLAUDE.md`, lessons,
packets P135–P138, gate rows, the walk sheet).

## 3 · Interfaces between items (the only way two items meet)
| Name | Shape | Provider | Consumer |
|---|---|---|---|
| I-1 the switch keys | `MediaAutoFlags.AutoWordKey` = `"flagMediaAutoWord"` (exists) · `MemoryFlags.MemCollectKey` / `CacheTrimKey` / `InvSkipBlockKey` (exist) · NEW `MediaWordFlags.SettingsWordKey` = `"flagMediaSettingsWord"` · NEW `MediaWordFlags.ResendKey` = `"flagMediaWordResend"` — `public const string` in `SpixiFlags.cs`; int prefs, absent = 1 (ON), a stored 0 acts only in dev mode (`S16PassRules.effectiveFlag`), read once per process, a throwing store = ON | A (new two) | B |
| I-2 the switches | `MediaWordFlags.SettingsWord` (bool), `MediaWordFlags.Resend` (bool); one state line at first read, fixed words: `[FLAGS] mediaword settings=<0\|1> resend=<0\|1>` (the `MediaAutoFlags` pattern, `SpixiFlags.cs:1133-1162`) | A | the walk sheet |
| I-3 the settings word | the settings document's existing `setCaps` list gets `MediaWordFlags.settingsWord(MediaWordFlags.SettingsWord, SAutoDownload.loadPicturesRead)` appended (fail closed after review round 1: an unknown copy gives `mediaAutoOff`) (`",mediaAutoOn"` / `",mediaAutoOff"` / `""`) — `:316` edited in place, `caps += mediaWordCap();`; after review round 2 the same word alone again on every re-present (`resendSettingsWord()`, called on the existing line `:1458` of `onRepresentedNative`) | A (C#) | A (settings shell) |
| I-4 the re-send | `SingleChatPage.onMediaWordChanged(string word)` (public, main thread, never throws, logs a failure by TYPE only): sends the ONE word the Settings partial computed with `MediaWordFlags.resendWord` (fail closed: On only when the read-back said On) on `setCaps`, when it is not `""` and a document of this page ran `onLoad` (`selfAvatarDoc`, set in the same main-thread call as that push and never reset); called for every `Utils.getChatPages()` page only when the word is not `""` (`MediaWordFlags.Resend` ON, `AutoWord` ON, the copy changed or a read was unknown) | A | A |
| I-5 the Developer rows | six names, ONE table in `SwitchRowRules` (the `SafetyRules.DevSwitchNames` / `PerfB1Rules.devSwitchVerb` pattern), in this order: `mediaautoword` → I-1 `flagMediaAutoWord` · `mediasettings` → `flagMediaSettingsWord` · `mediaresend` → `flagMediaWordResend` · `memcollect` → `flagMemCollect` · `cachetrim` → `flagCacheTrim` · `invskipblock` → `flagInvSkipBlock`; verb `ixian:devflash:<name>:<0\|1>` (1 = the switch ON = the new path, the polarity of the newest family, Session Safety; stated on the card); stored ONLY with dev mode on and `S16PassRules.parseFlagTail`, then the existing `pushFlagsDev()`; the branch sits BEFORE the catch-all `ixian:devflash:` branch and no earlier branch takes a name; the positions ride a SECOND argument of the EXISTING push `window.setFlagsDevSafety` (`"a,b,c,d,e,f"`, the stored values, absent = 1, in the table order) — no new push name; a dev.html without the second argument shows no new row; labels name the key and say "acts at the next start"; the row for `flagMediaAutoWord` is NOT the older row `mediagate` (`MediaInputGate`): its label says so | B | the walk sheet |

A change to this table goes through the lead; both sides get the new text.

## 4 · What each agent owes and returns
**Item 0:** the mechanism in writing (reproduce: the module alone while CPU burners run); the fix; `node scripts/run-pins.mjs
pins-mediagate/a-shell` green alone and green under the same load; `node scripts/pins-mediagate/breaks.mjs` → the count line.
Say whether the smoke harness is at fault (a top-level `await` of a module that throws ends the whole run) — a finding, not
an edit of `scripts/smoke-test.mjs`.
**Item A:** the settings shell (A1 of § 0) with these exact states — `wait` (no `setCaps` yet: the row shows Off, a send
cannot happen without the `photoAutoDl` cap), `none` (a list with neither word: today's path, word for word), `on` / `off`
(the row shows the word; R1 carries the word's value; R2 writes the key as today and sends `next`, then the shell's word
becomes `next`); a later list without a word never undoes a word. The C# partials and the flag block. Pins on the BUILT
shells (jsdom, the real pushes through `executeUiCommand`, an in-memory page store, with a CONDITION wait, not a fixed boot
sleep): `a-settings`, `a-chat` (the on → off re-send its own row), `a-cs` (C# source, limits in the head), csh
`MediaWordTests`. Every pin with a break in `breaks-a.mjs`.
**Item B:** the rows, the DevPage branch and the rule file of I-5; the head of `walk-switches.sh` (keep the file; the head says
"Debug builds only — `run-as` is refused on the Release walk build; the walk uses the Developer rows", and the sentence "the dev
build is debuggable" is corrected in it); pins on the BUILT dev shell (`b-dev`), C# source pins for the branch order and
`pushFlagsDev` (`b-cs`), csh `SwitchRowTests`. Breaks in `breaks-b.mjs`.
**Every agent returns:** the list of files it CHANGED (the lead copies back only these) · per pin the command, the green line,
the break and its red line · the size of its change (code lines per file) · what it could not prove (⚠ C# UNCOMPILED: csh
compiles only what `csh.csproj` names) · anything outside its scope: a note, not a fix.

## 5 · Integration order and checks (the lead)
1. Item 0 → item B → item A land in the lead's tree (the saved patches of the first run, against `a522c5c6`); the two
   re-bases of `pins-mediagate/b-page.mjs` merged by hand; the stub `MediaWordFlags` of `SwitchRowTests.cs` dropped; the
   `MediaWordTests.cs` line in `csh.csproj` → the FULL pipeline → the `--check` gates.
2. The ONE registration line for `pins-mediagate2` in `scripts/smoke-test.mjs` after the `pins-mediagate` line; grep the smoke for
   the tokens of every edited line (the INLINE pins, L84).
3. The full smoke (detached, log in a file; nothing beside it, L153) + CSH + the breaks runners + `size-check` → the #46 loop
   (Claude Fable 5.2: security-only, `src/shells/settings.html`'s privacy row, `SettingsPage.MediaWord.cs` + the chat partial;
   Claude Opus: the pins, item B, item 0, the records) → the export → commit, ONE push, read back, compare link.

## 6 · Stage 2 (R4, #1963 (8))
| Switch | Old path (what stage 2 deletes) | Plumbing | Pins |
|---|---|---|---|
| `MediaWordFlags.SettingsWord` (`flagMediaSettingsWord`) | the `none` path of the settings row for a new exe: the row from the key and R1 from the key (`settings.html` `mediaAutoloadPref` callers); the `""` arm of the word | the key, the flag block bit, the Developer row `mediasettings` | `pins-mediagate2/a-settings` none-state rows |
| `MediaWordFlags.Resend` (`flagMediaWordResend`) | the branch that does NOT re-send (the copy changes and the open chat pages keep their old word) | the key, the bit, the row `mediaresend` | the switch-OFF rows of csh `MediaWordTests` |
The Developer rows (item B) are developer surface: stage 2 removes each row with its switch.

## 7 · Escalation log
| Item | Attempt | Model | Result | Next |
|---|---|---|---|---|
| A | 1 (2026-12-03) | Claude Fable 5.2 | code and pins written, pins green; stopped by the account's Fable limit before the breaks runner ended | the rest of the test code by a Claude Opus builder (#2331 (1)) |
| A | 2 (2026-12-06) | Claude Opus | the breaks runner: 42 / 42 red for exactly their reason, no change needed | review round 1 |
| A | 3 (2026-12-06, review fix) | Claude Fable 5.2 | a failed read of the copy made the word On (two readers): `SAutoDownload.loadPicturesRead`, the fail-closed `settingsWord` / `resendWord`, one word for all pages; comments | the pins re-based by a Claude Opus builder |
| A | 4 (2026-12-06, review round 2 fix) | Claude Fable 5.2 | a parked Account page kept the word of its load (a stale On could be sent back by a pick): `resendSettingsWord()` on every re-present (`:1458`, in place); the reader in the file's format; comments | pins s11, s12, k6 and the reader in csh by a Claude Opus builder |
| A | 5 (2026-12-06, review round 3 fix) | Claude Fable 5.2 | a word-only `setCaps` list rebuilt the hub and could flush a save on the warm-parked document: `settings.html` `setCaps` returns after the in-place move for such a list | the parked order in s13, the warm hub in s14 and their breaks by a Claude Opus builder |
| B | 2 (2026-12-06, review fix) | Claude Opus | the labels say where a switch acts; six code lines less by format; break s9 | — |
