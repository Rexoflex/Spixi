# Handoff — smooth1, 2026-12-29 (parts open softly; calm names; normal digits; the format bar stopped)

## 0 · State
- `work/smooth1` from `work/train12` @ `d9fc1a71`. DECISIONS #3391–#3394 (#3391 is the stopped item) · L481 · no packet · no switch · no new text, verb, push or key. Page code only: **no C# file changed, nothing in `src/shells/` changed.**
- Numbers: `smoke test CLEAN — 8789 pass` (one full run, alone, on the last code) (8781 + 8) · CSH and the app's C# code lines as the base (1575, 68,627) · switches 76 · size-check PASS · the `--check` gates · gate-diff MISSING 0. Review: `docs/review-brief-smooth1.md` § 3.
- Pages: `index.html` 730,569 of 733,184 characters, `chat.html` 1,035,668 of 1,039,360. No limit was raised.

## 1 · For whoever comes next
- **A part that opens in its place:** `unfold(part, open)` of `src/components/unfold.js`, never `part.hidden = …` alone. Read the state from `aria-expanded`, not from `hidden`: a closing part is in sight for 180 ms. What stands under it follows by itself. When something ABOVE the tapped row opens or closes too: `keepInPlace(row, () => { … })`, and `swap: true` for the part that makes room, so that both take the same time.
- **A name in a list** asks `--row-title-weight`. **A number that runs or is typed** gets its selector into the one rule in `base.css` ("Digits of one width"); everything else has the digits of the font. `pins-smooth1/b-names` is red for another rule.
- `scripts/pins-smooth1/frames.mjs` (every painted frame, a slow processor) and `pages.mjs` (heights, cut names, two fonts) run by hand with Playwright; `frames.mjs --html <folder of the base>` shows what was wrong before.
- The ring fixture of the first start (`pins-on1`) and the fingerprints of `pins-photo1b` were captured again: the same geometry, and only the class `u-tabular` left the times (with the class put back, the old fingerprints are equal).

## 2 · The format bar: stopped, not in this branch (#3391)
- Three rounds, each with a MAJOR of one class: the bar beside another motion of the composer. The branch has the bar of the base.
- The mended form is a patch on this branch, `smooth1b-bar.patch` (its place and hash: the status doc of the session). It holds `place()` in `format-bar.js`, one line in `slideBand` (`fill: 'backwards'` for an opening slide), three rows of `pins-smooth1/a-motion`, 21 breaks and the part `bar` of `frames.mjs` (54 recordings green on it: phone, computer, right-to-left, a reply, an edit, a paste, @, a recording, the tray, photos, WebKit's focus).
- One more session with the pairs of L481 as a table did not end it: after the launch.
- In about one of fifty recordings the messages stand at their last place for the first frame: `markLogSlide` in `chat.html` has `fill: 'none'`. The same for the attach tray today.

## 3 · For the join with `bub2` (train 13)
- **`u-tabular` does nothing any more.** It still stands in: `message-bubble.js` (meta, voice time), `media-bubble.js` (note, two times), `reactions.js` (count), `src/shells/chat.html` (the badge of the @ button). Take it out there; `pins-smooth1/b-names` names the three component files and can lose that list. The voice time has its rule in `base.css`.
- `agent.css`: `.c-agent-th__name` (a thread, 600 → `var(--row-title-weight)`), `.c-agent-md__mark` (the numbers of a list: `tabular-nums` out). The table of an agent keeps it.
- A new part of `bub2` that opens in its place: `unfold`. A new name in a row: 500.

## 4 · Seen, not mended here
- The first slide of the list costs 45 to 70 ms with the processor four times slower, for the attach tray: `markLogSlide` in `chat.html` reads and starts row by row. Reading all rows first would make it cheaper.
- The bar of a reply over the message field was not touched.

## 5 · Not checked
A device, an Android WebView, WebView2, WebKit, a real keyboard, the font of the Motorola itself (the stand-in was Montserrat with 400, 500 and 700).

## 6 · Owed
The walk `docs/walk-smooth1.md` (3 cards, about 8 minutes), after train 12. A look on the iPhone and the Mac with the next Apple cards.
