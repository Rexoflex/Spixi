# DECISIONS index — find the live rule by area

Interim index, until the strip (#933) rewrites DECISIONS by area. The rows stay in `DECISIONS.md`; this file only points at them. State as of row 1100 (2026-10-01, session 0); S9 rows #1243–#1251 added to the live-row cells (2026-10-07). Update a line when a row changes the live rule of its area.
Read a row: `grep -n '^| #\?NNN ' DECISIONS.md` (ids are written `NNN` or `#NNN`; also `217b`, `#348b`, `B1`–`B3`, `N83`–`N86`, `iOS-63`). #302 is retired. 204, 344, 594 and 595 have no row.
Notation: `#A→#B` means #A was superseded, amended or reversed by #B, so follow #B. 🟡 means provisional or not yet walked. Newest rule comes first in each cell.
Doubled numbers (#1839 (1)): #1420–#1423 name two sets of rows, both kept. **ON-1** (2026-10-13 / 14, the launch flow uplift): #1420 opened, #1421 round 2, #1422 picks, #1423 as built; cite "#1420 (ON-1)".
Doubled numbers (#1839 (1)): **S20G** (2026-10-14 / 15, the Session 20G fix round): #1420 size ceilings, #1421 as built (C#, home, settings), #1422 the #46 loop, #1423 recorded, not fixed; cite "#1420 (S20G)".

| Area | Live rows (newest rule first) | What they decide (≤ 25 words) |
|---|---|---|
| Security invariants & handover gate | #1250 🟡 · #805 · #777 · #775 · #392 · #254 · #232 · #221 🟡 · #220 (#19→#220) | Chat and all untrusted content get their own WebView, with panes coordinated through C# only. The redesign introduces nothing: an introduced-vs-inherited sweep runs, and each new verb or key gets a gate row in the same batch. |
| C# touches no risky parts / BE review | #1250 🟡 · #1245 · #962 · #675 · #635 · #626 · #523 · #448 · #295 · #232 | The WebView composes and C# signs only after a native confirm. Human BE review comes before release. Ixian-Core stays at `097341a`, and Core changes go to the BE cutover. |
| Wallet & money path: amounts and inputs | #1048 · #1016 · #1004 · #628 · #627 · #625 · #624 · #620 · #607 · #360 · #77 · #26 | Amounts show at most 2 dp, truncated, with display-only grouping. Paste, caret and Enter never alter or spend. Numbers stay neutral; received is green. Pins read the built bundle. |
| Wallet screen | #1072 · #1056 · #1050 · #1008 · #990 · #527 · #456 · #452 · #444 · #517 | Receive is request-first. A scan-progress strip and sheet. The tx sheet is a receipt card. On phones "Missing a transaction?" is a "?" pill. Narrow panes show icon-only badges. |
| Send flow | #642 · #636 (#526→#636) · #635 · #628 · #626 · #609 · #560 (#556→#560) · #558 · #530 · #524 · #523 · #133 | One-screen compose plus a review sheet, and C# signs on a native confirm (tips too). The legacy send, receive and payment pages are deleted. Decline lives on the card. Max waits for a recipient. |
| Chat: bubbles & layout | #1082 · #1055 · #1044 · #1043 · #904 · #817 · #814 · #813 · #742 · #63 · #14 | Same-sender run has a 2 px gap, tail 7×11, bubble pad-y 7. The dark sent bubble is #1a4a96, and the dark hairline is 4.5 %. Density tokens come from the #742 render sheets. |
| Chat: composer & keyboard | #976 🟡 · #940 · #893 ❌ · #892 (#889→#892) · #818 · #733 · #724 · #711 · #705 · #64 | The composer is a floating pill, 8 px from the edges, and messages fade behind it. The glass option is retired. The caret shows on entry without the keyboard. The mic slot is flagged off. |
| Chat: menus, select, reactions, ticks | #1248 · #1247 · #1071 · #1067 · #1065 (#1033→#1065) · #1064 · #1010 · #966 · #963 · #950 · #941 · #877 · #658 · #650 (#649→#650) · #643 · #557 (#24→#75→#557) | The anchored long-press menu grows in and fades out, and the keyboard stays up. Ticks differ by colour only. The menu shows seen and downloaded, not delivered. One tip per message. |
| Chat: reply, reactions scope, media & links | #1250 · #1248 · #1244 · #931 · #914 · #805 · #448 · #441 · #436 (#430→#436) · #215 · #206 (#81→#206) · #82 | Reply-to is built but dark until Core lands. Reactions are heart-only (Core). Media auto-loads only from Tenor, Giphy and apps.spixi.io, with a Privacy toggle. Links are buttons behind a confirm. |
| Chat transport / pre-warm / perf | #1249 · #1095 · #925 · #917 · #913 · #804 · #803 · #802 · #801 · #800 · #785 · #782 · #780 (#779 parked) · #778 · #777 · #766 · #345 · #298 | A pre-warmed blank chat and batch transport ship. Reusing a warm chat WebView is parked for security. Screens open as soon as possible. Perf work is ranked by risk and measured first. |
| Chats list | #1248 · #1090 · #1088 · #1063 · #969 · #944 · #877 · #848 (#837→#848) · #815 · #720 · #606 · #561 · #327 · #276 · #211 · #192 · #118 · #115 · #33 | Rows give more air (pad 14). The unread time is blue. A room row shows "Sender:" / "You:". The Requests chip has no count. Addresses are middle-truncated. There is no swipe on desktop. |
| Contacts & contact requests | #978 🟡 · #970 · #947 · #870 · #863 · #850 · #849 · #634 · #562 (#543→#562) · #540 · #367 · #366 · #275 · #116 · #109 · #155 | Add contact is a chooser sheet. An outgoing request is hidden, never destroyed. There is one remove-contact sheet that names the blocking groups. Declined requests go to an ignore list. Accept is staged. |
| Calls (VoIP, call card, ring) | #1095 · #1087 · #1086 · #1075 · #1074 · #1006 · #621 · #611 · #602 · #583 · #580 · #577 · #554 · #272 · #270 · #256 | A native CallPage with the premium 1:1 surface and a minimised card that has a dark edge. The lock wins over the call. Declined is not missed. A muted contact gets no missed banner. |
| Notifications, push & sounds | #1248 · #1243 · #975 🟡 · #974 · #919 · #915 · #743 · #712 · #708 · #612 · #611 · #514 · #510 (#493→#503→#510) · #495 · #476 · #475 · N85 · #535 · #518 · #502 · #468 | Killed-app pushes go through the extension gate (Android, then iOS). OneSignal has a real opt-out. Mute silences but the badge shows. There are no transaction sounds, and desktop plays a background notification sound only. |
| Groups / bots / channels | #1247 · #1243 · #941 · #873 · #680 · #676 (#672→#676) · #650 · #643 · #638 · #637 · #623 · #619 · #617 · #613 · #567 · #370 (#356→#370) · #365 · #99 · #97 | Legacy is the reference for bot rooms: names, avatars, and send-request on a tapped member. Kick and ban are bot-room only. Group ticks come from per-member receipts. Destructive rows stay above members. |
| Account / settings hub | #1248 · #1245 · #1093 · #1091 · #1078 · #1076 · #1068 · #1017 · #1007 · #804 · #718 · #601 · #582 · #547 · #546 · #545 · #341 · #315 · #245 (#240→#243→#245) | Account is a peer tab that never slides. Sublevels boot no WebView. The hub has white cards on grey, one-line subtitles, and an address header. Delete account wipes everything. |
| Lock | #516 · #507 (#505→#507) · #500 · #496 (#484→#496) · #480 · #462 · #458 (#234→#458) · #454 (#438→#442→#454) · #272 · #230 · #229 · #160 · #159 | The lock is presented at pause, with no Cancel bypass. The grace window is measured from backgrounding. Desktop locks on input idle. The lock is shown in place and is fixed dark. |
| Launch / onboarding | #1246 · #615 · #614 · #548 · #401 · #391 · #390 · #389 · #318 · #185 · #165 (#164→#165) · #163 | The onboarding tail is deleted. Backup nudges after the first real asset. Back unwinds one level. The keyboard is dismissable. The splash is theme-aware, and the Android bars are full bleed. |
| Scan / QR | #831 · #582 · #509 · #313 · #312 · #309 · #307 · #304 · #293 · #158 · #137 | A full scan takeover with an aspect-locked feed, so the OS asks once. A scanned `addr:ixi` is split at the first colon. The QR is fixed dark with a tight quiet zone. |
| Apps / mini-apps | #1247 · #1245 · #1085 · #936 · #852 (#836→#852) · #851 · #832 · #784 · #544 · #533 · #216 · #214 · #198 · #184 · #129 · #122 | The apps tab defaults to grid and persists the view. Add app opens in the desktop pane. An installed app is not offered as new. Invite cancel and decline use tombstone cards. The picker shows app icons. |
| i18n & locales | #1246 · #999 · #849 · #822 · #821 · #812 · #713 · #504 · #498 · #445 · #405 · #379 · #175 · #168 · #167 · #166 · #6 | `window.SL` runtime, 13 locales, with translations as part of the build. Gates catch English-only keys. A legacy translation never wins on an English match. Split keys whose owner differs. |
| Legal docs | #992 · #914 · #906 · #901 · #899 · #819 · #737 · #730 · #703 · #702 · #699 · #169 | Terms and Privacy are English only, baked into the app at build time with an automatic hold. The policy is final and was read by counsel. In-app copy never overstates privacy. |
| Tokens & theming | #1030 · #1018 · #989 · #769 · #763 · #316 (#11→#316) · #244 (#241→#244) · #53 · #16 · #7 · #5 | Code-first tokens: primitive → key → token, with the theme swapped by `data-theme`. Dark is near-neutral. White on-action ink uses a separate token. Components read semantic tokens only. |
| Colours: buttons, sheets, avatars, discs | #1068 · #1062 · #1053 · #1052 · #1017 · #1001 · #364 (#37→#364) · #170 · #9 | Tonal buttons have their own AA palette, and the dark tonal label is blue. Dark destructive is #9a2c29. One Telegram-close avatar palette for both themes, also used for discs. |
| Chat canvas & pattern | #1066 · #1058 · #1029 · #1023 ⛔ · #1002 · #998 (#855→#998) · #997 (#853→#997) · #866 · #758 · #750 · #690 (#478→#690) | The pattern is Contours (matrix and doodles are retired). The light ground is Mist, with a brand gradient as an option. Dark ground is #0D1117, with a dark brand gradient. |
| Typography / density | #1078 · #1063 · #904 · #817 · #742 · #228 (#227→#228) · #226 · #58 · #17 · #12 | The UI font is system-ui. Desktop density is set by a platform flag, not a width query. One title scale (heading-sm). Bubble and row metrics come from the #742 render sheets. |
| Icons & illustrations | #1248 · #868 · #865 · #862 · #856 · #809 · #710 · #709 · #698 · #689 (#683→#689) · #671 · #665 · #664 · #693 · #174 (#130/#132→#174) · #40 · #32 | Exported SVGs, then `generate-icons` and `--check` (gate 63). Each platform has its own launcher icon. The logotype ink is a role. 3D illustrations. Edit `src/` assets, never build outputs. |
| Desktop split view / panes | #1247 · #1246 · #1046 · #923 · #922 · #898 · #897 · #852 · #728 · #722 · #669 · #561 · #247 · #245 · #236 · #221 🟡 · #220 (#19, #89→#220) | Each pane is its own WebView. The conversation column is capped at 760 px. Tx detail swaps in place with no animation. A phone is one pane in every posture. The rail has one writer. |
| Navigation & motion | #1071 · #741 · #740 · #735 · #725 · #718 · #707 · #704 · #706 · #685 · #614 | Mobile subscreens slide; Account and the conversation do not. On desktop only chat info slides. Entrances slide 40 % and fade. iOS back is wired in every shell. |
| Platform: iOS | #1086 · #1084 · #1028 · #976 · #975 · #974 · #972 · #932 · #919 · #915 · #809 · #807 · #706 · #488 · #487 · #486 · #312 · #309 · #293 · #282 · #281 | Edge-to-edge with env() insets. Delegates are re-asserted on every navigation. The push extension has an App Group gate. Native copy. Walks happen at the office, which is the first compile of iOS C#. |
| Platform: Android | #1249 · #1095 · #924 · #923 · #922 · #883 · #830 · #824 · #734 · #732 · #679 · #665 · #577 · #548 · #409 · #408 · #407 · #401 · #331 · #330 · #329 | Full-bleed system bars with per-tab glyphs, and a transparent nav bar under the composer. A dev-coexist build beside legacy. The ring uses the application context. The memory kill is unreproduced. |
| Platform: Mac Catalyst | #1245 · #1098 · #1086 · #1026 · #981 · #980 · #979 · #973 · #920 · #916 | The Mac ships in v1 (#1098; needs the D25 WebView handler). Route B: vendored RocksDbSharp, which boots. A local notification lane (Dock badge and bounce). Mic and camera usage strings. The divider affordance is cross-platform. |
| Platform: Windows | #1069 · #938 · #888 · #768 · #753 · #698 · #666 · #663 · #576 · #516 · #507 · #228 | Build in Visual Studio, never plain `dotnet build`; a walk starts Spixi with Ctrl+F5 (#1844 (1)). A missing asset folder must fail loud. Flags are drawn in the picker. The restore picker has a Win32 fallback. The app has its own icon. |
| Build pipeline & generators | #1069 · #882 · #868 · #862 · #854 · #792 · #790 · #789 · #693 · #663 · #593 · #283 · #176 (#3→#176) · #35 · #32 | Custom node scripts, not Vite. Build the bundle before the shells. A release strip step. A reachability gate for the legacy purge. The full smoke suite runs in the container. Compile C# for real. |
| Smoke / pins rules | #953 · #892 · #861 · #859 · #828 · #810 · #798 · #772 · #771 · #694 · #682 · #659 · #646 · #627 · #395 | A pin declares `stripCode` or raw, executes behaviour, and is mutation-proven. A gate must prove it runs. Sweep the touched files when you retire a token. A visual property is gated by the walk. |
| Walks & verdict process | #1243 · #1069 · #953 · #905 · #843 · #749 · #742 · #660 · #511 · #459 | Render on the built shell (both themes) before the pin. A walk sheet takes notes on PASS rows. A verdict file names its batch. A findings row closes only when walked. |
| Review process (#46 loop) | #1471 · #1251 · #943 · #880 · #806 · #767 · #659 · #657 · #647 · #542 · #515 · #512 · (#352→#1471) · #260 · #235 · #143 · #85 · #62 · #46 | Disjoint read-only auditors, then fixers, then a fresh break-my-verdict reviewer each round, until CLEAN. Reviews run on Claude Fable 5.2 (#1471, which supersedes #352 for the model): fresh read-only instances; no fallback to another model — stop and tell Damir. The builder never reviews its own work. The loop is never skipped. |
| Session workflow / language / commits | #1494 · #1493 · #1492 · #1491 · #1490 · #1489 · #1488 · #1497 🟡 · #1496 🟡 · #1495 🟡 · #1472 · #1100 · #1097 · #1096 · #931 · #882 · #868 · #860 · #759 · #748 · #736 · #723 · #681 · #673 · #513 · #450 · #398 · #380 | Damir talks in ONE main chat (#1488); a Fable 5.2 lead starts agents by model at high effort (#1489). A work session takes only Ready items ("go" = Ready, #1492), commits on `work/<batch>`, pushes after #46 CLEAN and opens a pull request ONLY inside the fork; Damir merges (#1490, #1493; the old `CLAUDE.md` step 8 "Damir commits and pushes" → #1490). Mission Control is the source of truth (#1491). Number blocks per session (#1494). FORGE + numbered prompts (now one prompt doc per work session, #1488) + short CLAUDE.md (#1097, #1100). No attribution lines in commits. STE100 applies to chat replies only. Verify the baseline in a clean clone, and stop if numbers differ. Check the mounts first. Record rows at decision time. |
| Endgame: freeze / sweep / strip / TestFlight | #1099 · #1098 · #1054 · #971 · #937 · #933 · #916 · #910 · #909 · #825 | Order (#1099 confirms #971 + #937): session-1 → office walk + fix round → L6 → read-only sweep → Damir picks → freeze + `freeze-v1` tag → characterization → refactor picks → strip → gate re-run → merge → TestFlight. v1 DoD = `docs/release-readiness.md`. |
| Deferred to v1.1 / later | #1046 · #936 · #934 · #931 · #910 · #909 · #908 · #864 · #779 · #686 · #448 · #295 · #215 · #128 · B3 · #100 | The BE cutover, Core-dependent features (reply-to, more reactions, request reject), link previews, warm chat WebView, self-destruct, delete-for-everyone, the floating-composer cost and the pre-launch optimization sweep. |

## Rows that changed process rules

| Row | Rule it set or changed |
|---|---|
| #46 | The audit loop is a rule: read-only audit, then disjoint fixers, then an adversarial reviewer, repeated until CLEAN. → readers and breaks as #2479 says. |
| #62 | Pipelined review: the auditor reviews component N while N+1 is built. |
| #143 | A standing Opus adversarial review brief (`docs/opus-review-brief.md`) opens the finalization era. |
| #215 | Verify a premise on the device (persistence, reachability) before building. Flag 🟡 when the tree cannot prove it. |
| #232 | Wallet send lands last. Any security-flagged item needs human BE review before build (later: before release, #523). |
| #235 | A fresh break-my-verdict re-audit attacks the CLEAN verdicts, not only the findings. |
| #294 | Measure on the device before you choose a lever. A third failed guess means you ship a probe, not a fix. |
| #316 | Figma mirroring is retired: code is the source of truth (replaces #11). |
| #352 | ❌ Superseded for the model by #1471 (2026-11-11). Was: adversarial review always runs on Opus, never on the builder's tokens. |
| #380 | Session budget mode: sessions are scoped small (lifted per session, as in #398). |
| #398 | The canon for long unattended runs: verify at source, no repro means no build, mutation-proven pins, rows at decision time, security gate, bundle before shells, triage rather than half-build. |
| #512 | The #46 loop is not skipped on small batches, and skipping it is itself a finding. |
| #542 | The builder never reviews its own work. |
| #658 | When the same defect class keeps returning, the defect is the design. Delete the class. |
| #660 | A loop is not finished until its verdict is written into the brief that ordered it. |
| #663 | On Windows, build with F5 (or copy `Resources\Raw`). Plain `dotnet build` serves the old shell. |
| #681 | If a recorded baseline number differs, say so and STOP. Trace it before you continue. |
| #766 | Everything opens as soon as possible, with no delay unless it is unavoidable. |
| #771 | Every pin declares `stripCode` or raw, and pins about prose run on a `prose()` normaliser. |
| #772 | A comment that states an invariant the code does not enforce is a defect, and the gate checks this. |
| #775 | A new `spixi.*` key gets its security-handover-gate row in the same batch. |
| #782 | Perf work is ranked by risk, not by size. Avoid any lever that can break things. |
| #798 | A refusal is documented from the cases you did not think of, never from the author's list. |
| #805 | The security handover sweep is mandatory and is derived from the diff. "Introduces nothing" must be proven, not asserted. |
| #810 | A gate must be able to fail visibly. A gate that cannot execute is a defect. |
| #905 | A findings row closes when someone walks it, not when the code lands. |
| #906 | The legal hold gate recognises the project's open-question words (NEEDS DAMIR, TODO, TBD, FIXME, XXX). Note: the "status row = what a session found" lesson the owner associates with #906 is stated in #905. |
| #931 | The STE100 language rule is scoped to chat replies only. Docs, comments and commits are exempt. |
| #933 | The strip has one branch, one cleanup and three comment tiers. Pins that assert comment text are retired or re-based. |
| #953 | When a reviewer finds the same class twice, make a design call, not a third patch. A visual property is gated by the walk. |
| #971 | Do not refactor before a device walk. The code sweep follows the office day and its fix round. |
| #1096 | Commit rule: no attribution lines or session links in commits or PRs (CLAUDE.md, 2026-10-01). |
| #1097 | CLAUDE.md = rules + loop + "where we are now"; history in `docs/status-log.md`; numbered prompts; lessons + this index. Marked 2026-11-12: its commit step and the numbered prompts are superseded by #1490 / #1488. |
| #1100 | Bot practices adopted: "is this worth doing?" first, review before delivery, deliberate-break per pin, failure text proves its setup, characterize first; a review brief for every loop. |
| #1471 | Every #46 reviewer runs on Claude Fable 5.2 as a fresh read-only instance; the builder's context never reviews; no fallback to another model — stop and tell Damir (supersedes #352 for the model). |
| #1472 | No new build session starts while more than one batch is unwalked; cloud-only research and tooling are exempt. |
| #1478 | Every change that ships behind a switch keeps its OWN switch with the old path as the fallback; switches are never merged per area. |
| #1488 | ONE talk session: Damir talks in the main chat; every other session runs alone and reports through files. Replaces the planning chat. |
| #1489 | The lead of every session is Fable 5.2; sub-agents at high effort: Haiku mechanical, Sonnet standard build, Opus hard build, fresh Fable 5.2 reviewers. |
| #1490 | A work session commits on `work/<batch>`, pushes it after #46 CLEAN and opens a pull request; no session pushes `redesign/frontend`, force-pushes, merges or tags. Supersedes "Damir commits and pushes" (the old `CLAUDE.md` step 8). |
| #1491 | Mission Control stays the source of truth; work sessions update their own items, the main chat the rest; statuses "Ready" and "Walk owed". |
| #1492 | "Go" = Damir sets the item Ready in the main chat. A work session does not interview. |
| #1493 | A pull request is opened only inside the fork (`Rexoflex/Spixi` → `redesign/frontend`); never to upstream; no push to upstream. |
| #1494 | Each session gets its own DECISIONS and lessons number block and never writes outside it. |
| #1495 🟡 · #1496 🟡 · #1497 🟡 | Proposals, not in force: merge only after the walk · #1474 again with CI · a nightly task for the top Ready item. |
| #1520 | The adb walk (`scripts/device/adb-walk.ps1`) is the standard way to take Android device numbers; a missing line is "no data", never a guess; two runs agree by the rule of #1530 (medians < 20 %, or ≤ 17 ms, or ≤ 1 for a count). |
| #1521 | No dev "go to" verb: the walk navigates only by calibrated coordinates and the existing `fa` notification intent. |
| #1522 | The adb walk's safety rules: one pinned dev package, an adb allowlist, the log filtered on the phone, masks for folders / serial / seed addresses, focus checks, restores; the nightly task is not registered. |
| #1523 | Session Tooling + Tooling R6 record: kept / cut, the unverified steps' results, the four done-when items (repeatability met by #1530), #46 CLEAN at r6 by #1519, the fallback delivery. |
| #1550 | The adb walk's seven new steps (resume-now, resume-3s, chatinfo, tab-apps / tab-wallet / tab-account, history) run after the old ones; scroll-image only with `-Steps` and the local key `imageChatAddress`; the tab steps never keep a Wallet or Account screenshot. |
| #1551 | The parser rows of the new steps; the old rows stay byte-identical; one removed line = "no data", exit 2. |
| #1552 | r6-1 of batch tooling fixed: `Protect-Text` replaces only absolute folder values. |
| #1553 | Session Walk steps 2 record: PARTLY (block 2, the two full runs of #1530, owed); #46 CLEAN at r4; the cold start of the same install moved 2.2 s → 3.6 s (not explained). |
| #1560 | Speed batch 1a's four switches: `WarmOnIdle`, `SpareRearm`, `PhoneNoEmptyDetail` (ON) and `SpareKeepShortSleep` — the first OPT-IN flag (absent = OFF; a stored 1 acts only in dev mode; OFF at once on both ways out of dev mode); one `[FLAGS]` line; four `ixian:devflash:` forms; no Developer row yet (#1569). |
| #1561 | P-12 `WarmOnIdle` (P38): on Android a hidden WebView boots only after 1200 ms without a touch and 900 ms after the other hidden boot; the touch stamp is a time only; the warm after a chat close now waits too (the trade against #1147 (4)). |
| #1562 · #1563 🟡 | P-11 switch 1 `SpareRearm` (P39): the spare chat page is armed again after a drop, never under a lock or in the background · a quiet resume schedules the warm at the resume itself + 1800 ms (a quiet resume has no chats flush) — Damir confirms. |
| #1564 · #1565 🟡 | P-11 switch 2 `SpareKeepShortSleep` (P40, Android, opt-in): why the app drops the spare at sleep (`docs/perfb1-spare-drop-reason.md`); a kept spare is used only after a `document.readyState` proof at the return · dials: 3 minutes, 1000 ms. |
| #1566 | P-13 `PhoneNoEmptyDetail` (P41): a phone display does not build the empty right pane at start; the first wide layout builds it once. |
| #1567 | The dev image seed (P42): seed indexes 50, 51, 52 = Seed 51–53 with 46 photos; the album is in Seed 52; fixed times; files kept or deleted only by content proof; Seed 01–50 unchanged. |
| #1568 🟡 | Five existing pins re-based because they count what the batch adds (outside the prompt's file-area line, on purpose) — Damir confirms. |
| #1569 ❓ | How is a switch of batch 1a set on the phone? The Developer screen has no rows for the four switches (options A–D). |
| #1570 | The measuring plan of batch 1a (`docs/walk-perfb1.md`): plan A three runs on one build, plan B two builds; which rows judge which switch; the before-number is run 0 of the same sitting. |
| #1571 📝 · #1572 ❓ | Recorded: a second "heavy" seed after a restart can add old messages again (a candidate for the slow phone of 2026-11-13; "Remove, then Seed") · open: is a store-shape Android build debuggable? |
| #1573 | Session Speed batch 1a record: WALK-READY by #1546 (the session pushed `work/perfb1`; Damir opens the pull request); #46 CLEAN at r4 (MAJOR 4 → 0 → 0 → 0; four NITs recorded); smoke 6341 / the 2 KNOWN (= 6298 + 43), CSH 583; C# UNCOMPILED; nothing measured on a device. |
| #1580 | The first shell boot (787 ms) is the `load` event of the FIRST document of the process; about 700 ms are first-document costs; the 50 seed chats do not explain it; a parse line for the home shell is proposed. |
| #1581 | P-09: the carrier gate and the line invariant are always on in `build-shells` and `strip-release` (no switch); the pixel gate is a lead-machine tool. |
| #1582 | P-06: `SpixiLeanCss` (default OFF) packs every stylesheet without its comments; the strip changes only a removed comment and its own white space; it keeps what the browser keeps as text and refuses what it cannot read. |
| #1583 ⏸ | P-07 (`SpixiLeanJs`) is PARKED (Damir, 2026-11-15): the build refuses the switch; the hand-written JS scanner had a silent mis-read in each of four review rounds; the code stays as a tool. |
| #1584 | The MSBuild switches: off = today's package; `SpixiLeanCss` only in an Android dev build with the dev app id until the ruling of the defaults; `SpixiLeanJs` and `SpixiLeanCssFull` refused; a stamp in `obj` stops a build when a switch changed. |
| #1585 | GATE 2 on a lean package passes only when the red rows are exactly a written list; the plain `smoke-packaged` is red on four rows in any copy (found, not changed). |
| #1586 🟡 | Not built (`SpixiLeanCssFull`, "emit ASCII") and the proposals: the next design of P-07 (a parser in the build path / a build-time proof / drop), the cross-check and the MSBuild harness in CI, the re-base of the listed rows, the end of the Android-dev-build rule. |
| #1587 | Licence and source notices stay in a lean package (`keepReason`); three licence findings outside the strip's scope for the main chat. |
| #1588 | Harness numbers, lean off against on (direction only): ready −50 to −80 ms with both switches at CPU × 4; the html folder 8.31 MB → 6.90 MB with CSS alone. |
| #1589 | Session Speed lean record: PARTLY (item 4 parked); #46 CLEAN at round 5 for the delivered scope (MAJOR 3 → 5 → 5 → 2 → 0); Damir's two rulings in the session (the reader models; the park). |
| #1615 | The launch intent extra of #1595 (dev builds only, packet P48): ONE string extra `perfb1flags`, grammar exactly `warmidle=<0\|1>,sparerearm=<0\|1>,sparekeep=<0\|1>,noemptydetail=<0\|1>` (all four or nothing), stored only with Developer mode on, acts at the NEXT start, one fixed line `[FLAGS] perfb1 extra stored`; the read is one-shot (`bundle == null`, not launched from history); Android only. |
| #1616 | The security lens of the extra: any app on the phone can send it to the developer build; the worst effect is the four developer preferences of batch 1a for the next start; a store build has none of it; no value in a log or a file. Recorded: four separate writes, the legacy `fa` read, the store before login. |
| #1617 | The adb walk's `-Flags`: set-up (force-stop → the extra → the stored line → force-stop → a cold start → the state line → ONE pid-filtered pull → compare), six stop codes, the pid guard (a new app process inside the run stops it), the parser withholds every number of an asked run that is not proven (exit 2) or differs (new exit 4); `run.json` `flags`; without `-Flags` nothing changes; the state STAYS on the phone. |
| #1618 | Session "Speed 1a toggle" record: delivered by #1546 (the session pushed `work/perfb1toggle`; Damir opens the pull request); #46 security-only CLEAN at r5 (MAJOR 1 → 0 → 0 → 0 → 0); smoke 6361 / the 2 KNOWN (= 6341 + 20), CSH 600; both walk scripts and `OnCreate` / `OnNewIntent` are frozen by hash in the pins; Android C# UNCOMPILED until the operator block. |
| #1645 | Fix batch 1 items 1 + 2 (P50, P53): on Windows the native confirm before a destructive verb is a WinUI `ContentDialog` with Cancel as the default (Close) button — Enter and Esc cancel, only Primary is OK (switch `ConfirmSafeDefault`); on Android the alert dialog's accent has a night value (brand-300), readable on the dark surface (resources, no switch). |
| #1646 | Fix batch 1 item 3: the desktop chat log reserves the scroll-bar gutter on both edges — the unread strip has one equal inset, with and without a scroll bar. |
| #1647 | Fix batch 1 item 5 (#1539 Dial 1 = B): the Account header is the photo and the name only; the "My address" row and its sheet keep QR, the full address, Copy and the explainer; three header-only strings removed. |
| #1648 🟡 | Fix batch 1 item 6: the drawn scroll indicator of long option sheets takes the outline family (was an icon ink = the other theme's look); a dial for the walk. |
| #1649 🟡 | Fix batch 1 item 4 (P51): Windows + Mac, a 2 px accent line in the chat-list divider grip on hover and for the whole drag (switch `DividerHoverLine`); the main chat's dials. |
| #1650 | Fix batch 1 item 7 (P52, #1611): `SpareKeepShortSleep` ON by default (absent = ON, a stored 0 acts only in dev mode); P40's keep unchanged. |
| #1651 🟡 | The two new switches of fixb1 have no Developer-screen control (preferences only); a question for the main chat. |
| #1652 🟡 | Outside fixb1: on Windows the payment send confirm (no auth step on WinUI) and the mini-app confirmations still take Enter on the primary button; a question for the main chat. |
| #1653 | Fix batch 1 #46: CLEAN at r5 (MAJOR 3 → 1 → 1 → 3 → 0, all pin gaps); the security pin net = whole-file SHA-256 of seven files (any edit re-bases after a look at its diff); round 5's MINORs recorded. |
| #1654 | Session Fix batch 1 record: smoke 6516 / the 2 KNOWN (= 6463 + 53), CSH 607; two older send pins fail in the first hour after local midnight (L214). |
| #1665 | The dev file seed (packet P55, dev builds only): Seed 54 documents (20 file rows), Seed 55 voice (16 inline rows + 4 voice files), Seed 56 one chat of 100 messages with 96 photos; fixed times; the image seed's disk rules + a content proof after each move; a complete chat is skipped on a re-seed; one removal loop over 56 indexes. |
| #1666 | The adb walk's five opt-in steps `scroll-files`, `scroll-voice`, `scroll-photos`, `viewer`, `downloads`: local keys that must equal the derived dev-seed addresses; gates; a PROVEN restart or a halt; no PNG kept; seven count polls; four new map keys absent until a calibrate run. |
| #1667 | The parser rows of the five steps; the scroll / long-task / close rows windowed by `stamp2`; the old rows byte-identical. |
| #1668 | The security lens of batch `filewalk` + two inherited findings: a seed chat is not network-silent (presence lookups at every open); Core decrypts an rsa2 chat without a signature check (legacy, for the BE engineer). |
| #1669 | QUESTION: the walk step `send` is not built (`input text` is forbidden by #1522 ②; no log line at the bubble; a send to a seed contact queues a pending message). Options a–d; recommended (c) no step before the launch. |
| #1670 | QUESTION: the walk step `live` is not built (no existing input without a real peer). Options a–d; recommended (c) by hand before the launch. |
| #1671 | What the new steps cannot measure (the viewer's full view, video) and how the two tap points are found; QUESTION for the main chat: the `accountDownloads` point from a render of the built settings shell (recommended). |
| #1672 | The recorded residuals of the #46 loop of batch `filewalk`. |
| #1673 | Session "File chats and walk steps 3" record: CLEAN at r5 (MAJOR 6 → 1 → 1 → 4 → 0); smoke 6505 / the 2 KNOWN (= 6463 + 42), CSH 611; `SDevSeed.cs` UNCOMPILED until `redesign-ci`; the operator block did not run (its gate); questions #1669, #1670, #1671 ⑤. |
| #1674 | The operator block of batch `filewalk` ran (2026-11-17): the map is calibrated for `viewer` (`fcc247f`, pin b6 re-based), `downloads` stays no data (the row is below the first screen), two runs agree on 31 / 33 rows (the voice-chat open differs). |
| #1680 | Cold start 1 (CS-02 of #1626, packet P57): 32 developer-only marks `[P1] cold <token> t=<ms>` (ms since the Android process start) + the anchor `[P1] cold logger t= req=` (written LAST by the one flush after `Logging.start`); one inserted statement per mark; one-shot per mark; `[Conditional("SPIXI_DEV_COEXIST")]`: a store build has no call; Android only; valid for a COLD launch only. |
| #1681 🟡 | The security lens of the marks (BE reviews at handover, P57): log lines are the only gate trigger; no value of the code around a site; the presence of `wallet_out` / `home_*` tells the boot branch; the dev-only `OnPageStarted` override touches no content (PARAMOUNT holds); the wallet load is timed from outside. |
| #1682 | CS-03: the full-AOT build is `-p:AndroidEnableProfiledAot=false` on the command line (no csproj change); the A/B protocol (A, B, A again; two runs × 5 each; one day; #1530); a custom AOT profile only at ≥ 150 ms (#1626). |
| #1683 | What the later walk-rows batch (CS-01 + the summary rows, after `filewalk`) must add to `adb-walk-parse.ps1`; the scratch parser `split.py` is its reference. |
| #1684 | The pins of Cold start 1 — the review stopped at round 3 by rule 9 (a define in a caller file, a shadow class: holes that need deliberately hidden code); Damir accepted the limits (#1627): `pins-coldstart1/a-lines` (6 rows: DEV ONLY, CALL SITES, NO MOVE, NOTHING NEW, HARNESS, FREEZE — `P1Perf.cs` and `ColdStartRules.cs` whole by SHA-256); csh `ColdStartTests` (15); re-bases: `a-extra` `OC_FROZEN` (#1596), `pins-s9/a3-wiring`, the inline #461 pin. |
| #1685 | Session "Cold start 1" record: stopped at review round 3 on the pin (rule 9); Damir accepted the limits (#1627); CLEAN at round 4; merged `redesign/frontend` @ `8b3c4ae4`, smoke 6522, CSH 622; delivered by #1546; the operator block follows. |

### Session Fix batch 2 (`fixb2`, 2026-11-17, #1695–#1706, L225–L230, packets P59–P62)
| Row | Rule |
|---|---|
| #1695 | Windows safe-default confirm: on `Opened` (+ once at Low priority) the KEYBOARD focus goes to the Cancel (Close) part only, then its accent; the text sits in a non-focusable ScrollViewer (P59). |
| #1696 ✅ | Item 3 has no switch of its own: the focus step is part of `ConfirmSafeDefault` (✅ by #1739 (1)). |
| #1697 | Windows: the payment send confirm and the three mini-app confirms use `SConfirm.askPlainSafeWinAsync` (switches `PayConfirmSafeDefault`, `MiniAppConfirmSafeDefault`; `useSafeDialog` = own switch AND `NativeConfirm`); D-1 the entry holds the ConfirmGate (✅ by #1739 (2)) (P60, P61). |
| #1698 | The payment confirm's recorded limits — every one toward Cancel (P60). |
| #1699 | What each mini-app yes approves (unchanged) + the legacy risks seen on those paths (P61). |
| #1700 ✅ | Divider line `Margin 0,0,0,0` = on the hairline; reset / default width 400 → 440 (dial); the reset re-fits chat info (P62). |
| #1701 | "Unread messages" = a centred pill like the date pill on every platform; the both-edges gutter stays. |
| #1702 | Centred desktop sheets: `max-height: max(76%, min(100% − 48px, 608px))`; the chat app picker shares it. |
| #1703 ✅ | Desktop wallet tx rows take the chat row's inset (8 / 1 / radius 12) + padding 8 (dial; ✅ by WALK #1743). |
| #1704 | Light Aurora ring: the dedicated token `--outline-select-ring` (#2B47A9, 3.05 : 1); the global action token unchanged. |
| #1705 | #46 stopped at round 3 by rule 9 (three pin scanners); answered by #1735 (a): the pin limits are accepted and recorded; the final readers: 0 MAJOR in the code. |
| #1706 | Session record (walk-ready by #1546 after #1735; merged tree 6617 / CSH 643). |
| #1715 | Photo open 1a PO-1 (P65, switch `PhotoMediaAfterPaint`): a chat open's media pushes wait for the paint signal / the 400 ms backstop; the push text is built off the main thread, byte-identical. |
| #1716 | PO-5 (P66, switch `PhotoFewerFileChecks`): one file-check pass per row; the 1:1 avatar + two prefs once per load (`readReceipts` stays live); the re-check only when a process-wide delete generation moved (`noteFileDeleted()`). |
| #1717 | PO-0 (P69): `[P1] chat onload-main` / `chat read` / `chat media` (dev builds) and `[FLAGS] photo1a mediaafterpaint= fewerchecks=`. |
| #1718 | The walk steps `open-seed` (`-SeedIndex`, a proven restart + a cold rep, the (pid, index) warm-up) and `mem-photos`; new parser rows not required. |
| #1719 ✅ | PO-3 + PO-6 (the thumbnail / waveform store) stopped after review round 2 — the Fable 5.2 limit; parked with its open findings. Superseded by #1728: resumed and finished. |
| #1720 | What images by URL (#1642) can read from the parked store, and what it still needs. |
| #1721 | The spec for "Photo open 1b" (the shell half). |
| #1722 | BE ask CORE-17: keep the last load window of a chat in memory (Core reads the whole file per open). |
| #1723 | The pins of photo1a (`pins-photo1a/a-open`, `c-walk`) and the re-bases (#1568, #1596). |
| #1724 ✅ | The #46 loop: CLEAN NOT CLAIMED at round 5 on a pin gap (no code defect in r3–r5); not delivered. Answered by #1726 (a). |
| #1725 | Session "Photo open 1a" record. |
| #1726 | Damir's ruling in the work session: #1724 → (a), #1719 → (a); complete the session; Fable 5.2 only for its intended work. |
| #1727 | The S15 pin loop hit rule 9 at round 8 (F1 / F2, inherited limits of `pins-s15/c-transport`); Damir chose (a) "Accept, then push" (main-chat ruling #1746). |
| #1728 | PO-3 + PO-6 (the thumbnail / waveform store) resumed and finished: store fix rounds 2 and 3, store round 7 CLEAN; the recorded limits m-1, m-A…m-F; packets P67 / P68. |
| #1729 | The one builder `UiCommandText` for the push text (S15 O-11 kept; byte-identical; packet P70) + the N51 clock position. |
| #1730 | The #46 verdict of rounds 6–9: CLEAN (F1 / F2 recorded). |
| #1731 | The merge with Fix batch 2 (`55feaddc`) and its pin re-bases. |
| #1732 | Session "Photo open 1a" — the record, final state (CSH 766; models; owed: the operator block, compiles). |

### Session Chat shell batch (`photo1b`, 2026-11-18, #1755–#1767, L241–L246, packets P71–P76)
| Row | Rule |
|---|---|
| #1755 | HV-1 (P71, switch `HistoryInsertOnly`, cap `olderInsert`): an older page inserts only its own rows through the same row builders; a render-context key over every build-time read; the full render otherwise. |
| #1756 | HV-3 (P72, `HistoryAnchorOneTask` / `olderAnchor1`): the anchor at `addMessages` and again at `messagesDone` until painted; the fix in one task. |
| #1757 | HV-4 (P73, `FadeFromBand` / `fadeBand`): the composer fade pass starts at the band (binary search); the old walk while a transform runs. |
| #1758 | The developer lines of HV-0 / PO-0 (shell): `[P1] shell older insert …`, `… older frames …`, `[CDPERF] chat-shell late …`, `… build= …` (`data-p1` only). |
| #1759 | HV-5 is C# (`onLoadMore`), not in this batch; the spec for the later C# batch (P-28, HV-5, the C# lines). |
| #1760 | PO-4 (P74, `PhotoTileLite` / `photoTileLite`): the lighter photo tile; the file face made when needed. |
| #1761 | PO-6 shell half (P75, `VoiceWaveLite` / `voiceWaveLite`): fewer wave writes; the one-element wave not built (reason). |
| #1762 | The chat backgrounds of #1644 built; dark Mist `#0C0E10` / `#272B2D` / `#151819`; the light Aurora ring stays (3.024 : 1); the Settings preview = the chat. |
| #1763 ✅ | The floors that moved by the picks of #1644 (recorded; confirmed by WALK #1829, W-6 / A-6). |
| #1764 | The five switches (int prefs), their cap words, one `[FLAGS] photo1b` line (P76). |
| #1765 | The chat.html size ceiling 964 → 995 KB (delta stated). |
| #1766 | The #46 loop of the batch (verdict in `docs/review-brief-photo1b.md` § 5). |
| #1767 | Session record. |
| #1790 | Defaults batch (ruling #1750, main chat): items 1–3 built behind three switches; item 4 (the Android lock flash) stopped with a question; the shell defaults are Fix batch 3's. |
| #1791 | A NEW or RESTORED account is written with App lock On (`DefaultAppLockOn`; create body + `applyRestorePrefs`, after the verify; readers unchanged, absent = Off; P79). |
| #1792 | A NEW or RESTORED account is written with Confirm payments On where the row exists (`DefaultPayConfirmOn`; not Windows; `SPayments.cs` / `SConfirm.cs` untouched; P80). |
| #1793 | The app lock's no-auth window is 60 s on the phone and the Mac (`LockDelayOneMinute`, OFF = 5 s; `DefaultsRules.withinGrace`); a verified unlock clears the leaving stamp (R1-2); Windows unchanged (P81). |
| #1794 | The no-credential device: the lock falls back to the Spixi password, a send to the native confirm alone; D-1 (the "Authentication Failed" alert): answered by #1825 (2). |
| #1795 | The Android lock flash: the shell's 3 s belt fires during the absence + an animated pop; the fix needs `lock.html` → answered by #1825 (1) (A, a lock batch). |
| #1796 | Review round 1: 0 MAJOR; R1-1 (the wall-clock measure, inherited): answered by #1825 (3); R1-2 fixed; R1-3 Mac plugin unproven. → the clock placed in `lockb` by #1838 (2). |
| #1797 | The walk: a new Windows account through `ixian.cfg`; no safe new account on the test phone (emulator / spare phone / launch walk); the pin re-bases of other batches. |
| #1798 | Side effects of the new defaults (recents, the spare keep, the Mac shield, the Settings field write) and the first-notice proposal (none for v1): a Moment sheet by #1825 (4) → placed by #1838 (2): the next page batch. → dropped by #1966 (2): no first notice. |
| #1799 | The #46 verdict of the batch. |
| #1800 | Session "Defaults batch" — the record (numbers, models, owed). |

### Session Fix batch 3 (`fixb3`, 2026-11-18 → 22, #1810–#1818, L257–L260, packets P84–P86)
| Row | Rule |
|---|---|
| #1801 | The merges with the Chat shell batch (`c9d6bf64`: one hand merge, `SpixiFlags.cs` init tail; eight pins re-based; a Fable reader CLEAN) and Fix batch 3 (`1ad3a44e`: no hand merge, no re-base); CSH 806; the `e-header` timing flake. |
| #1810 | Fix batch 3 item 1: a mini-app action before `ixian:onload` is refused "not ready"; both catches log the command name + exception type only (P84; no switch). |
| #1811 | Fix batch 3 item 2: chat info re-scans after "Delete history" (both paths), one scan gate, the cache after the gate; chat info's delete runs the Sent sweep (P85; no switch). |
| #1812 | Fix batch 3 items 3 + 4: the walk step `downloads` scrolls the Account hub (swipe → check → tap); `-HistorySeed <k>` (P86). #1666 ④ moved by #1739 (3). |
| #1813 | Fix batch 3: the #46 verdict. |
| #1814 | Session "Fix batch 3" — the record. |
| #1815 | Question Q-2: received downloads after chat info › Delete history (answered by #1816). |
| #1816 | Q-2 answered (Damir #1754): option (a), received downloads stay after chat info › Delete history for v1. |
| #1817 | Fix batch 3 operator block: the four map keys, the `-HistorySeed` state renamed (`$script:HistSeedIdx`; round 5 CLEAN), the device runs. |
| #1818 | Finding: the `-HistorySeed` row "first swipe -> 1st page" gives no data (log order); recorded, fix direction in a later scripts batch (Q-3; answered by #1827 (3)). |
| #1775 | The third-party notices against what ships: one inventory (37 components), 49 licence texts in `Spixi/Resources/Raw/licenses/`, UNPROVEN facts as questions (packet P77). |
| #1776 | The two packaging refusals (the P-07 park inside the lean target; no out folder in the project folder but under obj / bin) and the link refusals; the recorded obj / bin limit (P78). |
| #1777 | The plain `smoke-packaged` fixed at its cause (the copy is a git work tree, Core linked beside it, links removed first); L-1 closed by #1783. |
| #1778 | CI runs the parser cross-check and the MSBuild harness (`--fake`, `--real`) after CSH; no new action, secret, permission or fetch. |
| #1779 | The lean expected reds re-based (`copy: []`; css / js lists checked by GATE 2). |
| #1780 | With the lean switches off the package is byte-equal to the base but `Raw/licenses/**`. |
| #1781 | ⛔ #46 of the follow-up: NOT CLEAN at round 5 — superseded by #1783. |
| #1782 | Session "Speed lean follow-up" — the record (stopped before the push; models; numbers). |
| #1783 | #46 round 6 of the follow-up (ruling #1753): L-1 and r5C-1 closed in `b-refusals.mjs`; CLEAN (one Opus reader); R6-1 recorded (outbound link cases skipped where the temp folder is linked). |
| #1784 | Session "Speed lean follow-up" — the delivery record (three base merges, numbers, push by #1546). |

### The main chat's rows of 2026-11-17 → 22 (#1641–#1644, #1735–#1754, #1825–#1830; written word for word by session `docsb`, #1890)
These rows are heading blocks in `DECISIONS.md`, not table rows (`grep -n '^## #NNNN ' DECISIONS.md`).

| Row | Rule |
|---|---|
| #1641 | "Photo open 1": the quick fixes and "made once" (PO-0, PO-1, PO-5, PO-4, PO-3, PO-6) + an open-chat walk step; cut into 1a (C#) and 1b (shell). |
| #1642 | Images by URL instead of base64 text (P-25): its own batch before the launch (`imgurl`); C# serves its own id with a revocable grant; changes #1473 for P-25. |
| #1643 | A second chat-open budget: ≤ 150 ms for a chat with 24 or more photos in the first batch; #1517's 120 / 160 ms stay for the rest. |
| #1644 | The chat-background picks per appearance and theme (Calmer 1 / 2, one rule of steps); dark Mist ground back to `#0C0E10`. |
| #1735 | Fix batch 2: the limits of its three pin scanners are accepted; one fresh reader per scope; a source-text pin states its limits, a gap of the stated class is a NIT. |
| #1736 | Photo open 1a: one more round; one shared builder of the command text (S15 O-11 stays). |
| #1737 | PO-3 / PO-6 (the kept thumbnails and waveforms) are finished in `photo1a` with Fable 5.2. |
| #1738 | The speed plan before the launch: only what a number asks for; 1b / 1c after the launch; history research first; P-14 / P-15 into `imgurl`; the smoothness pass in the Apple phase. → P-15 after the launch: #2690 (4) |
| #1739 | Fix batch 2: #1696 and #1697 (D-1) → ✅; the `downloads` walk step gets a scroll step; the lock flash after the launch ((4) replaced by #1750 (3)). |
| #1740 | Four placements: the seed findings after the launch; the Mac spare page in the Apple phase; the phone colours look right; Tic-tac-toe and slide 4 after the launch. |
| #1741 | Process: the Mac re-sync reminder stays (superseded by ruling 2542, #2561); "Spixi CI watch" off; the Speed lean follow-up after Fix batch 2; the BE asks go with the handover. |
| #1742 | The history view: "History 1" (HV-0, HV-1, HV-5, HV-4, P-28, HV-3); the photo chat's older page is measured first; the early load after the launch. |
| #1743 | WALK #1743: 10 P · 1 F · 1 N/A — Fix batch 2 on Windows and Android; the missing focus ring is accepted for v1; the dials of W-6 / W-8 → ✅. |
| #1744 | Mini-app signatures in v1.1; the Perf-R rows replaced; "Delete history" on Windows and the mini-app action guard before the launch (Fix batch 3). |
| #1745 | Session `leanfollow` is Ready; it runs beside the two photo sessions. |
| #1746 | Photo open 1a: the two gaps of the S15 transport pin are inherited limits; the session pushes. |
| #1747 | The launch count (151 open); slide 4 and the store screens name only Blitz Chess; P-22 / P-23 in the Apple phase; the other speed ideas after the launch. |
| #1748 | `m226` in v1.1; the Split test and the push load test after the launch; the password fields under the keyboard before it. |
| #1749 | Two tool items stay; one page for the default settings (session `defaults`); the grants Later; the permission change after the launch. |
| #1750 | The default settings of a NEW or RESTORED account: four change (pictures on a tap, Compact list, App lock On, Confirm payments On); the lock delay 1 minute; the lock flash before the launch. |
| #1751 | Photo open 1a measured, merged (`14ae57f2`), done; the photo chat at 137 ms (under 150); the Defaults batch Ready. |
| #1752 | "Fix batch 3" is cut in two by file area; `fixb3` Ready, `fixb4` Planned. |
| #1753 | `leanfollow`: one more fix round (L-1, r5C-1), then the gates on the final tree, then one Opus reader. |
| #1754 | Q-2 of Fix batch 3: received downloads stay after chat info › Delete history (v1). |
| #1825 | The four questions of the Defaults batch: (A) a lock batch with the shell; (A) no alert; (A) a clock the user cannot set; a Moment sheet as the first notice → dropped by #1966 (2) (no first notice; the change is in the cell of #1798). |
| #1826 | The goal and the pace until v0.9.30: work that is easy for the BE to review; 3–4 sessions and 1–2 walks a day; ★ #1472 stays. |
| #1827 | Two merges (`c9d6bf64`, `1ad3a44e`); one combined walk; Q-3 (a); `GATE 54 (a4)` is a timing flake — re-run first; the handoff count. |
| #1828 | WALK Fix batch 3: 5 P · 0 F · 1 N/A (W-2 owed to the launch walk). |
| #1829 | WALK Chat shell batch: 14 P · 1 F · 1 N/A (W-2 F, the broken-picture tile; #1763 confirmed). |
| #1830 | Four sessions Ready: `fixb4`, `histcs`, `walktools`, `docsb`; Fix batch 4 cut by file area. |

### The main chat's rows of 2026-11-23 (#1831–#1838; written word for word by session `docsb2`, #1950)
These rows are heading blocks in `DECISIONS.md`, not table rows (`grep -n '^## #NNNN ' DECISIONS.md`).

| Row | Rule |
|---|---|
| #1831 | Q1 of `walktools` (#1886), option (A): jsdom stays at 29.1.1 in CI, the skills and the smoke hints; all test tools pinned by a committed lockfile + `npm ci` (owed). |
| #1832 | Q-DD of `fixb4` (#1852), option (B): drag and drop of files into a chat in v1.0.x, not before the launch; a drop guard in a later batch. |
| #1833 | Q-T of `fixb4` (#1853), option (A): the title of welcome slide 4 becomes "Play together."; a new text key in 14 locales in a batch that owns `src/**`. |
| #1834 | The merge chain of 2026-11-23 is stacked: pull requests 21 → 22 → 23 → 24, one merge commit each; Damir merges in that order when each run is green. |
| #1835 | WALK `fixb4`: 12 P · 1 F · 0 N/A (W-4, a restored account on Windows, F and not confirmed: to walk again). |
| #1836 | WALK `histcs`: 10 P · 0 F · 2 N/A (W-5 / A-5, the quote jump, not walked: no seed chat holds a reply with a quote). |
| #1837 | The password step of a new account: with the keyboard open the round picture hides and the title gets small, so both fields and the button show above the keyboard; in the next page batch. |
| #1838 | Four sessions Ready: `voicefix`, `lockb`, `walktools2`, `docsb2`; the page batch `fixb5` is planned after them. |

### The main chat's rows of 2026-11-23 → 25 (#1839–#1844, #1960–#1964; written word for word by session `fixb5`, #1998)
These rows are heading blocks in `DECISIONS.md`, not table rows (`grep -n '^## #NNNN ' DECISIONS.md`).

| Row | Rule |
|---|---|
| #1839 | Damir's answers in `docsb2`: keep the doubled #1420–#1423 (the index names both sets); branch protection of #1507 is set; the owed repo work goes to `fixb5`; pull request 25 merged (`23c9c495`). |
| #1840 | WALK `defaultsb`: 14 P · 0 F · 0 N/A in three sittings (Windows 6 P · Android 8 P); W-3 P on Damir's word; walk debt 0. |
| #1841 | The size of the app code is a finding: read-only inventory `codeinv` first; the app C# line count is a third number on the board. |
| #1842 | The size plan: stage 1 clean-up before the handoff with the switches kept for the BE review; stage 2 removes the switches and comments after his verdict; the launch count is X. |
| #1843 | The BE review budget is six hours at most (two sessions of about three hours); the 23-sitting plan is void; session `sizechk` runs a second check of the inventory. |
| #1844 | Eight answers: Windows walk rows start with Ctrl+F5; no app change for the Windows end; the Opus native-library line goes into `fixb5`; the Apple clock; the picker return stays on the wall clock; the `lock.html` guard goes into `fixb5`; our dev toggles out of store builds; test helpers stay. |
| #1960 | WALK `voicefix`: 3 P · 0 F · 0 N/A (Windows only; W-3 not walked); the batch is Done. |
| #1961 | Fix batch 4 row W-4 again: P (13 P · 0 F); the quote jump of History C#: Android A-5 P, Windows W-5 REPLY C F (A and D P). |
| #1962 | WALK `lockb`: 12 P · 0 F · 1 N/A (A-6); the lock clock proved in the log (A-5); walk debt 0. |
| #1963 | The size rulings: stage-1 order of D6 (X about 57,710); our own full-code review is the audit of record; three small fixes into `fixb5`; the batch size rule R1–R6 from `fixb5` on. |
| #1964 | The page-batch round: the Windows quote box is its own small batch; the password ask after a permission dialog stays; session `sizerule` (CI checks for R2, R5) is Ready. |

### The main chat's rows of 2026-11-25 → 28 (#1965–#1978; written word for word by session `docsb3`, #2060)
These rows are heading blocks in `DECISIONS.md`, not table rows (`grep -n '^## #NNNN ' DECISIONS.md`).

| Row | Rule |
|---|---|
| #1965 | The triage of the handoff count (three items Done, two to v1.0.x, the lean rewrites stay); the eight `docsb` questions take the recommended or least-change option (Q-1 a · Q-2 a · Q-3 a · Q-4 c · Q-5 a · Q-6 a · Q-7 b · Q-8 b). |
| #1966 | Four answers: `sizerule` ships as a guard; no first notice of App lock and payment confirmation (#1825 (4) dropped); the three sites of #1963 (5) a follow-up after `quotebox`; the quote-box rows walk with `fixb5`. |
| #1967 | WALK `fixb5`: 12 P · 0 F · 1 N/A (Windows + Android; I-1 owed to the Apple phase). |
| #1968 | WALK `quotebox`: 7 P · 2 F; REPLY C on Windows shows the fallback box (cause 1); the why is open; a small fix batch on the match at the open. |
| #1969 | The Windows page store: option B, a store folder per data folder, in the next Windows C# batch (its own switch). |
| #1970 | Walk debt waived until Saturday 2026-11-28 evening; `qtools` now, `macfix` after the Apple walk; Opus leads, Fable 5.2 security readers. |
| #1971 | Apple compile first, one merge train for the batches of the night, no new scope after this week's batches, the schedule (a target). |
| #1972 | `imgurl`: core only, round 6; `qtools`: round 6 with the three scanners as reports; one risky thing per batch. |
| #1973 | The exact recount: 70 firm; six umbrella items parked; the QR amount before the launch; the next small-fix batch. |
| #1974 | WALK train 1 (`macfixa` rows): 13 P · 0 F on Windows + Android; the Mac compile error found by `apple-compile` (fixed by #2115). |
| #1975 | `quotebox2`: a small fix for the size check, no exception; R1 +83 accepted by the main chat. |
| #1976 | WALK train 2, Windows: 14 P · 3 F; the cause of WALK #1968 proven — the data (rows 509–557 not in the stored chat, `deep=951`); the quote box is right; the seed ran three times at once (a hypothesis). |
| #1977 | WALK train 2, Android (17 P · 3 F in all); `c-ci` row 10 confirmed; a guard for the dev seed button; the quote box item closes with the merge. |
| #1978 | No Monero (XMR) support in Spixi; a third party may build a mini app. |

### The main chat's rows of 2026-11-28 (#1979; written word for word by session `docsb5`, #2651)
These rows are heading blocks in `DECISIONS.md` (`grep -nE '^## (WALK )?#NNNN' DECISIONS.md`); #2481 to #2491 are table rows.

| Row | Rule |
|---|---|
| #1979 | Endgame plan: stage 1 runs in parallel before the freeze; walk debt one train at a time; delete `S20FormatRules.cs`; the five dev-only files do not move; a static proof for the Android store-flag leg. |

### The main chat's rows of 2026-11-28 → 12-03 (#2160–#2179; written word for word by session `docsb5`, #2651)
| Row | Rule |
|---|---|
| #2160 | Probe files fenced now, probe lines in stage 2; log limit 5 → 1 lands at the freeze tag; `freezeprep` fixes the 2 KNOWN smoke rows; memory levers L1 + L2 + L5 in an own small batch after `imgurl`. |
| #2161 | `imgurlfix`: the allow-list entry is accepted with re-stated criteria and a Fable 5.2 security check; the `s1proof` token tool uses the compiler of the installed .NET SDK. |
| #2162 | `imgurl` + `fixb6` come in as train 3; `fixb6` outside amounts (contact request, mini app): record only; refuse a scanned leading-zero amount, as built; the size of `fixb6` accepted. |
| #2163 | WALK train 3, Windows + Android: 39 P · 1 F · 11 N/A (4 not marked); the F is the memory tour: the walk tool, not the app. |
| #2164 | `s1proof` gets one more round; `freezeprep` its own pull request today; prepare `s1devfiles`, `s1leanmedia`, `fixb7`, `memlean`, `winstore`; re-adding a contact: research first. → changed by #2166 |
| #2165 | Train 3 is on Damir's daily phone (record); app details page opening late: measure first, in batch `smooth`; the flash of the app icons noted on an existing item. |
| #2166 | `s1proof` after a not-clean round 6: a fix-only permit (the two pin rows, one Opus reader, then the push; a confirmed MAJOR stops it). |
| #2167 | Apple walk day not fixed; `m013` V-0 runs with a new-app sender (five passes close it); no backend memory ask now, kept for the handover; viewer swipe across albums after the launch. |
| #2168 | Remote-media gate: C# gives the value of "Load pictures and GIFs", fail closed before it arrives; own small batch `mediagate` beside `winstore`, before the launch. |
| #2169 | `memlean`, `winstore`, `mediagate` start now; `tourfix` gets its own pull request; fix the store link re-check (#2242) before handoff; fix all CodeQL test-script alerts in a batch. → (2) changed in its steps by #2170 |
| #2170 | `rekeyres` options not ruled (discuss, probably Friday); hiding the sender's name in the other person's notification: facts only, no build; `tourfix` keeps its own pull request, re-based after `s1proof` is merged. |
| #2171 | WALK `tourfix`, Android: 5 P · 0 F · 1 N/A. |
| #2172 | Merge train 4 with all five batches tonight; line budgets of `memlean` and `winstore` accepted; Settings shows C#'s value of Load pictures (batch `mediagate2`); four small `winstore` / `mediagate` points accepted. |
| #2173 | WALK train 4 parts 0 + 1, Windows: 30 P · 0 F · 1 N/A (the 27 Android cards not walked yet). |
| #2174 | Memory tour of train 4: run the ON tour now, the OFF / ON pair later; A-SW fails by the walk tool (`run-as` refused on a Release build). |
| #2175 | WALK train 4 parts 2 + 3, Android: 20 P · 1 F · 4 N/A (whole sheet: 50 P · 1 F · 5 N/A, 2 Apple cards later); the F is the walk tool. |
| #2176 | Avatars of card A-PIC: "Not sure", recorded as not tested on the phone; merge pull request 38 now, with the Apple compile not run. |
| #2177 | `mediagate2` adds Developer rows for all four switches (media + three memory); start it after `codeqlfix` ends. → changed by #2179 |
| #2178 | `codeqlfix` only: a split smoke proof counts as the full smoke, and the CI run on the pull request confirms. |
| #2179 | `mediagate2` starts tonight beside `codeqlfix`, with the fix of the crashing pin wait added; it gets the same split smoke proof as #2178. |

### The main chat's rows of 2026-12-06 → 07 (#2331–#2350; written word for word by session `docsb5`, #2651)
| Row | Rule |
|---|---|
| #2331 | `mediagate2` item A: an Opus builder finishes the tests, Fable 5.2 only reviews and fixes gate faults; resume `mediagate2` now, the pull request of `codeqlfix` when Damir is at the PC. |
| #2332 | Battery: measure first (four items "Check"); research session `batteryres`, to be written now; measure thread CPU and one day of battery statistics on the Motorola; header catch-up is a backend ask. |
| #2333 | Keys out of step: honest state before launch (`honesttick`); "Renew keys" on the contact page before launch (`renewkeys`); sender check to backend now, rest with handover; system backup item "Check". → changed by #2349 |
| #2334 | The 18 CodeQL rows in build and test tools and the app row are not dismissed; a later tooling batch fixes the 18; only the 13 false alerts are dismissed. |
| #2335 | Battery levers: 1 + 4 before launch (`idlefix`); 3 as a launch-day backend ask; 2 planned before launch (`bgpause`); levers 5 to 11 not ruled (show the table first). |
| #2336 | Before launch one batch `listlean`: lever 11 and the list part of lever 5; typing and presence parts of lever 5 to v1.0.x; levers 6, 7, 8 not chosen for the launch. → (1) `listlean` reversed by #2348 |
| #2337 | `bgpause` round 1: Samsung measure and research (`samsungbg`); push-off users left open; wait 60 s (recommendation withdrawn, open again); Android only, on by default only after a measure shows the gain. → the wait (10 s) and the push-off users (pause for all) ruled by #2341 |
| #2338 | `idlefix`: the spinner makes 8 turns and restarts when a chat attaches; no log write + rate limit for unobserved task exceptions; no switch for the spinner; hidden pages measure only. |
| #2339 | `ixiandir`: direction decided after launch; first demo a local AI agent; NLnet by 3 January; QuIXI safety first; do not say "mesh"; no IXI in outreach material; AI Engineer Europe talk decided later. |
| #2340 | Item `m014` folds into the backend ask; ask 1 (newer built-in block) approved with the new-accounts point as a question; ask 2 (network after a freeze) open. |
| #2341 | `bgpause` round 2: pause 10 s after leaving the screen; pause for all users with an honest note for push off; lever 7 not now, count it first; the send loop for a contact with no keys is v1.0.x. |
| #2342 | `mediagate2`: keep route R4 as A1 (the row shows C#'s value); accept R1 +94 against +70; Damir writes for the CI read, no check-in. |
| #2343 | Automating the Android walk is worth doing: plan it after today's walk. |
| #2344 | WALK `mediagate2` with the `memlean` memory pair, Windows + Android: 28 P · 0 F · 2 N/A. |
| #2345 | Close the `memlean` levers as no proven gain, listed for removal; `idlefix` and `bgpause` run together, then merge train 5; walk tooling before the next Android walk. |
| #2346 | `walkauto`: switch rows with proof; one command runs all automatic cards; if not merged when train 5 is walk-ready, walk by hand. |
| #2347 | Go now for `walkauto`, beside `idlefix` and `bgpause`. |
| #2348 | Cut before the freeze: `listlean` and `smooth` to v1.0.x; `s1leanvoice` and `s1hubs` after the launch; the chip overflow and the chat page size ceiling stay before the launch. |
| #2349 | Re-add a contact: one door before launch, a button on the "already in your contacts" card, with a short line; contact page row and chat row menu to v1.0.x. |
| #2350 | After train 5 a new item enters the launch only as a security fault, data loss, false statement to the user or failed walk row; `perfb2`, `perfb3` to v1.0.x updates, `quotebox3` parked. |

### The main chat's rows of 2026-12-07 → 13 (#2386–#2405; written word for word by session `docsb5`, #2651)
| Row | Rule |
|---|---|
| #2386 | `renewkeys`: both buttons, "Add again" with a short line; reuse the request verb; after the train 5 walk; own switch ON; no limit per contact; no chat line. → changed by #2389 |
| #2387 | The two recorded gaps of the spinner pin are fixed in merge train 5. |
| #2388 | Pull request 41 (`walkauto`) merged without the iOS simulator job; merge train 5 is Ready. |
| #2389 | `renewkeys`: one button "Add again" deletes the contact and adds it again after a native confirm; chat history and photo on this device are deleted; no key or handshake field is written. |
| #2390 | WALK merge train 5 (`idlefix` + `bgpause`), Windows + Android: 34 P · 1 F · 1 N/A; the F is the CPU point of the `bgpause` measure. |
| #2391 | Pull request 42 (merge train 5) merged without the Apple compile; the `bgpause` overrun (+139 against +120) accepted with no trim. |
| #2392 | `renewkeys` is Ready, lead Claude Opus. |
| #2393 | Push off still receives OneSignal pushes (proven with a log): the fix goes before the launch, in `fixb7`. |
| #2394 | The network pause switch `flagNetPause` stays OFF for v1; no guard batch before launch; the code stays behind its switch; the reconnect item moves to v1.0.x. |
| #2395 | `fixb7` round 1: one unsubscribe call with the switch Off, repairing old phones; sent when online, no new text; push opt-out, media link re-check, group avatar and chips before launch. |
| #2396 | Two batches: `pushoff` now (push opt-out + group avatar), then `fixb7` (media link re-check + chips); chip look A of #2085 (edge fade + sideways scroll). |
| #2397 | `pushoff` is Ready, lead Claude Opus. |
| #2398 | Project clean-up: copy all documents to the PC, then stage 1; a Mission Control item for the lean rules batch. |
| #2399 | Clean-up stages 2 and 3 approved and done: 116 documents kept, 337 deleted by one helper agent. |
| #2400 | `train6` is Ready, lead Claude Opus. |
| #2401 | `renewkeys`: the remove step stays as built (the legacy way; the main chat's reading of his words); size +243 against +50 accepted. |
| #2402 | `pushoff`: size +64 and consent withdrawn at once accepted; the note under the push switch is corrected before the launch, in `fixb7`; no SDK start while Off is v1.0.x. → the note text (3) replaced by #2405 |
| #2403 | `honesttick`: the row reads "A message could not be opened."; notification and unread mark like a message; raise the chat page size limit by the measured growth. |
| #2404 | `honesttick` takes only the message that cannot be opened; the one-tick delivery wait, the read gap and "Not delivered" stay out; no round 2. |
| #2405 | The switch "Instant delivery via OneSignal" is out of v1; every account uses OneSignal, as the legacy app; the unsubscribe not being sent goes to v1.0.x. |

### The main chat's rows of 2026-12-13 → 15 (#2473–#2492; written word for word by session `docsb5`, #2651)
| Row | Rule |
|---|---|
| #2473 | WALK train 6 (`renewkeys` + `pushoff`), Windows + Android: 22 P · 3 F · 2 N/A (4 not marked); `renewkeys` passes; the three F are `pushoff` (the unsubscribe is never sent). |
| #2474 | `fixb7` and `honesttick` are Ready side by side, then train 7; the "Allow camera" card is in `fixb7`, before the launch. |
| #2475 | v0.9.30 is a normal store release with no staged rollout; the update over a legacy account must work on all four platforms. |
| #2476 | Cut: `s1rename`, `s1words` and `appleclock` move to after the launch. → point 3 (`appleclock`) reversed by #2477, which #2555 reverses |
| #2477 | `appleclock` stays before the launch; the cut of `s1rename` and `s1words` stands. → reversed by #2555 |
| #2478 | Train 7 is Ready and runs with the lean rules of section A of its prompt. |
| #2479 | Build sessions: two readers in round 1, then one; lean build (at most 3 items, one builder per area, breaks once at the end); the cut of the rule texts goes into `docsb4`. |
| #2480 | WALK train 7, Windows + Android: 28 P · 0 F · 1 N/A (the chip fade on Android is not walked). |
| #2481 | The privacy policy gets new words for push: it no longer names the OneSignal switch; to stop push, turn off notifications for Spixi in the phone's settings. |
| #2482 | Row 2464 accepted: a stored Off is opted in again at every start. |
| #2483 | Row 2465 accepted for the launch: the held latch of the scanner stays. |
| #2484 | Train 7 walk items: the CI findings into the next fix batch; the resend loop and the notice row after repair are read or measured first, phase not ruled. |
| #2485 | Go for `fixb8` (privacy words, the CI findings, the Core ask), with no own build and no own walk. |
| #2486 | The new privacy words approved word for word: § 4.4 "Turning it off", the § 11 push token row and the held summary. → text (2) replaced by #2489 |
| #2487 | The privacy policy head line reads "Last updated: 15 December 2026"; "Supersedes the version of 07 December 2025" stays. |
| #2488 | The resend loop becomes a backend ask (OPENFAIL-5); no app change. → stays, on the corrected fact, #2490 |
| #2489 | § 11 push token row: "for as long as the installation is active, and then until OneSignal's processes delete it"; into the same pull request. |
| #2490 | The Core ask OPENFAIL-5 stays on the corrected fact: a resend every 2.5 s for up to 5 days, then marked failed. |
| #2491 | The sentence that the SDK does not initialise before the documents are accepted is ruled after one capture on a phone, before the release. |
| #2492 | `s1devscreen` is built before the handover and runs side by side with `docsb4`. |

### The main chat's rows of 2026-12-15 → 16 (#2511–#2519; written word for word by session `docsb5`, #2651)
| Row | Rule |
|---|---|
| #2511 | The "Send log" button on the Developer screen and its verb `ixian:sendlog` stay in store builds, behind developer mode. |
| #2512 | `s1devscreen` may go past review round 3 one time: three fixes, then one Opus and one Fable 5.2 reader. |
| #2513 | WALK Apple sitting, Mac half: 78 P · 0 F · 15 N/A (pasted 77 P · 1 F; the F is a P by the card's rule); the iPhone half is not walked. |
| #2514 | `s1devscreen` goes on: one call moves in `DevPage.xaml.cs`, then a fresh Fable reader and a fresh Opus reader. |
| #2515 | The 12 cards of part M8 are walked at the next Mac sitting, as a second macOS user. |
| #2516 | UI polish before the review: HTML and CSS only; the reference is the banner card of the Viber picture; the goal is better illustrations and banners in the whole app. |
| #2517 | WALK Apple sitting, iPhone half: 75 P · 1 F · 1 N/A by the main chat's reading (pasted 76 P · 0 F; `T6 I-1` read as F at step 6). |
| #2518 | WALK Apple sitting, Mac part M8: 11 P · 0 F · 1 N/A. |
| #2519 | The F of `T6 I-1` step 6 (no push after the OneSignal row went On again) is accepted for v1. |

### The main chat's rows of 2026-12-16 → 17 (#2541–#2560; written word for word by session `docsb5`, #2651)
| Row | Rule |
|---|---|
| #2541 | `docsb4` is split: rule texts and late records now; the copy of the main chat's rows into `DECISIONS.md` is one batch before the handover. |
| #2542 | The `docsb4` cut list is approved; the Mac re-sync reminder leaves `CLAUDE.md`. |
| #2543 | Go for `macres` (cloud-only research on all four Mac faults), tonight; the Mac build goes to users through the Mac App Store. |
| #2544 | WALK `s1devscreen` + `fixb8`, Windows + Android: 10 P · 0 F · 0 N/A (1 not marked: I-DEV). |
| #2545 | Confirmed: the heavy runs run once, after the last CLEAN reader; no baseline run when the base's pull request was green; a prompt may let the lead write a small batch itself. |
| #2546 | Mac: signing by an opt-in build property; a plain native camera screen for Scan QR; Tab is fixed after the launch. |
| #2547 | Both Mac findings (password store, share crash) before the launch; old Mac data, the store build and Intel Macs wait for Ixi Labs; write the message to Ixi Labs now. → point 4 changed by #2548 |
| #2548 | The five questions to Ixi Labs are sent with the handover, not now. |
| #2549 | One Mac fix session builds A + B + C together: the share fix, the opt-in signing and the native scan screen. |
| #2550 | The tester APK goes out as it is; the icon name stays "Spixi". |
| #2551 | Mac fix session: Damir makes the Mac development profile; the scan card text stays; the lead writes the code itself. |
| #2552 | The scheduled task "Mission Control daily sync" stays off for good. |
| #2553 | `macfix2` is Ready (Opus lead, one Fable 5.2 and one Opus reader; signing property takes only `dev`). |
| #2554 | `appleclock`: the fault is not shown on the iPhone card; a Fable 5.2 builder writes it; it runs after `macfix2`, from its branch. |
| #2555 | `appleclock` moves to after the launch (v1.0.x); the point is stated as open in the backend engineer's sheet. |
| #2556 | UI polish: inventory now, then a render test; the limit is SVG text and CSS, no script, C#, bridge change or new switch. |
| #2557 | Render test `polishtest`: a glass card and the empty Chats drawing, two variants each, one entrance then a held frame, an Opus and a Fable drawer, blind. → point 3 changed by #2592 |
| #2558 | App lock is Off by default for new and restored accounts, before the launch (reverses pick S1 of #1750); session `applockoff`. |
| #2559 | The fix for the password form after a permission dialog is after the launch (v1.0.x). |
| #2560 | WALK Windows update over a legacy account by zip, a rehearsal on a VM: 3 P · 0 F · 1 not run. |

### The main chat's rows of 2026-12-17 → 22 (#2591–#2604; written word for word by session `docsb5`, #2651)
| Row | Rule |
|---|---|
| #2591 | UI polish test 1: the drawing A-drawing-N is the direction for all drawings; no card picked. |
| #2592 | Art: A-drawing-N look; no bird, a small "peek" mascot from the Spixi logo; card without a glyph; constant quiet motion on cards only; session `polishfinal`, one piece at a time. → changed by #2598 |
| #2593 | `applockoff` is Ready; no talk proposal to AI Engineer Europe this call. |
| #2594 | `polishfable` runs: Damir had already pasted its start line. |
| #2595 | CI tooling (`citools`) before the launch; the art pack build and the default chat canvas Spixi after the launch. → point 2 changed by #2600 |
| #2596 | Audit "work with no need" runs now (Fable lead, Opus readers); no iPhone AOT measure (v1.0.x); one A52s measure with the `applockoff` walk. |
| #2597 | `citools` is Ready, before the walk of `applockoff`. |
| #2598 | Art marks: the final Explore banner, now with constant motion; new indigo look for empty states and welcome slides, today's glass on the bands; tips above the search; script and copy changes to v1.0.x. |
| #2599 | Adding people to an existing group: after the launch, with a question to the backend engineer. |
| #2600 | The art pack is built now as a test on `work/artbuild`, look first, script and copy in a second batch; no merge before Damir's walk, launch decided after it. → answered by #2693: the launch gets the new look |
| #2601 | Exception to #1472: `artbuild` starts now though `applockoff` and `macfix2` are not walked. → walk condition replaced by #2602 |
| #2602 | `applockoff` and `artbuild` are walked in one sitting on one build of `work/artbuild`, `applockoff` cards first. |
| #2603 | WALK `applockoff`, Windows + Android: 13 P · 0 F · 3 N/A. |
| #2604 | The art is redone: no full walk and no merge of `work/artbuild`; a new art build comes before the full art walk. |

### The main chat's rows of 2026-12-22 (#2605–#2609; written word for word by session `docsb7`, #2846; #2610 is held out)
| Row | Rule |
|---|---|
| #2605 | `docsb5` and `webkitcheck` run together; the row batch holds every row of the main chat that is not in the file; the copy rule for the forms W, T and L is a proposal (🟡). |
| #2606 | `artbuild2`: the welcome script on the test branch with no switch yet, on top of `work/artbuild`; four small points go in (changes #2600 (2) for them). → no switch at all: #2754 |
| #2607 | The art is a train: `artbuild2`, then batch 2 on top; ONE walk on the final branch. |
| #2608 | `webkitcheck` is read: the 56 px loading-row fix in the iPhone list batch; the format bar moves out of the system menu's place. → point 2 changed by #2755 (1) |
| #2609 | The wrong "Add contact" button on a group member's sheet is mended before the launch; adding a person to an existing group stays after it (#2599). → as built: #2786 |

### The main chat's rows of 2026-12-22 (#2681–#2699; written word for word by session `docsb7`, #2846; #2683 to #2686, #2688 and #2700 are held out)
| Row | Rule |
|---|---|
| #2681 | The agent track (QuIXI, the community bot, agent mode) runs beside the launch and moves no Spixi step. |
| #2682 | Art batch 2: the 13 title translations are drafted, the stars go, Dunes is an option and not the default, one session. → the title changed again by #2694 (1) |
| #2687 | The lead of a new session may be either of the two models that the row names; the readers stay as they were (#1471). |
| #2689 | Agent kit, design round 2: no Python in the kit, the licence later, Linux + macOS + WSL2, its own project. |
| #2690 | The audit: the log lines go with the strip; 12 own findings in one batch after the launch; 10 Core findings to the backend engineer; P-15 after the launch. |
| #2691 | The sheet for the backend engineer: all 8 asks go; our zips lose the `.pdb` file; three notes. |
| #2692 | WALK the art train (`artbuild`, `artbuild2`, `artbatch2`), Windows + Android: 38 P · 0 F · 0 N/A; 5 Apple cards owed. |
| #2693 | The launch gets the new look, after the fixes; the look fixes start with a picks page. → point 1 (b), the switches, changed by #2754 |
| #2694 | The title of welcome slide 2 is written again, without "Only they can read it"; the recording of the welcome swipe. |
| #2695 | The long press is not in `artbatch3`; the welcome stutter is its one risky thing. |
| #2696 | `docsb6` (documents only) runs beside `artbatch3`. |
| #2697 | The budgets of #1517 and #1626 stay; v0.9.30 ships with the cold-start miss; the chat open is measured as a pair first. |
| #2698 | The spike "community" runs as its own session, outside the launch. |
| #2699 | The gate line of `Utils.openExternal`: W-8 and W-9 again with screenshots, then it closes; OPEN until then. → tried in WALK #2751, not accepted, parked |

### The main chat's rows of 2026-12-23 → 24 (#2751–#2764; written word for word by session `docsb7`, #2846; #2765 and #2766 are held out)
| Row | Rule |
|---|---|
| #2751 | WALK `artbatch3`, Windows + Android: 12 P · 1 F (accepted) · 0 N/A; two gate cards not accepted as evidence; 3 Apple cards owed. |
| #2752 | The long press that selects a whole sentence is not fixed before the launch. |
| #2753 | After the walk: the sent colour is built, the tonal button stays flat, three "old look" places wait, Chat appearance gets two moves only. |
| #2754 | No switch for the new welcome and the format bar on a selection; conditions: I-WELCOME and I-FORMAT pass before the launch, one line in the pack. → the ONE pull request: #2757 (3) |
| #2755 | Beside `artbatch4`: `fixb9` (with the 56 px jump) and `toolsgate`. |
| #2756 | The row "A message could not be opened." after a new contact is mended before the launch, the proof first. → corrected by #2811, #2812: a message that comes before the keys can be lost |
| #2757 | One build and one walk for `artbatch4` and `fixb9`; `work/fixb9` is the train branch; pull request 53 first. |
| #2758 | One exception to #1472: `firstrow`, with its proof inside. → corrected by #2812: a message that comes before the keys can be lost |
| #2759 | The agent look: a test build on its own branch, no merge before v0.9.30, two batches. → a design round first: #2762 |
| #2760 | The agent look is parked. → changed by #2762 |
| #2761 | WALK the train (`artbatch4`, `fixb9`) and `firstrow` on one build, Windows + Android: 11 P · 1 F (accepted) · 0 N/A; 4 Apple cards owed. |
| #2762 | The agent look goes on in between, with a design round first. |
| #2763 | The Apple walk page 2: four facts; `applewalk2` is Ready. |
| #2764 | `docsb7` is Ready; three rows of the main chat are held out of this public file. |

### Session Fix batch 4 (`fixb4`, 2026-11-22 / 23, #1845–#1855, L265–L268, packets P87–P88)
| Row | Rule |
|---|---|
| #1845 | The two page defaults of a new account: ONE push `setNewAccountDefaults` to the launch shell from the three new-account sites of LaunchPage (no new verb; a lost push = the old defaults); `PageDefaultsRules.cs`; `readFixb4`. → compiled and walked in WALK #1835 (W-BUILD P, A-BUILD P); W-4 to walk again |
| #1846 | Item 3: "Load pictures and GIFs" Off for a new or restored account (switch `DefaultMediaTapToLoad`); the C# mirror `SAutoDownload.loadPictures` Off at the same site (P87). → WALK #1835: W-3 P, A-4 P, A-5 P; W-4 (a restored account on Windows) F, not confirmed |
| #1847 | Item 4: the Compact chat list for a new or restored DESKTOP account (switch `DefaultListCompact`; Windows / Mac only) (P88). → WALK #1835: W-3 P; W-4 (a restored account on Windows) F, not confirmed |
| #1848 | Item 1: welcome slide 4 names only Blitz Chess; the key renamed `slide4Copy2` → `slide4Copy3` (no stale value can ship). → walked by WALK #1835 (W-3 P, A-4 P); the slide-4 title changes by #1833 |
| #1849 | Item 2: the protect-account fields above the keyboard on Android (adjustResize): the focused field box + ring into the body by `scrollTop` only; no switch. → walked by WALK #1835 (A-3 P); #1837 follows it (both fields above the keyboard) |
| #1850 | Item 6: the Developer log floor `min-height: 60vh`; no switch. → walked by WALK #1835 (W-2 P, A-2 P) |
| #1851 | Item 5: the "sending" broken-picture tile = an unsent file (a Seed contact never takes a file); W-2 / A-2 of `docs/walk-photo1b.md` corrected. |
| #1852 | Item 7: drag and drop into a chat was never built; question Q-DD; the inherited `file:` navigation (FILE-NAV, legacy). → answered by #1832 (B): v1.0.x, not before the launch |
| #1853 | Question Q-T: the slide-4 title "Play and plan together." → answered by #1833 (A): the title becomes "Play together." |
| #1854 | Fix batch 4: the #46 verdict. |
| #1855 | Session "Fix batch 4" — the record (numbers, models, owed). |

### Session History C# (`histcs`, 2026-11-22 / 23, #1860–#1868, L269–L272, packets P90–P92)
| Row | Rule |
|---|---|
| #1860 | History C#: P-28, HV-5 and the HV-0 C# lines built, each change behind its own switch; both OFF = `onLoadMore` of the base. → walked by WALK #1836 (10 P · 0 F · 2 N/A) |
| #1861 🟡 | P-28: an older page read and built on a pool thread; the busy guard, the push gate, the dropped-page rule, the delivery order behind a kept page (P90). |
| #1862 🟡 | HV-5: the first older page holds 50 rows; the D-18 step over 100 is not needed on this path (P91). |
| #1863 | HV-0 (C#): the three contract lines + `chat older drop why=` (dev) + `[FLAGS] histcs` (every build, once) (P92). |
| #1864 🟡 | The two switches are read lazily (not from `SpixiFlags.init()`); the rules live in the histcs block of `SpixiFlags.cs`. |
| #1865 | The re-bases of other batches' rows (named). |
| #1866 | The #46 verdict; the rule: the push gate must order the DELIVERIES (a main-thread send runs inline, a pool-thread send posts). |
| #1867 | Session "History C#" — the record. |
| #1868 | Proposed follow-up "History C# 2": the peer updates of a row while a background page is in flight (the round-5 records). → moved to v1.0.x by #1965 (2). |

### Session Walk tools (`walktools`, 2026-11-22 / 23, #1875–#1887, L273–L276, packet P93)
| Row | Rule |
|---|---|
| #1875 | `GATE 54 (a4)` waits for states (the chooser presented, the exit premise checked, one fresh chooser on the stack, its `data-open` awaited), never for a time. |
| #1876 | `pins-fixb1/e-header` waits for the page's own `ixian:onload` (jsdom 29.1.1) or window `load` (jsdom 31); no sleep left. |
| #1877 🟡 | Finding: the add-contact chooser's `onDismiss` clears the NEW chooser's handle (`src/bridge/contacts-page.js:295`); `GATE 54 (a5)` can miss under a long block; fix in the batch that owns `src/**`. → placed by #1838 (2), (7): the next page batch (`fixb5`) |
| #1878 | The device map: one probe set per theme (`sets`, chat and viewer only); chrome-only probes (the message field, its "Aa", the viewer's close button and scrims). |
| #1879 | The map values move only with the operator block: the proposed sets first, then ONE calibrate confirms (the calibrate needs a passing chat check for cal-14 / cal-15). |
| #1880 | The parser: "first swipe -> 1st page" of `-HistorySeed` by rule I-3a (the C# `chat loadmore in` pair, else equal counts in the window, else no data). |
| #1881 | 17 OPTIONAL rows per older page; a page value only when the line counts equal the page requests ("cannot pair" otherwise). |
| #1882 | The dev seed's voice rows get 16-byte ids (`SDevSeedPlan.rowIdFor`); a fresh seed on the phone; the reply / edit / quote gap on 32-byte seed rows recorded. |
| #1883 | The six `#346` / `N19` rows read the same values on jsdom 29.1.1 and 31.0.1 (the real token sheet in the probe, `sub()` through the probe's own custom properties). |
| #1884 | The re-bases of the hashed walk pins after a look at the diff (fixb3 h4d rewritten to I-3a). |
| #1885 | The #46 verdict of the batch. |
| #1886 ✅ | Finding + question: on jsdom 31.0.1 the full smoke is red in 200 more rows (the `ixian:` capture of the shared pin kits, token-less probes); options: keep the 29.1.1 pin + a lockfile (recommended) / a follow-up batch / both. → answered by #1831 (A): jsdom stays at 29.1.1; the lockfile + `npm ci` are owed |
| #1887 | Session "Walk tools" — the record (numbers, models, owed, the operator block). |

### Session Docs batch (`docsb`, 2026-11-22, #1890–#1895, L277–L278, no packet)
| Row | Rule |
|---|---|
| #1890 | The main chat's rows are in `DECISIONS.md` word for word as heading blocks (one empty line around each run); the insert and compare scripts in `scripts/docs/`. |
| #1891 | The status cells extended (26); three already said it; Q-1 (#82 against #190 / #206) and Q-2 (#1642 on #1513) for the main chat. → answered by #1965 (4): Q-1 (a) #190 and #206; Q-2 (a) as done. |
| #1892 | The rule texts follow #1546, #1606, #1612, #1735, #1500–#1511 and four walk lessons; `docs/process.md`, two project docs and four skills owed; Q-3 (#1546 for the main chat's own pull requests). → Q-3 answered by #1965 (4): (a) the compare link. |
| #1893 | The walk kit (icon, the load signal), the #1542 rows of the Safety sheet, the new launch walk sheet, the readiness section S12w; the two Artifacts and the `fixb3` sheet pointer owed. → Q-4 … Q-8 answered by #1965 (4); the `fixb3` pointer written by `docsb3`. |
| #1894 | The #46 verdict of the batch (readers: Opus only). |
| #1895 | Session "Docs batch" — the record. |

### Session Voice fix (`voicefix`, 2026-11-23, #1900–#1906, L279–L280; no packet)
| Row | Rule |
|---|---|
| #1900 | The Windows end of 2026-11-23 is shown only under the Visual Studio debugger (a call through a stale callback target in `DispatcherQueue::DeferInvokeCallback`, consistent with a use-after-free); not the voice decode or the processor. |
| #1901 🟡 | No app change: the fix, the guard pin and the csh decode test lapse with their premise. |
| #1902 | `DOTNET_EnableHWIntrinsic=0` is not a fix; it is out of Damir's launch profile. |
| #1903 | The developer probe `scripts/voicefix/` (prints counts only; not in the app, not in CI). |
| #1904 | Proposal: a Windows walk leg starts with Ctrl+F5 unless a row needs the debugger. → ruled by #1844 (1); in the walk-sheet template by `docsb3`. |
| #1905 | The security record: the peer-voice exposure is withdrawn; the inherited Concentus native-library probe goes to BE, its trigger widened by ours (Q-3 open; on Android API 23 possibly the system libopus, not verified). |
| #1906 | The record of the session (export, review verdict). |

### Session Lock batch (`lockb`, 2026-11-23, #1915–#1925, L283–L287, packets P97–P99)
| Row | Rule |
|---|---|
| #1915 | Lock batch: three changes, three switches (`LockbFlags`, read lazily); all OFF = the base. |
| #1916 | Item 1: the pause lock holds its form until the prompt (`setAuthPending` `"True"` / `"1"`, values every shell already ignores); `releaseHold` releases a return with no stop; an un-animated pop (P97). |
| #1917 | Item 2: no "Authentication Failed" alert for `NotAvailable` / `Denied` (P98). |
| #1918 | Item 3: the lock delay also on Android `ElapsedRealtime`; an override that can only add a lock (P99). |
| #1919 | Per platform: Windows nothing; iPhone / Mac item 2 only; Android all three. |
| #1920 🟡 | Finding: the own-intent return is on the wall clock too (inherited); a twin proposed. |
| #1921 | Question: the Apple twin of the second clock (A `CLOCK_MONOTONIC` · B wall clock for v1 · C `systemUptime` ruled out). → (A) by #1844 (4); `appleclock` after the launch, #2555. |
| #1922 | The re-bases of other batches' rows (named). |
| #1923 | The #46 verdict: CLEAN at round 3 (MAJOR 2 · 0 · 0). |
| #1924 🟡 | Proposal: close the inherited pre-`boot()` edge of `lock.html` with a one-line shell guard. |
| #1925 | Session "Lock batch" — the record. |

### Session Walk tools 2 (`walktools2`, 2026-11-23, #1935–#1943, L289–L292, packet P102)
| Row | Rule |
|---|---|
| #1935 | The dev seed's quote chat Seed 57: 1000 text rows, 16-byte ids, four replies in the app's own shape whose targets sit ≥ 3 older pages up in both states of `FirstOlderPage50`. |
| #1936 | The seed's two files are the item's scope; the seed-pin re-bases (a17 is the #1568 kind). |
| #1937 | The walk step `coldstart-watch`: a start that is not proven keeps its events and app log before any buffer clear; events count from the rep's own start and pid. |
| #1938 | ONE new adb command: the events pull, cut on the phone by `grep -o -E` (no free text leaves the phone); what a kept file holds. |
| #1939 | `screens.home` in the `sets` form; the dark values proposed from the built shell, confirmed by the phone block. |
| #1940 | The committed lockfile (seeded from the proven install) and `npm ci` in `redesign-ci`; jsdom 29.1.1; the stderr warning recorded; the doc sentences owed. |
| #1941 | The re-bases of the hashed walk pins and of `pins-leanfollow/d-ci`. |
| #1942 | The #46 verdict of the batch. |
| #1943 | Session "Walk tools 2" — the record. |

### Session Docs batch 2 (`docsb2`, 2026-11-23, #1950–#1956, L293–L294, no packet)
| Row | Rule |
|---|---|
| #1950 | The main chat's rows #1831–#1838 in `DECISIONS.md` word for word, right after #1830; the scripts take `--manifest` and a heading row as a run's predecessor. |
| #1951 | 13 status cells extended (#1886, #1852, #1853, #1849, #1848, #1850, #1846, #1847, #1845, #1860, #1877, #1796, #1798); the rest listed as not changed. |
| #1952 | `docs/process.md` follows #1503, #1606, #1735, #1546, #1507 (13 proposals of `docsb` + three contradicting sentences); Q-2: is branch protection set? → Q-2 answered by #1839 (2): set. |
| #1953 | The readiness rows of 2026-11-23; the Windows walk set-up: the page store and `ixian.cfg` beside `Spixi.exe`, the store copied after the first start, full PowerShell lines. |
| #1954 | The doubled numbers #1420–#1423 are two sets (ON-1 and S20G), not a copy; Q-1: keep both and cite with the session (recommended) / renumber / mark. → Q-1 answered by #1839 (1): keep both. |
| #1955 | The #46 verdict of the batch (readers: Opus only): CLEAN at r4; the compare script's relaxed cell check stays a stated limit (rule 9). |
| #1956 | Session "Docs batch 2" — the record. |

### Session Size rule (`sizerule`, 2026-11-25 / 26, #1980–#1989, L299–L302, no packet) — STOPPED before delivery (Q-1); shipped as a guard by #1966 (1) (`sizerule2`)
| Row | Rule |
|---|---|
| #1980 | The code counter `scripts/size-count.mjs` (R1, R3): reproduces 63,925 / 20,155 exactly; the delta `--base --head`. |
| #1981 🟡 | R2 in CI: history markers in ADDED comment lines, at most 5 per pull request; one decision number per line is free; removed markers are credited. |
| #1982 🟡 | R5 in CI: an added app C# probe line outside the dev fence fails; P1Perf calls count (inventory § 7a step 4). |
| #1983 | R6 in CI, failing: a file over 1,500 lines must not grow; no file may cross it. |
| #1984 🟡 | The size step of `redesign-ci` (`fetch-depth: 2`, `--ci`, job summary); `pins-leanfollow/d-ci` re-based. |
| #1985 🟡 | The self-tests `pins-sizerule/<a-counter\|b-checks\|c-ci>` (+278 rows). |
| #1986 🟡 | The size rule in the templates and the gate lists; the npm ci sentences. |
| #1987 🟡 | Fail closed where tree-sitter and the compiler can disagree (suspect shapes → R5 red); the class stays open. |
| #1988 🟡 | The #46 verdict: NOT CLEAN at r3 (MAJOR 7 → 1 → 3); rule 9: no third fix round; Q-1 for Damir (ship as a guard / Roslyn design / park R2 R5 / stop) → answered by #1966 (1): ship as a guard. |
| #1989 🟡 | Session "Size rule" — the record (not pushed; the patches on Damir's PC). |
### Session Quote box (`quotebox`, 2026-11-25, #2010–#2012, L309, no packet)
| Row | Rule |
|---|---|
| #2010 | The Windows quote box of REPLY C (Seed 57): not reproduced off the device; in Chromium the four replies jump with the mouse; three inputs give "no reaction, no toast" (C#'s fallback box · an unanswered jump whose toast a landing older page cancels · a full repaint of the log inside the mouse press); four likely causes (the open's deeper read short · the jump dropped · the click lost on Windows · the repaint race). |
| #2011 | No fix built (no proven cause); the walk rows of `docs/walk-quotebox.md` tell the four causes apart; the fix batch follows the walk (the open's deeper read · `onQuoteJump` and the toast wait · the native layer · the full repaint under a pressed mouse). → walked: WALK #1968; the mechanism batch `quotebox2`; the cause proven by #1976. |
| #2012 | Session "Quote box" — the record. |

### Session Size rule, part 2 (`sizerule2`, 2026-11-26, #2020–#2022, L313, no packet) — R2 / R5 shipped as a guard
| Row | Rule |
|---|---|
| #2020 | R2 / R5 are a guard against mistakes: a deliberate hiding of code is caught by the review of the diff; the open shapes in the limits; `quotebox`, `imgurl` stop-listed. |
| #2021 | The #46 verdict of the guard commits: CLEAN at s2-r2 (MAJOR 1 → 0); a second reader on the fix (deviation from "ONE reader"). |
| #2022 | Session "Size rule, part 2" — the record (the patch applied, merged with `c211d7de`, pushed). |

### Session Quote box 2 (`quotebox2`, 2026-11-27, #2025–#2030, L315–L318, packets P111–P112)
| Row | Rule |
|---|---|
| #2025 | The Windows REPLY C miss: not proven off the device and not narrowed (neither the other replies nor the walk's cut log exclude a read fault); open: a read fault · a throwing match · (a) row 515 not stored as seeded · (c) C pushed with no read in its index; no fix (item 2 not built). → the cause proven on the device: row 515 is not in the stored chat (#1976); no fix owed (#1977 (3)). |
| #2026 | One developer-build line `[QB2] reply match …` at every reply match (`#if SPIXI_DEV_COEXIST`, P112); its fields defined, and what each way is expected to leave (reasoning, not a decision rule); the walk with an evidence copy, the row-515 look and a fresh seed. |
| #2027 🟡 | The Sent sweep after the forget at the chat-page Decline (`ixian:undorequest`) and the two `pendingDeletion` re-adds (switch `SweepOnForget`, P111); gate 18's fixed entry removed. |
| #2028 | The re-bases of other batches' pins (histcs a6 / a7 / b2, fixb5 e5, fixb1 FLAGSFILE, lockb b7, s5 p0 (4)). |
| #2029 | The #46 verdict of the batch. |
| #2030 | Session "Quote box 2" — the record. |

### Session Images by URL (`imgurl`, 2026-11-27, #2035–#2057, L319–L326, P113–P115) — items 1a–1c + 2 (items 3 / 4 out by #1972)
| Row | Rule |
|---|---|
| #2035 🟡 | Item 1a: the grant table and the three request handlers (pictures by a local link C# serves; per WebView, 404 never network, no mini app). |
| #2036 🟡 | New values on `setFileThumb` / `viewerImage` + the cap words `mediaOrigin`, `mediaKeep` (BE ask B-35). |
| #2037 🟡 | Item 1b: the chat page's five call sites; the viewer first. |
| #2038 🟡 | Item 1c: one grammar, one predicate, `<img src>` only; the keeper (≤ 64 per document). |
| #2039 🟡 | Item 2: the Android 14+ trim hook drops the spare and the parked page at 40 / ≥ 60. |
| #2040 ⇢ | Item 3: the renderer-death handler — STOPPED by rule 9, then REMOVED by #1972 (a new design later). |
| #2041 ⇢ | Item 4: the Windows page store — REMOVED by #1972; batch `winstore` (the id follows the account). |
| #2042 | The switches: three after #1972 (`MediaOrigin`, `MediaKeep`, `TrimHook`). |
| #2043 🟡 | A granted picture outlives a delete until its document ends (recorded). |
| #2044 | Scope readings; the size after #1972: +493 (under +700). |
| #2045 ⏸ | The #46 verdict at r5: CLEAN not claimed (superseded by #2053). |
| #2046 | The round-5 record (superseded by #2053). |
| #2047 | The re-bases of other batches' pins. |
| #2048 | The lab numbers (Chromium only; the keeper's re-fetch claim not reproduced). |
| #2049 ⇢ | "Delete all data" misses an older Windows store; the `<id>` by path (r4, r5 M1) — moved to `winstore`. |
| #2050 ⇢ | An app launched by activation may inherit the store variable — moved to `winstore`. |
| #2051 | #1972 applied: items 3 and 4 removed whole; the re-bases after the removal; size +493. |
| #2052 | The before-number on the base build (no door sets the switches OFF). |
| #2053 | The #46 verdict at r6 and the session record. |
| #2054 | The remote-media gate lives in the page store (an empty store loads remote media): later, before `winstore`. → answered by #2168: C# gives the value; built by `mediagate`. |
| #2055 | The size check before the push; the R6 move of `convertToBot()` to `SingleChatPage.Bot.cs`. |
| #2056 ⏸ | The permitted pass after round 6: not CLEAN (1 doc MAJOR; the move 0); not pushed. |
| #2057 | The final doc-only pass (0 MAJOR) and the delivery of `work/imgurl`. |

### Session Mac blockers part A (`macfixa`, 2026-11-27, #2080–#2088, L331–L334, packets P121–P122)
| Row | Rule |
|---|---|
| #2080 🟡 | The Mac save: a native "Choose Action" — Save File (the system save panel, a copy), Add to Photos (photos, add-only), Share File, Cancel (switch `MacSaveToFolder`, P121; LAUNCH BLOCKER). |
| #2081 🟡 | The mini-app icons re-encoded once in C# (≤ 192 px PNG, ≤ 30,000 characters, never decoded inside `loadApps`) under `html/Apps/_icons/` (switch `AppIconReencode`, P122); the pop-in is shortened, not removed (`loading = 'lazy'`, owed). |
| #2082 | The first tap after a swipe: an invisible fling; a sideways-locked swipe cancels its touchmoves (switch `SwipeTouchLock`, cap `swipeTouchLock`). |
| #2083 | The rail at start: the first home document of a new WebView clears a pane flag left by a quit (`spixi.home.booted`; no switch). |
| #2084 🟡 | The desktop address card fits or scrolls with its foot reachable; the new rules never take the QR under 185 px; no Share on the desktop by design (W9). |
| #2085 | The chip overflow: a dial (A fade + scroll, recommended · B wrap · C More chip); nothing built. → answered by #2396 (2): A; built by `fixb7`. |
| #2086 | The `MacfixaFlags` block, the setCaps word and the re-based pins; `INDEX_KB_CEIL` 670 → 672. |
| #2087 | Owed and recorded: `loading = 'lazy'` of the app icons, the other raw-icon users, the backup's outcome on the Mac, the Mac Store entitlements, two stale texts. |
| #2088 | Session "Mac blockers part A" — the record. |

### Merge train 1 (`train1`, 2026-11-27, #2110–#2114, L339, no packet) — one branch for the batches of the night of 2026-11-26
| Row | Rule |
|---|---|
| #2110 | In: `sizerule`, `applecc`, `macfixa`, one merge commit each, in the prompt's order. |
| #2111 | Out: `quotebox2` (the size check R6 fails on it; options a / b / c for Damir), `qtools`, `imgurl` (by the start line). → #1975: the small fix; rides train 2. |
| #2112 | The resolutions: record files and the smoke registration only; two folds of "Where we are now". |
| #2113 | The gates: smoke 7412 / the 2 KNOWN (one timing row green alone), CSH 946, size check PASS. |
| #2114 | Session "Merge train 1" — the record. |

### Merge train 2 (`train2`, 2026-11-28, #2117–#2121, L340, no packet) — `qtools` and `quotebox2` in one branch; `imgurl` out
| Row | Rule |
|---|---|
| #2117 | In: `qtools`, `quotebox2`, one merge commit each, in the prompt's order; two resolution fixes of the review. |
| #2118 | Out: `imgurl` (qtools' isolation check: ISO-10, ISO-6 on its iOS media view; the fix is a security allow-list entry; options a / b / c for Damir). → option (a), session `imgurlfix` (Damir 2026-11-28). |
| #2119 | The resolutions; the re-based pins `d-ci`, `g-sparekeep` and (provisional, Damir confirms) `c-ci` row 10's one allowed qtools line. → confirmed by Damir, #1977 (1). |
| #2120 | The gates: smoke `BASELINE OK 7657 / the 2 KNOWN` (the full run on `2bf5af8`: 7656 pass + one timing row of `pins-s7b/swipe` red, "7b (#1219) NO JUMP"; that module alone: 9 / 9, #1827 (4)), CSH 967, size check PASS (app C# +83). |
| #2121 | Session "Merge train 2" — the record. |

### Session Docs batch 3 (`docsb3`, 2026-11-28, #2060–#2069, L327–L328, no packet) — documents only, no walk
| Row | Rule |
|---|---|
| #2060 | The main chat's rows #1965–#1978 word for word after #1964 (manifest `main-chat-rows-2026-11-28.json`; the checker's one table entry; the proof). |
| #2061 | The 19 status cells the rows change; #1825 (4) goes into the cell of #1798 (a byte-held heading row takes no suffix). |
| #2062 | #1839 (2) branch protection "set" in `docs/process.md` and `docs/orchestration.md`; #1839 (3) the head of `docs/orchestration.md`; `docsb` Q-3 (the main chat's docs branch: the compare link). |
| #2063 | The eight `docsb` answers in their files (Q-4 the pointer to set-up (5b), Q-5 Blitz Chess, Q-7 S12w); the S12w States of the walks up to 2026-11-28. |
| #2064 | `docs/process.md` a)–m): a)–l) already done by `docsb2`, m)'s status applied; three stale sentences fixed. |
| #2065 | The Voice fix addendum: the Opus line is ours (#1995); the code leftovers are `fixb6`'s; gate 18's fixed entry is gone (checked). |
| #2066 | `docs/quotebox2-mechanism.md` § 6 (the device answer, way (a)); the walk rules up to 2026-11-28 in the templates (Ctrl+F5, cards, `adb install`, a log extract to a file, the seed button once). |
| #2067 | `CLAUDE.md` "Where we are now" of 2026-11-28 (the size rule, the walk debt, the merges up to train 2). |
| #2068 | The #46 verdict of the batch. |
| #2069 | Session "Docs batch 3" — the record. |

### Session imgurl fix (`imgurlfix`, 2026-11-28, #2122–#2127, L341–L342, no packet) — imgurl on the new base; the isolation check knows its iPhone / Mac media view
| Row | Rule |
|---|---|
| #2122 | The iPhone / Mac media view = every trusted shell WebView while `MediaOrigin` is ON; criteria (a), (b'), (c'), (d) with file:line; the census row + the `PLATFORM_VIEWS` entry (one each, both platforms). |
| #2123 | The merge `031cb1a6` (`e3d69266` into `work/imgurl`) and its resolutions; `pins-imgurl/b-page` re-based. |
| #2124 | `pins-imgurlfix/a-nogrant` (criterion (d), 18 rows with breaks); the census cannot see an identical second site (L342). |
| #2125 🟡 | Least privilege (the scheme handler only on the chat page's WebView): recorded, not built (MC item, P113 line). |
| #2126 | The record of the session (smoke, CSH, review: CLEAN at r3, delivery). |
| #2127 🟡 | The round-3 findings recorded, not fixed: two pin gaps (the body of `withMediaRule`; the `ConnectHandler` delegates as unconditional), `_mediaScheme` at disconnect, gate-diff and `SetUrlSchemeHandler`. |

### Fix batch 6 (`fixb6`, 2026-11-28, #2130–#2141, L343–L346, P127–P128) — the scanned QR amount, the known-contact photo, the dev seed gate, four CodeQL alerts, fixb5 leftovers
| Row | Rule |
|---|---|
| #2130 | A scanned payment QR amount is taken only when its whole text is a plain amount; else no amount and one sentence; C# forwards a refused amount as `send:0.` before `safeScanPayload` (switch `QrAmountStrict`). |
| #2131 | Leading-zero forms are refused, not canonicalised; at most 15 integer digits (the keypad's cap). → confirmed by #2162 (3). |
| #2132 | A peer's payment request and a mini app's `sendPayment` are not changed; a question for Damir. → answered by #2162 (2): record only. |
| #2133 | The "Already in your contacts" card of the standalone add-contact page shows the contact row's photo (switch `KnownContactPhoto`). |
| #2134 | The dev seed runs one request at a time (`SDevSeedGuard`, one lock, developer builds only, no switch); CORE-19. |
| #2135 | The four CodeQL alerts: three fixed in the scripts, one false (the text to paste at the dismissal). |
| #2136 | The fixb5 leftovers: the voicefix probe builds, the GATE 54 comment, a held Enter, the iPhone reveal guard row. |
| #2137 | The two switches in `Fixb6Flags.cs`; item 3 has none (developer builds only); stage 2 list. |
| #2138 | The size: R1 app C# +134 (+72 in a store build; 62 dev-only), src +35; R2, R5, R6 pass. → accepted by #2162 (4). |
| #2139 | The review: CLEAN at r3 (MAJOR 1 · 0 · 0). |
| #2140 | The gates: smoke `BASELINE OK 7690 / the 2 KNOWN`, CSH 995. |
| #2141 | Session "Fix batch 6" — the record. |

### Session Memory tour (`memtour`, 2026-11-28, #2150–#2159, L347–L348, no packet) — the adb walk step `mem-tour` and the dev line `[P1] mem`
| Row | Rule |
|---|---|
| #2150 | The developer-build line `[P1] mem tag= up= gc0= gc1= heapkb= allockb= commitkb= fragkb= wv= jheapkb=` (`MemProbe.cs`, all in the dev fence); `wv` = attached WebViews. |
| #2151 | The door: the extras `memtag` (s0 … s5 only) and `gc` (1) on `OnNewIntent`; a forced collection ≤ 1 per 5 s on a pool thread; the 60 s tick from the first accepted intent; no Developer-mode gate (log + collection only). |
| #2152 | The walk step `mem-tour`: S0 … S5 + `s4t`, 3 reads per state, ONE tour per run, fail closed; Seed 56 has ONE older page (spec corrected). |
| #2153 | Two new adb shapes only (`memtag`, `HIDDEN`); HIDDEN only on a positive proof that another window has the focus. |
| #2154 | 2026-11-26 "the viewer did not open" = an empty image chat (the page, not the tap or the gate); the tour's Gate 1 / Gate 2. |
| #2155 | The parser rows, the median of 3 reads, absent zero rows = 0, VALID / NOT VALID with withholding (exit 2). |
| #2156 | `-Compare` (the difference of two runs) and `-Hand` (the 10-minute hand test as a command list). |
| #2157 | The re-base of the old walk pins (exact admissions, old breaks red). |
| #2158 | The gates: smoke 7682 / the 2 KNOWN, CSH 980, size PASS (app C# +55). |
| #2159 | Session "Memory tour" — the record. |

### The token proof tool (`s1proof`, 2026-11-28 / 29, #2180–#2189, #2215–#2217, #2250–#2252, L349–L350, L356, L363, no packet)
| Row | Rule |
|---|---|
| #2180 | `scripts/quality/token-equal.mjs`: equal code tokens of every changed app C# file, in every `#if` configuration; exit 0 / 1 / 2. |
| #2181 | The lexer is the Roslyn of the installed .NET SDK (Damir, ruling #2161); its version is in every result; byte-checked. |
| #2182 | The lexing rules: comments dropped (but the generated-code marker), directives kept, every inactive branch and every symbol view, the glued pairs, strict decoding. |
| #2183 🟡 | The git and map side; a map run proves lexical equality modulo the map — binding is proven by the platform compiles; CAPTURE / LEFTOVER are best-effort. |
| #2184 | `--js` (acorn's parser, every goal of the base, the line breaks before a token). |
| #2185 | The pins `pins-s1proof/a-lexer`, `b-cases` (219 rows; 82 mutations of the tool red). |
| #2186 | The real-data run: two commits comment-only on app C# in `0e85a4b8..b3e20d04`; 1,063 file verdicts agree with `classifyCs`. |
| #2187 | The review (#46, Claude Opus readers), rounds 1–5. |
| #2188 | Session `s1proof` — the record. |
| #2189 | Round 6 (#2164 (1)): the four fixes of round 5 (the project's own bin / obj, line breaks in XAML paths, every symbolic link under Spixi/, inactive directives marked). |
| #2215 | The merge of `redesign/frontend` @ `e2cc4ca9` into `work/s1proof`. |
| #2216 | The gates of the final tree. |
| #2217 | The round-6 review. |
| #2250 | The fix-only pass (#2166): three pin rows for the two mode checks (222 rows); no tool code changed. |
| #2251 | The merge of `redesign/frontend` @ `97fd14599` (freeze prep) and the gates of the final tree (`smoke test CLEAN — 8031 pass`). |
| #2252 | The one reader of the fix-only pass (CLEAN) and the delivery. |

### Session Freeze prep (`freezeprep`, 2026-11-29, #2190–#2198, L351–L352, no packet) — no app file, no walk
| Row | Rule |
|---|---|
| #2190 | #136 re-based to its property: 51 contacts → 50 rows + the "1 more" note (`pins-freezeprep/a-receive-cap`). |
| #2191 | B3 re-based to its property: a lone `clearEntries` keeps the card, also through the eye's re-render, and resets the buffer (`pins-freezeprep/b-clear-entries`, the built shell). |
| #2192 | `KNOWN_PREEXISTERS` is empty (a new entry needs its own row); 0 failures end `smoke test CLEAN — <n> pass`; `judgeLean` and `d-package` re-based, rule unchanged; the tail executed (`c-summary`); the breaks 16 / 16. |
| #2193 | C-2a … C-2l move to stage 2 (#2160 (1)); the probe census on `b812b7a2` (`docs/freeze-probe-census.md`, `census.mjs`); the new done_when of `n-20261015-freeze-prep`. |
| #2194 | C-1 at the tag: the one-line batch `loglimit` of the last train (#2160 (2)); the exact `Config.cs` edit, gate 23 before and after, the log rule for walks after the tag. |
| #2195 | The tag steps and the baseline record for `freeze-v1` (`docs/freeze-baseline-v1.md`; G-1t). |
| #2196 | `docs/freeze-checklist-v1.md` and `docs/release-readiness.md` § S6 re-measured on `b812b7a2` ("(fp)" cells; no box ticked). |
| #2197 | The #46 verdict of the batch. |
| #2198 | Session "Freeze prep" — the record. |

### Merge train 3 (`train3`, 2026-11-29, #2200–#2207, L353, no packet) — `imgurl`, `fixb6`, `memtour` in one branch; none out
| Row | Rule |
|---|---|
| #2200 | In: `imgurl` @ `f36c8af9`, `fixb6` @ `cf951016`, `memtour` @ `957e7731` on `b812b7a2`; one merge commit each, in that order; none out. |
| #2201 | The resolutions (record files, gate doc, smoke registration, `csh.csproj`, the bundle rebuilt); which expected conflict places were real. |
| #2202 | The gates: smoke `BASELINE OK 7797 / the 2 KNOWN`, CSH 1059, size PASS (R1 +688); the by-hand pwsh pins not run. |
| #2203 🟡 | `gate-diff`: no gate row names memtour's `.gitattributes` line — inherited, recorded, owed. |
| #2204 | The walk: ONE sheet `docs/walk-train3.md` = the page "Spixi walk — train 3"; the folded set-up; the `m013` rows V-0 / V-0-NEW. |
| #2205 | The train holds the main chat's rulings #1979 (2) and #2162 (1)–(4) (quoted; their own rows come with the next docs batch). |
| #2206 | The #46 verdict: CLEAN at round 1 (security and records). |
| #2207 | Session "Merge train 3" — the record. |

### Session Freeze prep, second run (`freezeprep`, 2026-11-29, #2210, L355, no packet) — the branch on the new base (train 3)
| Row | Rule |
|---|---|
| #2210 | ONE merge of `redesign/frontend` @ `e2cc4ca9` into `work/freezeprep`; the resolutions; the CI comment and the `d-ci` re-base; the gates: `smoke test CLEAN — 7809 pass`, CSH 1059; the review. |
### Stage 1 · track `s1devfiles` (2026-11-29, #2230–#2239, L359–L360, no packet) — dead code out; `PushFetchProbe` and `SLockDiag` behind the dev fence as stubs; the dev-only list
| Row | Rule |
|---|---|
| #2230 | In: steps A, C (no move), D of the endgame plan by Damir's answers Q6 (a), Q2 (a), Q13 (a) of #1979 (quoted); rides train 4. |
| #2231 | `S20FormatRules.cs` with its harness test and `AppNewPage.fetchAppCore` deleted (no caller); four texts that named the class changed with them. |
| #2232 | The two whole-file probes: every body inside `#if SPIXI_DEV_COEXIST`; the caller-used heads stay with the store answers (`note` → `ClsOff`, `touched` → `false`); no caller changed; store lines 47 and 39. |
| #2233 | CI compiles only the Debug (developer) side of the fence: a store-only branch is proven by a scratch store compile and the walk's store-flag builds. |
| #2234 | `docs/review-scope-dev-only.md`: the 7 wholly fenced files, held equal to the tree by `pins-s1devfiles/b-devonly`; what a store package is (the O-35 flag and its passed line). |
| #2235 | The pin `pins-s1devfiles/a-stubs` (store text by equality, dev bodies by hash, callers by name, counts, deletions) and its limits. |
| #2236 | The walk: `docs/walk-s1devfiles.md` = the page "Spixi walk — s1devfiles" (W + A BUILD rows; the store APK never installed). |
| #2237 🟡 | The baseline run's one timing false-fail `fixb4 1 (d)` (a fixed 900 ms wait); green alone and in the quiet final run; owed to its pin. |
| #2238 | The gates (smoke 7806 / the 2 KNOWN, CSH 1054, size PASS, R1 −161, store −402) and the #46 verdict. |
| #2239 | Session `s1devfiles` — the record. |

### Stage 1 · lean media (`s1leanmedia`, 2026-11-29, #2240–#2245, L361–L362, no packet) — `ChatMediaStoreRules.cs` 1,746 → 1,032 code lines, the same behaviour
| Row | Rule |
|---|---|
| #2240 | The lean rewrite of the media store engine: the same surface and behaviour, kind (c) = 0, catches without a reason 40 → 0, `scripts/csh` byte-identical; b12 lists `dropFile(`. |
| #2241 | The differential test (old and new class over the same random operations, the whole temp tree compared): 0 differences; not committed (the transfer folder). |
| #2242 | The store's link checks hold at the time of the check only (inherited from `photo1a`): a fix batch or a gate line — Damir's choice. → answered by #2169 (3): fix before handoff; built by `fixb7` (#2461). |
| #2243 | The #46 verdict: CLEAN at round 3 (MAJOR 0 · 0 · 0); the round-3 comment wording recorded for `s1words`. |
| #2244 | The walk: Android only; no row deletes the test account; the wipe and the bound are proved in the cloud. |
| #2245 | Session `s1leanmedia` — the record. |

### Session winstore (`winstore`, 2026-12-02, #2268–#2276, L368–L371, P132) — the Windows page store follows the account
| Row | Rule |
|---|---|
| #2268 | The mechanism: the process variable `WEBVIEW2_USER_DATA_FOLDER`, set once in `CreatePlatformView` before the base; (b) an explicit environment and (c) graded, not built. |
| #2269 | The folder `%LOCALAPPDATA%\Spixi\WebView2\` + a random 32-hex id in `webview-store.id` of the data folder; only "not found" is absent; every other read failure fails closed. |
| #2270 | Fail closed: the variable last, a failure removes it; one `[WVSTORE] folder=new / old / failed (<Type>)` line. |
| #2271 | The launch routes: `SFileOperations.open` guarded; the runtime's external-scheme launch cancelled; `openExternal` NOT changed (gate 16) — OPEN until walk W-8 / W-9; P132. → closed by WALK #2175: `openExternal` stays as it is. → OPEN by #2699 and WALK #2751: the two cards again, with screenshots |
| #2272 | "Delete all data" deletes the store folder not in use, after the wallet; only `wipeTargets`' paths. |
| #2273 | The switch `WinStoreFolder`; R1 +159 against the budget +90 (a question for Damir). → accepted by #2172 (2). |
| #2274 | The walk sheet `docs/walk-winstore.md` = the page "Spixi walk — winstore" (18 cards, Windows). |
| #2275 | The #46 verdict: CLEAN at round 4. |
| #2276 | Session `winstore` — the record (merge of `redesign/frontend` @ `135f2127`, the gates, the delivery). |

### Session Media gate (`mediagate`, 2026-12-02, #2283–#2292, L372–L373, P134) — C# gives "Load pictures and GIFs" to the chat page
| Row | Rule |
|---|---|
| #2283 🟡 | Two cap words `mediaAutoOn` / `mediaAutoOff` on the chat page's existing `setCaps` (switch `MediaAutoFlags.AutoWord`); the shell's gate: closed before the first `setCaps`, closed on Off, the stricter of the word and the page key on On, the page key alone with no word. |
| #2284 🟡 | Option A of three ("the stricter source wins"); the limits inside one open document. |
| #2285 | The proofs: `pins-mediagate/a-shell`, `b-page` (13 rows), 24 breaks, csh `MediaAutoTests` (10); eight re-bases (seven pin files and the smoke's inline gate 4). |
| #2286 | Question for Damir: the Settings row still reads the page store and fills C#'s copy; a chat document opened before an Off keeps its word — options (a)–(e), before `winstore` ships. → answered by #2172 (3): (b) + (e), `mediagate2`. |
| #2287 | The walk's "switch OFF" cards are N/A: no device input for the switch. → N/A accepted by #2172 (4); the row built by `mediagate2` (#2318). |
| #2288 | The base (`135f2127`, pull request 36) and the numbers. |
| #2289 | The review (#46). |
| #2290 | Session `mediagate` — the record. |
| #2291 | Rule 9 on pin a4's timer harness: the limit (a deadline timer, the clock unmoved) stated in the pin; the source has one writer of the gate's state; question for Damir (a) accept / (b) a moving clock in a later batch. → accepted by #2172 (4). |
| #2292 | Rule 9 on the walk's copy-and-restore cards: gone; Off is set in S-1, the empty store comes from S-3's standard wipe (or `winstore`'s first start); question for Damir (a) keep / (b) a rename set-aside in a later batch. → accepted by #2172 (4). |

### Merge train 4 (`train4`, 2026-12-03, #2296–#2304, L375–L376, no packet) — `tourfix` first, then `s1devfiles`, `s1leanmedia`, `memlean`, `winstore`, `mediagate` in one branch; none out
| Row | Rule |
|---|---|
| #2296 | In: the six heads on `135f2127`; `tourfix` first (pull request 37 not merged at the start; it keeps its own pull request); one merge commit each; none out. |
| #2297 | The resolutions (record files, smoke registration, switch blocks, gate doc, pack README, the FLAGSFILE comment lines); which expected conflict places were real; the helper fault redone before any push. |
| #2298 | The cross-batch pin re-bases: FLAGSFILE once; `pins-memlean/d-flags` bounded at MemoryFlags' own brace; the eighth dev-only file in `docs/review-scope-dev-only.md`. 🟡 the textual bound. |
| #2299 | The gates: `smoke test CLEAN — 8113 pass`, CSH 1115, both `--check` gates, size PASS (R1 −486), the four by-hand pwsh pins. |
| #2300 🟡 | Recorded, not fixed: inherited gate-diff gaps; the missing index sections of `tourfix` and `memlean`; rows behind the tree. |
| #2301 | The walk: ONE sheet `docs/walk-train4.md` = the page "Spixi walk — train 4"; the folded set-up; the order for the empty page store; the tour path. |
| #2302 | The train holds the rulings #1979 (2), #2169 (1)–(4), WALK #2171, #2172 (1)–(4) (quoted). |
| #2303 | The #46 verdict: CLEAN at round 2 (security round 1 NOT CLEAN on two cross-batch pin faults, fixed). |
| #2304 | Session "Merge train 4" — the record. |

### Session Media gate 2 (`mediagate2`, 2026-12-06, #2316–#2324, L379–L381, P135–P137) — the Settings row shows C#'s copy, C# sends the word again, the Developer rows
| Row | Rule |
|---|---|
| #2316 🟡 | The Settings page's `setCaps` carries C#'s word (switch `MediaWordFlags.SettingsWord`); the row shows it (Off before the first list), a pick sends it back, only the user's flip changes it; fail closed on a failed read (`SAutoDownload.loadPicturesRead`); option A1 of three; the R4 gap recorded. → route R4 stays (A1), #2342 (1). |
| #2317 🟡 | The re-send: the Settings verb's write of the copy tells every open chat page the ONE fail-closed word (switch `MediaWordFlags.Resend`); with S20G ON no chat is open then. |
| #2318 🟡 | Six Developer rows (`SwitchRowRules`): `mediaautoword`, `mediasettings`, `mediaresend`, `memcollect`, `cachetrim`, `invskipblock`; dev mode on + 0 / 1; the second argument of `setFlagsDevSafety`; 1 = ON. |
| #2319 | `walk-switches.sh` stays as "Debug builds only" (names #2257; #2174). |
| #2320 | Item 0: the chat-shell pin's fixed boot wait crashed the whole smoke; condition waits, no throw leaves the module; the harness finding for a later batch. |
| #2321 | The proofs: 36 smoke rows, csh +27, breaks 75 / 22 / 24, six re-based pins. |
| #2322 | The base (`a522c5c6`), the baseline in two parts, the numbers, R1 +94 / +70 (the review fixes). → accepted by #2342 (2). |
| #2323 | The review (#46). |
| #2324 | Session `mediagate2` — the record (the first run stopped on the Fable limit; resumed from the saved patches). |

### Session Idle fix (`idlefix`, 2026-12-07, #2351–#2356, L382–L383, P139) — the chat page's boot spinner stops; no forced log flush per unobserved task exception
| Row | Rule |
|---|---|
| #2351 | The boot spinner of `chat.html` turns 8 times (6.4 s) and stops; at `onChatScreenReady` with a peer before the first render a fresh copy of the node turns again (no timer, no frame; no switch). C# never sends that push to a blank spare. |
| #2352 🟡 | The unobserved task exception handler (switch `UnobservedFlags.RateLimit`, `flagUnobservedRateLimit`): no `Logging.flush()`; one full entry per 10 s window, the rest as one count line written by the next exception; OFF = the old two calls; a seventh Developer row; the shell checks the row count. |
| #2353 | The proofs: 15 smoke rows (`pins-idlefix`), csh +14, breaks 16 / 31 / 22 / 66, eight re-based pins, the render pair. |
| #2354 | The base (`5b12266b`), the baseline, the size ceiling of the built `chat.html` (138 characters left), R1 +28 / +30. |
| #2355 | The review (#46): CLEAN at round 2; two gaps of the pin `a-spin` recorded (no third fix round on a source-scanning pin), a choice for Damir. |
| #2356 | Session `idlefix` — the record (rides merge train 5; no pull request of its own). |

### Session bgpause (`bgpause`, 2026-12-07, #2361–#2371, L384–L386, P140) — the network pause in the background on Android, the honest note for push off
| Row | Rule |
|---|---|
| #2361 🟡 | Android: 10 s after the screen is left (or a push starts the process), no call and no transfer → the two presence gates held, both client managers paused; the sweep; the return: thaw rule first, then the undo; switch `NetPauseFlags.Pause`, default OFF. |
| #2362 🟡 | The Developer row `netpause`: DevPage reads its key with absent = OFF (`rowAbsent`); `dev.html` takes as many positions as it has rows. |
| #2363 🟡 | A call or a transfer found while paused undoes the pause. |
| #2364 🟡 | One stamp in `sendFileData` and `TransferManager.lastTransferActivity()`; a transfer runs = a packet within 30 s. |
| #2365 | The push-off note on Android = the iPhone text; the key `notifPushProviderOffAndroid` retires. |
| #2366 | The proofs: 14 smoke rows, csh +34, breaks 76 / 3 (+ the re-based runners), six re-based pins. |
| #2367 | The base (`5b12266b`), the numbers, R1 +139 / +120. → accepted by #2391 (4). |
| #2368 | The review (#46) and the session (rides merge train 5). |
| #2369 | A payment right after a return can be built with no relay (an inherited missing guard): the switch stays OFF until a guard batch (release-readiness G-NETPAUSE); Core ask NETPAUSE-4. → answered by #2394: OFF for v1, the guard in v1.0.x. |
| #2370 🟡 | Round-1 fixes: the thaw only when the timer was late and nothing holds; an activity's `OnCreate` cancels only a push-started entry; no entry while Spixi stays visible in split-screen. |
| #2371 🟡 | Round-2 fixes: an overdue push-started entry is not cancelled; a9 rejects an explicit interface member; the guard precondition in every record. |

### Session walkauto (`walkauto`, 2026-12-08, #2376–#2385, L387–L388, P142) — the adb walk's automatic cards (tooling)
| Row | Rule |
|---|---|
| #2376 | `adb-walk.ps1 -Plan`: a Developer row is found by its exact label in a screen read and proven by the app's own state line after a restart (the read holds no switch state); three fixed navigation texts; Developer mode off = one stop line. |
| #2377 | The new adb shapes: the screen read under `umask 077`, its rm, the state pull of the 11 fixed state lines, four count polls; old shapes byte-identical. |
| #2378 | One command for all automatic cards, one results file (provisional writes, the transfer copy, the changed rows and the safety WARNING on every path); exit 0 / 5 / 1; Do not disturb ON. |
| #2379 | The self-test row is `v1hints` (its line comes at every start). |
| #2380 | The walk-sheet template: the card AUTO; the A-CMP count line searches before the minus sign (WALK #2344). |
| #2381 | The pins: `a-auto` (13 keys, smoke), `b-auto-run` (62 cases, by hand, the real reads replayed; the log text replaced). |
| #2382 | Eight old walk pins re-based, rule unchanged. |
| #2383 | The review (#46). |
| #2384 | Session `walkauto` — the record. |
| #2385 | A change after CLEAN: three CodeQL alerts of the walk pins fixed (pull request 41); fresh reader CLEAN; smoke 8194. |

### Merge train 5 (`train5`, 2026-12-08, #2406–#2415, L389–L390, no packet) — `idlefix` then `bgpause` in one branch; none out
| Row | Rule |
|---|---|
| #2406 | In: the two heads on `a40d7d6f` (case B: pull request 41 merged); idlefix first; one merge commit each; none out. |
| #2407 | The resolutions: eight Developer rows (idlefix seventh), idlefix's length test kept, the SpixiFlags blocks in order, the records; which expected conflict places were real. |
| #2408 🟡 (3) | Faults with no git conflict: a silent `=== 7` and a seven-digit sample, each batch's own dev-shell pin, idlefix's break k1, walkauto w1 with the closed list `NOT_AUTO` (the adb walk does not set the two rows yet). |
| #2409 | FLAGSFILE re-based once (`f5811049…`); the four other named hashed pins need no re-base. |
| #2410 | The pin item of #2387: `pins-idlefix/a-spin` attributes watch and no important animation declaration; breaks a9, d4. |
| #2411 | The gates: smoke 8223 rows (8222 ✓ + the known timing row, green alone), CSH 1191, both `--check` gates, the breaks, size PASS (R1 +167; bgpause's overrun reported). |
| #2412 | The walk: ONE sheet `docs/walk-train5.md` = the page "Spixi walk — train 5"; the folded set-up; two put-back cards; no AUTO card. |
| #2413 | The train holds the rulings #1979 (2), #2345 (2), WALK #2344, #2346 (3), #2387 and bgpause's #2369 (quoted). |
| #2414 | The #46 verdict: CLEAN at round 2 (security round 1 CLEAN; records round 1 CLEAN with fixes; a fresh round 2 CLEAN). |
| #2415 | Session "Merge train 5" — the record. |

### Add again (`renewkeys`, 2026-12-09 to 12, #2416–#2424, L391–L393, P143) — delete + add from the "already in your contacts" card
| Row | Rule |
|---|---|
| #2416 🟡 | What was built: the offer word (6th argument of `onKnownAddress`), the button and line, one C# entry for both hosts, the native confirmation, remove + add, the answers. |
| #2417 🟡 | The state table: offered only for a normal, approved contact in Approved or RequestSent; a group participant refused after the yes, before any removal. |
| #2418 🟡 | Own switch `AddAgainFlags.On` (`flagAddAgain`, default ON), the state line, one log line per yes, the ninth Developer row. |
| #2419 🟡 | The security lens: P143, the gate section, the BE addendum; `request` gains the mark `path`. |
| #2420 | The proof: CSH 1230, `pins-renewkeys` a-card 14 + b-cs 7, breaks 151/151, smoke 8244. |
| #2421 | The remove step is the app's own Remove of a contact (`SContacts.removeContact`), not the `pendingDeletion` clears; the conversation of the removed entry closes (accepted, ruling 2401 (1)). |
| #2422 🟡 | The page's last offer: a request runs only for the address the page was offered; a no keeps it, the remove spends it; a guard, not a control. |
| #2423 | The #46 verdict: CLEAN at round 3 (MAJOR 2 → 1 → 0; the Fable readers waited for the limit reset). |
| #2424 | Session `renewkeys` — the record (R1 +243 against +50). → accepted by #2401 (2). |

### Session pushoff (`pushoff`, 2026-12-09, #2431–#2439, L394–L395, P144) — the Android push opt-out reaches OneSignal; the group avatar value read and pinned
| Row | Rule |
|---|---|
| #2431 | The mechanism (SDK source): the OneSignal gate refuses every non-GET request, a refused operation blocks the queue for ever, so the opt-out was never sent; a GET passes. |
| #2432 | The way: the app sends OneSignal's own opt-out request itself (one PATCH, proven by the HTTP status); consent is withdrawn at once (the lead's reading of the prompt's rule; accepted, ruling 2402 (2)). |
| #2433 | The rule as built: `PushUnsubRules`, the stored proof `pushUnsubDone`, the epoch lock, the triggers, On calls `OptIn()` always; the recorded limits. |
| #2434 | Found, not changed: with consent withheld the SDK still sends GET requests (question Q-1: ruled by 2402 (3), 2405 and 2491; a measure is owed). |
| #2435 | The pin `pins-pushoff/a-cs` is a tripwire (four methods whole by hash + token counts; mistakes, not hiding) + breaks; the inline smoke pin "#708 [Android]" re-based. |
| #2436 | Item 2: no value of another user reaches a picture address unchecked (C# holds it; the shell's unchecked row argument is inherited); `pins-pushoff/b-avatar`; three hardening options recorded. |
| #2437 | The gates and the size (R1 app C# +64 against +45); which break run read which tree. → accepted by #2402 (1). |
| #2438 | The #46 verdict: CLEAN at round 4; nine MAJORs, all in the pins or their breaks; the revert proof. |
| #2439 | Session "pushoff" — the record. |

### Merge train 6 (`train6`, 2026-12-13, #2441–#2448, L396–L399, no packet) — `renewkeys` then `pushoff` in one branch; none out
| Row | Rule |
|---|---|
| #2441 | In: the two heads on `279e4c0b`; renewkeys first; one merge commit each; none out. |
| #2442 | The resolutions: the eleven files, every conflict "both appended", both sides whole, renewkeys first; ONE smoke line and ONE train bullet in `CLAUDE.md`. |
| #2443 | Faults with no git conflict: none; no pin re-based (the 16 pins renewkeys re-based and pushoff's hashed blocks hold on the merged tree). |
| #2444 | The gates: smoke, CSH 1269, both `--check` gates, the breaks, size PASS (R1 +307; both overruns reported). |
| #2445 | The walk: ONE sheet `docs/walk-train6.md` = the page "Spixi walk — train 6" (31 cards); the folded set-up; T6-WINUP; the three dependencies of the prompt and the preconditions the reordering changed. |
| #2446 | The train holds #1979 (2), #2391, WALK #2390, #2396 and the batches' 🟡 rows (quoted); pushoff's three lessons numbered L396–L398. |
| #2447 | The #46 verdict. |
| #2448 | Session "Merge train 6" — the record. |

### A message that cannot be opened (`honesttick`, 2026-12-13, #2449–#2458, L400–L402, P145) — option C: no empty row, no false receipt, one honest row
| Row | Rule |
|---|---|
| #2449 🟡 | What was built: the failure test after `base.receiveData` (`encryptionType != none && originalData == null`), `OpenFail.take` returns before the switch, nothing stored under the id, no app receipt, ONE notice row for a known approved 1:1 contact. |
| #2450 🟡 | The state table (base and new); the notice only when the packet asks a receipt and the newest row is not the notice (a standard row from the contact); known limits. |
| #2451 🟡 | The notice id: 9 bytes starting with 8, random; reserved also with the switch OFF; never a `msgRead`. |
| #2452 🟡 | Own switch `OpenFailFlags.On` (`flagOpenFail`, default ON), `[FLAGS] openfail`, one `[OPENFAIL]` line per handled packet, the tenth Developer row, `NOT_AUTO`. |
| #2453 🟡 | The chat shell: the existing event chip with our words (`openFailedLine`), the id gate alone, one chip per run in every render path. |
| #2454 | `CHAT_KB_CEIL` 997 → 998 (measured +654 characters). |
| #2455 | The proof: CSH 1284, `pins-honesttick` a-shell 8 + b-cs 12, breaks 23/23 + 60/60, smoke 8281, R1 +69. |
| #2456 🟡 | The security lens: P145, the gate section, the BE addendum, Core asks OPENFAIL-1 to 3; the batch fixes an exposure we introduced. |
| #2457 | The #46 verdict. |
| #2458 | Session `honesttick` — the record. |

### Fix batch 7 (`fixb7`, 2026-12-13, #2461–#2470, L403–L405, P146–P147) — the store's link re-check, the chip fade, the OneSignal row out of v1, the scanner card, one CodeQL line
| Row | Rule |
|---|---|
| #2461 | The media store looks again after every listing, before each write, move, rename and delete; no open of a file shorter than the header (no switch, #1321; P146). |
| #2462 | The Chats filter chips fade only at an edge where a chip is cut (more than the row's padding); scroll and keyboard reach every chip (option A of #2085). |
| #2463 | The OneSignal row is out of the release build behind `flagPushRow` (default OFF): no cap, no row, the verb refused, the preference reads On; ON = the base (P147). |
| #2464 | The start rule: a STORED Off is opted in again through the existing On path; `pins-pushoff/a-cs` re-based for it (accepted, ruling 2482). |
| #2465 | The scanner opens with no "Allow camera" card when the camera was allowed before; 2 s → the card, never scanning (the held latch accepted for the launch, ruling 2483). |
| #2466 | The CodeQL line of `pins-pushoff/a-cs.mjs:259`: the file's `count` helper; rule unchanged. |
| #2467 | Answered (rulings 2481 / 2486, built by #2501): the legal texts described the OneSignal row (G-PRIVACY-ROW). |
| #2468 | Size, gates, smoke (8,298 rows on `75160da`; one pin re-based after it). |
| #2469 | The #46 verdict: CLEAN at round 2 (the code). |
| #2470 | Session "Fix batch 7" — the record. |

### Merge train 7 (`train7`, 2026-12-14, #2493–#2496, L406, no packet) — `honesttick` then `fixb7` in one branch; none out
| Row | Rule |
|---|---|
| #2493 | What is in: the two branches, the sums (smoke, CSH 1315, app C# +123), the uncompiled lists. |
| #2494 | The resolutions (both blocks, both init lines, `openfail` tenth, `pushrow` eleventh, one new line) and the values re-based once (handoff § 2). |
| #2495 | The walk: ONE sheet `docs/walk-train7.md` = the page "Spixi walk — train 7" (32 cards); the folded set-up; the order dependencies. |
| #2496 | The rulings the train holds (1979 (2), 2403 (3), 2474, 2478) and the record. |

### Fix batch 8 (`fixb8`, 2026-12-15, #2501–#2504, L407, no packet) — the privacy words, two CI findings, one Core ask
| Row | Rule |
|---|---|
| #2501 | The privacy policy (head line, § 4.4, § 11) and the held summary name no OneSignal switch: Damir's words, held by `pins-fixb8/a-words` (answers #2467). |
| #2502 | `namesKey` of `pins-renewkeys/b-cs` reads each `OnKey` with its qualifier (no `replace`; the rule unchanged); the gate row of the count's stray delete. |
| #2503 | Core ask OPENFAIL-5: a limit of tries or a back-off; Core's only limit is the age, 5 days. |
| #2504 | The rulings the batch holds (2478, 2479, 2481, 2484 (1), 2485–2488). |
| #2505 | After the first push: the § 11 cell "… and then until OneSignal's processes delete it" (ruling 2489); the Core ask stays (ruling 2490); `breaks-a` 21. Corrects #2501. |

### Session s1devscreen (`s1devscreen`, 2026-12-15, #2531–#2534, L409–L410, no packet) — the Developer screen's switches out of store builds
| Row | Rule |
|---|---|
| #2531 | `DevPage.Dev.cs` is whole inside `SPIXI_DEV_COEXIST`; the page calls two partial methods with no body in a store build; Send log stays (#2511). |
| #2532 | `FlagSwitches`: eight names, one branch; the flash verb stays the last devflash test. |
| #2533 | `pins-s1devscreen/a-fence`; the store cards look for texts that stand only in the fenced file. |
| #2534 | The rulings the batch holds (2478, 2479, 2485, 2492, 2511, 2512, 2514). |

### Docs batch 4 (`docsb4`, 2026-12-16, #2561–#2566, L411, no packet) — the rule texts cut, the late records
| # | Rule |
|---|---|
| #2561 | One home per rule: `CLAUDE.md` · `docs/orchestration.md` · `docs/process.md` · the prompt template; the replaced texts in `docs/process-archive.md` (§ 0 = the home of each rule). |
| #2562 | The lean rules in the rule texts (readers "two, then one", "lean build", each heavy run one time); three readings: the heavy runs once, after CLEAN; no baseline run on a proven base; a small batch by the lead with no contract. → confirmed by #2545. |
| #2563 | The late records of `fixb8` and `s1devscreen`; the packets name `DevPage.Dev.cs`. |
| #2564 | Six status cells and the readiness rows with the Apple sitting; the new row E-UPD. |
| #2565 | The rulings and WALK rows the batch holds. |
| #2566 | The review. |

### Mac fix 2 (`macfix2`, 2026-12-17, #2571–#2575, L413–L414, P149–P151) — the share, the signing for the password store, the native scan view
| # | Rule |
|---|---|
| #2571 | Mac: no share menu gets an items handler (`flagMacShareNoItems`); the Keychain status word from a closed list in `[L8] write failed (…)`. |
| #2572 | Mac signing is opt-in: `-p:SpixiMacSign=dev`, only that value; never a file `Platforms/MacCatalyst/Entitlements.plist`. |
| #2573 | Mac: Scan QR with a native camera view (`flagMacNativeScan`); 🟡 a subview of the page, not a presented controller, so that the app lock and a ring come over it. |
| #2574 | The rulings the batch holds (2545 (3), 2546, 2547, 2549, 2551). |
| #2575 | The review: CLEAN at round 4. |

### App lock Off (`applockoff`, 2026-12-20, #2611–#2613, L415, no packet) — the switch DefaultAppLockOn ships OFF (ruling 2558)
| # | Rule |
|---|---|
| #2611 | A new or restored account starts with App lock Off: `DefaultsRules.appLockSwitch` = ON only in dev mode with a stored 1; replaces pick S1 of #1750; Confirm payments and the 1-minute delay unchanged. |
| #2612 | The tests (17 in `DefaultsTests`), the pins (five hashes re-based) and the texts (P79, the review, the gate, readiness, the launch walk) say Off. |
| #2613 | The walk sheet `docs/walk-applockoff.md` (17 cards). |

### CI tooling (`citools`, 2026-12-21, #2621–#2622, L417, no packet) — the whole harness log in CI, the store link test
| # | Rule |
|---|---|
| #2621 | `run-csh.mjs` ends by `process.exitCode`, never `process.exit()`: a pipe loses what it has not taken; a red CSH step names its failed tests in the annotations and the job summary. |
| #2622 | The store link test puts its link at the first chat folder the wipe lists: the listing order is the disk's. |

### Docs batch 5 (`docsb5`, 2026-12-22, #2651–#2655, L421, no packet) — the row batch before the handover
| # | Rule |
|---|---|
| #2651 🟡 | The main chat's 124 rows from #1979 to #2604 word for word (manifest `main-chat-rows-2026-12-22.json`, eight runs, four forms); the copy rule for the forms W, T and L is a proposal (ruling 2605 (3)). |
| #2652 | The two row tools know the forms H, W, T and L; the three older manifests print what they printed. |
| #2653 | 28 status cells by the words of the copied rulings; heading rows and T rows are not changed. |
| #2654 | The readiness rows of the walks up to WALK 2603, "Where we are now", the § 7 line. |
| #2655 | The review. |

### The art, a test build (`artbuild`, 2026-12-21, #2631–#2638, L419–L420, no packet) — in force when Damir merges
| # | Rule |
|---|---|
| #2631 | The art pack as a test build on `work/artbuild` (ruling 2600); in force when Damir merges. |
| #2632 | The family tile and the glass cards (then against #560, #1360, #1361, #1379); a switch that is off has an edge. |
| #2633 | One received bubble on every dark canvas, more colour in the sent one; Aurora violet, Spixi indigo (then against #1334, #1403, #1644). |
| #2634 | The short code is a filled tile, the code block a panel (then against #1409). |
| #2635 | The recording bar wears the sent colour (then against #1239 R1); the stopped time is white. |
| #2636 | The page size limits: `index.html` 700 KB, `chat.html` 1,009 KB. |
| #2637 | The pins follow the look: two rows retired, three new. |
| #2638 | The banner, the cards above the search on the phone, the walk sheet (24 cards). |

### The new art and the welcome, a test build (`artbuild2`, 2026-12-22, #2661–#2668, L423–L424, no packet) — in force when Damir merges
| # | Rule |
|---|---|
| #2661 | The welcome = one static layer behind four text slides; `fitWelcome` is its only measure; no switch on the test branch. → no switch, no switch batch: #2754, #2773 |
| #2662 | The new pictures and their rule (no cheeks, no hearts, no peek at a payment, a backup or a permission); one size for all sheets; the tonal button. |
| #2663 | The reminder's own picture, two How-to pictures, the AI greeting; the new title of slide 2 waits for its translations. → point (4): #2682 (1), #2694 (1), #2723 |
| #2664 | Picks against #1357, #1290 and the S11 entrance per slide. → the two stars go out: #2682 (2), #2704 |
| #2665 | The update card: the text keeps clear of the peek, the picture keeps its size. |
| #2666 | The page size limits: `index.html` 714 KB, `chat.html` 1,011 KB. |
| #2667 | The pins: one new module, one row retired. |
| #2668 | The walk sheet is a draft (33 cards); batch 2 makes the final page. |

### Art batch 2, a test build (`artbatch2`, 2026-12-22, #2701–#2707, L425–L426, no packet) — in force when Damir merges
| # | Rule |
|---|---|
| #2701 | The format bar opens on a selection; a row of the composer: under the field on a phone, above it on desktop; no switch on the test branch. → no switch, no switch batch: #2754, #2773 |
| #2702 | Dunes, a third background, not the default; Contours and Waves in the canvas colours in dark; the bubble numbers. |
| #2703 | The small pieces: names, links, file names, Send and Receive, the tips, slide 2, no stars. → the title of slide 2: #2723 (ruling 2694 (1)) |
| #2704 | Picks that replace #1378, #1334, #1001, #244, #136, #560, #2638, #2664. |
| #2705 | The page size limits: `index.html` 715 KB, `chat.html` 1,015 KB. |
| #2706 | The pins: three new modules, none retired. |
| #2707 | The final walk sheet of the art train (43 cards). |

### Art batch 3, a test build (`artbatch3`, 2026-12-22, #2721–#2726, L427–L428, no packet) — in force when Damir merges
| # | Rule |
|---|---|
| #2721 | His picks: the flat tonal button, the weaker glass, the darker received bubble, the dark grounds with less colour (the bubble numbers), the update card under 360 px. |
| #2722 | Chat info in the glass of Account; what stays in the old look. → the three old-look places: #2753 (3) |
| #2723 | Welcome slide 2: "Encrypted chats." in 14 languages (`slide2Title4`). |
| #2724 | The welcome swipe: the mechanism, the fix, the numbers of the A52s, what the switch batch must know. → no switch batch: #2754, #2773 |
| #2725 | Picks that replace #2662, #2632, #2633, #1644, #2702, #2703, #2665, #875; two notes that are not built. → the two notes: #2753 (1), (2) |
| #2726 | The pins: three new modules, none retired. |

### Docs batch 6 (`docsb6`, 2026-12-22, #2741–#2744, L429, no packet) — the additions to the backend engineer's pack
| # | Rule |
|---|---|
| #2741 | The 8 asks, 3 notes and 10 audit findings stand in `core-asks.md` (CORE-20 to CORE-24, W-08 to W-39) and `00-start-here.md` § 3. |
| #2742 🟡 | TL-S1PROOF is DONE; the gate line of `Utils.openExternal` and P132 stay OPEN: W-8 and W-9 are P on Damir's word only. → answered by #2699: the two cards again; OPEN (WALK #2751) |
| #2743 | Three rules for walk pages in the template (log of that run, clipboard, wipe line). |
| #2744 | The review. |

### Art batch 4, the last branch of the art train (`artbatch4`, 2026-12-23, #2771–#2774, L431, no packet) — in force when Damir merges
| # | Rule |
|---|---|
| #2771 | The sent bubble in dark: chroma × 0.88 on the seven canvases (then against #2633); the sent cards of Aurora and Spixi follow, five stay. |
| #2772 | Chat appearance: the bubble colour and the corners in the preview card, Canvas and Background in one card; the height rule of the pinned column. |
| #2773 | No switch for the new welcome and the format bar on a selection (ruling 2754; #2661, #2701, #2724 say what a switch would need). → the ONE pull request: #2757 (3), #2789 |
| #2774 | The pins: one new module, none retired. |

### Fix batch 9 (`fixb9`, 2026-12-23, #2786–#2789, L433, no packet) — in force when Damir merges
| # | Rule |
|---|---|
| #2786 | The member sheet: the relation of the row, else of the member list; a contact gets no request button; bot rooms stay as they were. |
| #2787 | The older messages: the reader's row is put back by its rectangle, never by the height difference (−56 → 0 px in Chromium). |
| #2788 | The pins: two new modules, 10 breaks, none retired. |
| #2789 | `work/fixb9` is the train branch: `artbatch4` and pull request 53 are merged in; ONE pull request (replaces that clause of #2773). |

### Tooling: the gate cards, the Windows zip (`toolsgate`, 2026-12-23, #2801–#2803, L435, no packet)
| # | Rule |
|---|---|
| #2801 🟡 | The gate cards W-GATE8 / W-GATE9 = `scripts/device/gate-env.ps1 -Card w8` / `-Card w9`: PASS only with the control and a read process of the click; the native read is not run yet. |
| #2802 | Our Windows zip = `scripts/device/make-win-zip.ps1`: no `.pdb`, the check file says `zipPdb=0`. |
| #2803 🟡 | `openExternal` = `LaunchUriAsync` for web and mail (PROVED); the parent of the new process is NOT KNOWN. |

### A new contact without a failure row (`firstrow`, 2026-12-23, #2811–#2814, L436–L437, packet P145 updated) — in force when Damir merges
| # | Rule |
|---|---|
| #2811 | The proof: the nickname packet `{5}` keeps its old place in the sender's queue, before keys2; "Add again" alone does not show it. |
| #2812 🟡 | No notice row for a packet with a one-byte header id (Core's own); every message of a person keeps its row; not "no keys yet". |
| #2813 | CSH 1339, `pins-firstrow`, the honesttick pins follow. |
| #2814 🟡 | `work/firstrow` holds the train `work/fixb9`: one build for both walks, its own pull request after the train's. |

### Docs batch 7 (`docsb7`, 2026-12-24, #2846–#2850, L440, no packet) — the row batch of 2026-12-24
| # | Rule |
|---|---|
| #2846 🟡 | The main chat's 33 rows from #2605 to #2764 word for word (manifest `main-chat-rows-2026-12-24.json`); nine rows held out: three by ruling 2764, six by the public-file screen (a question). |
| #2847 | Ten status cells by the words of the copied rulings. |
| #2848 | The readiness rows of WALK 2692, 2751 and 2761, "Where we are now", two places of the pack. |
| #2849 🟡 | The gate line of the first start with an empty page store stays OPEN: the walk marks stand on Damir's word only. |
| #2850 | The review. |

### The danger texts in all 14 languages (`revfix1`, 2026-12-24, #2876–#2878, L441, no packet) — in force when Damir merges
| # | Rule |
|---|---|
| #2876 🟡 | Delete account names the wallet in it, id, lt, cn, ja too; the English changed in #545 and five drafts did not. 31 danger keys have no draft in the same five languages (listed). |
| #2877 🟡 | 588 danger texts read per language, 40 wrong ones corrected, 35 listed ("ban" = "block" in es, fr, ja, sr, and in id, lt, sl); `pins-revfix1` d4 goes red when the English of Delete account changes. |
| #2878 🟡 | The review of `revfix1`. |

### The text batch (`texts1`, 2026-12-25, #2921–#2923, L446, no packet) — in force when Damir merges
| # | Rule |
|---|---|
| #2921 🟡 | 385 corrected or new texts in 13 languages, each by one writer and one fresh reader; `pins-texts1`; `README.md` says how to send a correction. |
| #2922 🟡 | "Ban" has its own word in es, fr, ja, sr, id, lt, sl, never the word for "block". |
| #2923 🟡 | Open: 40 texts that need `NO_REUSE` in `build-locales.mjs`; fourteen more keys in English in it, id, lt, cn, ja; the review. |

### Agent chats, batch 1 (`ag1`, 2026-12-24 and 25, #2901–#2911, L444–L445, packet P161) — in force at the merge
| Row | Text |
|---|---|
| #2901 🟡 | The verb `ixian:agentchat:on\|off`, two preferences per contact, `setAgentChat`, the switch `AgentLook`. |
| #2902 🟡 | The claim `spixi.agent.1` is the contact's own word; only an approved normal contact; the switch by hand (who has it: #2909). |
| #2903 🟡 | The look: soft bubbles, no pattern, one new colour value; own messages and cards as today (on the default colours: #2911). |
| #2904 🟡 | The robot head, "Agent · Online", when "Offline" is known, the filter, the question. |
| #2905 🟡 | The style file `spixi.agent.css`; hooks only in the pages. |
| #2906 🟡 | The page measures; `INDEX_KB_CEIL` 715 → 716. |
| #2907 🟡 | The chat links only the art rules that it uses (−13,542 characters), with an executed proof. |
| #2908 🟡 | What is not in the batch; two open points. |
| #2909 🟡 | The switch row only for a contact that says it is an agent, or for an agent chat; `on` needs the claim. |
| #2910 🟡 | "Offline" after 150 s with no sighting, one constant with the green dot (was 300 s in #2904). |
| #2911 🟡 | The look "Calm": pale own bubbles and a near white or near black canvas, on the default colours only. |

### Agent chats, batch 3 (`ag2`, 2026-12-26, #2981–#2989, L450–L451, packet P164) — in force at the merge
| Row | Text |
|---|---|
| #2981 🟡 | The formatting of an agent's answer: a closed subset, the module `agent-format.js`, received texts of an agent chat only. |
| #2982 🟡 | The switch `AgentFormat`; the third argument `"1"` of `setAgentChat`. |
| #2983 🟡 | A link by label stays text; only a written address is a link. |
| #2984 🟡 | No "edited" on a received text of an agent chat. |
| #2985 🟡 | A growing answer changes its own row only; the measures. |
| #2986 🟡 | The look "Framed"; the sizes of the page and the sheet. |
| #2987 🟡 | What is not in the batch; what the list, a quote and the search show. |
| #2988 ⛔ | The formatting stopped at review round 4 (superseded by #2989). |
| #2989 🟡 | A line with a web address is read as in a normal chat: its links, marks and code; the frame stays. |

### Review fix 4 (`revfix4`, 2026-12-26, #3051–#3054, L457, no packet) — in force at the merge
| Row | Text |
|---|---|
| #3051 🟡 | The app's notice needs its own row; an update of a row that is not there draws nothing (one exception in an agent chat); one payment, one card: which request may stand for which payment (`txView`). |
| #3052 🟡 | A sent text is held until the app answers; `ixian:cdping` decides that a send was refused, so it may not be removed; `clearInput` empties nothing. |
| #3053 🟡 | At most 200 format marks in a text of more than 4,096 characters. |
| #3054 🟡 | No address for a nickname in the payment sheet; the rename back; "New payment message"; the review. |

### Review fix 2 (`revfix2`, 2026-12-25, #2886–#2889, L442–L443, packet P160) — in force when Damir merges
| # | Rule |
|---|---|
| #2886 | The proof: both findings in the app lock hold from the source; the Windows device check is the card W-LOCK-OLD. |
| #2887 | The in-place lock takes the keyboard; the pages under it take no key; the focus goes back at the close (beside #230). |
| #2888 | A lock that was not shown is tried again (5 times, 1 s apart); the cover stays while the app counts as locked (beside #438, #507). |
| #2889 | The review. |

### Agent chats, batch 4 (`ag3`, 2026-12-27, #2996–#3002, L452, packet P165) — in force at the merge
| Row | Text |
|---|---|
| #2996 🟡 | Which kind of field a chat has is one answer: the form of the composer; one text element for all. |
| #2997 🟡 | The look of the agent field; its limits stand in `agent.css` (7 and 12 lines, at most half of the free height). |
| #2998 🟡 | The large form: who makes it large and small; Back, Escape, Enter; the log. |
| #2999 🟡 | The switch `AgentField`; the fourth argument of `setAgentChat`. |
| #3000 🟡 | The measures; what is not in the batch. |
| #3001 🟡 | 4 px of space on each side of an agent's bubbles (replaces "from edge to edge" of #2903). |
| #3002 🟡 | A hover for Copy, the line after the question and the tools of the agent field; pressed stays stronger. |

### Mini app bridge (`revfix7`, 2026-12-26, #3031–#3033, L455, packet P167) — in force when Damir merges
| # | Rule |
|---|---|
| #3031 | How each platform names the main page of a mini app. |
| #3032 | The mini app bridge listens to the main page only; local files load as before; our own pages are never refused. |
| #3033 | The review. |

### Review fix 3 (`revfix3`, 2026-12-26, #3041–#3044, L456, packet P168) — in force when Damir merges
| # | Rule |
|---|---|
| #3041 | The proof: the three findings hold, by a run of the real pages and the real Ixian-Core on the tree before the batch. |
| #3042 | Create and Restore over an account that is not opened ask first and put its files aside, all or nothing (beside #1297, #1303). |
| #3043 | A password change is confirmed from the file on the disk; a backup that failed says so; the contacts folder is made on the one way to Home. |
| #3044 | The review. |

### Review fix 10 (`revfix10`, 2026-12-26, #3081–#3084, L458, packet P170) — in force when Damir merges
| # | Rule |
|---|---|
| #3081 | The proof: a failed save could store a date, a new account showed the old one's date; the button says "Backed up" at each tap. |
| #3082 | The date of a backup is stored only for a file that the app saw written, or after a yes (beside #1245 H-13). |
| #3083 | A new account has no date; iPhone and Mac leave the names of the Android list out of the system backup (beside #912, #1281); Android 7 is the lowest version. |
| #3084 | The review. |

### Push freeze (`pushfreeze`, 2026-12-26 / 27, #3091–#3097, L459, packet P171) — in force when Damir merges
| # | Rule |
|---|---|
| #3091 | The proof: Android waited for the push SDK on the main thread and under the node's start lock as long as the line gave no answer. |
| #3092 | Every call into the push SDK of Android runs on one worker thread; the handlers and `ConsentRequired` stay in the Application (beside #493). |
| #3093 | "Send log" = one zip with every part. Its first half (OneSignal .NET 6.2.5) is superseded by #3095. |
| #3094 | The review. |
| #3095 | The push package stays OneSignal .NET 6.1.9; a newer one only by a new ruling (ruling 3105). |
| #3096 | The proof for the old package: the worker alone frees the main thread; a see-through screen of the SDK can still cover the app on a dead line (🟡 a question). |
| #3097 | The review of the second push. |

### Small privacy points (`revfix12`, 2026-12-27, #3121–#3124, L460, packet P172) — in force when Damir merges
| # | Rule |
|---|---|
| #3121 | A chat counts as read when it was on the screen, with the app in front and no lock (beside #1166 B2, #619, #225). |
| #3122 | What goes with a chat, a contact or the account: prepared photos, kept recordings, the lists in memory, two cache folders of Android. |
| #3123 | Five small ones: log lines, the cover of a paused app, names in native questions, the camera of the iPhone, the size of a picture. |
| #3124 | The review. |

### Chat bubbles, first part (`bub1`, 2026-12-27, #3131–#3134, L461, no packet) — in force at the merge
| Row | Text |
|---|---|
| #3131 🟡 | The look of eight bubbles; one round button, one ring, one face with a circle, for all; no tap does another thing. |
| #3132 🟡 | The words of a file on its way; a GIF names its site and asks no server before the tap; the cover of an app invite; the square of a photo that waits. |
| #3133 🟡 | Three dots beside a message on the computer, in place of the Reply arrow. |
| #3134 🟡 | The quote on a wash of the person's colour; a darker box on eight colours of my own bubble; the review. |

### Slow sync (`syncfix`, 2026-12-27, #3151–#3153, L463, packet P175) — in force when Damir merges
| # | Rule |
|---|---|
| #3151 | The search for a payment's proof starts at the block that the packet names, only with the proof of that block that fits its header, with one step back; switch `flagProofStart`. |
| #3152 | `Node.stop()`: the packets end, then the headers close, then the wallet list; the network last. |
| #3153 | The review. |

### Merge train 8 (`train8`, 2026-12-27, #3161–#3164, L464, no packet) — in force when Damir merges
| # | Rule |
|---|---|
| #3161 | Ten review fixes in `work/train8`: the order, the heads, the numbers. |
| #3162 | The joins: `SpixiFlags.cs`, `lt-lt.txt`, the re-based pin values; what is done two ways is listed, not rewritten. |
| #3163 | One walk: 22 cards in eight parts; no check dropped; two batches' steps are private. |
| #3164 | The review, and the rulings 2861, 2872 (4), 3105, 3108. |

### Push fixes (`pushfix`, 2026-12-27, #3171–#3174, L465, packet P176) — in force when Damir merges
| # | Rule |
|---|---|
| #3171 | OneSignal .NET 6.2.3 with our own fixes (replaces #3095): the SDK starts only with an account; Spixi asks for the notification permission itself. |
| #3172 | Delete account: a positive mark hides the pushes; Android signs the phone off through the SDK's own list; the iPhone does not; the next account signs on again. |
| #3173 | The privacy policy says what push does; two parts wait for a lawyer. |
| #3174 | The review. |

### Two small ones: the theme after a start with no screen, the shape of a proof packet (`small1`, 2026-12-27, #3181–#3183, L466, packet P177) — in force when Damir merges
| # | Rule |
|---|---|
| #3181 | Android: `MainActivity.OnCreate` lets MAUI read the theme of the phone again before the views are made; the documents are made again only when the theme changed. Closes #1311 (a) for Android. |
| #3182 | A proof packet with a wrong shape is dropped before Ixian-Core and before `ProofStart`: one look, no switch. |
| #3183 | The review. |

### Merge train 9 (`train9`, 2026-12-27, #3221–#3224, L468, no packet) — in force when Damir merges
| # | Rule |
|---|---|
| #3221 | `bub1` and `ag3` on `work/train8`: the order, the heads, the numbers. |
| #3222 | The joins: `SpixiFlags.cs`, the drafts, the three pin values; the quote and the three dots in an agent chat. |
| #3223 | One walk: 13 cards in four parts; no check dropped. |
| #3224 | The review. |

### The answer to a payment request (`revfix13`, 2026-12-27, #3231–#3233, L469, packet P179) — in force when Damir merges
| # | Rule |
|---|---|
| #3231 | A request that was paid or declined keeps its answer in each order with a load; one home for the answer (`SPayments.answerRequest`), one rule for the row (`ArrivalGuard.change`). |
| #3232 | From the start of a send on, a throw says "check your wallet activity"; a request takes the payment that Core queued as its answer, never one that is not known. |
| #3233 | The review. |

### Merge train 10 (`train10`, 2026-12-27, #3281–#3285, L472, no packet) — in force when Damir merges
| # | Rule |
|---|---|
| #3281 | `small1`, `revfix13` and `pushfix` on `work/train9`: the order, the heads, the numbers; what is not in it. |
| #3282 | The joins; one statement for `ArrivalGuard.change` was tried and left out, with the reason. |
| #3283 | One walk: 14 cards in five parts within 90 minutes, a spare part that the merge does not need; no check dropped. |
| #3284 | The review. |
| #3285 | The iPhone notification extension compiles with the push package 6.2.3: one test before OneSignal is asked. |

### The pages: keys, looks, signs (`pages1`, 2026-12-27, #3251–#3254, L471, no packet) — in force at the merge
| # | Rule |
|---|---|
| #3251 | `coverPage` for a panel over a page; `live-region.js` for a new message; the log is no live region. |
| #3252 | The dark inks, `u-hover`, long words in calls and dialogs, Copy on every code block. |
| #3253 | A sign says only what is so; a sent request ends on the Chats list. |
| #3254 | The review; one walk of 14 cards. |
| #2931 | The join of train 10 and `pages1` in `work/agt`. |
| #2932 | Every message of a 1:1 chat has a place: one function for "seen now", one for "which thread opens". |
| #2933 | The list of the threads: 200, a file beside Core's folder. |
| #2934 | Threads in an agent chat; the title and the panel; where new words go. |
| #2935 | Which message is the last one of a chat; the 120 seconds. |
| #2936 | Where a patch was the better choice. |
| #2937 | Older pins read the files without the hooks of the threads. |
| #2938 | The review; one walk with `pages1`. |

### Small mends before the launch (`small2`, 2026-12-28, #3241–#3247, L470, P180) — in force at the merge
| # | Rule |
|---|---|
| #3241 | Leaving waits for no request, the end of the node 1 s at most; a message is on the disk or still on the push server. |
| #3242 | The Save of the photo viewer says when it failed. |
| #3243 | Account gets the theme when it opens; Android makes the documents again after a pushed theme. |
| #3244 | "Requested" after the answer; one body for a payment request. |
| #3245 | `ArrivalGuard.change`, the growing answer, tests that wait for the page. |
| #3246 | A message is fetched only when the node can take it; a push that wakes the app posts our own row first. |
| #3247 | The review. |

### The font of the phone, and welcome screen 1 (`look1`, 2026-12-28, #3291–#3296, L473, packet P182) — in force when Damir merges
| # | Rule |
|---|---|
| #3291 | Android 12+: our pages show the phone's own text font; one class asks Android, one line gives it to a page; any doubt = no change; switch `flagPhoneFont`. |
| #3292 | A page loads it from `file:` with a preload and `font-display: optional`: never no text, never a jump; the metrics of Roboto stay. |
| #3293 | Welcome screen 1: the picked colours; screens 2 to 4 as they were; what was seen and not mended. |
| #3294 | The review. |
| #3295 | "Is it Roboto?" is asked of the file that was drawn, not of the answer for `sans-serif`; the log of a test build says why, and if the first page paints with the font. |
| #3296 | The review and the numbers of #3295. |

### Merge train 11 (`train11`, 2026-12-28, #3301–#3304, L474, no packet) — in force when Damir merges
| # | Rule |
|---|---|
| #3301 | `work/agt` (with `pages1`), the mend of the iPhone extension and `look1` in one branch: seventeen Developer rows, 74 switches; which values were made again. |
| #3302 | One walk: 16 cards in five parts, about 94 minutes; what a browser has measured stands in the spare part; the Windows build is a step of the script. |
| #3303 | The review. |
| #3304 | The missing `using SPIXI.Meta;` in `UIHelpers.cs`, and a row of the smoke that sees a type of that namespace out of sight. |

### "Working" and Stop in an agent chat (`ag4`, 2026-12-28, #3213–#3220, L467, packet P178) — in force when Damir merges
| # | Rule |
|---|---|
| #3213 | One receiver for the packets of an agent: whose, how large, which form, how often; it changes a line and a row, nothing else. |
| #3214 | "Working · label": when it comes and goes; the row of the chats list; one word for a screen reader. |
| #3215 | Stop is the round button; a text gives Send back; two rules against a wrong tap. |
| #3216 | What stays of a stop, and why it does not stay after a restart. |
| #3217 | A message waits while its thread stops; where, and when it goes out. |
| #3218 | `mode` at each open; the switch `flagAgentWork`; why its class does not stand in `SpixiFlags.cs`. |
| #3219 | The question and the help of the switch say what is there. |
| #3220 | The review. |

### Texts that were not true (`revfix8`, 2026-12-28, #3311–#3314, L475, packet P183) — in force when Damir merges
| # | Rule |
|---|---|
| #3311 | A text says only what holds in each case in which the code shows it; the table old / new is in the walk sheet. |
| #3312 | The owner of a group reads that a leave removes it for all: `SContacts.amOwner`, the kind `owner` of `addChat`; "Public room" for a bot room. |
| #3313 | "Cancel handshake" and the rule on a password with the nickname are gone; four keys more take no native text. |
| #3314 | The review. |

### Read when the user can look; whose a file is; the start; the Mac's notices (`revfix6`, 2026-12-28, #3321–#3324, L476, packet P184) — in force when Damir merges
| # | Rule |
|---|---|
| #3321 | One question, `seesNow`: the count, the notification, the sound, the mark and the receipt ask it each time; it goes on from #3121; switch `flagSeenNow`. |
| #3322 | A received file belongs to the message that wrote its name last, whatever its size is now. |
| #3323 | Windows: the page files are compared by their bytes at each start. The Mac: only the notices of a chat that was read go. |
| #3324 | The review. |

### A mute without the contact list, the files of an account, a held text and its thread (`revfix14`, 2026-12-28, #3331–#3334, L477, packet P185) — in force when Damir merges
| # | Rule |
|---|---|
| #3331 | A push in a process that never loaded the contact list asks the stored mute of the sender; a group message of a muted person is silent there too (ruling 3277). |
| #3332 | One table of files: Delete account × Create over × Restore over; Core's copies of the wallet file go after it, or aside with it. |
| #3333 | A held text belongs to its channel and is no draft in the chats list; a group name and an app address go out encoded; one English sentence. |
| #3334 | The review. |

### Clean C# for the reviewer: the first files (`clean1`, 2026-12-28, #3341–#3343, L478, packet P186) — in force when Damir merges
| # | Rule |
|---|---|
| #3341 | Two kinds of commits, never mixed: WORDS (comments; the token proof) and CODE (a table of before against now). `SPeerRows`; the work of 18 words of `ContactDetails` in named methods; the alert of a failed backup ends after 15 minutes. |
| #3342 | 🟡 A dispatcher stays a chain: a table of words breaks the verb contract check. The pin `a-chain` holds the link from each word to its method. |
| #3343 | The review. |

### Merge train 12 (`train12`, 2026-12-29, #3371–#3374, L479, no packet) — in force when Damir merges
| # | Rule |
|---|---|
| #3371 | `small2`, `revfix8`, `revfix14`, `look1b`, `ag4`, `clean1`, `revfix6` in one branch on train 11: nineteen Developer rows, 76 switches; two calls in `SFileOwners.cs` follow a function that moved. |
| #3372 | No page limit is raised: history comments leave `home.html`; two comment sentences of `clean1`. |
| #3373 | One walk: 16 cards in five parts, about 95 minutes. |
| #3374 | The review. |

### Bubbles 2: the album, the photo in full screen (`bub2`, 2026-12-29, #3141–#3144, L462, packet P174) — in force when Damir merges
| # | Rule |
|---|---|
| #3141 | 🟡 An album has its size from the first photo on (120 s, live only, switch `flagD2AlbumGeo`); one button, then one ring. |
| #3142 | 🟡 The photo in full screen: each action names the photo on the screen; Android 10+ saves into the gallery album "Spixi"; Android 9 and older: one photo with "Save as", "Share all"; iPhone: Share only. |
| #3143 | Event lines with a face; agent answers in line with the message field; colours of the attach sheet; an own block of code in the chats list; the menu clear of its button; a reaction makes no card narrower. |
| #3144 | The review. |

### The pictures of the contacts after a restore; the name of a member in a private group (`avatarheal`, 2026-12-29, #2971–#2974, L449, packet P163) — in force when Damir merges
| # | Rule |
|---|---|
| #2971 | One time after the restore of an account backup the app asks each approved 1:1 contact for his picture, one in a pass of the node's loop; a chat with no picture asks at most one time a day. Switch `flagAvatarHeal`. |
| #2972 | 🟡 The own picture goes only to a contact who answered: Core repeats a message without a receipt every 2.5 seconds. |
| #2973 | A name with the shape of an address is no name, on reading in a private group that shows its members, and in `createGroup`. |
| #2974 | The review. |

### smooth1 (2026-12-29, #3391–#3394, L481, no packet) — in force when Damir merges
| # | Rule |
|---|---|
| #3391 | 🟡 The format bar that rises with the field is not in the branch: stopped after the last review round. |
| #3392 | One function for a part that opens in its place (`unfold.js`); the tapped row stays as far as the page can scroll. |
| #3393 | The names of all lists: weight 500 (the token and the exceptions: replaced by #3671). Digits of one width only where a number runs or is typed: one rule in `base.css`. |
| #3394 | The review. |

### The list of threads and channels (`selector2`, 2026-12-29, #3441–#3443, L486, no packet) — in force when Damir merges
| # | Rule |
|---|---|
| #3441 | 🟡 The bar opens: one list (`title-panel.js`) for threads and channels; phone: bar and list are one piece; computer: a card. |
| #3442 | 🟡 First page of a thread, no security notice in a thread; the line about the main chat waits until the page is seen; "App invite"; the torch; 12 agent texts. |
| #3443 | The review. |

### Clean C# for the reviewer: Settings and Backup (`clean8`, 2026-12-29, #3421–#3423, L484, no packet) — in force when Damir merges
| # | Rule |
|---|---|
| #3421 | Comments of `SettingsPage` say what, why and the one warning; the work of 8 words of its `onNavigating` in named methods (the chain stays); `backupAccount()` answers one of three words, no flag. |
| #3422 | 🟡 `ixian:changepass:` and the branches with a `return` stay in the chain. The proofs: `dispatch-run --class SettingsPage`, `backup-run`, pin `pins-clean8/a-chain`. A refused backup has no walk step. |
| #3423 | The review. |

### Clean C# for the reviewer: the comments of `SpixiContentPage.cs` (`clean2`, 2026-12-29, #3401–#3402, L482, no packet) — in force when Damir merges
| # | Rule |
|---|---|
| #3401 | Comments only, proved by the token stream; a map at the class head; six smoke rows read code (or the new words) in place of history comments; three review rounds, 1 MINOR and 2 NIT recorded. |
| #3402 | A fourth review round by Damir's word in the work session: the three recorded sentences are mended; the round is clean, one NIT recorded. |

### Clean C# for the reviewer: the start, the lock and `App` (`clean3`, 2026-12-29, #3411–#3412, L483, no packet) — in force when Damir merges
| # | Rule |
|---|---|
| #3411 | WORDS only: the comments of `LaunchPage*`, `LockPage` and `App.xaml.cs` say what and why; each latch says when it is set and cleared; the warnings of the lock, the password parses and the restore stay. The token proof for each commit. Hashes and neighbour lines of three pins have their new words. |
| #3412 | The review. |

### Clean C# for the reviewer: four shared files and ten pages (`clean4`, 2026-12-29, #3381, L480, no packet) — in force when Damir merges
| # | Rule |
|---|---|
| #3381 | WORDS only: the comments of `Utils.cs`, `iOSWebViewHandler.cs`, `WebViewRenderer.cs`, `VoIPManager.cs` and ten pages say what and why; the token proof for each commit. Four hashes that hold comments have one new value; the words that a pin or `gate-diff` reads are kept. The review. |

### Clean C# for the reviewer: comments of the small files (`clean6`, 2026-12-29, #3431–#3432, L485, no packet) — in force when Damir merges

| Row | What it rules |
|---|---|
| #3431 | Comments only, 100 files of `Utils`, `Meta`, `Network`, `Data`, `MiniApps`, `VoIP`, `Interfaces`; the token proof; what is not done and why. |
| #3432 | The review: four rounds, 2 → 1 → 0 → 0 MAJOR; 2 MINOR and 2 NIT of the last round recorded; the cost. |

### Clean C# for the reviewer: the comments of `HomePage.xaml.cs` (`clean9`, 2026-12-29, #3451–#3452, L487, no packet) — in force when Damir merges
| # | Rule |
|---|---|
| #3451 | Comments only, proved by the token stream; a map at the class head; the nine hook lines and three comments that a check reads keep their words; two checks read code in place of a comment word. |
| #3452 | The review: clean at round 4 (MAJOR 1, 0, 0, 0); three NIT recorded. |

### Clean C# for the reviewer: the comments of the chat page (`clean10`, 2026-12-29, #3461–#3462, L488, no packet) — in force when Damir merges
| # | Rule |
|---|---|
| #3461 | The comments of `SingleChatPage.xaml.cs` say what, why and the one warning; a map of the file; no code token changed; hook lines and one file-write tail are not touched; pins that read comment words have new anchors. |
| #3462 | The review: CLEAN at round 4; cost over the target. |

### Merge train 13 (`train13`, 2026-12-30, #3471–#3474, L489, no packet) — in force when Damir merges
| # | Rule |
|---|---|
| #3471 | `bub2`, `avatarheal`, `smooth1`, `selector2`, `clean8`, `clean2`, `clean3`, `clean4`, `clean6`, `clean9`, `clean10` in one branch on train 12: 21 Developer rows, 78 switches; no line of C# code by the train. |
| #3472 | The leftovers of `u-tabular`, the recorded comment words, the test tools, the values; no limit raised. |
| #3473 | One walk: 16 cards in five parts, about 85 minutes; it takes W-NEW and W-PASS of train 10 with it. |
| #3474 | The review. |

### Clean C# for the reviewer: the comments of `Platforms/`, `Spixi-PushService/` and twelve shared files (`clean11`, 2026-12-30, #3481–#3482, L490, no packet) — in force when Damir merges
| # | Rule |
|---|---|
| #3481 | Comments only, proved by the token stream; the same function in several platform files has the same words, the one difference in its own sentence; two tails that a check reads keep their words. |
| #3482 | The review: clean at round 3 (MAJOR 5, 1, 0); two NIT recorded. |

### revfix15 (2026-12-30, #3491–#3494, L491, P187) — in force when Damir merges
| # | Rule |
|---|---|
| #3491 | Windows: one function says who has the keys under a lock; the state is read again when the lock's page has loaded, a modal page went, the window became active. |
| #3492 | Delete account empties `Chats`, `Voice`, `AppsStorage` and pauses the two client managers. |
| #3493 | iPhone and Mac: one rule for a notice; a row of the push provider counts all chats that its writer can have written in. |
| #3494 | The name rule in every private group; the declined invites are local only; the message that declines a call waits like a typed one. The review. |

### Two mends after the walk of train 13 (`walkfix13`, 2026-12-30, #3501–#3503, L492, no packet) — in force when Damir merges
| # | Rule |
|---|---|
| #3501 | The automatic download of photos asks its own setting only; "Load pictures and GIFs" is about pictures from the web; a new or restored account starts with both off. |
| #3502 | Computer: the menu of a message taller than the window stands beside the three dots or the pointer; everything else as before. |
| #3503 | The review. |

### Clean styles for the reviewer: the comments of `src/styles` (`cleancss`, 2026-12-30, #3511–#3513, L493, no packet) — in force when Damir merges
| # | Rule |
|---|---|
| #3511 | Comments only, all CSS files; the proof is `scripts/quality/css-equal.mjs`; dead rules stay; generated words change in the generator. |
| #3512 | 🟡 The size claim of the lean package: 15 %, was 25 %. |
| #3513 | The review: two rounds, 0 MAJOR; the last points mended in the words of the reader. |

### One rule for the shown name, three small points (`scanfix`, 2026-12-30, #3521–#3524, L494, no packet) — in force when Damir merges
| # | Rule |
|---|---|
| #3521 | `realNick` (pages) and `MemberNameRule.shown` (C#) say which text may stand as the name of a contact; without one: his own address, cut in the middle. |
| #3522 | A room row has a sender only with a real name; a payment joins its contact by the address, or by the nickname of one person. |
| #3523 | Text size 12 to 24 px everywhere; the chips "Unread", "Groups", "Agents" count what the list marks as unread, muted chats too; a picked file is read to its end. |
| #3524 | The review. |

### Double blocks of the chat page became one (`lean2`, 2026-12-30, #3531–#3533, L495, no packet) — in force when Damir merges
| # | Rule |
|---|---|
| #3531 | One function each for: a failed send taken back, the message of a payment verb, the hex test of the two media verbs, the first bytes of a file, the same id, the rail pane. Members with no caller are gone. The behaviour is the same. |
| #3532 | Stay: `kickUser` / `banUser` of the context action and `setOnlineStatus` (inherited lines); the request test in `HomePage`. |
| #3533 | The review. |

### One file for the iPhone and the Mac: player, clipboard image, thumbnail (`lean5`, 2026-12-30, #3541–#3542, L496, no packet) — in force when Damir merges
| # | Rule |
|---|---|
| #3541 | The Mac compiles `SAudioPlayer.cs`, `SClipboardImage.cs` and `SThumbnail.cs` of `Platforms/iOS`; a change of one of them changes both; the checks ask that the Mac compiles the iPhone file. |
| #3542 | The review. |

### Clean C# for the reviewer: the comments of `Node`, `SpixiFlags` and `StreamProcessor` (`clean13`, 2026-12-30, #3551–#3552, L497, no packet) — in force when Damir merges
| # | Rule |
|---|---|
| #3551 | The comments of the three files say what, why and the one warning; each switch says what ON and OFF do; no code token changed; the hook lines and the log words are not touched; two block anchors of the pins moved with their comments. |
| #3552 | The review: the rounds and the verdict are in the brief § 5. |

### Merge train 14 (`train14`, 2026-12-31, #3561–#3565, L498, no packet) — in force when Damir merges
| # | Rule |
|---|---|
| #3561 | `walkfix13`, `revfix15`, `lean5`, `clean11`, `cleancss`, `lean2`, `clean13`, `scanfix` in one branch on train 13; the word batches are equal token for token. |
| #3562 | One name rule in C#: `MemberNameRule.shown`, for members, contacts, notices and questions; `realNick` in the pages. |
| #3563 | The lean package has a size limit of its own (3,600,000 bytes); the CI gives the smoke 150 minutes. |
| #3564 | One walk: 12 cards in five parts, about 65 minutes. |
| #3565 | The review. |

### A payment shows what the other person gets, its fee and the address (`feefix`, 2026-12-31, #3571–#3575, L499, no packet) — in force when Damir merges
| # | Rule |
|---|---|
| #3571 | `PaymentAmounts` gives the amount and the fee of a payment to the wallet, the chat, Contact details and the question of a tip; for display only. |
| #3572 | `addPaymentActivity` ends with the address of the other side and the fee; the wallet page joins the contact by the address; `dressTx` is the one place of the mask. |
| #3573 | 🟡 `Node.startBlockTime` belongs to one start height and is 0 for another one; its day stands on our own note. |
| #3574 | `selectTab` of the home page refuses a tab without a view. |
| #3575 | The review. |

### Lean 1 (`lean1`, 2026-12-31, #3581–#3584, L500, no packet) — in force when Damir merges
| # | Rule |
|---|---|
| #3581 | Dead code of the pages goes: about 1,340 script lines and 480 style lines less. |
| #3582 | A chats row on a phone: name 16 / 26, message line 15 / 22, 76 high; a desktop as before. |
| #3583 | An empty nickname brings the contact's own name back. |
| #3584 | Background None, Dunes (default), Contours; the date floats while the user scrolls. |

### Double blocks outside the chat became one (`lean3`, 2026-12-31, #3591–#3593, no lesson, no packet) — in force after the merge
| # | Rule |
|---|---|
| #3591 | One function each for: the file name of a download word, Back of the Downloads page, the sender and the path of a received file, a dropped photo tile, the header picture of an open chat, one row of the chats list, the Android insets. The behaviour is the same. |
| #3592 | A text with signs counts as an address only with digits in two places (and a small and a capital letter); the lower limit is 40 in the pages and in C#. |
| #3593 | The review. |

### Address, payment details, Missing a payment, Declined requests (`lastpolish`, 2026-12-31, #3601–#3604, L502, no packet) — in force when Damir merges
| # | Rule |
|---|---|
| #3601 | One look for three sheets: `openSoftSheet`, class `c-sheet--soft`; no other sheet changes. |
| #3602 | What each sheet says; hidden amounts show no unit, no fee, no name; a failed copy shows the whole value. |
| #3603 | Declined requests: the shared empty state, "Allow again", no native question. |
| #3604 | `scripts/lib/page-styles.mjs` links the stylesheet into four pages, until the join moves the lines into the shells. **Done by #3632.** |

### Join 15 (`join15`, 2026-12-31, #3631–#3634, L503, no packet) — in force when Damir merges
| # | Rule |
|---|---|
| #3631 | `feefix`, `lean3`, `lean1`, `lastpolish` in `work/join15`; `lean4` starts from it, one walk after it. |
| #3632 | The pages link the stylesheet of the soft sheets themselves (#3604 ends); style rules without a user are out; the floating date looks once more behind the last event. |
| #3633 | The walk is a draft: 10 cards, about 40 minutes. |
| #3634 | The review. |

### Lean 4 (`lean4`, 2027-01-01, #3641–#3644, L504, no packet) — in force when Damir merges
| # | Rule |
|---|---|
| #3641 | Blocks that the pages had two or more times are one: money, one-shot control, bubble parts, the start ring, `chat.html`, `home.html`, settings; C# `SMemberName.orContact`. |
| #3642 | No new row in the smoke; the checks follow the code with the same rule. |
| #3643 | Train 15: one walk, 12 cards, about 52 minutes, and a spare measurement of a call with a locked phone. |
| #3644 | The review. |

### Clean comments for the reviewer: `src/components` and `src/bridge` (`clean14`, 2027-01-01, #3651–#3653, L505, no packet) — in force after the merge
| # | Rule |
|---|---|
| #3651 | Comments only; the proof is `scripts/quality/js-equal.mjs`; code without a user stays; `qr.js` and generated files stay. |
| #3652 | The packed bundle has a limit in bytes, not a share of the tree; the checks that read a comment follow with the same rule. |
| #3653 | The review: three rounds, 0 MAJOR. |

### Clean 15 (`clean15`, 2027-01-01, #3661–#3663, L506, no packet) — in force after the merge
| # | Rule |
|---|---|
| #3661 | Comments only, all 18 pages of `src/shells`; the proof is `scripts/quality/html-equal.mjs`; dead code stays. |
| #3662 | Checks that read words of old comments read the code or the new words, with the same rule; 8884 stays. |
| #3663 | The review. |

### Calm 1 (`calm1`, 2027-01-01, #3671–#3674, L507, no packet) — in force after the merge
| # | Rule |
|---|---|
| #3671 | Every text has weight 400 or 500 (`--font-weight-medium`); only the word Spixi, bold that a person or an agent wrote, and drawings are heavier. No role tokens for a weight. |
| #3672 | An unread chat shows by the full ink of its message line, its blue time and its number. |
| #3673 | No state shows by weight alone; the white titles on a picture have a shade round the letters. |
| #3674 | `pins-calm1/a-weights` holds the rule; the review. |

### Spixi Next (`next1`, 2027-01-01, #3681–#3684, L508, P188) — in force after the merge
| # | Rule |
|---|---|
| #3681 | `-p:SpixiNext=true` builds a second app, `com.ixilabs.spixi.next`, for Android and Windows; without it nothing changes. |
| #3682 | On Windows the two apps share no folder, no settings and no window key; the manifest of its own does that, not the app id. |
| #3683 | Spixi Next does not follow the app of the stores: no update check, no question for a rating, its own Play page. The icon is one word. |
| #3684 | The script `scripts/device/spixi-next.ps1`, and the review. |

### One row for one message (`onerow1`, 2027-01-01, #3691–#3694, L509, no packet) — in force after the merge
| # | Rule |
|---|---|
| #3691 | A change of one chat is one push of its row (`UIHelpers.rowLive`, `ChatRowRule`); the directory or many rows: the whole list. The table of the places is in the handoff. |
| #3692 | `patchChatRows` moves one row and keeps every other element; anything else draws the list. |
| #3693 | Chat info sends a value only when its document has another one (`SentValues`, `transactionChanges`); the photo cache removes the oldest entry. |
| #3694 | The review. |

### Train 16 (`train16`, 2027-01-01, #3701–#3704, L510, no packet) — in force after the merge
| # | Rule |
|---|---|
| #3701 | `next1`, `clean14` with `onerow1`, `clean15`, `calm1` in `work/train16`; one build, one walk. |
| #3702 | Comments follow the joined code and name no other product; old reference pictures are gone. |
| #3703 | One walk, 7 cards, about 32 minutes; Spixi Next is walked later. |
| #3704 | The review. |

### Spixi Next on the iPhone (`next2`, 2027-01-02, #3731–#3734, L513, P189) — in force after the merge
| # | Rule |
|---|---|
| #3731 | One OneSignal app cannot push to two iPhone apps; Spixi Next on the iPhone works with no push until there is a second one. |
| #3732 | The ids, the group and the signing stand in `SpixiNext.targets`; the app and the extension read it; the push gate takes its group from the Info.plist. |
| #3733 | The package for TestFlight, the privacy manifest, the script for the Mac; the export question is not answered in the package. |
| #3734 | The review. |
