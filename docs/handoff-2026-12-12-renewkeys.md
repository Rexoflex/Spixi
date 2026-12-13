# Handoff 2026-12-12 renewkeys — "Add again" on the "already in your contacts" card: WALK-READY

Read this FIRST, then DECISIONS #2416–#2424. Number block of this session: #2416–#2430 (used: #2416–#2424; #2425–#2430 stay
empty) · lessons L391–L393 (all used) · packet P143. The main chat gives the next block and writes the next prompt.

## 0 · State
- Branch: `work/renewkeys` (13 code / test / review commits + the export commit) on `redesign/frontend` @ "Merge pull request
  #42 from Rexoflex/work/train5" (`279e4c0b`) · push: made after this commit, each commit read back through the GitHub API
  (#1546 (3)) · pull request: Damir opens it with the compare link
  `https://github.com/Rexoflex/Spixi/compare/redesign/frontend...work/renewkeys?expand=1` (the title and the description to
  paste are in `claude/session-renewkeys-status.md` and Mission Control; the session does not open it) · merge = Damir (#1505).
- CI (`redesign-ci`): not run yet at this commit — it runs on the pull request that Damir opens; the main chat reads it. The
  Apple compile jobs never ran on train 5's code (#2391): a failure there in a file this batch did not change is not this batch's.
- Smoke: `smoke test CLEAN — 8244 pass` (0 failures) on `2cb6269c` (2026-12-12 22:51–23:55 UTC) · = 8223 (the base, observed
  2026-12-09 in a clean worktree of `279e4c0b`) + 21 (`pins-renewkeys/a-card` 14 + `b-cs` 7) · cloud twin, `npm ci` → jsdom
  29.1.1, `../Ixian-Core` @ `097341a`, .NET SDK 10.0.115, `TZ=America/Los_Angeles`, `node --max-old-space-size=4608` · CSH
  **1230** (= 1191 + 39).
- Checks: `build-shells --check` ✓ · `build-locales --check` ✓ · `size-check` PASS (R2 / R5 / R6) · `bridge-contract --check` ✓
  (197 verbs; `request` gains the mark `path`) · breaks `pins-renewkeys/breaks-a.mjs` 151/151.
- Review: **CLEAN at round 3** · brief `docs/review-brief-renewkeys.md` § 5 · models: lead Claude Opus; builders the lead,
  Claude Sonnet (pins, tests, breaks, re-bases, locale drafts), Claude Opus (walk sheet); readers Claude Fable 5.2 (security-only,
  the C# entry) and Claude Opus (page and proof).
- ⚠ C# UNCOMPILED: `Spixi/Utils/SAddAgain.cs`, `Spixi/Pages/Contacts/ContactNewPage.xaml.cs`, the one line of
  `Spixi/Pages/Home/HomePage.xaml.cs` (the next build is the first compile; CI compiles Windows only). `AddAgainRules.cs`,
  `SpixiFlags.cs`, `SwitchRowRules.cs` compile in CSH.
- Size (R1 / R3, `node scripts/size-count.mjs --base 279e4c0b --head HEAD`): app C# code **+243** (budget +50, an estimate),
  comment +53, switches +1 (63), files over 1,500 lines ±0 (9); `src` hand-written code +57.
- Definition of done: `docs/release-readiness.md` WK-ADDAGAIN → OPEN — built; the walk is owed.
- Still owed: the walk on Windows + Android (two accounts; Apple later); the first compile; Damir's word on #2421 (the remove step).

## 1 · What this session did
| Item | Result | Evidence | DoD row |
|---|---|---|---|
| The card | "View contact" + "Add again" with the line, only with C#'s offer word; both hosts | `contacts-shell.js`; pins a1–a9; renders `docs/renders/add-again/` | WK-ADDAGAIN |
| C# | one entry `SAddAgain.tryStart`; native confirmation; lookup again; bot / type and group refused before any removal; the app's Remove + the base add tail; the conversation closed | `SAddAgain.cs`, `AddAgainRules.cs`, `ContactNewPage.xaml.cs`; CSH `AddAgainRulesTests` 39; b-cs b3 / b4 | WK-ADDAGAIN |
| Switch | `AddAgainFlags.On` (`flagAddAgain`, default ON); ninth Developer row | `SpixiFlags.cs`, `SwitchRowRules.cs`, `dev.html`; a10–a13 | WK-ADDAGAIN |
| Texts | `addAgain`, `addAgainLine` (14 locales); five C# keys in 14 lang files | `src/strings/**`, `Spixi/Resources/Raw/lang/*.txt` | — |
| Security | P143; the gate section; the BE addendum | `docs/be-review-pack/P143-add-again.md` | — |

Re-based pins (rule unchanged, a "renewkeys re-base" note each): `pins-quotebox2/a-sweep`, `pins-fixb1/g-sparekeep`,
`pins-histcs/a-path`, `pins-lockb/b-csharp`, `pins-macfixa/b-icon`, `pins-mediagate/b-page`, `pins-mediagate2/b-cs`,
`pins-mediagate2/b-dev`, `pins-mediagate2/breaks-b`, `pins-idlefix/b-dev`, `pins-idlefix/breaks-b`, `pins-bgpause/a-cs`,
`pins-bgpause/breaks-a`, `pins-fixb6/b-known-photo`, `pins-fixb6/c-seed-guard`, `pins-walkauto/a-auto` (NOT_AUTO),
`scripts/csh/SwitchRowTests.cs`. `pins-s5/p0` and `pins-s4/fixr1` are back to the base files.

## 2 · Walk
Sheet: `docs/walk-renewkeys.md` = the page "Spixi walk — renewkeys" (https://claude.ai/artifact/8dwFC1Mhncuaf7gSVmTQ8V; 21
cards: set-up, the builds, host 2 on the A52s, host 1 on a wide Windows window with the conversation open, the switch, the
put-back; Apple later). Result: owed. ★ Each "yes" deletes a real chat history on the device of the card (S-NOTE lists them).

## 3 · Proposed next steps (the main chat decides)
Outcome: a user whose messages with one contact do not arrive repairs it from Add contact in two taps and one native confirmation.
1. Damir opens the pull request; the main chat reads `redesign-ci` (the first compile of the three C# files).
2. The walk (Windows + Android, two accounts); each fail: mechanism first.
3. Damir's word on #2421 (the app's own Remove instead of the `pendingDeletion` clears) at the walk.

## 4 · Open questions and dials
| For | Question (with its options) | Blocks |
|---|---|---|
| Damir | #2421 🟡: the remove step is the contact page's Remove (`SContacts.removeContact`: the kept media, favourite, sighting go too) — keep (recommended: the dialog says the history is deleted), or the five `pendingDeletion` clears only (the readers found they leave the kept media of a live chat) | nothing before the merge |
| Damir | R1 +243 against the estimate +50 — accept (the harness criteria need the pure driver), or a stage-2 trim | the size record |

## 5 · Recorded, not changed
- The doc comment above `addContactCore` still describes round 1's mapping (#46 r3 C NIT-1; no code change after the last
  reader) — the next batch that touches the file corrects it.
- The offer's limits and what stays bound to a removed entry: P143.
- The light render shows the disabled Send in the primary colour: the same on the base (inherited).

## 6 · Lessons (also in docs/lessons.md)
- L391 — run the baseline smoke in a separate clean worktree (#2424).
- L392 — spend a permission at the action, never at the question before it (#2422).
- L393 — a re-add's clean-up of a hidden entry is not a full remove of a live one; close views bound to the old object (#2421).

## 7 · Repo commands for Damir (PowerShell, one line at a time, no `&&`)
```
cd "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Spixi"; git status -sb
cd "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Spixi"; git fetch origin
cd "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Spixi"; git switch work/renewkeys
cd "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Spixi"; git pull --ff-only
```
- Windows: wipe `Spixi\obj` + `Spixi\bin` (C# changed), build in Visual Studio, start with **Ctrl+F5** (#1844 (1)), never `dotnet build` (#663).
- Android: wipe `Spixi\obj` and the Android build folder (html and C# changed), then the build line of the sheet, `adb -d install -r`.
- The BUILD cards of the sheet name what only this build shows (`[FLAGS] addagain on=1`, the ninth Developer row).

Normal path (#1546): the session pushed `work/renewkeys`; Damir opens the compare link of § 0, checks "base repository:
Rexoflex/Spixi · base: redesign/frontend" and clicks "Create pull request" with the pasted title and description.
