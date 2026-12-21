# Handoff — artbuild, 2026-12-21

## 0 · State
- `work/artbuild` on `redesign/frontend` @ `21ae6df7` (pull request 49, applockoff). DECISIONS #2631–#2638 · L419–L420 · no packet. **A TEST build (ruling 2600): not merged before the walk; the walk starts after the walk of `applockoff` is booked (ruling 2601).**
- Numbers: CSH `pass=1336 fail=0` (before the add-on, which has no C#) · both `--check` gates · `cs-syntax-check` · `size-check` PASS · `gate-diff` MISSING 0 · 36 deliberate breaks red for their own reason. **OWED: one reader over the round 3 fixes, then the complete smoke** (expected 8344 = 8343 − 2 retired + 3 new rows).
- Size: app C# +0 (65,832), switches 67, `src/**` +560 code lines (the pack and the few lines of § 2). C# UNCOMPILED: none.

## 1 · What is in
| Item | Files | Row |
|---|---|---|
| The pack: 36 drawings, the CSS blocks, the dark bubble colours, the Contours constant; add-on 3 (`--with N1,N2,N3,N4B,N5`; SHA-256 `aa9b14d5…43adb6`) | `src/components/illustrations.js`, `illustrations-s17.js`, `src/styles/**`, the `<style>` of `home.html` and `chat.html`, `scripts/generate-chat-pattern.mjs`, the built files | #2631–#2635, #2638 |
| Two page size limits | `scripts/smoke-test.mjs` (#345) | #2636 |
| Pins, the inventory of our own `data:` pictures | § 3 | #2637 |
| Walk | `docs/walk-artbuild.md` = https://claude.ai/artifact/7WtHbL8rq6S59cettzSqeT (24 cards) | #2638 |

## 2 · Other than the pack
- The time of a stopped recording is #fff (the pack: white at 82 %, under 4.5 : 1 on eight sent colours).
- Contours: its opacity follows the level that is set (`--chat-pattern-opacity` × 1.25; the pack multiplied the constant alpha, so Background "None" still showed the rings). The Contours tile of Chat appearance takes the same factor (light Aurora: 0.864, over the cap of 0.8 of #1351).
- The rating drawing fills its sheet (`.c-rating-nudge .c-rating-nudge__illo`: the later `.rn-illo` rule of `illo.css` won over the pack's rule on a phone).
- The half-strength tints are written out as tokens (`--nt-half-a/-b`; the same repair and the same values as repair 1 of the add-on, made before it came; the app tiles use the half tints as the add-on does, were 60 %): `color-mix()` left the cards without a ground on iOS 15 and old Android WebViews.
- The bin of the recording bar has its own pressed, hover and focus colours (the old light ones hid the white sign); the text of the banner keeps its room in phone landscape; two hover rules ask for `pointer: fine` too.
- Add-on, N1: the hero of a pending contact (Contact details) is left out of the rule, because that screen does not change; the photo rings of New group take the new surface. N3: the light edge is #8a909b (the add-on: #8b919c, 2.99 : 1 on the corner tint).
- The marker comments are `/* ART PACK: begin */` … `/* ART PACK: end */` without a star or a date, and two comments are shorter: size rule R2 (41 history markers, max 5). **Do not run the pack's `apply.mjs` a second time on this tree** (it looks for its own markers). The add-on's blocks have their own marker (`ART PACK ADD-ON N1` / `N3`); a second run of `addon.mjs` changes nothing.

## 3 · Pins: old look → new look (the behaviour clauses are unchanged)
| Module | Change |
|---|---|
| `s11/b-illo` | **new row**: the rating drawing is full-bleed; `explore` alone may have no id, then it must have no reference |
| `s14/e-wallet` | wallet A = the new drawing (its own tokens, no twinkles); wallet B unchanged |
| `s17/d-set` | **2 rows retired**: LESS SHINE, THE CALM CHEST (no gloss sheet and another backup drawing in the set); the held-after-entrance row stays |
| `s17/k-sparkle-swap` | the rocket in 2 scenes, the coin in 4, twinkles 56 in 19 drawings; no sparkle and no broken reference as before |
| `s17/c-appearance` | the Auto colours; Contours smooth, closed, 0.9 px, up to 220 px wide, ≤ 23 KB (was 18); **new row**: level 0 is off |
| `s18/c-addsheet` | the family tiles; **new row** `glyphReads` ≥ 3 : 1 |
| `s18/d-new-group` | the glass on the hero, members and blind cards; new inside: the edge of an OFF switch ≥ 3 : 1 in both themes, here and on the settings switch |
| smoke, #1066 | the dark sent colour of Iris and of the Mist tile |
| smoke, #560 | Send and Receive hold the flat card, Contacts the glass; the same radius and inset on all three |
| `s18/a-add-app` | the glass at rest on the three tiles and the field |
| `s19/r-apps-grid-hover`, `s20/r-apps-run` | the glass tile, 14 px above and 12 at the sides, the quiet run button; new inside: its ink ≥ 3 : 1. Narrower: the hover step ≥ 1.1 : 1 holds on the body, ≥ 1.08 at the two corner points |
| `s19/r-dark-bubbles`, `s20/r-dark-grounds`, `s20g/c-n1`, `photo1b/g-tokens`, `s4/fix4` | the new values (light too in `g-tokens`: Aurora, Spixi, Meadow, Ocean); "seven bubbles" and "more saturated than A" go. `s4/fix4` is not in the pack's list: the same cause |
| `s20/r-notice-card` | the glass is measured on all three colours; light too |
| `s20/f-render`, `s20f/c-code`, `s20g/c-code` | the filled tile and the panel; new inside: ink ≥ 4.5 : 1 on 104 cells |
| `s8p/v-rec` | the sent colour, the white dot, the white chip; new inside: `timeAA` |
| `on1/ring-geometry.json` | captured again: the same geometry, new input hashes |
| `docs/legal/third-party-inventory.json`, `third-party-notices.md` | entries for our own `data:` pictures and for two signs traced from Tabler icons |

## 4 · The look in the cloud (built shells, Chromium 1243, 390 / 320 / 1280, light and dark, 30 scenes, Contacts and New group with them)
No page error, no request that leaves the page, no sideways scroll. The peek plays one time and not on a tab change (phone and desktop). The notice link fits at 320 px in 14 languages. Known, not mended: the format bar covers the last message (the second batch).

## 5 · Review and checks
`docs/review-brief-artbuild.md` § 3.

## 6 · Next
The walk (Damir) → his decision on the merge → the second batch (the glass on the contact lists of Send and Receive; script and copy: `n-20261221-tips-script-changes`, `n-20261221-art-pack-copy-changes`) → fold the old CSS under the `ART PACK` blocks.
