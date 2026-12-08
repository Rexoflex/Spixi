# Handoff 2026-12-08 — walkauto: the adb walk's automatic cards (DELIVERED, NO WALK — tooling)

File name: `docs/handoff-2026-12-08-walkauto.md`. Read this FIRST, then DECISIONS #2376–#2385. Number block of this session:
#2376–#2385 (used: all, #2385 = the CodeQL fix after CLEAN) · lessons L387–L388 (used: both) · packet P142 (used).
The main chat gives the next block; it writes the next prompt.

## 0 · State
- Branch: `work/walkauto` · base: `redesign/frontend` @ "Merge pull request #40 from Rexoflex/work/mediagate2" (`5b12266b`, unmoved at
  the push) · push: made AFTER the last commit, each commit read back through the GitHub API (#1546 (3)) · pull request: Damir opens it
  with the compare link `https://github.com/Rexoflex/Spixi/compare/redesign/frontend...work/walkauto?expand=1` (the title and the
  description to paste are in `claude/session-walkauto-status.md`) · merge = Damir (a merge commit, #1505).
- CI: pull request 41 (head `54810a65`): CodeQL found three high alerts in the walk pins → fixed after CLEAN in `68623e3` (#2385; a fresh
  reader CLEAN; smoke 8194); the two Mac jobs were cancelled for GitHub capacity. `redesign-ci` runs again on the new head.
- Smoke: the final tree `smoke test CLEAN — 8194 pass` (= 8181 + 13 of `pins-walkauto/a-auto`) · cloud twin, `npm ci` → jsdom 29.1.1,
  `../Ixian-Core` @ `097341a`, .NET SDK 10.0.115, pwsh 7.4.6, `TZ=America/Los_Angeles` · CSH 1142 (no C# changed).
  By hand (pwsh 7.4.6, Linux): `node scripts/pins-walkauto/b-auto-run.mjs --pwsh pwsh` → `b-auto-run: 62 / 62 ok`; `pins-tourfix/b-tour-run` 17 / 17.
- Checks: `build-shells --check` ✓ · `build-locales --check` ✓ · `size-check` PASS (R1 app C# 0, `src` 0).
- Review: CLEAN at round 5 (MAJOR per round 2 · 1 · 0 · 0 · 0), `docs/review-brief-walkauto.md` § 5 · models: lead Claude Opus; builders
  Claude Opus (the script, the pins, the fix rounds 1–4), Claude Sonnet (the state-line research, the re-bases); readers Claude Fable 5.2
  (security) and Claude Opus (correctness; pins and records), three per round, five rounds.
- ⚠ C# UNCOMPILED: none (no C# file).
- Definition of done: no row of `docs/release-readiness.md` changed.
- Still owed: Damir's self-test line on the test phone after the merge (the status doc); the first real Account-hub read happens there.

## 1 · What this session did
| Item | Result | Evidence | DoD row |
|---|---|---|---|
| 1 find, set, prove | `-Plan` cards: a proven restart, the triggers, the state pull, the Developer page by three fixed texts, a tap only on a differing row, a screenshot, the proof by the app's own state line | `scripts/device/adb-walk.ps1` (head paragraph "Batch walkauto", `$script:AutoRows`, `$script:AutoShapes`, `Invoke-AutoCard`); #2376, #2377 | — |
| 2 one command | one results file, provisional writes, the transfer copy, the changed rows and the safety WARNING on every path; `-SelfTest` (v1hints) | `Write-AutoResults`, `Write-AutoProvisional`; #2378, #2379 | — |
| 3 template | the card AUTO; the A-CMP count line searches before the minus sign | `docs/templates/walk-sheet.md`; #2380 | — |
| pins | `a-auto` (13 keys, in the smoke), `b-auto-run` (62 cases, by hand), the plan fixture of the mediagate2 cards | `scripts/pins-walkauto/**`; #2381 | — |
| re-base | eight old walk pins, rule unchanged | #2382 | — |

## 2 · Walk
No walk (tooling). Damir's one self-test line after the merge proves it on the phone (status doc).

## 3 · Proposed next steps (the main chat decides)
Outcome: the next Android walk carries a plan file and ONE AUTO card; Damir does only the hand cards; the main chat reads
`<batch>-auto-results.md`. First the self-test after the merge; if it fails at the hub, run it once more with `-KeepUiRead` and read
the `ui-NN.xml` of the hub on the PC (it holds the account's own hub text: never commit it) to fix the hub rule.

## 4 · PowerShell repo commands for Damir (after the pull request is merged)
```
cd "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Spixi"; git fetch origin; git checkout redesign/frontend; git pull --ff-only origin redesign/frontend
```
