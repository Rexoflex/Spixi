# Review brief — fixb7 (#2461–#2472)

Work order for the #46 adversarial loop of session `fixb7` (lead Claude Opus). Written BEFORE round 1. The verdict goes
into § 5 when the loop closes (#660). Prompt: the project docs `claude/session-fixb7-prompt.md` and
`claude/session-fixb7-addendum.md` (the addendum wins); contract: `docs/contract-fixb7.md`.

## 1 · What the batch is
| Item | What landed | Where (files) | DECISIONS |
|---|---|---|---|
| 1 store link re-check (#2242 I-1…I-3; ruling 2169 (3)) | `put` checks the link again after its count / prune and before the temp write and before the move; the stray and prune deletes, `scanSource`, `wipeKind` and `deleteTree` check the folder (and its parents up to the root) again before each delete; `readInto` opens no file shorter than the header (a FIFO, device or socket reports length 0 and its open would wait) and reads nothing from a handle that cannot seek. No switch (#1321) | `Spixi/Utils/ChatMediaStoreRules.cs` (1,384 → 1,427 lines after fix round 1) · `scripts/csh/StoreRecheckTests.cs` (19 tests) · `scripts/pins-fixb7/breaks-a.mjs` | #2461 |
| 2 chip edge fade (#2085 option A; ruling 2396 (2)) | `chipRowFade` / `syncChipFade` set `is-fade-l` / `is-fade-r` on the Chats filter row; a mask gradient on the scroller only while a class is on; updates on scroll, resize, a ResizeObserver, and the counts path; keyboard focus scrolls a chip into view (`:focus-visible` only) | `src/components/chats-header.js`, `src/styles/components/chats-header.css` · `scripts/pins-fixb7/b-chips.mjs`, `breaks-b.mjs`, `b-chips-render.mjs` · `docs/renders/fixb7-chips/` | #2462 |
| 3 OneSignal row out of v1 (ruling 2405 (a)–(e)) | own switch `PushRowFlags` (`flagPushRow`, default OFF; a stored 1 acts only in dev mode); OFF: no cap `pushProvider`, no seed, the verb `ixian:notifPushProvider:` refused with a fixed log line, the preference reads On, a STORED Off is opted in again at the push start through the existing On path; ON: the base behaviour whole; the tenth Developer row `pushrow` | NEW `Spixi/Utils/PushRowRules.cs` · `SNotificationPrefs.cs` · `SettingsPage.xaml.cs` (2,286 lines, unchanged count) · both `SPushService.cs` · `SpixiFlags.cs` · `SwitchRowRules.cs` · `src/shells/dev.html` · `scripts/csh/PushRowTests.cs` (12) · `scripts/pins-fixb7/c-cs.mjs`, `c-row.mjs`, `breaks-c.mjs` · re-based pins (below) | #2463, #2464 |
| 4 "Allow camera" card (camera card: in) | a fourth view state `starting` (no card, no frame, hint or torch) when the host knows the camera was allowed before; the same latched request runs; success → scanning, failure → denied; no start within `START_WAIT_MS` = 2000 → the prompt card (never scanning); a late answer goes through the same latch | `src/components/scan-shell.js`, `src/bridge/scan-page.js` · `scripts/pins-fixb7/d-scan.mjs`, `breaks-d.mjs`, `d-scan-render.mjs` · `docs/renders/fixb7-scan/` | #2465 |
| 5 the CodeQL line (addendum § C) | `scripts/pins-pushoff/a-cs.mjs:259` reads the host with the file's `count` helper | that line | #2466 |

Re-based pins (a note in each; the rule unchanged, or as named): `pins-pushoff/a-cs` (a7 now also holds `pushProviderStored`
with the key and default TRUE; a9 two hashes; a11 `init` hash; `applyCount` Android 2→3, iOS 2→3) · `pins-bgpause/a-cs`,
`pins-renewkeys/a-card`, `pins-renewkeys/b-cs`, `pins-idlefix/b-dev`, `pins-mediagate2/b-cs`, `pins-mediagate2/b-dev`,
`pins-mediagate/b-page` (nine → ten Developer rows) · `pins-fixb1/g-sparekeep`, `pins-lockb/b-csharp`, `pins-histcs/a-path`,
`pins-defaultsb/a-defaults` (hashes of `SpixiFlags.cs` / `SettingsPage.xaml.cs`) · `pins-walkauto/a-auto` (`NOT_AUTO` +
`pushrow`) · three inline rows of `scripts/smoke-test.mjs` (the scanner start ~6822 / ~6824, the push preference and cap
~25153–25161) · csh `SwitchRowTests.cs`, `AddAgainRulesTests.cs` (the tenth row).

Not built, and why: the legal texts that still describe the OneSignal switch (`docs/legal/privacy-policy.md:97`, `:201`;
the bake `src/components/legal-docs.js:9`; `PRIVACY_HELD_SUMMARY` in `src/components/launch-shell.js:1001`) — Damir's ruled
legal copy; a question for Damir (#2467). I-4 and I-5 of #2242 — recorded, not this batch's.

## 2 · How to run
- Tree: the cloud twin, branch `work/fixb7`, range `0152059d..HEAD` (`git -C /home/claude/spixi diff 0152059d..HEAD`); a
  clean copy of the reviewed head is `/home/claude/final`. `../Ixian-Core` @ `097341a` present.
- Pipeline: FULL ran (the bundle before the shells); the `--check` gates green. CSH `pass=1300 fail=0` (= 1269 + 19 + 12, after fix round 1).
  Size: `size-check` PASS; app C# code +48 (budget +60), src code +43 (budget +50).
- Smoke: the full run on `/home/claude/final` ran while round 1 started (it crashed; see § 5); the run on `75160da` is the batch's line; the baseline on the base was 8,261 rows with two
  timing rows green alone (`pins-s4/chat`, `pins-leanfollow/c-plain-packaged`, #1827 (4)).
- Commands a reader may run AFTER the file `/home/claude/GO2` exists (never before, never the full smoke): `node
  scripts/run-pins.mjs <dir/mod>`, `node scripts/run-csh.mjs`, the breaks runners `node scripts/pins-fixb7/breaks-<a|b|c|d>.mjs`
  — run them in YOUR OWN copy (`git -C /home/claude/spixi worktree add --detach /home/claude/rv/<you> HEAD`, then link
  `node_modules` to `/home/claude/spixi/node_modules`; `/home/claude/rv/Ixian-Core` is linked), never in `/home/claude/spixi`.

## 3 · Auditor scopes (disjoint)
| Auditor | Model | Scope | Focus |
|---|---|---|---|
| A | Claude Fable 5.2 | security only, the whole delta | the handover gate lens (introduced vs inherited): a new verb, push, cap, `spixi.*` key, log line, network fetch, file op, WebView setting, HTML sink; C# touches no risky parts; the frozen bridge; does item 3 leave a path where the app sends to OneSignal against the user's stored choice in a way the base did not, or keeps a promise it no longer keeps; item 4 L157 (no gate frees itself on a timer) |
| B | Claude Fable 5.2 | `Spixi/Utils/ChatMediaStoreRules.cs` whole + `scripts/csh/StoreRecheckTests.cs` + `breaks-a.mjs` | every re-check: is it after the listing and before the act, under the right lock, can it delete or write through a link, does it change behaviour on an input with no link and no non-regular file (the differential test: 0 differences on the no-link driver, 5 differences only in the I-1 case of the original driver), the never-throw and log-nothing rules, the count bookkeeping when a re-check refuses, the FIFO rule (length 0 before the open; `CanSeek`), the 1,500-line rule, comments true and without history |
| C | Claude Opus | item 3: the C# and its pins | the state table of the contract § 3 against the code on both platforms; the `return` in the verb branch of `SettingsPage`; the start rule (no recursion, no double initialise, what it does to pushoff's `switchUses` / `pushUnsubDone`); iOS `MainThread.BeginInvokeOnMainThread(applyPushProviderPreference)`; `rowAbsent`; the `[FLAGS]` line; every re-based pin: is the rule truly unchanged, or weaker (name it); c-cs / c-row / breaks-c |
| D | Claude Opus | items 2, 4, 5 + the inline smoke re-bases + the smoke registration | behaviour of the fade and the starting state on the built shells, the time-out fallback, the late answer, the pins and their breaks (does each pin fail when the behaviour breaks?), the renders (look at them), the a-cs line 259, the three inline rows, the registration line |

## 4 · Non-negotiables and accepted dials
- Must hold: the PARAMOUNT isolation invariant (#220/#221) · C# touches no risky parts · no WebView path into a file op · no
  URL / address / name / text in logs · the bridge frozen (no new verb, push, cap name or `spixi.*` key) · bundle BEFORE
  shells · R2 / R5 / R6 · L157.
- Accepted (do not re-open): ruling 2405 and the main chat's proposals (a)–(e) (the row out, the switch, the cap, both
  platforms, a stored Off gets push again without a question, pushoff's code stays) · ruling 2396 (2) option A (no arrow, no
  second line, no "More", no string) · ruling 2169 (3) (the store fix) · item 4 in (the session doc: "camera card: in").

## 5 · Verdict
**CLEAN at round 2 (the code).** MAJOR per round: 3 → 0 in the code (round 2: one MAJOR in the walk sheet, a doc, fixed
as a doc correction after the round). Readers by #1606, fresh and read-only, high effort; no reader below the named model.

| Round | Reader | Model | Scope | Result |
|---|---|---|---|---|
| 1 | A | Claude Fable 5.2 | security only, the whole delta | CLEAN — 0 MAJOR · 1 MINOR (A-1: the legal texts still describe the row → #2467, G-PRIVACY-ROW) · 5 NIT (A-2 P147 "once" → "every start"; A-3 … A-6 the store, folded into fix round 1) |
| 1 | B | Claude Fable 5.2 | `ChatMediaStoreRules.cs` whole | NOT CLEAN — 3 MAJOR (F1 the prune's empty-folder delete, F2 the tree delete's last folder removal, F3 the sweeps and the wipe: no look after the listing) · 5 MINOR (F4 the tree delete from the failed rename looked only up to the account folder, F5 the failed put's temp delete, F6 a false header rule, F7 three surviving mutations, F8 a refused look left the count high) · 3 NIT |
| 1 | C | Claude Opus | item 3 | CLEAN — 0 MAJOR · 2 MINOR (C-1 the iPhone start rule only on the permission task's success; C-2 Android may ask twice — both recorded in P147) · 5 NIT (labels, fixed) |
| 1 | D | Claude Opus | items 2, 4, 5, inline re-bases | CLEAN — 0 MAJOR · 1 MINOR (D-1 the fade ignored the row's padding — fixed, pin f8, break j16) · 5 NIT (D-5 fixed; D-2, D-3, D-4, D-6 recorded) |
| — | (the first full smoke) | — | — | crashed at `pins-s17/g-slide-layer` (a boot wait under load; green alone); GATE 64 red (the mask's `#000` without a `sanctioned:` reason) — fixed |
| fix 1 | builder-a (Opus), builder-b (Sonnet), lead | — | — | every finding of round 1 fixed (the store: 8 tests, 13 breaks more; the chips: f8, j16; labels and records) |
| — | full smoke on `75160da` | — | — | 8,298 rows = 8,261 + 37 new pin rows; 8,297 pass + 1 red (`pins-photo1a/b-store` b12: a count of `linked(` in `put`, 1 → 4) — re-based in `246a0ff`, green alone |
| 2 | B2 | Claude Fable 5.2 | `ChatMediaStoreRules.cs` whole (at `75160da`, SHA-256 `2bb262f0…`) | CLEAN — 0 MAJOR · 2 MINOR · 4 NIT; every round-1 finding fixed (each verified, F4 by a forced failed rename) |
| 2 | E | Claude Opus | break-my-verdict over everything else, the fixes and the records | NOT CLEAN by the walk sheet only — 1 MAJOR (E-1: no card turned Developer mode on) · 2 MINOR (E-2 A-PUSH does not tell the build apart; E-3 the scanner's first open on a phone with no grant key) · 3 NIT; the code and the pins of items 2–5 held every break tried |

Recorded, not changed (the last code round; the direction of a fix for a later batch):
- B2-1 (MINOR, inherited): the tree delete's FIRST step (`realDir(dir)` at depth 0) runs with no look at the root; only an
  entry that is itself a link named `del-*` can be removed (as a link) through a root that became a link. Fix: one look
  `linkUp(Path.GetDirectoryName(dir)!, root)` before `realDir(dir)`, a test and a break.
- B2-2 (MINOR): the 19 tests prove each place but not each LEG of a look: `linked(…)` → `linkDir(…)` at three sites, `>=` →
  `>` in `linkUp`, `linkDir(root) ||` removed at two sites leave the tests green (the real file holds). Fix: one test per leg
  (a root link and an account link at each site), one break each (the reader's probes:
  `/home/claude/rv/b2-scratch/ReviewerB2ProbeTests.cs`, not in the repo).
- B2-3 … B2-5 (NIT): header rule 4 is too strong for a LISTING (a chat folder can be listed through an account link; every
  act after it is refused); `whole = false` also means "a look refused"; the temp left behind a link is not deleted by a
  later count.
- D-2, D-3 (NIT): the counts path forces a layout read on every model change; the window listener and the observer have
  no teardown (one header per page). D-4 (inherited): the fallback card keeps the in-flight spinner while the first
  request holds the latch (#2465 🟡). D-6: 2000 ms is not measured (walk A-SCAN notes a "late camera").
- E-6: the DECISIONS rows are written by the records commit (#2461–#2470).

Doc corrections after round 2 (no code): E-1 (S-NOTE turns Developer mode on where it is off, both devices; R-END puts it
back), E-2 (A-BUILD named as the build's proof in the card, the gate row and WK-FIXB7; A-PUSH an outcome check), E-3
(A-SCAN: judge from the second open when the first shows the card), E-4 (the counts), E-5 (A-PUSH starts on Chats). No
further reader read these doc lines.

The code files are committed exactly as the last readers read them (B2 read the store at `75160da`; E read the rest at
`246a0ff`). SHA-256 (first 16 hex): `ChatMediaStoreRules.cs` 2bb262f040a351e3 · `PushRowRules.cs` 98acd4d1fe2c7077 ·
`SNotificationPrefs.cs` 35b594d1fded52ac · `SettingsPage.xaml.cs` 0b52ee2417bb2cf8 · Android `SPushService.cs`
45d9d2b868215db1 · iOS `SPushService.cs` adead82b067de28e · `SpixiFlags.cs` 5cab75613ab57772 · `SwitchRowRules.cs`
7931cc671cc38271 · `chats-header.js` f52fca1b76a4f573 · `scan-shell.js` f597da2ae9220eda · `scan-page.js` 3b7478ee29a3f16a.
