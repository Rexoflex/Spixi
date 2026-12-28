# P179 · THE ANSWER TO A PAYMENT REQUEST IS KEPT; AFTER A THROW IN A SEND THE APP SAYS TO LOOK IN THE WALLET (batch revfix13)

| Risk | Wallet / keys | Bridge change | Switch | Read |
|---|---|---|---|---|
| MEDIUM (beside the send of a payment) | none: how a payment is built, signed, confirmed and sent is unchanged | none (no verb, no push; one new text for the reason of "fail") | none: holes are closed (#1321) | 5 min |

★ **Read before the release.**
**Look here first:** `Spixi/Utils/SPayments.cs`: `rowsWith`, `answerRequest`, `textAfterThrow`, `queuedPayments`, and `handlePayRequest` from the native confirm to its end · `Spixi/Utils/ArrivalGuard.cs`: `change` and `openRow`.

## 1 · The answer to a request
A request is a stored chat row. Its text is the amount (open), `:` and the id of the payment (paid), or `::` and the amount (declined). `Friend.getMessages(channel, n)` with `n` other than 100 replaces the list in memory with a read of the file, and the file is written up to 2 s late. So a mark on a row object holds only when that object is still in the list, and when the file has it before the next read.
**Now there is one home, `answerRequest`:** the mark, then the card, then the message to the asker. The mark is made by `ArrivalGuard.change`: find the row in the list that Core holds now, change it, note it in the ledger that `loadMessages` asks after each read (no older copy there takes its place), write the channel at once, and look again. It is done when the list is the one from before the write: a load on another thread can replace it at any moment, and then another list was written. Messages that arrive ask for no more turns. After the native confirm `handlePayRequest` looks at the stored row again (there is no wait between this look and the send): a request that has an answer, or that the asker deleted meanwhile, is not paid and says "gone". A load can leave a list that ends below an older request: then `rowsWith` reads the whole chat, between the same two calls of the ledger as `loadMessages`.
The asker's side (`StreamProcessor`, `requestFundsResponse`) notes the answer in the same ledger. The card gets the answer again behind a page of older rows that is on its way or queued (`updateRequestFundsStatus`).

## 2 · A throw in the middle of a send
`Node.addTransaction` stores and queues a payment before its last steps (the row in the chat, the message to the receiver's app). A throw in these steps came back as "could not be sent, try again", while the payment goes out.
**Now:** from the start of `Node.sendTransactionFrom` on, a throw gives the words "No response from the app. Check your wallet activity before you try again." (the text that the page has for no answer, 14 languages). They are true in both cases. This holds for a wallet send and for a paid request. Before the send nothing changes: a wrong amount or address, too little balance, a second dialog and a cancel say what they said.
**A paid request after such a throw:** Core's queue is compared with the queue at the start of the send. A new payment of this amount to this contact is the payment of this send: the request takes it as its answer, as after a normal send ("queued" is all that a normal send knows too). No such payment: nothing was queued, and the request stays open.

## Threat → rule → proof
| What could go wrong | What stops it | Proof |
|---|---|---|
| One request is paid two times | the mark is in the list and written to the file at once (one gap of microseconds: "Left open"); the look after the confirm | the run with the real Core, 14 orders of events (`scripts/pins-revfix13/pay-run.mjs`); csh `RevFix13Tests`; pins r1, r2, r7 |
| "Paid" for a payment that is not out | the mark needs the payment that `sendTransactionFrom` gave back, or the one that Core holds in its queue and did not hold before | the run: a throw before the queue step leaves the request open; an older equal payment is not taken |
| The user sends again because the app said "try again" | the words after a throw | the run: a throw after the queue step, injected and by Core itself (the node stops); pins r3, r4 |
| A new way around the native dialog | none: the two sends, their arguments and their place after the dialog are unchanged | pin r3 `oneSend`; `pins-fixb2/d-pay-confirm` (the body of `confirmAndAuth` byte for byte) |

## Left open
- **One gap of microseconds in `ArrivalGuard.change`:** a load on another thread that has put the noted row back into its list, and has not yet marked the channel, makes the loop end while the file still has the open row. That load asks for the write itself, so the file is right up to 2 s later; only an end of the process in these 2 s keeps the open row. Not seen with the real Core (1,200 answers); shown with a model. The mend is one statement (mark the channel for each further turn, in the `else` of the end condition). Train 10 tried it and left it out (#3282): it also writes the list of a load that has not cut its first second yet, and Core's writer then drops older rows of that second (run with the real Core, one order made by hand). So the mark must be made only when the row in the other list is the noted object itself (a copy from the file has the answer already). That form passed all cases in the reader's copy and waits for the next change of this file.
- **An answer to a request that has many newer messages after it** (about 50 after the chat was opened, about 100 after a start): Ixian-Core looks the request up in the messages that it holds in memory (`handleRequestFundsResponse`), does not find it and drops the answer, before this app hears of it. The asker's card stays on "waiting"; no money is lost. It is the backend's part.
- A tip and a payment of a mini app have their own path and their own texts: unchanged.
- `sendTransactionFrom` gives null when Core already holds the id (about 1 in 1,000,000): the text stays "Please enter a valid amount."
- An answer that C# gives more than 125 s after the tap comes after the page has given up: the page says "No response from the app …", and the payment is made. Unchanged.
- The asker's side marks the row that it has just looked up and then notes it: a whole load between the two (microseconds) could leave the asker's card on "waiting". No money.
- A send that Core refuses at its start, because the balance fell while the dialog was open, throws too: the user reads the new words, and nothing was sent.
- After the rare read of the whole chat Core's list stays long until the next load: each write of that chat takes longer.
- The card's late repeat can wait for the next page of older rows, when the page that it waited for ended at that moment. The stored answer is right; it is the pattern of a late edit and a late delete. When the chat has no payment row of this transaction, that late repeat can show "Pending" on a card that is done already, until the chat is opened again; and when the language is changed while a "declined" waits, the card can show Pay and Decline again until then (C# answers "gone").
- For you: what can throw after the queue step in `Node.addTransaction`, and whether these steps should be caught there. Then `sendTransactionFrom` could give the payment back and the comparison of the queue could go.

⚠ C# UNCOMPILED here as an app (4 files). `SPayments.cs`, `ArrivalGuard.cs` and `CoreMessageWriter.cs` were compiled and RUN with the real Ixian-Core `097341a`; the lines in `StreamProcessor.cs` and `SingleChatPage.xaml.cs` were only parsed.
