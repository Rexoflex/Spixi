# Handoff — the look of four screens (`lastpolish`), 2026-12-31

## 0 · State
- `work/lastpolish` on `work/train14` @ `d5c203f9` (#3601–#3604, L502, no packet). Not merged, not walked. **No C#.**
- Numbers: `smoke test CLEAN — 8860 pass` (8870 − 10: 25 rows of the new pins, the rows of the old form gone; one full run to its end, alone, on the last code and tests) · CSH `pass=1617 fail=0` · app C# code lines 68,479 · switches 78 · verbs 202 · the `--check` gates, `cs-syntax-check`, the bridge contract, the isolation check, size PASS, gate-diff MISSING 0 · 44 deliberate breaks, each red as planned · `render.mjs` all green. `verify-locales` names one old point of the base (`id-id` `groundBlueGradient`).
- The full smoke ran three times: the first two found ten rows that read the old form or the new files (the brief, part 4), the third is the one that counts.
- The pictures of each state are one private page; its link is in the status doc of the session.

## 1 · What is built
`docs/review-brief-lastpolish.md` part 1; what was accepted: part 2; the rounds: part 4.

## 2 · For the join
- Move the links into the shells: `soft-sheet.css` into `home.html`, `contact_details.html`, `settings.html`, `wallet_sent.html`, and `empty-state.css` into `settings.html`, each after the last component stylesheet. Then take `scripts/lib/page-styles.mjs` and its call in `scripts/lib/inline.mjs` out, and its use in the W-h gate of the smoke and in `pins-lastpolish/d-look`. The built pages stay the same.
- `feefix` gives `tx.address` and `tx.fee` for a payment and `scan.since` in seconds; the sheets show them when they come.
- Dead style rules, in files of other batches: `wallet-receive.css` `.c-wallet-receive__qrcard`, `__addr`, `__addrvalue`, `__copy`, all of `.c-addr-sheet*`, `.c-sheet--addr` · `settings-shell.css` `.c-settings__ignored-empty` · `scan-progress.css` `.c-misstx__status`, `__check`, `__statuscol`, `__statushead`, `__statussub` · `base.css` the two selectors `.c-txsheet__addrvalue`, `.c-txsheet__rowvalue--id`.
- Left over in shells: `showClose: false` and `.c-txsheet__stamp` in `wallet_sent.html` (both without effect), comments in `settings.html` that name `addressInfoBody`, one comment in `contacts-shell.css`.
- `pins-pages1/c-looks` names `c-addr-sheet__short` in its list "no element has it": the word goes with the dead rule.
- Strings: build them again after the merge (`extract-strings`, `build-locales`, `build-strings-iife`), then the bundle, then the shells.
- The pill and the link in Wallet still say "Missing a transaction?"; the sheet says "Missing a payment?".

## 3 · Seen, not of this batch
- `txConfirmed` and `txPending` are in capitals in seven languages; they stand beside "Date" now and look loud.
- A Serbian date comes in Cyrillic letters, in the whole app (`docLocale`).
- A sheet has a handle, but no drag closes it, in the whole app.

## 4 · Owed
- The walk `docs/walk-lastpolish.md` (3 cards, about 11 minutes) with the next join; its card DECLINED needs the second copy of Spixi on the A52s.
