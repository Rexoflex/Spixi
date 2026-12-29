# P184 · A MESSAGE IS READ WHEN THE USER CAN LOOK AT IT, EACH TIME; WHOSE A FILE IS; THE PAGE FILES OF THE START; THE NOTICES OF THE MAC (batch revfix6)

| Risk | Wallet / keys | Bridge change | Switch | Read |
|---|---|---|---|---|
| MEDIUM (a receipt could go too early or be lost) | none | none (no verb, no push) | `flagSeenNow`, ON, for part 1; parts 2 to 4 have none | 5 min |

**Look here first:** `Spixi/Pages/Chat/SingleChatPage.Seen.cs` and `Spixi/Utils/SeenGate.cs` (whole) · `SpixiContentPage.isCovered` · `App.LockGuard.cs`, `returnBegins`.
It goes on from P172 (the first look at a chat). No change in Ixian-Core.

## 1 · One question: can the user look at this message now
`SingleChatPage.seesNow(channel)` is true when all of these are: the page shows the thread of the message · the page was presented · no other page of the app lies over it (chat info in its own column does not count) · the app is in front · no app lock is up and none is being decided. `Node` (the count, the notification, the sound), `StreamProcessor` (the heart, a call of the past), `VoIPManager` (a missed call) and the page itself (the mark, the receipt) ask it.

- **No** = the message is counted, it has its notification, and its mark and receipt wait in `SeenGate`, one step for a message.
- **The page leaves:** an overlay asks one last time at the moment in which it leaves the stack (`leaveStack`): a chat that lay under another page, or that another chat replaced, stays unread.
- **It turns to yes** = the 2 s tick of the open chat sees it and runs the steps in order, off the UI thread: for the thread on the page only. An overlay chat gets no `OnResume`; the tick reaches it.
- **A return:** `App.OnResume` says "the return is being decided" before it says "in front", and takes that back with a post to the UI queue, which runs after the decision about the lock.
- **One caller marks a row** (`claimRead`) and that one sends the receipt; the steps can run beside a load of the chat.
- **OFF** = as before: one look is enough for as long as the page lives; what came while the app was away stays unread until the chat is opened again.

The table of the events (a message comes · the return · the idle lock · the return to a lock · the lock shown in place · another window · the screen off · a tapped notification) by the places (the chat · under a page · another thread), with and without the switch, is `docs/review-brief-revfix6.md` § 2; each cell is a test.

## 2 · A received file that the user edited is still his
A file message finds its file by the name and the size. An edited file has another size, so the app said that it was gone. Now the message that wrote the name last owns it, whatever the size is. The transfer writes that down when it ends (from the move of the file on, the name belongs to nobody until its message is found); a file from before this version gets its owner when it is opened from the chat or from chat info. The store (`SLocalOnlyStore`, in no backup, 1024 entries) holds a cut hash of the NAME (two spellings that a disk can take as one have one hash) and the id of the message: no address, no name. Nothing reads the content of a file. The three wipes empty it.

## 3 · Windows: the page files of the start
After each start the page files in the user folder are the files of the app, byte for byte; a file that is ours already is read and not written. A whole copy is made beside it first and then takes its place. One that cannot be put there stops no other, and the log says it as before.

## 4 · The Mac's notices
A tick removes the notices of a chat that has nothing unread, not all of them. A call row stays until its chat is open (the identifier has the prefix of the iPhone), a contact request until it is answered. The iPhone still removes all message rows at a tick; that is not changed here. Only Delete account removes all.

## Threat → rule → proof
| What could go wrong | What stops it | Proof |
|---|---|---|
| A receipt for a message that nobody could see | one question for all; the lock, a return and a page over the chat answer "no" | csh `the_table_with_the_switch`, `the_return_waits_for_the_decision_about_the_lock`, `a_page_that_goes_shows_the_chat_again`; pins s1 to s4 |
| A message never becomes read, or the number stays | the step waits in the gate and the tick asks again; a count without a waiting row is cleared at the look | csh the same tables, `many_messages_while_away…`, `a_missed_call_or_a_heart…`; `scripts/pins-agt/thread-run.mjs` with the real Ixian-Core: 120 messages, 120 receipts, unread 0 |
| Two receipts for one message | one caller marks a row, under a lock | csh `one_caller_marks_a_row` (40 rounds, two threads) |
| Another person's file is opened as this one's | the last writer of the name owns it; else the size must fit, as before | csh `a_file_that_the_user_edited_is_still_his`, `a_file_from_before_the_store…`, `two_spellings_of_one_name…`; pin f1 |
| The store tells names or persons | a hash of the name, a message id | csh `the_store_keeps_the_newest_and_no_name`; pin f1 |
| The start is slow | files are compared only when the size fits; a test build logs the time (`[START] page files: all=… ms, of it reading=… ms`) | the walk |
| A notice of an unread chat goes | `SeenGate.noticeGoes` | csh `only_the_notices_of_a_chat_that_was_read_go`; pin m1 |

## Left open
- A modal page (the Developer page, a list of contributors) and the ring of a call over a chat are not known to the question: such a chat counts as looked at.
- A message in the parts of a second in which a chat opens is counted and has its notification; both go at the first look.
- A received file from before this version that is opened only from Downloads has the old rule (the size) until it is opened from its chat.
- The time of the page files on a slow disk: the walk.

⚠ C# UNCOMPILED as an app (18 files). `SeenGate`, `SpixiContentPage.Life`, `SingleChatPage.Seen`, `SingleChatPage.Threads`, `FileMatch`, `SFileOwners` and `PageFiles` run in the C# harness.
