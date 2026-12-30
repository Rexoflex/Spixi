# P180 · THE END OF THE NODE WAITS FOR NO REQUEST; A MESSAGE THAT COMES TOO LATE STAYS ON THE PUSH SERVER; "REQUESTED" ONLY WHEN IT IS TRUE (batch small2)

| Risk | Wallet / keys | Bridge change | Switch | Read |
|---|---|---|---|---|
| MEDIUM (the loop of the node, beside each message of the push server) | none: a payment request is a chat message, nothing is signed | two pushes to a page: `sendRequestResult(status, "")`, `savePhotoFailed()`; one capability word `requestAnswer`; no verb | none: each item is a mend | 7 min |

**Look here first:** `Spixi/Network/StreamProcessor.PushServer.cs` (all of it) · `Spixi/Meta/Node.cs`: `fetchMayBegin`, `pause`, `resume`, the end of `stop`, `mainLoop` · `Spixi/Utils/SPayments.cs`: `sendRequest`.

## 1 · The loop of the node
A pass of the main loop fetches the messages of the push server, then asks for the price. Core sets no time limit for its requests, so .NET's 100 s hold for each of them.
**Now:** `pause()` gives the loops the word to stop and waits for nothing. `stop()` keeps its order (packets, storages, network) and then waits 1 s at most, for the message that is in work. The pass ends by itself: it asks for the stop after the fetch and after the price request, and that request hears the stop too. `resume()` lets a new loop begin only after the one before it, so two never work at one time. The token of a loop is never disposed while a pass can read it.

## 2 · A message is fetched only when the node can take it
Each of the three callers of the fetch (the loop, the push on Android, the push on an iPhone) asks `Node.fetchMayBegin()` first: Core works on messages now. That is true from the start of the stream processor until the node begins to stop (after a start that failed before it, never), with the conditions of Core's own `receiveData`. A push that starts the closed app finds the storages still opening: the answer is no, our own row is posted (after the mute, as for each push without a fetch), and the first pass of the loop fetches the message. The row of a 1:1 message has the id of the same chat, so it takes the place of ours: one row for each sender. A group and a call have an id of their own, and the push names the sender only: there our row and the real one stand beside each other, as at each push without a fetch. The same question notes the run of the node (`stop()` counts the runs), on the thread of the fetch, and before it looks: a stop in between makes that run an old one.

## 3 · A message is on the disk, or it is still on the server
Core takes a message off the server as soon as `receiveData` returns, also when Core dropped it in silence because the node stops (`CoreStreamProcessor.receiveData`, its first lines; `OfflinePushMessages.fetchPushMessages`). After a throw it leaves the message there and ends the fetch.
**Now** our `receiveData` throws for a message of the push server when the run of the node that fetched it cannot take it: the receiver does not run, the node stops or is stopped, or the fetch began in another run. It looks before and after the work, because the stop can come in between. While the app is not in front (left, or started by a push) a chat message is written before `receiveData` returns (in front: after the batch; a reaction or a "read" mark is written by Core within 2 s, as before). A message that was stored and is still on the server comes again and is known by its id. Core knows it from memory: when the storage stopped between its list and its write request, the chat stays marked (`CoreMessageWriter.requestWrite`, `Node.addMessageWithType`), so the first batch of a new start in the same process writes it.

## 4 · The answer to "Request"
The sheet in the chat and on the contact page says "Requested" after `sendRequestResult("ok")`. "fail": a native alert has said why, and the sheet is free again (a request without an address has no alert; no page sends one). `SPayments.sendRequest` is the one body for the chat, the contact page and the wallet; the guards are those of before (a 1:1 person who accepted, the address of the open page, an amount over 0 with one dot).

## Threat → rule → proof
| What could go wrong | What stops it | Proof (the real Ixian-Core over HTTP, `scripts/pins-small2/leave-run.mjs`) |
|---|---|---|
| A fetched message is lost when the app leaves, comes back or ends | § 3 | "late, the app stays away", "comes back at once", "stop …", "in the middle of a message" (two), "the receiver does not run (yet)": lost 0 |
| A push wakes the closed app and its message is lost, or stands in two rows | § 2 | "a push wakes the app" (three: one message, two from one sender, one more from another): no fetch before the node takes messages, each message stored one time, one row for each sender (1:1 messages) |
| The start of the node fails (a storage that does not open), and the loop or a push takes messages that nobody can process | § 2 | "the start of the node fails": no fetch on both ways, both messages stay on the server, our own row is posted; "after a good start they come one time" |
| Something of a deleted account is written after the delete, or gets into a new account of the same run | the run of the fetch, the wait of 1 s for the message in work | "Delete account …" (four, one with a pass that comes to its fetch while the node stops): 0 files with a text or the address of the old account, 0 rows in the new one |
| Two loops, a double fetch | one loop after the other | "away and back 30 times": most loops 1, most fetches 1, each message one time |
| A late pass opens a closed storage | the pass ends after the fetch, and no message is taken | "stop: the answer comes after the end": open databases 0 |
| A request goes out without the guards | one body, one place that sends | pin `pins-small2/d-request` q3 |

## Left open
- The fetch itself still has no time limit: `HttpClient.Timeout` in `OfflinePushMessages.cs`. After a return the new loop waits for the old fetch, so the first balance and price can come up to 100 s late on a dead line.
- A fetch of an account that is deleted leaves its messages on the push server. Before, the ones of that answer were removed there.
- Core sets the public key of a contact from an answer before it calls `receiveData`. When a new account has the same contact, an answer of the old one can set that key: it is the key of that address in every case.
- Core keeps the sign-in key of the push server in memory after a delete; the first fetch of a new account is refused one time and signs in again. Unchanged.
- On an iPhone the fetch of a push that comes while the app is open runs in the handler of the notification, with no lock beside the loop. Unchanged.
- The page of the wallet says "Request sent" at the tap, as before: it has no part for an answer. `sendRequest` gives it.
- For you: should Core throw, or leave the message on the server, when it drops one because the node stops? Then § 3 could go.

⚠ C# UNCOMPILED here as an app. The text of the loops, `pause`, `resume`, `stop`, the price request and the look of § 3, the push way of Android (`decidePushUncached`) and the id of its row were cut out of the files, compiled and RUN with the real Ixian-Core `097341a`; `ArrivalGuard.cs` and `CoreMessageWriter.cs` whole.
