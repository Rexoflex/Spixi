# Handoff — s1devscreen, 2026-12-15

## 0 · State
- `work/s1devscreen` on `redesign/frontend` @ `b1adf00a` (pull request 45, fixb8). DECISIONS #2531–#2534 · L409–L410 · no packet. No bridge change, no new switch, no change of a default or key.
- Numbers: **`smoke test CLEAN — 8328 pass`** on `c1ad6f3` (= 8,322 + 6 `pins-s1devscreen/a-fence`) · CSH `pass=1321 fail=0` (= 1,315 + 6 `DevPageTests`) · both `--check` gates · `cs-syntax-check` · `size-check` PASS · `gate-diff` MISSING 0 · `bridge-contract --check` OK.
- Size: app C# code **−62** (budget −80), store-compiled **−274** (budget −300), `src/**` +0, switches 65. All developer lines of the page (275 code lines) are out of the store path; the estimate was a count with blank lines and one branch too many.
- ⚠ C# UNCOMPILED (store side): `DevPage.xaml.cs` without the symbol was compiled only over hand-written MAUI stubs. W-STORE is the first real one. `cs-syntax-check` reads both sides of an `#if` as text; the harness defines the symbol and compiles `DevPage.Dev.cs`, not the page file.

## 1 · What is in
| Item | Files | Row |
|---|---|---|
| 1 The move | NEW `Spixi/Pages/Dev/DevPage.Dev.cs` (whole inside `SPIXI_DEV_COEXIST`), `DevPage.xaml.cs` (two partial declarations, two calls), `docs/bridge-contract.json`, `docs/review-scope-dev-only.md` | #2531, #2532 |
| 2 The pins | `scripts/pins-s1devscreen/` (`a-fence` 6 rows, `breaks-a` 40, `kit`), 18 pin modules and 2 break files read the new file, `scripts/csh/DevPageTests.cs` | #2533 |
| 3 The walk and the records | `docs/walk-s1devscreen.md` = the page "Spixi walk — s1devscreen" (https://claude.ai/artifact/3go5MCwFwBUnRFaxv6ukXj), made from ONE row list; the gate section; readiness row C-2m | #2533 |

## 2 · For the pack
"In a store build a switch cannot be turned off by hand: the Developer screen of a store build has the log, Copy log and Send log only. A 'no' to a change means a new build with that switch off."
(The prompt's sentence had no "Copy log"; the button is on the page since before this batch.)

## 3 · Corrected against the prompt
- Seven branches for EIGHT names, not eight for nine.
- The hook stands before the `if` chain, not after `ixian:back`: the smoke holds one exact `else if` head of the `file:` test for every page (ruling 2514).
- W-STORE and A-STORE look for `ixian:devflash:container`, `window.setFlagsDev` and `DevPage: flag switch failed`: the two texts of the prompt stay in rule files (#2533).
- Two more files had to change: the dev-only list and the bridge record.

## 4 · Review and breaks
- Rounds 1 to 3: no fault in the two C# files; the findings were a walk card (Debug and Release share ONE page store), the new pin, its breaks and gate sentences. Round 3 NOT CLEAN → stopped; ruling 2512. Round 4 CLEAN. The full smoke: 1 red row → stopped; ruling 2514. **Round 5 (the C# file again, and the fix): both readers CLEAN**; the one NIT (a floor of `b-cs` c2, 12 → 13) is applied after it.
- Breaks: `pins-s1devscreen/breaks-a` 40/40 · `pins-bgpause/breaks-a` 76/76 (`k10` in a second run: the environment had stopped the harness) · `pins-mediagate2/breaks-b` 22/24, and the same on the base: `k2` and `k3` also turn `PushRowTests.developer_row` red (a miss of train 7).

## 5 · Owed
- Damir: open the pull request with the compare link; merge when `redesign-ci` is green; walk `docs/walk-s1devscreen.md` on Windows + Android (about 2 hours). I-DEV and I-POLICY on the Apple walk.
- The next docs change: the review packets P24 to P40 and P137 and `docs/be-review-pack/00-diffs.md` name `DevPage.xaml.cs` lines that moved to `DevPage.Dev.cs`; their diff commands list only the page file.
- The next script batch: the plans of `k2` and `k3` in `pins-mediagate2/breaks-b.mjs` name `PushRowTests.developer_row` too.
- To know: a switch value that a developer build stored still acts in a store build on the same settings (Windows) while Developer mode is on, as before; a store build has no row to set it back (the gate section).
- Stage 2 (#1842): the rule files of the switches and the keys go.
