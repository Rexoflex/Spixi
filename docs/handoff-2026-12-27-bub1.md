# Handoff — bub1, 2026-12-27

## 0 · State
- `work/bub1` from `work/revfix4` @ `cc53f54f`. The look of eight chat bubbles and the three dots beside a message on the computer. DECISIONS #3131–#3134 · L461 · no packet · no switch · no C#.
- Numbers: `smoke test CLEAN — 8545 pass` (8526 + 20 new rows − 1 retired) · CSH 1353 · `size-check` PASS · the `--check` gates · `gate-diff` MISSING 0. Review: `docs/review-brief-bub1.md` § 4.
- Pages: `chat.html` 1,037,622 → 1,025,224 characters · `index.html` 732,939 → 733,051 (133 free under its limit). No limit was raised.

## 1 · What is in
| Part | Files | Row |
|---|---|---|
| The parts: round button, ring, "Tap to load", the face with the circle | `src/components/bubble-parts.js` (new) · `markFace` in `avatar.js` · `.c-round`, `.c-ring` in `message-bubble.css`, `.c-marked` in `avatar.css` | #3131 |
| File, payment, call, app | `src/components/typed-bubbles.js`, `typed-bubbles.css` | #3131, #3132 |
| Photo that waits, GIF | `media-bubble.js`, `media-bubble.css`, `createImageFileBubble` | #3132 |
| Voice file, quote, reply bar | `message-bubble.js`, `message-bubble.css`, `composer.css`, `tokens.css` | #3132, #3134 |
| Three dots | `createMoreButton`, `placeMoreButton` in `message-menu.js` · `ensureMoreButton`, `openRowMenu` in `chat.html` | #3133 |
| Pins and 50 breaks | `scripts/pins-bub1/` | |

## 2 · For whoever comes next
- **A new bubble with a round button, a ring or a small circle uses `createRound`, `paintRing`, `markFace`.** `c-look` R1 goes red when a bubble draws its own ring as SVG.
- **`bub2`:** the tile that downloads and my sending photo keep `fileFace` (name, per cent, "Keep Spixi open …") on the scrim; only their ring is the new one. A cell of an album that waits has the look of the single tile already.
- **`agt`, `ag3`:** `agent.css` has no colours of its own for a quote now (two rules went); the three dots stand at the end of the line of an answer (`c-bubble-row__more`).
- **A new row kind with a menu** gets the three dots from `isMenuableRec`; nothing else is needed.
- **A new bubble colour** needs `--surface-bubble-sent-quote` when white on the light wash is under 4.5 : 1: `c-look` Q2 names it.
- The strings `tapToDownload`, `clickToDownload`, `youInvited` are gone; `clickToLoad`, `keepOpenShort`, `fileWaiting` are new (13 translations, each read by a second reader).
- **Older pins based again on the new look:** `ag1/b-look` · `on1` (hash of `avatar.css`, same geometry) · `photo1b/e-tile` with its fingerprints · `revfix4/a-chat` (P3–P5: the word of a done payment is the name of its tick) · `qtools/e-props` P1 · `s4/chat`, `s4/fixr4` · `s5/media` · `s6/cs`, `s6/live`, `s6/rows` · `s6b/lead`, `s6b/reply` · `s7/shell` · `s7b/fab` · `s8p/v-face`, `v-r1`, `v-ring` · `s9/b1-a11y`, `b1-misc`, `b1-u03` · `s11/g-album`, `g-offer` · `s17/i-chat-accent` · `s19/p-keepopen`, `r-dark-bubbles` (its row for the bar of a file is retired: there is no bar) · `s20/f-strip`, `q-app`, `q-file`, `q-pay`, `q-size`, `u-face` · `s20f/c-accent`, `c-tray` · `s20g/c-accent` · in `smoke-test.mjs` the rows #996, #1001, #1006, #1009, #1012, #1013, #1020, #1021, #1028 (P.22), #1066, #1080 F11, A8, the row of the menu key (Shift+F10). `pins-quotebox` and `pins-quotebox2` did not change: they hold the size and the place of the quote, and those stand.

## 3 · Owed
The walk `docs/walk-bub1.md` (Windows, A52s; 10 cards, I-LOOK among them). I-LOOK waits for the next iPhone build. Damir reads the new English texts (the status doc).
