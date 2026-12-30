# P187 · THE KEYS UNDER A MODAL LOCK; WHAT DELETE ACCOUNT TAKES; THE NOTICES OF THE IPHONE; THREE SMALL RULES (batch revfix15)

| Risk | Wallet / keys | Bridge change | Switch | Read |
|---|---|---|---|---|
| MEDIUM (who has the key focus under the app lock; Delete account empties three folders more) | none: no password, key, seed, signing or payment code; the wallet file goes as before | none (no verb, no push) | none: rules are made complete (#1321) | 6 min |

**Look here first:** `Spixi/Utils/SpixiContentPage.KeyCover.cs` (`keysBelongTo`, `syncKeyCover`, `moveFocus`) · `Spixi/Utils/WipeRest.cs` (`accountFolders`) and steps 1 and 3 of `SettingsPage.wipeEverything` · `Spixi/Meta/SNotificationPrefs.cs` (`rowGoes`).

## 1 · The keys under a lock on Windows (goes on from P160)
One function, `keysBelongTo`, says who has the keys: the lock that the user sees, as soon as its page can take a password. While it loads, the panel of the app has them, no page.

| The lock | The pages under it | Who has the keys |
|---|---|---|
| in place over the chats (P160) | out of the key focus | the lock |
| a modal page (over a mini app, or when it cannot be shown in place) | out of the key focus: the page in front, the overlay, each other modal page | the lock |
| the lock of a cold start | there is none | the lock |
| any lock that still loads | out of the key focus, a lock below it too | no page |

The state is read again when: a lock changes (as before), the page of a lock has loaded, a modal page went, the window became active. The last one moves the keys and nothing else: no lock, no unlock and no read state hangs on it.
A WebView2 gives the focus on into its page only when it GETS it. So at the two moments in which it can have the focus while its page has no caret (the page just loaded, the window just became active), the focus goes one time to the panel of the same lock page and comes back. An open alert over the lock keeps the keys.
After the unlock the element that had the focus gets it back, one time. Android, iPhone and Mac: the same calls and the same result as before; the system gives the keys to a modal page there.

## 2 · Delete account
| Folder in the user folder | Who writes | Who reads | Delete account |
|---|---|---|---|
| `Chats/<address>` | Core's message files; beside them the files of the threads (`SThreads`) and of a message that waits (`SAgentWork`) | the chat, the lists of shared items and downloads | each entry goes, also of a contact who is in no list now |
| `Voice` | `SingleChatPage.sendVoiceFile` (an own recording that goes out as a file) | the rows of the chat; the look at the start for broken files | each entry goes |
| `AppsStorage/<app>` | `MiniAppStorage` (what a mini app stores) | the same app, also when it is installed again | each entry goes; the copy in memory before the folders, so that nothing waits to be written, and after them |

The three folders themselves stay (empty). After the node has stopped and the contacts are cleared, before the wallet. Each entry in its own try; a link is removed as a link, nothing behind it.
**The network:** the wipe pauses the two client managers (`NetworkClientManager.pause`, `StreamClientManager.pause`), then the node stops. `Node.connectToNetwork` resumes them for the next account of the same process, as before.

## 3 · The notices of the iPhone and the Mac
`SNotificationPrefs.rowGoes` decides for each row in the notification centre of both systems at each tick.
| Row | It goes when |
|---|---|
| a call | its chat is open (as before) |
| a row that the app posted (it names its chat) | nothing is unread in that chat, or its contact is gone; the row of a contact request stays until it is answered |
| a row of the push provider (it names who wrote) | a later fetch from the push server ended well, nothing is unread in the chat with him or in a group with him, and no contact request of his waits (the row can be the one of the request) |
| the same, no contact of that address | a later fetch ended well, and nothing is unread at all |
| any row, the contact list is not loaded yet | not now |

`clearNotificationsAfterInit` asks the same rule. Delete account still takes every row. Android is unchanged.

## 4 · Small ones
- **Names:** in every private group, one that hides its members too, a name with the shape of an address counts as "no name" (P163). The name of an own contact has the rule too in the chats list, on a reaction and in a file notification. In a group that hides its members the row says "Hidden member", the chats list and a reaction show no name. The names that the list of a bot room gives are unchanged.
- **Declined app invites** stand in the file that no system backup takes (`localonly.json`), like the joins and the played voice messages. The list of an older version moves there at the first read; its preference goes only after the file is written.
- **A call that is declined with a message:** the call is declined at once. The message waits with the others while an agent works on that thread (`SAgentWork.hold`, P178), as a typed one does.

## Threat → rule → proof
| What could go wrong | What stops it | Proof |
|---|---|---|
| A key reaches a page under the lock | every page on the screen is out of the key focus, also while the lock loads; the list of the pages is the one of the opaque cover | `pins-revfix2/keycover-run.mjs` (the real file over stand-ins, 34 rows on each platform); pins `pins-revfix15` k1, k2. OWED: walk KEYS-LOCK |
| The lock is up and has no caret | the four moments above | rows 22 to 33 there. OWED: walk KEYS-LOCK |
| The focus jumps away while the user types in the lock or in a page | nothing moves when no lock is up; `again` only at two moments; an open alert is left alone | rows 25 to 28 |
| Delete account takes what must stay | three names, only below the user folder, no link followed; downloads and the other steps as before | csh `the_three_folders_are_emptied_and_nothing_beside_them` |
| One held file stops the wipe | each entry alone; each step in its own try | csh `one_folder_that_fails_stops_no_other_one` |
| Something of the network goes on after Delete account | both client managers are paused, and end with the node | `pins-revfix15/wipe-net-run.mjs` with the real Ixian-Core: the process ends by itself; pin w3 |
| A notice goes too early, or stays for ever | the table above, one function | csh `RevFix15Tests` (4 cases); pins n1, n2. OWED: walk I-NOTICE |
| The list of declined invites is lost | read, write the file, then remove the preference | csh `PeerRowsTests` (2 cases) |

## Left open
- iPhone and Mac: after an unlock the caret is not put back (P160).
- The iPhone looks at its rows only while the push provider runs.

⚠ C# UNCOMPILED as an app: `App.xaml.cs`, `SpixiContentPage.cs`, `SpixiContentPage.KeyCover.cs`, `LockPage.xaml.cs`, `SettingsPage.xaml.cs`, `Node.cs`, `VoIPManager.cs`, the `SPushService.cs` of iPhone and Mac. The Windows C# was type-checked against the libraries.
