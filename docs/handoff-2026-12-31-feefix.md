# Handoff — feefix, 2026-12-31

## 0 · State
- `work/feefix` on `work/train14` @ `d5c203f9`. DECISIONS #3571–#3575 (#3576–#3580 stay empty) · L499 · no packet · no switch, no verb.
- ⚠ **C# UNCOMPILED:** `Spixi/Utils/PaymentAmounts.cs` (new), `HomePage.xaml.cs`, `SingleChatPage.xaml.cs`, `ContactDetails.xaml.cs`, `WalletSentPage.xaml.cs`, `Node.cs`. The Windows C# type-checks here with the libraries of a build output.
- Numbers on the last tree: smoke `smoke test CLEAN — 8880 pass` (8870 + 10; one full run, alone, 76 minutes) · CSH `pass=1628 fail=0` (1617 + 11) · app C# code lines 68,465 (−14) · switches 78 · verbs 202 · the `--check` gates, `cs-syntax-check`, the bridge contract, the isolation check, size PASS, gate-diff MISSING 0 · MSBuild harness held (127 fake, 118 real) · 45 deliberate breaks: 43 red as planned in the full run, two were red in one more test than their list said; the list is mended and the two ran again as planned.
- Review: `docs/review-brief-feefix.md` § 5.

## 1 · For whoever comes next
- A new place that shows a payment asks `PaymentAmounts.of(tx, sent)`; a place that is about one person asks `PaymentAmounts.sentTo(tx, person)`. Never `Transaction.amount`: it holds the fees of the relay nodes.
- The wallet page has `tx.address` and `tx.fee` on each payment (`fee` = text with the unit, `""` = none). A new field that says who or how much goes into `dressTx`, so that hidden amounts hide it.
- The sheet about a missing payment gets `scan.since` (seconds, 0 = not known). `scan` is `null` before the first report.
- A new start block: its height and its hash in Ixian-Core, and the one line `Node.startBlockTime` (height and time). Until that line is changed the page shows no day.
- The texts `tabAccount` and `tabNotReady` are gone from the 14 languages.

## 2 · Owed
The compile for the four targets · the walk `docs/walk-feefix.md` (2 cards, about 8 minutes; they send 0.01 IXI each between test accounts), with the next join.
