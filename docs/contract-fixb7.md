# Agent contract — fixb7

The lead (Claude Opus) wrote this BEFORE any agent started (`docs/orchestration.md` § 4). Every agent gets this file plus
its own row. An agent that needs a file outside its row stops and asks the lead. Prompt: the project docs
`claude/session-fixb7-prompt.md` and `claude/session-fixb7-addendum.md` (the addendum wins).

## 1 · Base
- Tree: `work/fixb7` @ `0152059d` "Merge pull request 43 from Rexoflex/work/train6" (= the tree of `work/train6` @ `c2a2012c`) ·
  baseline measured by the lead in a clean worktree: CSH `pass=1269 fail=0` · app C# code lines 65,561 · smoke (the run of
  the lead, `TZ=America/Los_Angeles`, `node --max-old-space-size=4608`) — the expected line is `smoke test CLEAN — 8261 pass` ·
  tools: jsdom 29.1.1 · eslint 10.14.0 · globals 17.14.0 · tree-sitter 0.25.1 · tree-sitter-c-sharp 0.23.5 (`npm ci`) ·
  .NET SDK 10.0.116 · `../Ixian-Core` @ `097341a`.
- Must hold for everyone: the PARAMOUNT isolation invariant · C# touches no risky parts · the frozen bridge (no new verb,
  push name, cap name or `spixi.*` key; #1312, #1478: own switch, old path = the fallback) · the security handover gate
  triggers · edit `src/`, never `Spixi/Resources/Raw/html` (the lead runs the generators after the merge) · no commit, no
  push, no full smoke, nothing in Ixian-Core · a comment says what or why, never history (R2); no probe outside the dev
  fence (R5); no app C# file grows past 1,500 lines, and a file already over it must not grow (R6) (#1963 (8)) ·
  ★ L157: a UI gate never frees itself on a timer (fail to the honest state).
- Every agent works in ITS OWN worktree (its scratch folder, below): `node_modules` is a link to the lead's, `../Ixian-Core`
  resolves to `/home/claude/Ixian-Core`. Run only your own pin modules (`node scripts/run-pins.mjs pins-fixb7/<mod>`) and
  the pins your files touch, and `node scripts/run-csh.mjs` when you changed C#. Never `smoke-test.mjs`.
- WAIT RULE: the lead's baseline smoke runs until the file `/home/claude/GO` exists. Until then read and edit only; run no
  node, dotnet or npm command (a `grep`, `cat`, `sed -n`, `ls` is fine). Poll with `sleep 60` (at most 60 polls).

## 2 · Items and ownership (file scopes are disjoint)
| Item | Agent | Model (effort high) | Owns (files / folders) | Reads only | Owes (pins + one deliberate break each) | Scratch folder |
|---|---|---|---|---|---|---|
| 1 store link re-check (#2242 I-1…I-3; `n-20261129-store-link-recheck`) | builder-a | opus | `Spixi/Utils/ChatMediaStoreRules.cs` (stays under 1,500 lines) · NEW `scripts/csh/StoreRecheckTests.cs` · its ONE `<Compile>` line in `scripts/csh/csh.csproj` only if a new file needs one (the store is already compiled) · NEW `scripts/pins-fixb7/breaks-a.mjs` | `ChatMediaStore.cs`, `scripts/csh/ChatMediaStoreTests.cs` (UNCHANGED), the differential test in `/home/claude/scratch/diff` | CSH tests per place (I-1 put, I-2 scanSource / wipeKind / deleteTree, I-3 get: a link that appears AFTER the check, a non-regular file under a store name) each with a deliberate break in `breaks-a.mjs` (kind `csh`); the differential test 0 differences on inputs with no link and no non-regular file; `ChatMediaStoreTests` all green unchanged | `/home/claude/wt/a` |
| 2 chip edge fade (#2085 option A, #2396 (2); `n-20261016-chip-overflow`) | builder-b | sonnet | the home shell's chip row: its component file(s) under `src/components/` and `src/styles/components/chip.css` (or the chats-header styles that own the row) · NEW `scripts/pins-fixb7/b-chips.mjs`, `scripts/pins-fixb7/breaks-b.mjs` · NEW `docs/renders/fixb7-chips/` | `src/shells/home.html`, the generators | behaviour pins on the BUILT home shell: the fade shows only on a side where a chip is cut, none when all fit; a hidden chip is reached by the scroll and by the keyboard (focus scrolls it into view); no height change; no new string. Renders: BUILT home shell, light + dark, sl / de / ru, phone 360 and Mac 440, the Requests chip present | `/home/claude/wt/b` |
| 3 OneSignal row out of v1 (#2405 (a)–(e); `n-20261213-onesignal-switch-out-of-v1`) | builder-c | opus | NEW `Spixi/Utils/PushRowRules.cs` (pure) · `Spixi/Meta/SNotificationPrefs.cs` (the getter, in place) · `Spixi/Pages/Settings/SettingsPage.xaml.cs` (the cap `:266-272`, the seed `:334-336`, the verb `:1080-1087`; IN PLACE, the line count must not grow) · the two `Spixi/Platforms/{Android,iOS}/SPushService.cs` ONLY for the start rule (d) · `Spixi/Utils/SpixiFlags.cs` (own block `PushRowFlags` + one read line in `init()` + the default-OFF case in `NetPauseFlags.rowAbsent`) · `Spixi/Utils/SwitchRowRules.cs` (the TENTH row `pushrow`) · `src/shells/dev.html` (the tenth `SWITCH_ROWS` row) · `scripts/pins-walkauto/a-auto.mjs` (`NOT_AUTO` += `pushrow`, its counts) · NEW `scripts/csh/PushRowTests.cs` + its `<Compile>` lines in `scripts/csh/csh.csproj` · NEW `scripts/pins-fixb7/c-*.mjs`, `breaks-c.mjs` · hashed pins that hold one of these files (re-base with a note, rule unchanged; name each) | `PushUnsubRules.cs`, the pushoff code (NOT changed), `src/components/settings-screens.js:1123-1240` | the state table (§ 3) as harness tests with breaks (kind `csh`); pins: the built Settings page shows no row without the cap; C# gives `,pushProvider` and seeds the switch only when `PushRowFlags.On`; the verb is refused with the switch OFF (a fixed log line); the switch block, row, `[FLAGS]` line, `NOT_AUTO`; `pins-pushoff/*` stay green unchanged in rule | `/home/claude/wt/c` |
| 4 "Allow camera" card (`n-20261213-allow-camera-card-flashes`; camera card: in) | builder-d | sonnet | `src/components/scan-shell.js` · its host `src/bridge/scan-page.js` · NEW `scripts/pins-fixb7/d-scan.mjs`, `breaks-d.mjs` · NEW `docs/renders/fixb7-scan/` | the generators | pins on the BUILT scan shell: with the host's "allowed before" the view opens with NO card (a neutral start), the camera start → scanning; no start in time → the card (or "Camera access is off" on a refusal), never scanning by a timer; without "allowed before" the card as today; no new string, no permission code. Renders both themes | `/home/claude/wt/d` |
| 5 the CodeQL line (addendum § C) | builder-e | sonnet | `scripts/pins-pushoff/a-cs.mjs` line 259 ONLY · a hashed pin that holds that file (re-base, note) | `scripts/pins-pushoff/breaks-a.mjs`, `scripts/pins-codeqlfix/**`, `scripts/pins-bgpause/a-cs.mjs:187` | the pin's rows and every break of `breaks-a.mjs` give the same results as before (counts unchanged) | `/home/claude/wt/e` |

The lead owns: the ONE registration line in `scripts/smoke-test.mjs` (all `pins-fixb7` modules), the generators and the built
files, `docs/**` records (packets P146 / P147, the gate doc, DECISIONS, lessons, the walk sheet, the handoff, the status log,
`CLAUDE.md`), `scripts/csh/csh.csproj` merges. Item 4 is IN: the session doc says "camera card: in".

## 3 · Interfaces between items
Items meet only in shared files that the lead merges (`csh.csproj`, `smoke-test.mjs`, the built bundle and shells). Item 3's
own interface (fixed here; both the rules and the glue follow it):

| Name | Shape | Provider | Consumer |
|---|---|---|---|
| `PushRowRules.DefaultOn` | `const bool false` | rules | `PushRowFlags` |
| `PushRowRules.effective(bool devMode, int stored)` | stored 0 / 1 acts only with `devMode`; else `DefaultOn` (the NetPauseRules shape) | rules | `PushRowFlags.read()` |
| `PushRowRules.preference(bool switchOn, bool stored)` | `!switchOn \|\| stored` — the value every reader of `SNotificationPrefs.pushProviderEnabled` gets | rules | `SNotificationPrefs` getter |
| `PushRowRules.capGiven(bool supported, bool switchOn)` | `supported && switchOn` — the cap `,pushProvider` and the seed `setNotifPushProvider` | rules | `SettingsPage` |
| `PushRowRules.verbTaken(bool switchOn)` | `switchOn`; OFF → the verb `ixian:notifPushProvider:` stores nothing, applies nothing, echoes nothing, logs `PushRowRules.RefusedLine` (fixed words) | rules | `SettingsPage` |
| `PushRowRules.optInAtStart(bool switchOn, bool stored)` | `!switchOn && !stored` — a phone whose STORED value is Off is opted in again at the push start, through the existing On path (no new `OptIn` call site; the stored value is not deleted) | rules | both `SPushService.initialize()` |
| `PushRowFlags.On` / `OnKey = "flagPushRow"` / `flagsLine(bool)` = `"[FLAGS] pushrow on=" + 0\|1` | read once per process (first use or `SpixiFlags.init`, whichever comes first); a store that throws → OFF | SpixiFlags.cs | getter, SettingsPage, SPushService |
| `SNotificationPrefs.pushProviderStored` | the raw stored value (`getBool(KEY, true)`), read only by the start rule | SNotificationPrefs | SPushService |

### The state table of item 3 (switch × stored value × platform × event)
| Switch | Stored | Platform | At the push start (`initialize`) | The verb from a page | The Settings row |
|---|---|---|---|---|---|
| OFF (v1, every release build) | On / none | Android | preference reads On → consent given, permission asked (today's default path, unchanged) | refused, fixed log line, nothing stored | no cap → no row, no seed |
| OFF | Off | Android | preference reads On → consent given; the On path opts the device in again; no unsubscribe is owed (pushoff unreachable) | refused | no row |
| OFF | On / none | iPhone | SDK initialised (today's default path) | refused | no row |
| OFF | Off | iPhone | SDK initialised; the On path opts the device in again | refused | no row |
| ON (Developer row, dev mode) | any | both | today's behaviour whole: the stored value decides, the Off path and pushoff's request as at the base | stored, applied, echoed (as at the base) | cap + seed + row as at the base |
| any | any | Windows / Mac | no push provider (`pushProviderSupported()` false): nothing changes | no row, so no verb | no row |

## 4 · What each agent returns
- The list of files it CHANGED (the lead copies back only these) and the files it created.
- Per pin: the command, the green output line, the break it made (one-token mutation in a full copy, #802), the red line
  with the failing key. Per CSH test: the same with `run-csh.mjs`.
- What it could not prove (⚠ C# UNCOMPILED for app-only files, unrun, not rendered).
- Anything it saw outside its scope: a note, not a fix.

## 5 · Integration order and checks (the lead)
1. Copy back per agent, changed files only → the FULL pipeline (`extract-strings` → `build-locales` → `build-strings-iife` →
   `build-demo-bundle` → `build-shells`; bundle BEFORE shells, #258) → the `--check` gates.
2. ONE registration line in `scripts/smoke-test.mjs` for `pins-fixb7` (a, b, c, d modules); grep the smoke for the tokens of
   every edited line (L84).
3. The full smoke (one at a time) + CSH + `size-check.mjs` on a commit → the #46 loop until CLEAN → export → commits →
   ONE push → read back → the compare link.

## 6 · Stage 2 (R4, #1963 (8))
| Switch | Old path (file:line ranges) | Plumbing | Pins |
|---|---|---|---|
| `PushRowFlags` (`flagPushRow`, default OFF) | stage 2 keeps the row OUT for v1: when the unsubscribe is proven (`n-20261213-push-unsub-not-sent`) a later batch turns it ON by default or deletes the switch with the OFF branch; until then nothing is deleted | the block in `SpixiFlags.cs`, the tenth Developer row, `NOT_AUTO` entry, `PushRowRules.cs` | `pins-fixb7/c-*`, `PushRowTests` |
Items 1, 2, 4, 5 add no switch (item 1 is a hole-closing fix, #1321).

## 7 · Escalation log
| Item | Attempt | Model | Result | Next |
|---|---|---|---|---|
