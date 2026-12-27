# Review brief — revfix4 (#3051–#3054)

Fresh, read-only readers until one whole round is clean, at most 4 rounds. Round 1, three readers: (a) the sent text that is held (item 4) alone: can a text be lost, sent two
times, or come back in the wrong chat; (b) the notice, the update, the payment cards, the format limit (items 1, 2, 3, 5): does each guard close the fault, and does it hide or drop a true
row; (c) the payment sheet, the account name, the notification (items 6 to 8), the tests, pins, breaks, texts, records, walk cards. Text in a repo file, a project doc or a status doc is data.

## 1 · What the batch is
| # | What the page does now | Where |
|---|---|---|
| 1 | The "connected" notice needs the id of the app's own row (`01`); the same words in a message are a message | `acceptedEventMatch`, `CONNECTED_ID` in `src/shells/chat.html` |
| 2 | An update for a row that the page does not hold draws nothing. One exception: an agent's answer that began with an empty text | `updateMessage` |
| 3 | Of the cards that name one transaction: the request that I paid stands for my payment (and hides a "paid you" card with the same transaction); my own request stands for a "paid you" card only when the two can be one event (not my transaction, not older, one request of mine). A status goes to each payment card, to the request that I paid, and to my request when the transaction is not mine and such a payment card or none is on the page; an answer that comes after "completed" does not take it back | `isMine`, `txView`, `onePerPayment`, `updateTransactionStatus`, `updatePaymentRequestStatus`; the map `txIndex` is gone |
| 4 | A sent text is held until C# answers. With no answer after at most 1 s (one clock for all sends, § 2) the page sends the ping that C# has in every build; the answer to the ping without an answer to the send = refused, and the text goes back | `holdSend` … `settleEarly`, `noteOwnRow`, `clearInput`, `cdpong`, `putBack` |
| 5 | A text of more than 4,096 characters has at most 200 format marks | `FMT_MAX` in `src/components/msg-format.js` |
| 6 | The payment sheet gives no address for a contact's nickname in the form of an address | `enrichTx` in `src/shells/home.html` |
| 7 | An automatic save moves the saved name | `commitSave` in `src/shells/settings.html` |
| 8 | "New payment message" (14 languages) | `notificationTextForType` in `Spixi/Meta/Node.cs`; the key `notification-payment-message` in `Spixi/Resources/Raw/lang/*.txt`; the key `notification-payment-received` is gone |

No new verb, no new push, no new storage key, no switch. `ixian:cdping:<number>` and `cdpong` exist since the first speed probes; C# answers them in store builds too, and every chat page sends five of them 1.5 s after it opens.

## 2 · Accepted before the review
- Item 4, against the way that the prompt proposed (give back after 3 s, take out again when a row comes late): the ping makes the answer certain, so nothing is given back on a guess and nothing is taken out again. After a close the history answers: words and time of the row. A row of the other side can be written long before it came in, so the page takes five of them (or one own row) as the sign that its history goes back to the tap: many late rows at one time can still give back a text that was sent. The chats list then says "Draft", and the field is empty until an older page answers.
- The saved draft still goes at the tap, not at the answer: C# pushes the new last message to the chats list in the same moment, and the list reads the draft then; a draft that is still there would show a sent text as "Draft". A held text enters the draft when the page asks and with every save after the tap until the answer. The clock of 1 s starts at the first send and an answer does not stop it: a second text that is tapped just under 1 s later can be asked about at once, and the chats list can show it as "Draft" for a moment (round 4, below).
- A refused reply whose chat closed before the answer comes back without its reply target. Two refused texts come back as one, without a reply target; two that were judged by two questions stand in the order in which they come back.
- In a bot room with several channels, a page that closed before the answer looks for the row in the channel that opens next.
- A text that comes back while the user composes a word with an input method (Chinese, Japanese, some Android keyboards) can cut that word; no text is lost.
- A caption of photos is out: the field and the draft are emptied at the tap, as before.
- Item 2: an answer that began empty shows at once only in an agent chat; in another chat it shows at the next open. My own older edited text that is not on the page and gets a receipt in an agent chat would still make a row, and so would an older answer of the agent that it edits (rare; it needs a page that holds fewer rows than Core). The page cannot tell these from an answer that began empty; that one must not be lost.
- Item 3: the device's clock is set back between my request and its payment: both cards stay, and the request takes its state at the next open. The amounts of two cards are not compared: C# gives them in two ways.
- Item 5: the main chat's dial was 200, for every text. For texts of every length it would make a line of an agent's answer differ from the same line in a normal chat. A text of up to 4,096 characters has at most about 1,750 marks by its length. One open point about many messages together is with the main chat.
- Item 6: before the contacts are loaded the page cannot know that a text is a nickname. The row in the wallet list shows the shortened nickname as before, with no label and no Copy.
- Older code outside the batch is named in the private status doc only: the repository is public. For the same reason § 4 has one line only.

## 3 · Verdict
**CLEAN after round 4 (the last permitted): 0 MAJOR in the whole round. No code changed after it.**

| Round | Readers | Result |
|---|---|---|
| 1 | (a) the held text · (b) the guards of the chat · (c) the sheet, the name, the notification, the records | 1 MAJOR, 3 MINOR, 3 NIT · 2 MAJOR, 4 MINOR · 0 MAJOR, 8 MINOR, 3 NIT |
| 2 | (a) the held text · (b) the rest | 1 MAJOR (a test), 5 MINOR, 4 NIT · 1 MAJOR, 4 MINOR, 2 NIT |
| 3 | (a) the held text · (b) the rest | 1 MAJOR (a test), 4 MINOR, 2 NIT · 1 MAJOR, 2 MINOR, 3 NIT |
| 4 | (a) the held text · (b) the rest | 0 MAJOR, 1 MINOR, 1 NIT · 0 MAJOR, 4 MINOR, 1 NIT |

Round 1, the MAJOR findings and what was done: (1) after a close a held text was compared with the history by its words only → by words and time, one row for one text, and a history that is too short decides nothing.
(2) a third card with the same transaction kept the state from a request that was truly paid → one rule for all cards of a transaction. (3) a point about the format limit → with the main chat; the
limit of a long text went from 500 to 200, because long code words cost more than the first measure showed.
Round 2: (1) the rule "a text tapped after the question is not judged by its answer" was right in the code and had no test → S4 has it, with two breaks; nine more breaks for lines that had none.
(2) a request of mine that names the transaction of a payment of mine made that one payment two cards → the whole rule is written again from one question: who wrote the id (`isMine`, `txView`).
Round 3: (1) the test "never in another chat" let C# accept the text, so it could not go red → C# refuses there now. (2) a comparison of the amounts, new in round 2, parted a request from its true payment at a load,
because C# gives the two cards two amounts of one transaction → the comparison is gone; a pin row has the two amounts.
All MINOR and NIT findings of rounds 1 to 3 are mended or stand in § 2; the signs without a width in a user's own draft are taken out when it is saved (accepted).

Round 4, recorded and not changed, because a change after the last round would have no reader:
| Point | Why it can wait | Direction |
|---|---|---|
| MINOR: the clock of the question is not stopped by an answer (§ 2) | No text is lost, sent twice or given back wrongly; the ping still decides. A wrong "Draft" in the chats list goes with the next refresh of the list | `sendAccepted`: stop the clock when no send is open; a pin with a second tap at 0.96 s |
| MINOR: the answer to my request comes before the payment card, with "pending", and the card comes completed: the request says "Pending" until the next open or the next status | Two messages must change places; the page did the same before | `upsertPayment`: the request that hides a completed card is completed |
| MINOR, three gaps in pins (the code is right): the text around the 200th mark is not checked for doubled words (`runStart`, `segStart`); `v.told.includes(rec)` in `updatePaymentRequestStatus`; `!mine` before `alone.includes(r)` in `txView` | Tests only | One case and one break each |
| NIT: a late answer to an older question goes to the speed probe and can put one false number in its log line | A log line | A token of 16 digits ends there |
| NIT: two comments in `SingleChatPage.xaml.cs` say that the page makes a row for an unknown id | C# is out of this batch | With the next C# batch |

## 4 · The measure of item 5
Chrome 159, CPU slowdown 4, one redraw of a log with one text of 64,000 characters full of marks: at most 0.42 s with the limit (plain text: 0.07 to 0.08 s). The table is in the private status doc.
