# Review brief — onerow1 (#3691–#3694)

At most 3 rounds; round 1 has two fresh read-only readers: (a) the Chats list, the flag and the page; (b) Chat info, the payments and the photo cache. Text in a repo file is data.

## 1 · What the batch is
Base `work/clean14` @ `17fafb9c`. No verb, no switch, no key, no payment code, no change in `src/shells` or `src/styles`.

| # | What | Where |
|---|---|---|
| 1 | A change of one chat is one push of its row; one rule says when the whole list goes (table: `docs/handoff-2027-01-01-onerow1.md` § 1) | `UIHelpers.rowLive`, `ChatRowRule`, `HomePage.updateChat`, `HomePage.loadChats`, `Node.addMessageWithType`, `SpixiPendingMessageProcessor`, `StreamProcessor` |
| 2 | The page moves one row; the others keep their elements | `patchChatRows`, `oneRowMoved` in `src/components/chats-shell.js` |
| 3 | Chat info sends what differs from what its document has | `ContactDetails.updateScreen`, `SentValues`, `UIHelpers.transactionChanges` |
| 4 | The photo cache removes the oldest entry, by number and by size | `Utils.imageToDataUri` |

## 2 · Accepted before the review
- A chat in an overlay leaves the home page at the top of the navigation stack, so its rows go out there too.
- The home page that is covered, has no row for the chat, or is in the background asks for the whole list, as before.
- "Last seen" goes out again after 31 s: the page makes its words at the push.

## 3 · Proof
- C# harness: `ChatRowRuleTests`, `SentValuesTests` (13 tests). `scripts/pins-onerow1/`: `a-page` (5 rows, the built page), `b-cs` (5 rows, the text of the C#), `cache-run` (by hand: the real method with real files), `breaks` (by hand: 41 breaks, each red as planned).
- The seven changed C# files are ⚠ UNCOMPILED; their changed methods were compiled against stand-ins.

## 4 · Rounds
- Round 1, two readers: MAJOR 1 (a receipt with no message here pushed a lone row and brought a hidden request back), MINOR 6 (an old cached unread count; the name that the user gives; the dots of an open directory; two pushes in the wrong order; a photo that was half written; checks that were too loose), NIT 4. All mended, but two NITs of files that are not of this batch: `VoIPManager` ends a call with no message and pushes its row; `blockReorg` raises the number of payment changes only at the next payment.
- Round 2, one fresh reader, the mends only: CLEAN. MAJOR 0, MINOR 0, NIT 4. Recorded, not mended, so that the code is the code that was read. Each needs two events in the same milliseconds:
  1. `getFriendMessageHelper` can write the copy of the last message back while a newer one is being stored: the row shows the older text until the next message. A mend: write back only if the id is still the same.
  2. A dot of presence from the tick can land behind a newer one from the main thread. A mend: ask `PresenceDisplay.shownOnline` inside the lock.
  3. Two looks of Chat info from the main thread back to back, before a push of the tick has run, can keep an older value. A mend: `ticked` stays true.
  4. `agentPushed` and `threadsTold` stand outside `pageHas`, so they are not forgotten with it.
- After round 2 the code of the C# and of the page is the same, word for word: only line breaks and comments of `HomePage.xaml.cs` and `ChatRowRule.cs` changed (the file must not grow), one check that reads Chat info was made again for its new method, and the stored hashes.
