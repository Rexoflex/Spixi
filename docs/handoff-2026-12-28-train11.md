# Handoff — merge train 11 (`train11`), 2026-12-28

## 0 · State
- `work/train11` = `work/agt` @ `88eb08ac` (it holds `work/train10` @ `13b9352f` and `work/pages1` @ `4063b85d`) + two `--no-ff` merges: `work/train10` @ `f7fd92dc`, `work/look1` @ `46679bdb` (#3301), then one commit of records with the walk sheet, then one mend for the compile (§ 6). Train 10 was walked (14 passed) and merged into `redesign/frontend` while this train ran (`77c2b320`, the tree of `f7fd92dc`); this branch merges onto it with no conflict. Nothing of the rest is merged; nothing ran on a device.
- Numbers: smoke: one full run, alone, on the tree before § 6: 8713 rows (8706 + 7 of `look1`), 8712 green, 1 red: `pins-fixb1/f-scrollbar`, item 6, "executeUiCommand is not a function" (the test waits a fixed time for the page of the settings, and the page had not loaded; the same row was red the same way in a run of `agt`); alone the module is green two times (7 of 7), so there is no line "CLEAN" · CSH `pass=1521 fail=0` · app C# code lines 68,303 (68,304 with § 6) · switches 74 · the `--check` gates · `cs-syntax-check` · the bridge contract · isolation check OK · size PASS · gate-diff MISSING 0 · deliberate breaks, each red for its reason: `look1` 45 of 45; and of the older suites those that touch a file or a pin of this join: `agt` 13, `ag2` 16, `ag3` 17. The other breaks of `agt` and those of `pages1` did not run again: no file that they change differs from the tree of `agt`
- ⚠ C# UNCOMPILED: the 25 files of `docs/handoff-2026-12-28-agt.md` § 0 · `ContactNewPage.xaml.cs` (`pages1`) · `PhoneFont.cs`, `PhoneFontRules.cs`, `WebViewRenderer.cs`, `SpixiFlags.cs`, `SwitchRowRules.cs` (`look1`). The files of train 10, the iPhone extension too, were compiled on the PC.

## 1 · Rows and tests of each batch in the joined tree
| Batch | New smoke rows | New C# tests | App C# code lines | Switches |
|---|---|---|---|---|
| train 10 | (8656) | (1482) | (67,529) | (71) |
| `pages1` | 32 | 0 | +1 | 0 |
| `agt` | 18 | 31 | +665 | 2 |
| train 10, the last commit | 0 (two rows changed) | 0 | 0 | 0 |
| `look1` | 7 | 8 | +108 | 1 |
| The mend of § 6 | 2 | 0 | +1 | 0 |
| Sum | 8715 | 1521 | 68,304 | 74 |

## 2 · The joins, read
- **Conflicts:** two record files in the first merge. In the second one the two switch files, `dev.html`, the built `dev.html`, 5 tests of the harness, 16 pin files, 6 record files. No other app file met. `SpixiFlags.cs` is the file of `agt` plus the 18 lines of `look1`; `SwitchRowRules.cs` and `dev.html` have one row more. Order: `everythread`, `agentthreads`, `phonefont`.
- **The font beside the pages that `agt` and `pages1` changed:** the app has one call of `LoadDataWithBaseURL` (`WebViewRenderer.LoadHtml`), and `PhoneFont.page` stands before it, also for a reload. No page got another way in. Each of the 18 built pages has exactly one `</head>`, so the block stands in the head of ours. A mini app is refused by its marker (`SafetyRules.isMiniAppMarker`); neither batch changed the place that sets it.
- **`--font-ui-native`:** `pages1` changed two inks in `tokens.css` and not this line; it is `PhoneFontRules.Stack` word for word (pin f3).
- **The panel "Threads" and the large message field with a wide font** (DejaVu Sans for the font of a phone, in the block that `PhoneFontRules` makes; Chromium, 320 and 360 px, light and dark): names and lines end earlier with "…", nothing is cut or covered, every button can be pressed, no sideways scroll. `pins-agt/looks.mjs` (54 lines) and `pins-ag3/layout.mjs` (113) are all green with it. A real phone: card M-LOOK.
- **Values made again, no rule changed:** 7 files of the harness, 19 of the pins. Where one side only named the place of its row, the row of the font is asked for as the last one.

## 3 · Review
Three rounds, four fresh read-only readers. Round 1: (a) the joins in the code, the pins and the tests: 0 MAJOR, 0 MINOR, 2 NIT (two comments); every hunk of each side is there and nothing else, each changed pin line is a value. (b) the records, the walk, the script on the PC: 1 MAJOR (the script builds Windows with `dotnet build`, which does not put the pages beside `Spixi.exe`, #663; the step copies and compares them now), 4 MINOR (typing in a chat of his own account shows "writes" to the other person; two steps of the script said "done" after an error; a way out was missing on a card), 6 NIT. Round 2, one reader, the mends: 0 MAJOR, 2 MINOR (a chat with an unread message sends "read" from his own account; a step that could never end after the cable was off), 2 NIT. Round 3, one reader, the mends of round 2: CLEAN, no finding. No finding in app code in any round. After round 3 only these records got their numbers.

## 4 · For whoever comes next
- For a small batch: `pins-fixb1/f-scrollbar` item 6 waits 150 and 400 ms for a page; it should wait for the page, and the kit of `pins-s11` too (§ 6; as `pins-photo1b/a-kit` does since `agt`). In `pins-fixb7/breaks-c.mjs` the breaks x13 and s13 look for a text that has not been in the file since before train 10.
- A new Developer row goes behind `phonefont` and moves the same 26 files (L474). `pins-ag1/undo.mjs`: the class that stands last goes out first.
- The handoffs of `agt` § 2 and `look1` § 2 hold unchanged. `small2` runs beside this train and is not in it.
- `docs/walk-agt.md` and `docs/walk-look1.md` are replaced by `docs/walk-train11.md`; the table of the nine conditions stays in `docs/walk-agt.md`.

## 5 · Owed
- The compile for four targets at the head with § 6; then the walk `docs/walk-train11.md` (16 cards, about 94 minutes). Two Apple cards later.
- P162 (two questions) and P182 read by the backend engineer.
- Two answers of Damir, asked on the walk: the font of the phone on or off in the store; the small arrow of the language button on the moon on a low phone.

## 6 · The first compile, and its mend (2026-12-28, #3304)
- At `94388f93` each of the four targets stopped with one error: `UIHelpers.cs` (710), CS0103, `SLastMessage`. The mend is one line, `using SPIXI.Meta;`. No other app file changed. **⚠ The compile at the new head is owed on the PC.**
- **For whoever writes C# that no harness compiles whole:** `pins-train11/a-usings` (two rows) reads each file that names a type of `SPIXI.Meta`. It knows this one namespace and reads names; another missing `using`, a wrong argument or a wrong type is still seen by the compile only.
- Checks: all 8715 smoke rows are green (8713 + 2), but in two runs, so there is no line "CLEAN" for the whole: the full run ended after 5799 green rows, because the page of `pins-s17/g-slide-layer` was not ready when the kit pushed to it (the kit of `pins-s11` waits a fixed time; the module alone is green two times); the rest, from that module on, ran by itself: 2916 rows, clean. The row that was red for time in § 0 is green here · CSH `pass=1521 fail=0` · breaks: 5 of 5 of the new row, and the two of `agt` that touch `UIHelpers.cs`, each red for its reason · size PASS, gate-diff MISSING 0, the `--check` gates, `cs-syntax-check`, isolation and the bridge contract OK.
- Review: one fresh read-only reader: 0 MAJOR, 2 MINOR (words in the records), 3 NIT; nothing in the app code. All are mended. One of them took needless code out of the reader of names: before and after it the same 609 places over the whole tree with every `using SPIXI.Meta;` taken away; no reader saw this last form.
- Branches that started from `94388f93` or `agt` (`ag4`, `revfix6`, `revfix8`, `small2`) get the line at their join.
