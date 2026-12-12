# Handoff 2026-12-09 pushoff — the Android push opt-out reaches OneSignal; the group avatar value read and pinned

Session `pushoff` (Mission Control `pushoff`; prompt `claude/session-pushoff-prompt.md`; it ran 2026-12-09 to 2026-12-12). Read this FIRST, then DECISIONS
#2431–#2439. Number block: #2431–#2440 (used: #2431–#2439; #2440 stays empty) · lessons L394–L395 (both used) · packet
P144. The main chat gives the next block and writes the next prompt.

## 0 · State
- Branch: `work/pushoff` from `redesign/frontend` @ `279e4c0b` ("Merge pull request 42 from Rexoflex/work/train5") · push:
  made AFTER the last commit, each commit read back through the GitHub API (#1546 (3)) · pull request: Damir opens it with
  `https://github.com/Rexoflex/Spixi/compare/redesign/frontend...work/pushoff?expand=1` — OR the main chat puts the branch
  into a merge train with `renewkeys` (the two batches both add a `scripts/csh/csh.csproj` line, a smoke registration line
  and record files; the session did not open a pull request, #1546) · merge = Damir (a merge commit, #1505).
- CI (`redesign-ci`): not run at the time of this commit (it runs on the pull request).
- Smoke: observed **8240 rows: 8239 pass + the late-run timing row `pins-fixb1/f-scrollbar` 1c (green alone, 2 of 2)** on `work/pushoff` @ `2c01925`, 2026-12-12; expected in `redesign-ci`: `smoke test CLEAN — 8240 pass` (= 8223 + 11 `pins-pushoff/a-cs` + 6 `pins-pushoff/b-avatar`; the runs and their trees: DECISIONS #2437) · CSH `pass=1230 fail=0` (= 1191 + 39 `PushUnsubTests`).
- Checks: `build-shells --check` ✓ · `build-locales --check` ✓ · `cs-syntax-check` 321 files ✓ · `size-check` PASS (R2 /
  R5 / R6) · the two break runners: `breaks-a` 171 breaks (123 on the source pin, 48 on the rules) and `breaks-b` 42, each red for exactly its reason (which run read which tree: #2437). Not run, and why: the other gates of § G2 (the batch changes no `src/**`,
  no string, no icon, no shell).
- Size (R1 / R3, `node scripts/size-count.mjs --base 279e4c0b --head HEAD`): app C# code 65,254 → 65,318 (**+64**; store-compiled +62), comment +38, blank +11, files 272 → 273, switches ±0 (62), files over 1,500 lines ±0 (9); `src/**` ±0. The R1 budget was +45: over by 19 (§ 5).
- Review: the verdict and its rounds: DECISIONS #2438 · brief `docs/review-brief-pushoff.md` § 5 · models: lead Claude Fable 5.2 (the prompt names Claude Opus: § 4) · builders Claude Opus (item 1) and Claude Sonnet (item 2) · the two read-only reads before the build (the SDK mechanism, the avatar value) Claude Opus · readers Claude Fable 5.2 (the security-only pass and `SPushService.cs`) and Claude Opus.
- ⚠ C# UNCOMPILED: `Spixi/Platforms/Android/SPushService.cs` (Android only: the FIRST compile is Damir's Android walk
  build, card T-ABUILD), `Spixi/Meta/SNotificationPrefs.cs` (the Windows job of `redesign-ci` compiles it first).
  `Spixi/Utils/PushUnsubRules.cs` is compiled and executed by the C# harness, and by the Windows job.
- New files: `Spixi/Utils/PushUnsubRules.cs`, `scripts/csh/PushUnsubTests.cs`, `scripts/pins-pushoff/` (4 files),
  `docs/contract-pushoff.md`, `docs/review-brief-pushoff.md`, `docs/walk-pushoff.md`,
  `docs/be-review-pack/P144-push-unsubscribe-own-request.md`, this file. Uncommitted work of other sessions: none.
- Definition of done, rows changed in `docs/release-readiness.md`: NEW `WK-PUSHOFF` (OPEN: the walk), NEW
  `G-ONESIGNAL-GET` (OPEN: Damir's ruling on question Q-1).
- Still owed: the walk on the Galaxy A52s (`docs/walk-pushoff.md`; the main chat makes the script `pushoff-2.ps1` first,
  the sheet's head says what it must do) · the first Android compile · the Apple card I-1 later · Damir's answer to Q-1.

## 1 · What this session did
| Item | Result | Evidence (file:line / pin / DECISIONS) | DoD row |
|---|---|---|---|
| 1 · the push opt-out reaches OneSignal (`n-20261206-push-off-still-wakes`) | Built, Android only, no switch (#1321). Mechanism read in the SDK source: with consent withdrawn the SDK never sends the opt-out (the gate refuses every non-GET request, and a refused operation blocks the queue for ever). The way chosen (W2): consent is withdrawn first and the app sends OneSignal's own opt-out request itself — ONE `PATCH https://api.onesignal.com/apps/<app id>/subscriptions/<subscription id>` with `type`, `token`, `enabled:false`, `notification_types:-2`; only the server's answer (200–299, 404, 410) sets the stored proof; owed until proven: the switch, a node start, a connectivity change; a phone that is already Off is repaired at its next start; On gives consent and calls `OptIn()` always | #2431 (the mechanism), #2432 🟡 (the way and the lead's reading of the prompt's rule), #2433 (the rule as built), #2435 (the pins); `Spixi/Utils/PushUnsubRules.cs`, `Spixi/Platforms/Android/SPushService.cs` (`applyPushProviderPreference`, `sendUnsubscribeIfOwed`), `Spixi/Meta/SNotificationPrefs.cs` (`pushUnsubDone`); `scripts/csh/PushUnsubTests.cs`; `scripts/pins-pushoff/a-cs.mjs` (a tripwire: the four consent methods whole by hash + token counts over every C# file of the app) + `breaks-a.mjs`; P144; the gate section "Session pushoff" | WK-PUSHOFF |
| 2 · the group avatar value (`n-20261122-group-avatar-src-unvetted`) | Read and pinned, NO app change. **Where the value comes from:** every avatar argument that `SingleChatPage.xaml.cs` sends is `""`, a placeholder name, a `data:` picture that C# encodes itself, or C#'s own path made from the Base58 address; a group row's picture goes `avatarForRow` → `setAvatarFor`, which the shell checks with `AVATAR_URI_RE`. **So no value of another user reaches a picture address unchecked.** The unchecked row argument in the shell is inherited from the fork point and is safe only because C# never passes another user's text there (recorded with three options, not fixed) | #2436; `scripts/pins-pushoff/b-avatar.mjs` (b1–b4 behaviour on the built chat shell: 31 hostile values, of them 21 one part away from a valid value, and five positive controls; b5–b6 the two C# blocks by hash) + `breaks-b.mjs` | — (the item closes with the merge) |

## 2 · Walk
Sheet: `docs/walk-pushoff.md` = the page "Spixi walk — pushoff" (11 cards: S-BRANCH, W-BUILD, A-PRE, T-ABUILD, A-BUILD,
A-REPAIR, A-ON, A-OFF, A-OFFLINE, A-END, I-1). Android (Galaxy A52s) + one Windows card; Apple later. Result: owed.
- The order matters: A-PRE runs with the OLD build on the phone (the switch On, then Off) BEFORE the new build is
  installed, so that the repair has something to repair.
- The Android cards use the script `pushoff-2.ps1` that the main chat makes from `pushoff-1.ps1` (the sheet's head lists its
  three steps `clear`, `count`, `run` and every count it must print: `unsub`, `unsub2xx`, `answers`, `unsubfail`, `owed`, the
  four counts of `pushoff-1.ps1`, `push`, `row`, `seen`, `onesignal`).
- The first run against OneSignal's real server is card A-BUILD: `answers=[200]` (or another 2xx) is the proof that the
  server takes the request. `answers=[400]` = the server refuses the body; `[401]` / `[403]` = the OneSignal app has
  identity verification on; `[0]` = no answer.
- The cable: T-ABUILD and A-OFFLINE.

## 3 · Proposed next steps (the main chat decides)
Outcome: an Android user who turns the push provider Off gets no OneSignal push, and the note under the switch is true
for the unsubscribe. We know it by the walk rows `push=0` and `answers=`.
1. The merge train with `renewkeys` (or the compare link), then `redesign-ci` (the Windows job compiles the rule file and
   `SNotificationPrefs.cs`).
2. The script `pushoff-2.ps1`, then the walk.
3. Damir's ruling on Q-1 (§ 4).

## 4 · Open questions and dials
| For | Question (with its options) | Blocks |
|---|---|---|
| Damir | **Q-1 (#2434): with the switch Off the OneSignal SDK still sends GET requests** (`android_params.js?player_id=<subscription id>` at every start of Spixi; the feature-flag GET while Spixi is in front; read in the SDK source, not measured). The note under the switch says "nothing more is sent to OneSignal". Options: **(a)** accept the GETs and correct the note and the code comments (a string change, a batch with `src/**`); **(b)** do not start the SDK while the switch is Off (no SDK traffic at all; it changes #493: a push that wakes a dead process finds no handler — with push Off none should come; the handlers and this batch's id read must move); **(c)** measure first on the test phone (a proxy capture, or the SDK's debug log), then (a) or (b); **(d)** v1.0.x. The lead's grade: (c) then (b) > (a) > (d) | nothing of this batch; the truth of the note |
| Damir | The R1 budget: the batch has +64 app C# code lines against +45 (the reason: § 5) | nothing; his to rule at the pull request |
| Damir / the main chat | The lead of this session ran on Claude Fable 5.2 (the model of the chat that was opened); the prompt names Claude Opus. No app code was written by the lead | nothing |
| BE | P144 "Your read": is identity verification off in the OneSignal app; his view on #493 for Q-1 (b) | Q-1 (b) |

## 5 · Recorded, not changed
- The limits of the unsubscribe (P144 "Known limits"): an On while our request is in flight; an Off while a request of the
  SDK has already passed its gate; a try with no answer or no proof is not repeated on a timer; an Off before the SDK has
  a server id; a 404 within a minute of the first registration; a token newer than OneSignal's; the type `AndroidPush`;
  OneSignal's server can switch the SDK's gate off.
- The iPhone push code (`Spixi/Platforms/iOS/SPushService.cs`): not changed (the prompt). Its Off path calls `OptOut()` on a
  live SDK with consent never withdrawn, so the defect of Android should not exist there; card I-1 checks it.
- The comment block of P1 in `registerEarly` still says that `ConsentRequired` makes `Initialize` "TRANSMIT NOTHING": not
  true for GETs (Q-1). This batch corrected only the comments of the blocks it changed.
- The chat shell does not check the row's own avatar argument, `setAvatar` or `addContact`, and has no Content-Security-
  Policy (#2436: inherited class; three options for a later batch; the chat page has 138 characters left, L382).
- R1: +45 was the main chat's estimate. The push file needs a lock block (an answer and a use of the switch must not
  cross), the one deferred call, a handler with no redirect and no cookie, three log lines and the two fences of rule R5
  (four lines); the rule file has a fourth step. Each came from the lead's review, from review round 1 or from the size gate.
- The inline smoke pin "★★ #708 [Android]" was re-based (it held the old, faulty order): #2435.
- The size gate was first run on a commit AFTER round 1 (before it the lead ran it with the base as head, which passes
  always): it failed on rule R5 for six log lines with the tag `[NOTIFDIAG]`; fixed before the full smoke (#2438).
- Reader A of round 1 read the tree BEFORE a full smoke of the changed tree (the pins, CSH and the gates were green; the
  full smoke ran after the round-1 fixes, before the last readers): a deviation from the fixed order of
  `docs/orchestration.md` § 4, made to save an hour.

- The review of the two PINS took four rounds (nine MAJORs, all in the pins or their breaks; the app C# was closed at
  round 3 of its scope with no MAJOR in any round). Recorded, not fixed, from round 4: `docs/review-brief-pushoff.md` § 5
  (a count that misses compound writes of the preference; the store of the preference; when `initialize()` first runs;
  a combination of loosenings of the shell's avatar check — C#'s `data:` guard holds the value out).
- After the last reader round the lead changed comment text in the heads of the two pins and records only (#2438).

## 6 · Lessons (also appended to docs/lessons.md)
- L394 — a third-party SDK's consent gate is read in its source before a privacy claim rests on it; an unsubscribe that
  must hold after consent is withdrawn is sent by the app and proven by the HTTP answer (#2431, #2432, #2434).
- L395 — a stored proof that an asynchronous answer sets and a user action clears needs ONE lock around both writes and an
  epoch counter; clear the proof at every use of the switch (#2433).

- No number left in the block (for the main chat's next block): (1) a fix found in one of two sibling pins is carried
  to the other in the same round; (2) a deliberate break counts only with its REVERT PROOF — with the fix taken out of
  the pin, the break must no longer be red as planned (three breaks of round 3 were red with the old code too);
  (3) a pin that counts tokens says in its FIRST version "a token that no count names is not held" (#1735).

## 7 · Repo commands for Damir (PowerShell, one line at a time)
```
cd "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Spixi"; git status -sb
cd "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Spixi"; git fetch origin
cd "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Spixi"; git switch work/pushoff
cd "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Spixi"; git pull --ff-only
```
- Do NOT build Android before card A-PRE of the walk (it needs the build that is on the phone now).
- Windows: Visual Studio builds; start with **Ctrl+F5** (#1844 (1)), never `dotnet build` (#663).
- Android: the lines of card T-ABUILD (wipe the Android build folder and `Spixi\obj`, a Release build with
  `-p:SpixiDevCoexist=true`, `adb -d install -r`).
- The pull request: the compare link of § 0; check "base repository: Rexoflex/Spixi · base: redesign/frontend"; the merge is
  "Create a merge commit" (#1505). Never the link that `git push` prints.
