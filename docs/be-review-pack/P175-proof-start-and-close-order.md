# P175 · THE SEARCH FOR A PAYMENT'S PROOF STARTS AT THE BLOCK THAT THE PACKET NAMES, WITH ONE STEP BACK; THE APP CLOSES IN AN ORDER THAT LOSES NO PACKET (batch syncfix)

★ **Please read this one before the release: it stands beside the check of payments.**

| Risk | Wallet / keys | Bridge change | Switch | Read |
|---|---|---|---|---|
| MEDIUM-HIGH (when a payment is shown as confirmed) | no key, seed, signing or sending code; which block a waiting payment is looked for in | none (no verb, no push, no text) | item 1: `ProofStartFlags.On` (`flagProofStart`, absent = ON; a stored 0 acts only in dev mode). Item 2: none (a hole is closed, #1321) | 9 min |

**Look here first:** `Spixi/Utils/ProofStart.cs` (whole, one page) · its four calls in `Spixi/Network/NetworkProtocol.cs` · `Node.stop()`.
**The rule over all of it:** a payment is confirmed by Ixian-Core alone, with the same proof as before. We only choose the block in which Core looks first. No change in Ixian-Core.

## Item 1 · What the code does now
`transactionsChunk3` carries `applied` for each transaction, the block that holds it; the app read the packet without it. `TransactionInclusion` starts at `blockHeight` (the block in which the transaction was made) and asks for one proof for each step. A wallet with an own transaction in almost every block syncs slowly.
| Step | Where | What |
|---|---|---|
| 1 | `handleTransactionsChunk3` → `offer` | only a transaction that is new in the wallet list; it is stored and waits as before (`applied` 0). A second object of it is read, with the named block. Taken only when the block is inside the asked range (above the last own header, up to its end), above `blockHeight`, and at least half of the redacted window is left |
| 2 | `pitData2` → `proof`, after `receivedPIT2` | a node sends one proof for each block with its answer, before the headers, and `receivedPIT2` cannot use it yet. It is kept for the headers that come after it, until a later proof clears it: only for a block in the asked range, only with the shape that a node sends (the kind, 3 levels, hashes of 44 bytes, every length inside the bytes), 4 MB at most; each is read one time |
| 3 | `handleBlockHeaders4` → `headers`, before `receivedBlockHeaders3` | the number is used only when that proof holds the transaction AND its hash is the one in the header of the named block: `PendingTransaction.transaction` now points to the second object |
| 4 | Ixian-Core | asks for the proof of that block and checks it against the header that it has stored, as for every payment |
| 5 | `handleBlockHeaders4` → `check`, after it | the search passed the named block without a proof, or Core did not take that header: the entry points to the FIRST object again, one time. Its search was never lost: it goes on where it stood |

A number that is wrong, missing or outside gives the search of before. A node that forges the number, the proof and the header together gains only the step back: some headers later the payment is searched as before. Nothing of a guess is stored, so a restart searches as before.

*Since batch small1 (P177) the look at the shape in step 2 stands before `receivedPIT2` and outside the lock; the case `pitData2` with the switch OFF has it too.*

## Threads and locks
| Object | Who reads and writes it | Under which lock |
|---|---|---|
| `Transaction.applied` of an object that an entry holds | Core only: the header check's thread and the queue's threads. `ProofStart` READS it (`Interlocked.Read`), it never writes it | Core's private lock (`pitCache`); we cannot take it and do not need it |
| `PendingTransaction.transaction` (which object) | Core reads it; `ProofStart` writes the reference | ours: the lock of `PendingTransactions.pendingTransactions`, the one that Core takes for the list |
| the list itself (add, remove) | Core and `Node`, as before; `ProofStart` adds and removes nothing | the same lock |
| the tables of `ProofStart` | the queue's low and medium thread | the same lock; no other lock is taken inside it, so no order of locks can go wrong |

A pass of Core that is in work while the reference changes still holds the other object. It can (a) move `applied` of that object: nobody holds it any more; (b) confirm the payment: with a real proof, and it removes the entry by its id. So no step is lost and no payment.

## Item 2 · The order of the close (`Node.stop()`)
| | Before | Now | Why there |
|---|---|---|---|
| 1 | chat storage, stream processor, mini apps | the same | messages first |
| 2 | **wallet list** | **queue, then header check: at most 2 s** | a stored header says "the transactions up to here are in the wallet list". No packet may be refused while headers are still stored |
| 3 | transfers, peers file | **header storage** | before the wallet list: a packet that is still in work after the 2 s can only store a transaction without its header, and that one comes again |
| 4 | **header storage** | **wallet list** | |
| 5 | **header check**, keep-alive, API | the rest of the wait of 2, no limit, as before; transfers, peers file, keep-alive, API | both storages are closed; a new start must not meet a queue that still ends |
| 6 | **queue**, network, update check, `pause()` | network, update check, `pause()` | the network can wait up to 5 s for a connection that is being made: nothing may wait for it |

Who calls it, all through `IxianHandler.shutdown()`: Delete account (the storages are closed before their folders are deleted, now with no packet in work) · the close of the window (Windows) · the end of the app (iPhone, Mac) · the end of the last screen (Android, on a pool thread). A restore does not call it. If the system ends the app in the 2 s, that is the end of a process: the stores are written in the order of the packets.

## Threat → rule → proof
| What could go wrong | What stops it | Proof |
|---|---|---|
| A payment is confirmed with less proof | only Core confirms; `ProofStart` calls nothing of it and writes no `applied` | pin n3; in every run each payment was confirmed in its own block |
| A node names a wrong block: too low, too high, in the future, another one each time | steps 1 and 3: without the proof of that block that fits its header nothing starts | csh `only_a_number…`, `a_number_is_used_only…`; `sync-run.mjs` name=low, high, end, future, max, random, half, with and without a proof that fits the lie |
| Core refuses a header after the start | the step back | csh `headers_that_come_without…`; `sync-run.mjs` lose=gap |
| The step back meets a pass of Core | we change the reference only | csh `a_pass_of_Core_that_is_in_the_middle…`, `two_threads…`; `sync-run.mjs` press=1 (the real Core, one more thread that runs its pass all the time) |
| A node sends a lot, or bytes that are no proof | only a proof as a node makes it is kept; the table has a limit; each proof is read once, and outside the lock of the waiting list (only its copy is inside; the look at its shape too, until P177: 2 to 6 ms for 4 MB, 20 to 50 ms for a packet of 49 MB that is refused); at most 1,000 headers of an answer are looked at; what is outside the asked range goes | csh `a_proof_that_has_not_the_shape…`, `an_answer_with_more_headers…`, `many_payments_of_one_block…`, `the_proofs_that_are_kept…` |
| A header is stored and its transaction is not, at a close | the order above | pin o1; `sync-run.mjs` close=: before, 5 of 21 closes lost own transactions (24 to 750, the three with a transfer that takes 5 s to end each time); now none in 28 closes, also with a packet in work after the 2 s |
| The change must go | the switch OFF = the text of before | pin n2 (SHA-256 of the three bodies without the four calls); `sync-run.mjs` on=0 |

## The measure
`scripts/pins-syncfix/sync-run.mjs`: the real Ixian-Core over TCP with a stand-in node on the same computer, one own transaction in each block, 200 ms delay, 2 s more for an answer with headers. A computer, not a phone: the ratio is the result.
| Run (240 s each) | Headers a minute | Confirmed / waiting / expired |
|---|---|---|
| switch OFF, two runs | 687 · 625 | 2,404 / 306 / 0 · 2,140 / 320 / 0 |
| **switch ON, two runs** | **3,016 · 3,125** | 11,960 / 71 / 0 · 12,314 / 146 / 0 |
| ON, each number wrong, with proofs that fit the lie | 562 | 1,861 / 349 / 0 (as OFF: three more OFF runs of this day gave 562 to 749) |

## Left open
- A relay or a node that does not send its proofs with the answer: the search stays as it was before.
- The two storages are still two: a process that is ended (not closed) between them is as before.
- The queue has two threads for the packets of a sync (the next block has its own). A close that meets both in the same moment can still lose the packet of ONE block; before, every packet of the gap.

⚠ C# UNCOMPILED here as an app: `ProofStart.cs`, `NetworkProtocol.cs`, `Node.cs`, `SpixiFlags.cs`. `ProofStart.cs`, the two handlers, the case `pitData2` and `stop()` were compiled and RUN with the real Ixian-Core `097341a`.
