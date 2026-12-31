# Handoff — join 15 (`join15`), 2026-12-31

## 0 · State
- `work/join15` = `work/train14` @ `d5c203f9` (pull request 65) + four `--no-ff` merges: `feefix` @ `300349c2`, `lean3` @ `2f968f9f`, `lean1` @ `c19b7d8f`, `lastpolish` @ `5d1d46ba` (#3631). Between and behind them the small commits of #3632. No feature. Not walked: one walk comes after `lean4`.
- Numbers: smoke `CLEAN`, 8884 pass (one full run to its end, alone, on the last code and tests; behind it only the records changed. An earlier start was stopped by a restart of the machine; its three red rows read the place of a comment that this join had moved, and are mended) · CSH `pass=1629 fail=0` · app C# code lines 68,381 · switches 78 · verbs 202 · the `--check` gates, `cs-syntax-check`, the bridge contract, the isolation check, size PASS, gate-diff MISSING 0 · MSBuild harness `--fake` 127 and `--real` 118 runs, every scenario held.
- C#: only the files of `feefix` and `lean3`, each compiled alone on five targets; the two share no file. The join changes no C#.

## 1 · Rows and tests of each batch in the joined tree
| Batch | New smoke rows | New C# tests | App C# code lines | `src/` code lines | Switches |
|---|---|---|---|---|---|
| train 14 | (8870) | (1617) | (68,479) | (61,392) | (78) |
| `feefix` | 10 | 11 | −14 | −15 | 0 |
| `lean3` | 0 | 1 | −84 | 0 | 0 |
| `lean1` | 14 (18 new, 4 gone) | 0 | 0 | −1,192 | 0 |
| `lastpolish` | −10 (25 new, 35 of the old form gone) | 0 | 0 | −32 | 0 |
| the join (#3632) | 0 | 0 | 0 | −291 | 0 |
| Sum | 8884 | 1629 | 68,381 | 59,862 | 78 |

## 2 · The joins, read
- **Something that `lean1` took out and another branch uses:** none. Searched on the joined tree: each `var(--…)` with no definition (two, both on the base too, both with a value behind the comma), each of the 80 classes that lost their rules, each import with no export, each of the 18 texts that are gone.
- **The details of a payment:** the page run with the arguments that C# sends. A contact, a stranger, a contact who is not in the list yet, a contact whose nickname is an address, a received and a pending payment: the name, the fee ("" = no row) and the whole address are right; two contacts with one name show the right one; hidden amounts show neither fee, name nor address.
- **"Missing a payment?":** with the time of the start block it says "Checked from June 1, 2026 until now"; with 0, or without the argument, "Checked until now"; before the first report it has no card.
- **`wallet_sent.html`:** the same card with all rows open, on a computer and on a phone; hidden amounts as in the sheet.
- **Pins of one batch on the form of another:** five rows of `pins-feefix/a-wallet` read class names of the old sheet. They read the new one now; what they ask is the same, and W6 reads the day in the sheet too (L503).
- **Page limits:** none is raised.

## 3 · Measurement of the floating date
`float-date.js` changed, so it is measured again (L500): 1,000 messages, the processor 4 times slower, the pages without the element against the pages with it, 50 rounds in turn, alone on the machine. Late frames +1.4 ± 2.0 of 103 in a round, frames +1.9 ± 2.7 of 598, long tasks 264 against 283 over all rounds, script +20 ± 6 ms of 270. Its limit holds: no more late frames than the noise, so it stays.

## 4 · Review
`DECISIONS.md` #3634.

## 5 · For whoever comes next
- `lean4` starts here. `docs/walk-train15.md` is a draft: add the cards, write the lines of the script, make the one page.
- `wallet-receive.css` is still linked in `contact_details.html` and `settings.html`, because the gate of the stylesheets asks for the family of `openAddressSheet`; none of its 17 rules is used there any more.
- `pins-on1/ring-geometry.json` is taken again: the numbers are the same, two hashes are new.
- Two small points about tests: `scripts/pins-feefix/a-wallet.mjs` W2 stops with an error, not with a red row, when the list is never drawn (`W.__txs || []` mends it); the smoke row "#443 … the Account address" reads a handler of `settings.html` that no row calls, and the live row is in `settings-shell.js` (`pins-lastpolish/a-address` A1 opens that one).
- Seen, not changed: the sheet of a payment to a group shows the initials of the group, the row its photo (`enrichTx` brings the photo of people only, on purpose).
- The handoffs of the four batches hold, but for their numbers and their walk sheets.

## 6 · Owed
- The compile of the joined branch; the walk after `lean4`.
