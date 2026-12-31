# Review brief — feefix (a payment shows what the other person gets, its fee, and always the address)

Branch `work/feefix`, from `work/train14` @ `d5c203f9`. The one question: **which payment shows a wrong amount, fee, name or address?**

## 1 · What is in
| Item | Where |
|---|---|
| One rule for the amount and the fee, for display only | `Spixi/Utils/PaymentAmounts.cs` (new); who asks it: `HomePage.loadTransactions`, `WalletSentPage.checkTransactionLocked`, `SingleChatPage` (the card of a request, the card of a payment, the tip), `ContactDetails.loadTransactions` |
| The address and the fee reach the wallet page | `HomePage` (`addPaymentActivity`, two arguments more), `src/shells/home.html`: `dressTx`, `txTextUnsure`, `txContact`, `faceOf`, `enrichTx`, the handler `addPaymentActivity` |
| The time of the start block | `Node.startBlockTime`, `setScanProgress` (fifth argument), `scan.since` |
| Two dead parts of `home.html` | the view for other tabs with its two texts, the second theme block; `selectTab` refuses a tab without a view |

## 2 · Facts to test the change against
- `Node.prepareTransactionFrom` puts the receiver first, then up to two relay nodes; each relay gets the larger of the fee and 0.01 IXI. A receiver who is a connected relay is not added a second time. `MiniAppActionHandler.processSendPayment`: all receivers, then up to three relays with the fee. A registered name: other type, no relays.
- The outputs keep their order when a transaction is stored and read (Ixian-Core writes and reads a list). A run with the real Ixian-Core at the pin, with the text of `prepareTransactionFrom` and a new wallet in memory: 0, 1 and 2 relays, a receiver who is a relay, amounts 0.01, 1 and 100, with and without a tag, made and "stored and read": the shown amount is what was typed, amount + fee is what the wallet pays.
- The Windows C# type-checks with the libraries of a build output: the same 13 messages about missing parts of the environment as on the base, no other.

## 3 · Known limits
- A payment to several receivers (a mini app can ask for one): the wallet shows the sum of all of them, with the name and the address of the first; Contact details show the part of that contact. A last receiver who is no contact and gets exactly the sum of a relay (0.01) counts as a fee, when fewer than three relays stand behind him: nothing in the transaction tells the two apart.
- The name of a contact who gets a relay output counts it to the amount: the amount is then too high by that output, never too low.
- The question of a mini app's payment and the report to the mini app (`MiniAppPage`, `SpixiTransactionInclusionCallbacks`) use the first output, as on the base.
- The day of the start block stands on our own note.

## 4 · Checks
`scripts/csh/PaymentAmountsTests.cs` (11 tests) · `scripts/pins-feefix/a-wallet.mjs` (W1 to W7, the built page) · `b-cs.mjs` (F1 to F3) · `breaks.mjs`.

## 5 · Verdict
**CLEAN after two rounds.** Round 1, two fresh read-only readers: MAJOR 1, MINOR 4, NIT 12. MAJOR, mended: Contact details showed the sum of all receivers for one of them. MINOR, mended: a sentence that named too many places; the words about the start block; no lock around the contact lookup; one sentence of row 3572. Round 2, one fresh reader over the mends: **MAJOR 0, MINOR 0, NIT 5.** Mended after it: three sentences and one test; no app code. It stays: the lock holds the list object of its beginning (Ixian-Core can put a new one there), as at other places of the app; a contact who got only the fee of a relay sees that fee in Contact details, and the details behind it show the whole payment.
