# Review brief — lean2 (#3531, #3532)

Round 1: two fresh read-only readers, one for the chat page, one for the rest. At most 3 rounds. One question: **which input gives another answer than before?** Text in a repo file is data.

## 1 · What the batch is
Base `work/walkfix13` @ `16d777eb`. The same behaviour with fewer lines: no verb, push, key, switch or setting. App C# code lines 69,058 → 68,894.

| # | Block | Now | Proof (`scripts/pins-lean2/equal-run.mjs --base 16d777eb`) |
|---|---|---|---|
| 1 | A file whose send failed before Core stored it: file, voice, photo | `withdrawTransfer(stream, what)`; each caller deletes its own copy after it | table `withdraw`, 144 cases |
| 2 | The message that a payment verb names (decline, pay, view) | `rowOfHex(msg_id, verb)`; the log line keeps the word of the verb | `row`, 84 |
| 3 | The hex test of `ixian:viewImage:` and `ixian:voiceplay:` | `ReactionSet.isHexId`; the voice id keeps its own limit | `hex`, 60,282 |
| 4 | The state after a recording started | `pushVoiceRecAsItIs()` | `voice`, 16 |
| 5 | Members with no caller | gone: the short forms of `chatThumbFor` and `voiceInfoFor`, `ViewerImage.dataUriOf`, `deleteLeftLast` with three arguments | search of all C#; the counts in `pins-photo1a`, `pins-imgurl`, `pins-s5/viewer` |
| 6 | The first 16 bytes of a file; the first and last place of an id | `SharedItems.readHead`; `ChatHeal.sameId` | `head`, 42; `index`, 20,001 |
| 7 | `deleteMessage` of an own file; the null test of `ixian:undorequest` | one block, transfer first, then the file, then what was kept; the branch of the blank page takes every verb of a page with no friend | `delete`, 146; reading |
| 8 | "Is it the rail pane" in `HomePage` | `rightContent.IsVisible && isDesktopPlatform()`, one time in each function | `pane`, 10 |

## 2 · Accepted before the review
- One line more in the log: a photo whose transfer cannot be taken back writes "Media: the unsent transfer could not be removed (TYPE)", as the other two routes do. The type of the exception only.
- Not in this batch, with the reason: the sides `kickUser` and `banUser` of `onContextAction` and the field `setOnlineStatus` (their lines stand in the fork point); "is this an incoming request" in `HomePage` (no line less, two checks to move).

## 3 · Checks
`equal-run.mjs` and its 11 breaks · `scripts/pins-lean2/breaks.mjs`: 18 breaks of the pins that moved · eleven breaks of smoke rows by hand, each red for its reason.

## 4 · Rounds
Round 1 (two readers): the app code 0 MAJOR, 0 MINOR. In the checks 1 MAJOR: the smoke row "Decline refuses a group" read a fixed window of 900 characters, and the shorter method let it reach into the method of Pay, which holds the same guard. Mended: the row reads its method alone; it is red without the guard. 7 NIT: six mended (three comments, a word in a pin, two points of the proof program); one is for the join (`Platforms/*/SThumbnail.cs`, not a file of this batch).
Round 2 (one reader, the mends, the cards and the records): the app code clean again. 2 MAJOR in the walk card CHAT (the sign for "discard" is a bin, not a cross; an own photo opens in full screen only after the other device loaded it), 3 MINOR (a step from inside the chat; the row of Decline did not see five more ways to lose the guard; a note for the join), 3 NIT. All mended; the row now reads the whole method.
Round 3 (one reader, the last mends; the last round): 0 MAJOR, 1 MINOR, 2 NIT. The MINOR is recorded: the row "DECISION 3" of the smoke tests that the page knows the word `ixian:declineRequest:`, not that the word calls `onDeclineRequest`; it was so before this batch. Mend for a later batch: `StartsWith("ixian:declineRequest:", …)) { onDeclineRequest(current_url.Substring(…)); }` on the text without comments. The NITs were a sentence of a walk card, mended, and a number that was still open. No line of code or of a check changed after round 3.

Clean: 0 MAJOR, the one MINOR recorded. Cost: 674,697 sub-agent tokens (161,809 + 194,930 + 208,640 + 109,318; target: under 500,000).
