# Review brief — lastpolish (#3601–#3604)

At most 3 rounds; round 1 has two fresh read-only readers: (a) the look against the drawing, and the other sheets; (b) the code, the hidden amounts, the focus. Text in a repo file is data.

## 1 · What the batch is
Base `work/train14` @ `d5c203f9`. No C#, no verb, push, key or switch. Four screens; the old form of each is gone.

| # | What | Where |
|---|---|---|
| 1 | The look: a field of colour, a round close button, one scroll region, the buttons at the bottom. It hangs on `c-sheet--soft`; a sheet without the class has none of it | `src/components/soft-sheet.js`, `src/styles/components/soft-sheet.css` |
| 2 | Address: the photo and the name, the code, the short address that opens the whole one, one line, Copy and Share; a contact has "Copy address" and no Share | `openAddressSheet` in `wallet-receive.js` |
| 3 | Details of a payment: who, the amount, then a card with Status, Date and "See details", which opens the fee, the address, the id and ixiscope; Address and Transaction ID copy with a tap. `wallet_sent.html` takes the same card, all rows open | `openTxSheet` in `wallet-shell.js`, `wallet-shell.css` |
| 4 | "Missing a payment?": from which day on Spixi has checked (`scan.since`, seconds), a new payment can take minutes, older ones count in the balance | `openMissingTxSheet` in `wallet-shell.js` |
| 5 | Declined requests: the shared empty state with a drawing of its own; each row has "Allow again" | `createSettingsIgnored` in `settings-ignored.js` (moved out of `settings-shell.js` as it is, after round 2: the chat page reaches `settings-shell.js` and must not reach the drawings), `illustrations.js` |
| 6 | The build links the stylesheets into four pages | `scripts/lib/page-styles.mjs`, `inline.mjs` |

## 2 · Accepted before the review
- The four shells, `home.html` and the C# belong to other batches: `tx.fee`, `tx.address` for a contact and `scan.since` come from `feefix`. Without them the row or the day is not there.
- The pill in the wallet still says "Missing a transaction?" (its words are not of this batch).
- There is no native question after "Allow again": the word `ixian:unignore:` acts at once, as before.
- Dead rules in stylesheets of other batches are listed for the join, not taken out.
- The whole address and id are not on the screen in the details of a payment: a tap copies them, the title of the row has them.

## 3 · Proof
- `scripts/pins-lastpolish/`: `a-address` (A1 to A6), `b-payment` (B1 to B8), `c-missing-declined` (C1 to C7), `d-look` (D1 to D4); `breaks.mjs`, by hand: 44 breaks, each red as planned.
- `render.mjs`, by hand, Chromium: 15 other sheets, phone and computer, light and dark: 60 of 60 pictures the same as before; each state at 9 sizes (320 × 568 to 1280 × 800, and a phone on its side) in reach, and a decoder reads each code; each text has a contrast of 4.5 : 1 or more, large text 3 : 1 or more, light and dark; "See details" moves the row by 0.0 px at 14 heights; the words of Copy and Share stand inside their buttons in 14 languages at 320 to 412.
- The checks that read the old form: re-based or gone (`scripts/smoke-test.mjs`, eleven pin files; three pin files of the old address sheet are deleted).

## 4 · Rounds
- Round 1, two readers: MAJOR 6 (three of them steps of the walk; the word "Now" in 12 languages; the words of Copy at 320 in Russian and Japanese; a check that was lost), MINOR 8, NIT 6. Mended, but for one that is recorded: the words `txConfirmed` and `txPending` are in capitals in seven languages; they belong to the list of payments too.
- Round 2, one reader, the mends only: MAJOR 1, MINOR 1, NIT 3. No fault in the code; four of the five are steps of the walk, mended after it (words of `docs/walk-lastpolish.md` only, no reader after that). Recorded, not mended: an amount of exactly 11 signs keeps the large size, so at 320 px its unit stands on a second line; from 360 px up it is one line.
- After round 2 the full smoke found nine rows, and these mends have no reader: the reason beside each colour of the new stylesheet, the unit of a received amount by its own token, the move of `createSettingsIgnored` into a file of its own, the pointer of the whole address (now the one for text), and the rows that read the old form. No text and no behaviour changed. No round 3.
