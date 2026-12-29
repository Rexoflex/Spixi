# Handoff — bubbles 2 (`bub2`), 2026-12-29

## 0 · State
- `work/bub2` on `work/train12` @ `d9fc1a71` (#3141–#3144, L462, packet P174). Not merged, not walked.
- Numbers: smoke 8812 rows (8781 + 31), one full run, alone, on the last code: 8811 green and one red, a row of `pins-s5/viewer.mjs` that holds the text of the close function of the viewer; the text is made again, the module alone is green, and red again when the close forgets the view · CSH `pass=1583 fail=0` · app C# code lines 68,803 (+176) · switches 77 (`flagD2AlbumGeo`, new) · verbs 202 (+2: `savePhotos`, `sharePhotos`) · the `--check` gates, `cs-syntax-check`, bridge contract, isolation, size PASS · MSBuild harness (fake 127, real 118) · gate-diff MISSING 0 · deliberate breaks 56/56, each red for its reason.
- ⚠ C# UNCOMPILED by the app's project (13 files, all under `Spixi/`):
  - `Meta/SPhotoGroups.cs`, `Network/StreamProcessor.cs`
  - `Pages/Chat/SingleChatPage.xaml.cs`, `Pages/Chat/SingleChatPage.Photos.cs` (new), `Pages/Home/HomePage.xaml.cs`
  - `Platforms/Android`, `MacCatalyst`, `Windows`, `iOS`: `SFileOperations.cs`
  - `Utils/AlbumGeoFlags.cs` (new), `Utils/S11MediaRules.cs`, `Utils/SpixiFlags.cs`, `Utils/SwitchRowRules.cs`

## 1 · What is built
The table of each item, and the table "what does each action take", stand in `docs/review-brief-bub2.md` § 1. In one line each:
1. Album: its size from the first photo on; one button, one ring. 2. Photo in full screen: Reply, React, Share, Save, Delete, Save all, Details. 3. Two event lines with a face. 4. Agent answers 8 px from the edge. 5. Colours of the attach sheet. 6. An own block of code in the chats list. 7. The menu clear of its button; a reaction makes no card narrower.

## 2 · Review
Three rounds, four fresh read-only readers, CLEAN at round 3 (#3144). Round 1: 4 MAJOR, 13 MINOR, 8 NIT. Round 2: 0 MAJOR, 1 MINOR, 4 NIT. Round 3: 0 MAJOR, 2 MINOR, 3 NIT. Recorded and not mended: no button for a while for a photo that comes in after a chat was opened again, while an older photo loads (`docs/review-brief-bub2.md` § 2, with the direction of a mend).

## 3 · For whoever comes next
- The page names message ids only. C# finds the message, asks whether its file is a photo of this chat, and makes the name of the copy (`SingleChatPage.Photos.cs`).
- Core pushes a new row from INSIDE its own call: what a row must carry in its first paint is staged before the call (L462).
- The places of an album live in the page only, 120 s at most, and only for a photo that came in while the chat was open. Nothing about them is stored.
- `chat.html` has 1,842 characters left of its limit, `index.html` 2,352.
- The view is dark in both themes (`data-theme="dark"` on its element): use the tokens, not fixed colours.

## 4 · Owed
- The compile for four targets; the walk `docs/walk-bub2.md` (8 cards, Windows and the A52s; one iPhone card later), after the walks of trains 11 and 12.
- P174 read by the backend engineer.
