# Handoff 2026-12-08 train5 — merge train 5: `idlefix`, then `bgpause`, in one branch; none out

Session `train5` (Mission Control `train5`; prompt `claude/session-train5-prompt.md`, which points at
`claude/session-train1-prompt.md`). Rows #2406–#2415, lessons L389–L390, no packet. Git and pins only: no feature, no app
line of its own.

## 0 · State
- Branch `work/train5` from `redesign/frontend` @ `a40d7d6f` (the merge of pull request 41, `walkauto`: case B of the
  prompt). Commits, in order: `c728796` (merge `work/idlefix` @ `726247f5`) · `0168cf4` (merge `work/bgpause` @ `b1afffdb`) ·
  `414f048` (three pins re-based for the eight rows, #2408) · `9cb8746` (the pin item of #2387, #2410) · `398e8fd` (the csh
  test of DevPage's reader, #2407) · `f743ee2` (a pin comment, security round 1 NIT-1) · `bda5ca8` (the records) · `0e47533`
  (`pins-idlefix/breaks-b` k1 re-based, #2408) · the round-1 fix commit (records and pin comments) · the verdict commit. Author and committer
  Damir's identity, unsigned.
- Gates (#2411): smoke 8223 rows (= 8194 + 15 idlefix + 14 bgpause): one full run on `577ca4f` read 8222 ✓ + the
  known late-run timing row `pins-fixb1/f-scrollbar` 1c, green alone 2 / 2 (#2313, #1827 (4)); CSH `pass=1191 fail=0`, both
  `--check` gates, cs-syntax-check 320 files, the break runners as planned, size PASS (R1 app C# +167: idlefix +28 of +30,
  bgpause +139 of +120 — the overrun of 19, #2367, is Damir's to rule at the pull request).
- Review (#2414): CLEAN at round 2 — `docs/review-brief-train5.md` § 5.
- A change after CLEAN (the main chat's note on pull request 42, head `d7a69f99`): two CodeQL alerts "Incomplete
  multi-character sanitization" in `pins-bgpause/a-cs` (`off`) and `pins-memlean/a-collect` (`ours`) fixed in the code by a
  replace loop until nothing changes (#2307's shape; nothing dismissed) — `1e4dbdd`; breaks as before; `smoke test CLEAN —
  8223 pass` on `1e4dbdd`; a fresh reader CLEAN (brief § 5a). No app file differs from `d7a69f99`: the build of that head
  stays valid for the walk.
- ⚠ C# UNCOMPILED (#2415): idlefix `Spixi/App.xaml.cs` (the handler); bgpause `Spixi/Platforms/Android/NetPauseAndroid.cs`
  and the four lines of `Spixi/MauiProgram.cs` (Android only: the FIRST compile is Damir's Android walk build, T-ABUILD),
  `Spixi/Data/TransferManager.cs`, `Spixi/Pages/Dev/DevPage.xaml.cs`. `redesign-ci` compiles the Windows side first.
- Pull request: Damir opens it with
  https://github.com/Rexoflex/Spixi/compare/redesign/frontend...work/train5?expand=1 (base `Rexoflex/Spixi` · `redesign/frontend`).

## 1 · What this session did
- The merges and their resolutions (#2407; every place with its lines in `docs/review-brief-train5.md` § 1). The one place
  where "no line of either changed" could not hold — the closing `};` of `SwitchRowRules.Rows` — was resolved as ruled:
  eight rows, idlefix's seventh, bgpause's eighth.
- Faults that git did not show (#2408): a `=== 7` line and a seven-digit sample of the mediagate2 pins that BOTH batches had
  raised from six to seven (git kept them); each batch's own dev-shell pin (`pins-idlefix/b-dev` e1–e4, `pins-bgpause/a-cs` a8b / a8c); the
  base's `pins-walkauto/a-auto` w1, which holds the adb walk's row table equal to every Developer row (closed list
  `NOT_AUTO`; 🟡: a later batch adds the two rows to `scripts/device/adb-walk.ps1`).
- The FLAGSFILE re-base (#2409), the pin item of #2387 (#2410), the csh test of the eight rows (#2407).
- `CLAUDE.md` "Where we are now": the idlefix and bgpause bullets folded into ONE train bullet, ONE Smoke line; the three
  replaced lines word for word in the status-log entry of 2026-12-08.
- The walk (#2412): `docs/walk-train5.md` and the page "Spixi walk — train 5", from ONE row list (the two sheets parsed and
  rendered back identically first; the generator is not in the repo; the page is the Artifact). 40 cards.

## 2 · The walk page against its sources (every changed line)
Folded set-up: idlefix S-COPY, S-NOTE, S-BRANCH, S-WIN, T-A0, T-ABUILD are the train's cards; bgpause S-BG is kept whole
(after T-A0). New: S-BRANCH step 6 (both batch heads in the branch), W-T5-END and A-T5-END (the put-back of Developer mode
and App lock after the bgpause cards). Every other card is its source card, word for word. The changes, field by field
(`b` = the card's batch line, `y` = the line under the title, `sN.a / e / c` = step N+1's action / "You should see" / command):
- **S-COPY** · b · the train set-up: “set-up” → “train 5 set-up”
- **S-COPY** · y · this IS the train set-up: “ In the joined page of merge train 5 the set-up cards of the train replace this section.” → “”
- **S-COPY** · all (3×) · the copies are named by the train: “copy-idlefix-” → “copy-train5-”
- **S-NOTE** · b · the train set-up: “set-up” → “train 5 set-up”
- **S-NOTE** · y · both batches need Developer mode until the end of each part: “A stored switch 0 acts only in Developer mode. W-END and A-END set it back.” → “A stored switch value acts only in Developer mode, and both batches turn their rows by it. W-T5-END and A-T5-END set it back at the end of the Windows and the Android part.”
- **S-BRANCH** · b · the train set-up: “set-up” → “train 5 set-up”
- **S-BRANCH** · t · the branch name: “work/idlefix” → “work/train5”
- **S-BRANCH** · y · the train branch: “(the idlefix text)” → “The train's branch: idlefix, then bgpause, merged on redesign/frontend. Step 6 proves that both batch heads are in it.”
- **S-BRANCH** · all (4×) · the branch name: “work/idlefix” → “work/train5”
- **S-BRANCH** · s5 (new step 6) · the train holds both batches: “” → “the two batch heads are in HEAD”
- **S-WIN** · b · the train set-up: “set-up” → “train 5 set-up”
- **S-WIN** · s1.e · the first compile of both batches: “(the first compile of this C#: UnobservedLogRules.cs, the UnobservedFlags block and its call in SpixiFlags.cs, the body of the unobserved-exception handler in App.xaml.cs, one row of SwitchRowRules.cs; redesign-ci compiles them first on the pull request)” → “(the first compile of this C# — idlefix: the body of the unobserved-exception handler in App.xaml.cs, UnobservedLogRules.cs, the UnobservedFlags block and its call in SpixiFlags.cs; bgpause: TransferManager.cs, DevPage.xaml.cs, NetPauseRules.cs, the NetPauseFlags block; both: two rows of SwitchRowRules.cs; redesign-ci compiles the Windows side first on the pull request; the Android-only files of bgpause compile first in T-ABUILD)”
- **W-BUILD** · s0.e · on the train build the netpause row of bgpause is the last row: “The last row of the card is ” → “Train 5: the second-to-last row of the card (the last row is the netpause row of bgpause, card W-BG-BUILD) is ”
- **W-END** · b · the card names its batch: “set-up” → “idlefix set-up”
- **W-END** · s1.a · the bgpause cards that follow need Developer mode: “Developer mode as S-NOTE noted. Close Spixi.” → “Close Spixi. Train 5: Developer mode stays On for the bgpause cards; W-T5-END sets it as S-NOTE noted.”
- **W-END** · s1.e · the same: “The settings are as before the walk.” → “The idlefix row is as before the walk; Developer mode is still On.”
- **T-A0** · b · the train set-up: “set-up” → “train 5 set-up”
- **T-ABUILD** · b · the train set-up: “set-up” → “train 5 set-up”
- **T-ABUILD** · t · the branch name: “work/idlefix” → “work/train5”
- **T-ABUILD** · y · this IS the train build: “ In the joined page of merge train 5 the train's build replaces this card. The first Android compile of this C#.” → “ The first Android compile of this C# (both batches; the Android-only files of bgpause: NetPauseAndroid.cs and four lines of MauiProgram.cs).”
- **T-ABUILD** · all (2×) · the build text of the train (A-BUILD keeps its own file): “idlefix-android-build.txt” → “train5-android-build.txt”
- **A-BUILD** · s0.e · on the train build the netpause row of bgpause is the last row: “The last row is ” → “Train 5: the second-to-last row (the last row is the netpause row of bgpause, card A-BG-BUILD) is ”
- **A-IDLE** · y · the prompt of train 5, item 10 (b): the script now has five phases: “about 6 minutes; the main chat adds the phase "Account parked on Backup" before the walk: that phase is a measure only” → “about 8 minutes; phase 5 measures the Backup page in front (Backup is a full page, so it cannot be parked): a measure only”
- **A-IDLE** · y · the prompt of train 5, item 10 (b): the newer numbers beside the older: “Before this batch: Compositor 17.9 %, app + page 62.8 %.” → “Before this batch: Compositor 17.9 %, app + page 62.8 %; on 2026-12-08 12:52 (battery-a52s-3.txt): Compositor 16.5 % and 17.2 %, app + page 59.1 % and 63.5 %.”
- **A-END** · b · the card names its batch: “set-up” → “idlefix set-up”
- **A-END** · s1.a · the bgpause cards that follow need both: “Account › Privacy: App lock as T-A0 noted. Developer mode as T-A0 noted.” → “Train 5: App lock stays Off and Developer mode stays On for the bgpause cards; A-T5-END sets them as T-A0 noted.”
- **A-END** · s1.e · the same: “The settings are as before the walk.” → “The idlefix row is as before the walk; App lock is Off and Developer mode is On.”

How the three dependencies of the prompt (item 10) hold: (a) every Android card of idlefix (A-SPIN-1, A-SPIN-3, A-IDLE,
B-LOG-1, A-SW, A-END) stands BEFORE A-BG-ON, so they run with `flagNetPause` OFF as shipped; (b) A-IDLE carries the two
ruled text changes and the numbers of 2026-12-08 12:52; its pass rule (phases 1 and 3) is unchanged; (c) A-BG-SB1 is
unchanged and needs `battery-a52s-5.ps1` (S-BG step 3 checks that the main chat made it). Two more found by the train:
idlefix's "the last row" (now the second-to-last) and the put-back order (W-T5-END, A-T5-END).

## 3 · Owed
- Damir: open the pull request; the main chat reads CI (`redesign-ci` about 65 minutes; `apple-compile` "cancelled / not
  acquired by Runner" = GitHub capacity; the main chat checks that the runs started). Build once, walk
  `docs/walk-train5.md`, merge when CI is green and the walk is read.
- The main chat: `battery-a52s-5.ps1` before the walk (A-BG-SB1); the size overrun of bgpause (#2367) for Damir's ruling.
- 🟡 #2408 (3): the two rows in the adb walk's table (a later tooling batch).
- For the next sheet of idlefix's cards (kept word for word here, review round 1 NIT-4): A-SW step 4 says "Run the stop line
  of step 2 again" without the command on that step; B-LOG-1 reads `adb -d logcat -d -s DOTNET` (a tag filter: the DOTNET
  lines of the run, not the whole log). bgpause's own 🟡 rows (#2369: the payment
  guard, Damir's question) are unchanged.
