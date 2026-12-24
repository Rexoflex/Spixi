# Handoff — artbuild2, 2026-12-22

## 0 · State
- `work/artbuild2` from `work/artbuild` @ `c014a027`, the base `redesign/frontend` @ `eafcbb6f` (citools) merged in. DECISIONS #2661–#2668 · L423–L424 · no packet. **A TEST build (rulings 2600, 2604, 2606): not merged before the walk. The first part of a train (ruling 2607): batch 2 is built on top; ONE walk on the final branch.**
- Numbers: `smoke test CLEAN — 8356 pass` (8348 − 1 retired + 9 new rows) · CSH `pass=1336 fail=0` · both `--check` gates · `cs-syntax-check` · `size-check` PASS · `gate-diff` MISSING 0 · 45 deliberate breaks red for their own reason (19 of the new pin, 21 of the changed modules, 5 of the smoke rows). Review: CLEAN at round 3.
- Size: app C# +0 (65,832), switches 67, `src/**` +133 code lines against the merge. C# UNCOMPILED: none.

## 1 · What is in
| Item | Files | Row |
|---|---|---|
| The pictures (SHA-256 of the package `ac0eebe4…0978c9`), their CSS | `illustrations.js`, `illustrations-s17.js`; `rating-nudge`, `backup-nudge`, `moment-sheet`, `glass-card`, `settings-app`, `button` (`.css`) | #2662, #2665 |
| The welcome | `launch-shell.js`, `launch-form.css` (the layer: `welcomeLayer` in `illustrations.js`) | #2661 |
| Small points | `backup-nudge.js`, `settings-app.js` (two lines), `momentAiEntry` | #2663 |
| Limits, pins, inventory | `scripts/smoke-test.mjs`, § 3, `docs/legal/third-party-inventory.json` | #2666, #2667 |
| Walk (draft) | `docs/walk-artbuild2.md` = https://claude.ai/artifact/1cWjxujCw7F7qxCEt7YKia (33 cards) | #2668 |

## 2 · Other than the package
- The update card (#2665). · `translate` → `transform` on the track, so the text does not jump back when the finger lets go. · A drag starts at 4 px. · The hands of the peek enter with the peek (they stood there alone for 0.7 s). · After the view was left nothing plays again. · The layer stands inside the welcome view, not before the shell's first child: it hides with the view, and the forms keep their own ground. · No room for a scene (under 72 px, or a window under 480 px high and 524 px wide): the sky and the land only. · The tonal button is ONE shared rule: the empty screens, a text action in a top bar, "Use max" in Send, "View on ixiscope".
- For batch 2: the review left one pin gap for the next session (`docs/review-brief-artbuild2.md` § 3). · every hash and fixture that follows a `src/` file is listed in § 3; the ring fixture is captured by `scripts/pins-on1/capture-rings.mjs` on a page whose outbox does not navigate (L424).

## 3 · Pins: old look → new look (the behaviour clauses are unchanged)
| Module | Change |
|---|---|
| `artbuild2/a-welcome` | **new**, 8 rows: the layer once, nothing loaded or run, `--p`, the finger and both ends, one measure, reduced motion, leaving the view, no page error |
| `s11/b-launch` | the slides hold text, four scenes in one layer; **1 row retired**: one entrance per slide (no slide has a drawing; the layer's entrance: a-welcome (7)) |
| `s20f/l-slides` | scene i goes with slide i (32 · 50 · 24 · 270 shapes; was welcome2 · 1 · 3 · 4); titles, copies, autoplay, claims unchanged |
| `on1/f-copy-font-motion` | (1) "25 IXI" is in scene 3; (4) the flex rules of the art are retired, the text still never shrinks; (6) one text line per carousel (was one art size); (7) the ladder with the scene in the place of the art and without the logo: still monotonic, four states, no write when nothing moved, an inset re-fits |
| `s11/a-held` | `illoRestore` (5 pieces) and `il-rise` (were `illoBackup`, `rn-rise`) |
| `s11/b-motion` | at least 11 motion classes (was 18) |
| `s11/b-illo` | the reminder = `backupSheet`; rating 360 × 150 with one `il-rise`, one `il-pop` (was 320 × 210, `rn-rise` × 4) |
| `s12/b-howto` | steps 3 and 6 = `sendIxi`, `priv` (were welcome3, welcome1) |
| `s14/e-wallet` | wallet A = payment rows with the peek, three pieces, the coin's two bars (was the tokens of the first pack) |
| `s17/d-set` | the backup drawing enters in 2 pieces (was ≥ 5) |
| `s17/k-sparkle-swap` | rocket 1 scene (2), shine bars 2 (4), twinkles 29 in 8 drawings (56 in 19); **new row**: the two bars in 8 drawings; sharper: a star with bent sides is found too, only the two picked ones pass |
| `fixb2/g-aurora-ring` · `on1/ring-geometry.json` | the hash of `moment-sheet.css`; captured again: the six form states are the same, the welcome state has the new text line |
| smoke | the carousel art row, O-10 (two rows), N45: the one layer; #345: 714 and 1,011 |

## 4 · The look in the cloud (built shells, Chrome 159, 390 / 320 / 1280, dark and light)
No page error, no request that leaves the page. Welcome: 14 languages × 390×844, 320×568, 360×640, 1280×800, 844×390, 640×360, 700×500: no text under the clip; text at 130 % fits in all (English, German, down to 320×568), at 150 % the text is cut at 320×568 (as before this batch: a recorded limit of the ladder). Under 480 px high (568×320 to 1000×400): the text keeps 10 px or more from the peeks, which stand under its last line on a narrow window, and the land is darker there (the package had the second button at 3.5 : 1 on it). Text on the welcome ≥ 4.8 : 1 at ten sizes, English and Russian; one thin hill line crosses a button label at 568×320 (3.7 : 1 on that line). Swipe by touch and mouse, dots, arrow keys, a vertical pan, leaving in the middle of a drag. Sheets: 457 px at 390 px, 505 and 574 as designed. Tonal button, label against ground: dark 4.89 rest, 6.61 hover, 8.63 pressed; light 7.55 in all three.

## 5 · Review and checks
`docs/review-brief-artbuild2.md` § 3.

## 6 · Next
Batch 2 on top of this branch (its own prompt) → the walk (Damir) → his decision on the merge and on the switch → fold the old CSS (the `ART PACK` blocks, the dead welcome rules `.c-launch__illo-img`, `.c-launch__logo`, `data-art-off`, the `rn-*` motion).
