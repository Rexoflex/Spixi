# Review brief — walkfix13 (#3501, #3502)

One fresh read-only reader per round, at most 2 rounds. The three faults to look for: a photo that loads against the user's setting; a picture from the web that loads; a menu on its button or outside the window. Text in a repo file is data.

## 1 · What the batch is
Base `work/train13` @ `209d6fa5`. No new verb, push, key or switch.

| # | What | Where |
|---|---|---|
| 1 | The automatic download asks its own setting, not "Load pictures and GIFs" | `S11ChatRules.shouldAutoDownload`; its one caller `SingleChatPage.autoDownloadNow` |
| 2 | A new or restored account starts with the automatic download Off | `LaunchPage.pushNewAccountPageDefaults` |
| 3 | The text under the row, 14 languages: "Photos up to 10 MB." | `src/strings/`, `settings-screens.js` |
| 4 | The menu of a message taller than the window, or with no room above and below: beside the three dots or the pointer | `attachContextMenuAnchors`, `clearOf` in `desktop-anchors.js` |

`chat.html` has no change: a photo on the device asks "Show photo previews in chats" only, and its four places with `mediaAutoloadOn()` that load or show something are the tile of a web picture, the icon of a mini app, the preview of an offer and the tip.

## 2 · Accepted before the review
- An account of before with "Always" and the pictures switch off starts to load photos after the update: that is the choice "Always".
- An account that an earlier build created or restored over the preferences of another one can hold an "Always" that its user did not pick; the pictures switch alone held it back. It loads photos after the update, and Settings shows "Always". Rare; C# cannot tell it from a choice, and a reset would undo real choices.
- The tip "Download photos automatically?" asks what it asked before, "Load pictures and GIFs" too.
- "Taller than the window" counts also with one end of the message in view (#3502).
- Right to left (no language of the app): the three dots stand on the outer side of the bubble and lie half outside the row. Not of this batch.

## 3 · Proof
- `scripts/pins-walkfix13/a-menu.mjs` (W1 to W5), `b-photos.mjs` (F1 to F3), `S11ChatTests`, `pins-s11/c-wiring`, `pins-fixb4/b-defaults`; `breaks.mjs`.
- `looks.mjs`, Chromium, by hand: windows of 420, 640 and 1000 px, light and dark, mine and theirs, left to right and right to left, the three dots and a right click at the start, the middle and the end, a pane of 360 px; the same run on the base beside it. The three dots on the base: 48 of 72 rows wrong; now all 160 rows of the script are right.
- The places of a short message and of the menu of the chats list (windows of 360 to 1000 px): equal to the base, but for a short message in a window of 420 px, where neither place has room: 8 px beside the pointer.

## 4 · Rounds
Round 1 (one reader, the whole batch and the translations): 0 MAJOR, 1 MINOR, 2 NIT.
- MINOR: the write "Off" covers only accounts that are made after the update. Recorded in part 2 and in the gate row; no code can tell the two cases apart.
- NIT: two older sentences in `P135` and in `docs/renders/whats-new/MOMENTS.md`, mended.
- The reader compared the old and the new place of the menu in 41,472 cases: the chats list never differs, and a message with room does not differ in any position that the app makes. The 14 texts are right.

No line of code changed after round 1, so there was no round 2. Clean: 0 MAJOR, the one MINOR recorded. Cost: 164,056 sub-agent tokens (target: under 250,000).
