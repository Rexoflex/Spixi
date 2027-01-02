# Handoff — the measuring tools are out of the app (`final1`), 2027-01-02

## 0 · State
- `work/final1` on `work/train16` @ `41607f6f`, merged meanwhile as pull request 67 (#3711–#3714, L511, no packet). Not compiled, not merged, not walked.
- Numbers: smoke `CLEAN — 8690 pass` · CSH `pass=1469 fail=0` (1645 before: the tests of the tools are gone) · app C# code lines 63,485 (68,474) · `src/` code lines 58,756 (59,610) · switches 78 · verbs 198 (202) · size PASS.

## 1 · What is built
`docs/review-brief-final1.md` § 1 is the table: part, what for, in a store build before, now. § 2 is the proof.

## 2 · For whoever comes next
- **One code.** No C# asks for a developer build. `SpixiDevCoexist` gives the app id and the name only; the Debug configuration still opens the pages for inspection (`#if DEBUG`, Android and Apple). Do not bring the build word back: `pins-final1/a-same` a1 is red.
- **A new log line** of a new group: put the group into the list of a5, on purpose. A page writes nothing to the log.
- **Nobody writes a switch.** In every build a switch has its default, but for a value that an old Developer page stored (it acts while developer mode is on). "Developer mode off" still removes six of them (`PerfB1DevKeys` and two more).
- **The log on a phone** is read with Developer › Send log. The copy to the phone's own log (`adb logcat`) left with the tools, in every build.
- **The stored modes** of the Android hold (`S11ChatRules.FlashPrefKey`, `PresentHold.cs`) and of the shadow container (`ContainerPrefKey`) have no writer: they can go with the switches after the review of the backend engineer.

## 3 · Made again
Stored hashes of `App.xaml.cs`, `LockPage.xaml.cs`, `SettingsPage.xaml.cs`, `HomePage.xaml.cs`, `SpixiFlags.cs`, `S17MomentRules.cs`, `SMoments.cs`, `moment` and font files in the pins that hold them, each after its diff; the source hash of `launch.html` in `pins-on1/ring-geometry.json` (captured again, the numbers are the same).

## 4 · For the join
- `final2` has `Spixi.csproj` and `scripts/build-shells.mjs`: the status doc of this session names the lines that can go there. `scripts/lib/lean-gates.mjs` has one changed anchor here; `final2` deletes the file: take the deletion.
- `scripts/pins-next1/a-edition.mjs` n8 and its break f3: the words that `spixi-next.ps1` looks for are in no build now.

## 5 · Seen, not changed
- Some breaks of older suites do not find their text any more, in the base too: `pins-honesttick/breaks-a` (g1, w1, h1), `pins-bub2`, `pins-ag1` (s11, s12), `pins-ag2/breaks-b`, `pins-artbatch3`, `pins-artbatch4`.
- Run tools that need packages from the net or another checkout could not run here: `pins-agt/thread-run`, `pins-small2/leave-run`, `pins-revfix13/pay-run`, `pins-pushfreeze/push-run`.

## 6 · Owed
The compile on the four platforms; the walk `docs/walk-final1.md` (4 cards, about 12 minutes) with the next join; its first step stands before the new build.
