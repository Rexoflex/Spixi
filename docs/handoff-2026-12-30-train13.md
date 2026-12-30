# Handoff — merge train 13 (`train13`), 2026-12-30

## 0 · State
- `work/train13` = `work/train12` @ `d9fc1a71` (merged since, pull request 63: the same tree) + eleven `--no-ff` merges, in this order: `bub2` @ `75752018`, `avatarheal` @ `d12b56d6`, `smooth1` @ `d5a1b072`, `selector2` @ `296c2e5c`, `clean8` @ `8b868402`, `clean2` @ `21201a4f`, `clean3` @ `159deed7`, `clean4` @ `33d2d897`, `clean6` @ `0e1196db`, `clean9` @ `12503fd0`, `clean10` @ `46c5fbd3` (#3471). Behind them the small commits of #3472. No feature. The format bar is not in it (after the launch).
- Numbers: `smoke test CLEAN — 8843 pass` (one full run, alone, at `cd430bcd`; behind it only this line and the one of the status log) · CSH `pass=1604 fail=0` · app C# code lines 69,057 · switches 78 · verbs 202 · the `--check` gates, `cs-syntax-check`, the bridge contract, the isolation check, size PASS, gate-diff 9 items MISSING 0 · deliberate breaks: each suite of the batches one time, each break red for its reason: `bub2` 56, `avatarheal` 68, `smooth1` 29 (two are new), `selector2` 45, `clean8` 14. Beside two other suites the first run of `bub2` stopped and three breaks of `avatarheal` had one more red: `AgentWorkTests.s2…` (of `ag4`) waits real time. Run again without them: 56 of 56, and the three as planned.
- ⚠ C# UNCOMPILED on the joined tree. With code (24 files): `Node.cs`, `SAvatarHeal.cs`, `SPeerLocalStores.cs`, `SPhotoGroups.cs`, `StreamProcessor.cs`, `StreamProcessor.Avatar.cs`, `SingleChatPage.xaml.cs`, `SingleChatPage.Photos.cs`, `ContactDetails.xaml.cs`, `HomePage.xaml.cs`, `LaunchPage.xaml.cs`, `BackupPage.xaml.cs`, `SettingsPage.xaml.cs`, `SFileOperations.cs` (Android, iPhone, Mac, Windows), `AlbumGeoFlags.cs`, `AvatarHealRules.cs`, `MemberNameRule.cs`, `SMemberName.cs`, `S11MediaRules.cs`, `SpixiFlags.cs`, `SwitchRowRules.cs`. 121 more files with comments only. Alone, `bub2`, `avatarheal`, `clean4` and `clean8` compiled green on five targets.

## 1 · Rows and tests of each batch in the joined tree
| Batch | New smoke rows | New C# tests | App C# code lines | Switches |
|---|---|---|---|---|
| train 12 | (8781) | (1575) | (68,627) | (76) |
| `bub2` | 31 | 8 | +176 | 1 |
| `avatarheal` | 7 | 21 | +226 | 1 |
| `smooth1` | 8 | 0 | 0 | 0 |
| `selector2` | 15 | 0 | 0 | 0 |
| `clean8` | 1 | 0 | +28 | 0 |
| `clean2`, `clean3`, `clean4`, `clean6`, `clean9`, `clean10` | 0 | 0 | 0 | 0 |
| Sum | 8843 | 1604 | 69,057 | 78 |

## 2 · The joins, read
- **App files that met,** both sides kept: `SingleChatPage.xaml.cs` (one line of `onLoad`), `SpixiFlags.cs`, `SwitchRowRules.cs`, `dev.html` (order `seennow`, `agentwork`, `albumgeo`, `avatarheal`), `LaunchPage.xaml.cs`, `S11MediaRules.cs`, `chat-threads.js` (the form of `selector2`, with the weight and the digits of `smooth1`).
- **The word batches:** `token-equal` over each of the six merges: `RESULT EQUAL`. `clean8`: `dispatch-run --class SettingsPage` 198,324 rows, one body different by design (the backup answers with one of three words); `backup-run` 50 rows equal, each break seen.
- **What no conflict showed (L489):** three hand-run harnesses did not build (a class of `avatarheal` was missing in their stand-ins; one of them was broken since train 12). No app code: the whole Windows C# was type-checked against the libraries of the last build on the PC.
- **The wipe of the account:** the marks of `avatarheal` are in the local store that the wipe empties; the copies that `bub2` makes for the share window stand in the cache folder that the wipe empties.
- **A photo in full screen:** it stands in the page of the chat, so the rule "read only when seen" and the app lock hold for it as for the chat.
- **Names in a private group:** the viewer, the event lines and the info take the name that C# made for the member; the panel of `selector2` shows threads of a chat with one contact and channels of a room, no member.
- **Page limits:** `chat.html` 1,032,271 of 1,039,360 characters, `index.html` 730,569 of 733,184. No limit is raised.
- **Values made again, no rule changed:** 21 Developer rows, the hashes of eight files, the fingerprints of the photo rows.

## 3 · Review
Three rounds, four fresh read-only readers; 0 MAJOR in the code in any round. Round 1: (a) the joins and the small commits: 0 MAJOR, 0 MINOR, 3 NIT, mended. (b) values, records, walk, script: 1 MAJOR (the records dropped two older walk sheets without a word; both were walked and merged, and the log says so now), 7 MINOR, 7 NIT, mended. Round 2, what changed and the whole walk once more: 0 MAJOR, 3 MINOR, 6 NIT, mended. Round 3, over those mends only: 0 MAJOR, 2 MINOR (the order of the words in BAR step 6 and ACC-1 step 1), 1 NIT; mended in the words of the reader, and no reader read these three places again. So: clean for the code, not claimed for the walk sheet. Cost: 909,013 sub-agent tokens (the target was 0.9 million).

## 4 · For whoever comes next
- A new Developer row goes behind `avatarheal`; `SpixiFlags.cs` has one line of room under its limit of 1,500.
- After a join run each `scripts/pins-*/*-run.mjs` that compiles app files.
- The handoffs of the batches hold, but for their numbers and their walk sheets: `docs/walk-train13.md` replaces those.

## 5 · Owed
- The compile for four targets; the walk `docs/walk-train13.md` (16 cards, about 85 minutes; when ACC-1 to ACC-3 pass, W-NEW and W-PASS of train 10 are closed). One iPhone card later.
- The packets P174 (`bub2`) and P163 (`avatarheal`) read by the backend engineer.
