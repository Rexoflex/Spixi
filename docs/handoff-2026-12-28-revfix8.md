# Handoff — revfix8, 2026-12-28

## 0 · State
- `work/revfix8` on `work/train11` @ `94388f93`. DECISIONS #3311–#3314 (#3315–#3320 stay empty) · L475 · packet P183. No verb, no switch, no change in Ixian-Core.
- **C# UNCOMPILED by the app's project:** `SContacts.cs`, `SafetyRules.cs`, `SConfirm.cs`, `ContactDetails.xaml.cs`, `SingleChatPage.xaml.cs`, `HomePage.xaml.cs`, `LaunchPage.xaml.cs`. `SafetyRules.cs` compiles and runs in the C# harness.
- Numbers: @@SMOKE@@ · CSH `pass=1521 fail=0` (values changed, no new test) · app C# code lines 68,294 (−9) · switches 74.

## 1 · What is in
| Part | Where | Row |
|---|---|---|
| 18 English texts that were not true, 13 languages, "Too many members", 13 texts that were English in five languages | code fallbacks, `src/strings/draft/`, `Resources/Raw/lang/`; the table: `docs/walk-revfix8.md` | #3311 |
| The owner of a group; the notice of a public room | `SContacts.amOwner`, `rowKind`; `home.html` `addChat`; `chat.html` `noticeKind()` | #3312, P183 |
| "Cancel handshake", the password rule, `NO_REUSE` | `chats-row-menu.js`, `chats-shell.js`, `launch-shell.js`, `build-locales.mjs` | #3313 |

## 2 · Tests
- `scripts/pins-revfix8/`: `a-texts.mjs` (8 rows: no old text stands in a language, all new ones are there, the ways to a page have its name, the claims, the C# places as source text) and `b-pages.mjs` (6 rows, the built pages) in the smoke; `breaks.mjs` (37 breaks) and `layout.mjs` (14 languages, 320 px, Chromium) by hand. `old-texts.json` holds the 305 old texts.
- Values made again, no rule changed: 13 older pin modules, 9 rows of `smoke-test.mjs`, the ring fixture of `pins-on1`.

## 3 · For the join
- New keys of the dictionary stand in one block after `leaveBody` in each draft; native keys in one block after `safety-confirm-leave-text`. The keys of `small2` and `ag4` were not touched. The joined tree makes `src/strings/*`, the bundles and the pages again (bundle BEFORE shells).
- Hashes that a second batch can move too: the 14 language files in `pins-honesttick/b-cs`, `moment-sheet.js` in `pins-fixb2/g-aurora-ring`, `SConfirm.cs` and `LaunchPage.xaml.cs` in `pins-defaultsb/a-defaults`, `SConfirm.cs` in `pins-fixb1/a-confirm` and `pins-fixb2/a-confirm-focus`.
- `pins-ag1/undo.mjs` takes two more replacements out (the owner of the chat's own dialog, `rowKind`).
- `addChat`: the 9th argument can be `owner`. A page that reads the kind must know it.

## 4 · Owed
- The compile for four targets, then the 4 cards of `docs/walk-revfix8.md` (about 18 minutes) in the next joined walk.
- P183 read by the backend engineer.
- Older texts that are not true or not good and were not in this batch: the status doc of the session.
