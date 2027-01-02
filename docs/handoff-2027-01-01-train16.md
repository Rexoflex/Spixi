# Handoff — train 16 (`train16`), 2027-01-01

## 0 · State
- `work/train16` = `redesign/frontend` @ `5240ae45` (train 15) + four `--no-ff` merges: `next1` @ `98cbe3b5`, `onerow1` @ `6f086e94` (it holds `clean14` @ `17fafb9c`), `clean15` @ `b06ebdb2`, `calm1` @ `3f91f98b` (#3701), and behind them the small commits of #3702. No feature. Not walked.
- Numbers: smoke `CLEAN — 8908 pass`, one full run to its end, alone, on the last tree · CSH `pass=1645 fail=0` · app C# code lines 68,474 · `src/` code lines 59,610 · switches 78 · verbs 202 · the `--check` gates, `cs-syntax-check`, the bridge contract, the isolation check, size PASS, gate-diff MISSING 0 · the MSBuild harness held 127 and 118 scenarios.
- The compile: `next1` alone is green on five targets. `onerow1` alone had one error, the same on four targets: `UIHelpers.cs` did not see `App`. Its `using` line is in; no harness compiles that file, so the compile of this branch is the proof.
- ⚠ C# UNCOMPILED on the joined tree: the files of `onerow1` with that line, `Node.cs` and `HomePage.xaml.cs` of both sides, and comments in `PhoneFont.cs`, `SClipboardImage.cs`, `SFileOperations.cs` (Android, Mac).

## 1 · Rows, tests and lines of each batch in the joined tree
| Batch | New smoke rows | New C# tests | App C# code lines | `src/` code lines |
|---|---|---|---|---|
| train 15 | (8884) | (1629) | (68,356) | (59,609) |
| `next1` | 8 | 3 | +27 | 0 |
| `clean14`, `clean15` | 0 | 0 | 0 | 0 |
| `onerow1` | 10 | 13 | +90 | +20 |
| `calm1` | 6 | 0 | 0 | −19 |
| the join (#3702) | 0 | 0 | +1 | 0 |
| Sum | 8908 | 1645 | 68,474 | 59,610 |

## 2 · The joins, read
- **`Node.cs`:** `next1` asks for the update check only in Spixi (the start), `onerow1` asks for the whole list only when a message changes the directory (`addMessageWithType`). **`HomePage.xaml.cs`:** `next1` in `checkForRating`, `onerow1` in the overlay word, `updateChat`, the tick and the presence cache. No function has both.
- **The words (`clean14`, `clean15`):** in a copy of the joined tree the code of `onerow1` (`chats-shell.js`) and of `calm1` (`src/styles`, five style lines of `chat.html`, `contact_details.html`, `settings.html`) was put back and the pages were built again. Against the tree before them: `html-equal` says `RESULT EQUAL`, and `js-equal` names no script.
- **A row that moves (`onerow1`) in the look of `calm1`:** run in Chromium on the built page, light and dark, a phone and a computer: 45 frames behind each push show one look only, the unread one: full ink, weight 500, the time in the accent, the number. The same when the row gets a second message at its place, and equal to the whole list drawn anew. Read again, it is grey in the first frame. The other rows are the same elements.
- **Comments that another batch made false:** the comments in `home.html` and `contact_details.html` about what C# sends and when, one in `SingleChatPage.xaml.cs` and one in `chatlist-item.css`. The three comments that said "bold" went with `clean14` and `clean15` already.
- **Spixi without the property (`next1`):** `pins-next1/eval.mjs --base` against the base with the two new files of `onerow1` in it: 41 of 41. Against the base alone each of the ten builds differs by these two files only.
- **Made again:** `pins-macfixa/b-icon`, `pins-pushoff/a-cs`, `pins-renewkeys/b-cs` (two batches in one file, read first), `pins-on1/ring-geometry.json` (the numbers are those of `calm1`, two source hashes are new), `pins-fixb2/g-aurora-ring` (one hash of each side). No page limit is raised.

## 3 · Review
`DECISIONS.md` #3704.

## 4 · For whoever comes next
- The handoffs of the batches hold, but for their numbers and their walk sheets.
- A comment that names a maker of phones stays where the code needs it (`AndroidManifest.xml`, the number on the icon), and so do the credits of the licences.
- `docs/reference-screens/premium/moto-display-settings.png` is still there.

## 5 · Owed
The compile of `work/train16`; the walk `docs/walk-train16.md` (7 cards, about 32 minutes); for Spixi Next the signing way, then `docs/walk-next1.md`; the looks on the iPhone and the Mac.
