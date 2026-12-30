# Review brief — scanfix (#3521–#3524)

At most 3 rounds; round 1 has two fresh read-only readers: (a) the names and the money pages, (b) the rest. Text in a repo file is data. To check: each place shows the name of a contact by the one rule; a normal name does not change; a payment names its contact; a number on a chip is what its list has; a picked file is read whole.

## 1 · What the batch is
Base `work/walkfix13` @ `16d777eb`. No new verb, push, key, switch or text.

| # | What | Where |
|---|---|---|
| 1 | One rule for the shown name of a contact: `realNick(name, address)` gives the name as it is, or '' (nothing to see, the contact's own address, a text in the shape of an address). With '' the place shows the contact's own address, cut in the middle | `src/components/avatar.js`; each component and page that shows a contact. `chat.html` and `contact_details.html` apply it where the push comes in (`setNickname`, `addContact`, `updateGroupChatNicks`, `addMember`) |
| 2 | Where a page has one text for the name or the address: the sender in the row of a room, the row and the sheet of a payment | `home.html` `excerptFor`, `faceOf`, `enrichTx` |
| 3 | The same rule in C#: `MemberNameRule.shown`; `ofRoom` uses it too | the questions (`SConfirm.textsFor`), the payment questions, "Add again", a notice, the senders of Downloads, the line "added you to this group" |
| 4 | The largest text is 24 px in the settings, as with two fingers in a chat: `TEXT_SIZE_PX` and `clampTextScale`; the preview grows when its two messages would meet | `settings-screens.js`, `chat.html`, `settings.html` |
| 5 | The numbers on "Unread", "Groups" and "Agents" use the test of the list "Unread" (`isUnreadChat`), muted chats too | `chats-shell.js`, `home.html` |
| 6 | A picked file is read to its end (`AuditRules.readAll`): the restore, the package of a mini app | `LaunchPage.xaml.cs`, `AppNewPage.xaml.cs` |

## 2 · Accepted before the review
- A nickname that is one very long word of base58 letters counts as an address: the contact then has his short address.
- A member of a room with no name: the row of the room in the chats list has no sender.
- The names of GROUPS keep their own ways, but where a component is shared (chats list, contacts, topbar).
- `callbar.js` takes the text of a call last.

## 3 · Proof
- `scripts/pins-scanfix/a-names.mjs` (N1 to N6: 34 places on the built pages), `b-small.mjs` (T1, T2, U1, R1), `c-cs.mjs` (C1), `scripts/csh/ScanfixTests.cs`; `breaks.mjs`, 48 breaks.
- `compare.mjs`, by hand: 49 normal names at each place, this tree beside the base: the same markup at 1568 of 1568.
- `looks.mjs`, by hand, Chromium: Chat appearance on a phone of 360 px, 16 and 24 px, light and dark, the words of the 14 languages.

## 4 · Rounds
- Round 1, two readers: 1 MAJOR, 7 MINOR, 5 NIT; mended or accepted.
- Round 2, one reader, the mends only: 0 MAJOR, 5 MINOR, 8 NIT; mended or recorded.
- Round 3, the last, one reader, the mends of round 2: 0 MAJOR, 2 MINOR, 2 NIT, recorded in the status doc of the session. The code files are as this reader read them.
