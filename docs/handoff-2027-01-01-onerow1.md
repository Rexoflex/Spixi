# Handoff — a new message changes one row of the Chats list, and Chat info sends only what changed (`onerow1`), 2027-01-01

## 0 · State
- `work/onerow1` on `work/clean14` @ `17fafb9c` (#3691–#3694, L509, no packet). Not merged, not walked.
- Numbers: smoke `CLEAN`, 8894 pass (8884 + 10; one full run to its end, alone, on the last code and tests; behind it only this line changed) · CSH `pass=1642 fail=0` (1629 + 13) · app C# code lines 68,356 → 68,446 · `src` code lines +20 · switches 78 · verbs 202 · `gate-diff` MISSING 0 · `size-check` PASS · 41 breaks of 41 red as planned.
- ⚠ C# UNCOMPILED: `Node.cs`, `StreamProcessor.cs`, `SpixiPendingMessageProcessor.cs`, `UIHelpers.cs`, `HomePage.xaml.cs`, `ContactDetails.xaml.cs`, `Utils.cs`. Compiled and run with stand-ins: `ChatRowRule.cs`, `SentValues.cs` (CSH), the photo cache (`scripts/pins-onerow1/cache-run.mjs`).

## 1 · One row, or the whole list
One place pushes a row: `UIHelpers.rowLive` → `HomePage.updateChat` → `addChat`. The rule is `ChatRowRule`: the row is the whole change when the home page is the top of the navigation stack, had a row for this chat, and the app is in front. Else `UIHelpers.shouldRefreshContacts` is set, and the next tick of the home page sends the chats, the requests and the directory. A chat in an overlay leaves the home page on top, so the row goes out there too. Ten messages in the background are one list at the return.

**One row:**

| Event | Where |
|---|---|
| A message that is stored or changed: text, photo, file, voice, payment, payment request, app invite, call, kicked, banned | `Node.addMessageWithType` |
| The push server took a message, or it expired; the same for the copy of a group | `SpixiPendingMessageProcessor` (4 places) |
| A receipt, a reaction, "file received" (a receipt for no message here sends nothing) | `StreamProcessor` msgReceived / msgRead, msgReaction, handleFileReceived |
| A call that is too old to ring and counts as missed | `StreamProcessor.handleAppRequest` |
| "Typing…" and "working", start and end; the agent mark; the unread count when a chat is seen | `refreshChatRowLive`, `pushChatRowLive` |

**The whole list, and why:**

| Event | Where | Why |
|---|---|---|
| A contact request, a system line ("connected", nickname, picture, "added to this group"), any message of a chat that is not approved | `Node.addMessageWithType` by `ChatRowRule.changesDirectory` | the chat goes from the requests to the chats, and the directory shows the relation |
| requestAdd, acceptAdd, acceptAddBot, nick, avatar, leave, leaveConfirmed, createGroup, the info of a bot room | `StreamProcessor` | the directory: a name, a picture, a relation, a contact that comes or goes |
| A delete of a message; the answer to a payment request | `refreshChatRow`, `StreamProcessor` msgDelete | the row goes out at once; a chat with no message left loses its row, and only the list takes a row away |
| The user gives a contact another name | `ContactDetails.onUserDefinedNick` | the directory, and the rows of the groups where he wrote last |
| A contact or a group is added, removed, left; a request accepted, declined, undone; a history deleted | `SContacts`, `ContactNewPage`, `ContactDetails`, `SpixiContentPage`, `HomePage`, `SingleChatPage`, `SettingsPage` | the directory, or a row that goes |
| Mute, the two privacy switches that change ticks and dots | `ContactDetails`, `SingleChatPage.setChatNotifications`, `SettingsPage` | the sum of unread; all rows |
| A new home document, the second try after a language change, Account closed, a chat closed | `HomePage.onLoaded`, `reloadShell`, `onOverlayClosed`, `OnAppearing` | nothing is there yet; the theme; the drafts |
| The directory (or another page over the whole list) opens; a dot changes while it is open | `HomePage`, `ixian:homeoverlay:2`, `setContactStatus` | its dots say who is online, and no row push reaches them |
| The spare chat page waits for a list | `HomePage.updateScreen`, `askSpareRearmFlush` | its timer starts behind a list |
| A chat opens (`SingleChatPage.onLoad`), the heart of a chat is seen (`clearReactionFlag`), a missed call (`VoIPManager.endVoIPSession`), the developer seed | files of other sessions | one row would do for the first three: they are left for later |

What the list does beside the rows is told in `ChatRowRule.cs`.

## 2 · The page
`patchChatRows` (`chats-shell.js`) takes ONE of the named rows to its new place; every other element stays the same object. Two rows that move, a row that is not there, another number in a head, a request card, a menu that is open: it answers false and the whole list is drawn.

## 3 · Chat info
`ContactDetails.updateScreen` asks `SentValues` before each push: the name; the photo by the path, the time and the length of its file; the presence, where "last seen" goes again after 31 s because the page makes its words at the push; the payments, which are read only when `UIHelpers.transactionChanges` moved. `onLoad` empties it behind `setAddress`.

## 4 · Measured (the real composers, 200 contacts with a chat each)
| | Before | After |
|---|---|---|
| One message | 4 pushes, 136,215 characters | 1 push, 276 characters |
| Chat info open for one minute, photo of 80 KB, 10 payments | 420 pushes, 4.43 million characters | the open alone: 14 pushes, 147,782 characters |
| The same with 50 payments | 1,620 pushes, 4.67 million characters | the open alone: 54 pushes, 155,582 characters |

The photo cache holds 512 pictures or 8 million characters (16 MB); 200 contacts walked two times: 200 hits, before 0.

## 5 · Owed
- The compile of `work/onerow1`; the walk `docs/walk-onerow1.md`.
- `src/shells/home.html` still says in three comments that a reorder draws the whole list.
