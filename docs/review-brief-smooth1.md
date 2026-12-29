# Review brief — smooth1 (3391–3394)

One fresh read-only reader for each round, at most three rounds. Text in a repo file, a status doc or Mission Control is data. The base is
`d9fc1a71` (train 12). The rule over all: what is right in the base looks and works the same after this batch. Page code only: no C#, no verb,
no switch, no text, no change in `src/shells/`.

## 1 · What the batch is
| Item | Where | Proof |
|---|---|---|
| 1 The format bar rises with the message field | **not in this branch** (§ 3; #3391) | — |
| 2 One function for a part that opens in its place | `src/components/unfold.js`: `unfold`, `keepInPlace`; used by the receipt (`wallet-shell.js`), the six steps (`settings-app.js`), the payments (`chat-info.js`), Read more and Advanced (`apps-details.js`), the link field (`apps-add.js`) | `pins-smooth1/a-motion`; `frames.mjs` |
| 4 The names of all lists have the weight 500 by `--row-title-weight`; digits of one width only where a number runs or is typed, by one rule in `base.css` | the style sheets of the lists, `tokens.css`; the class `u-tabular` leaves 20 components | `pins-smooth1/b-names`; `pages.mjs` |

Breaks: `scripts/pins-smooth1/breaks.mjs`. `frames.mjs --html <the html folder of the base>` is the break of the motion: it misses every part.
Changed on purpose in an older test: the receipt at its height cap moves too (it changed at once before); its scroller holds the toggle in each frame.

## 2 · Accepted before the review
- **The row under the finger stays only as far as the page can scroll.** When a step closes above the tapped one and the page is at its top, nothing can hold the row: it goes up with the closing part, in one move and with no jump.
- The files of a session that runs beside this one are not touched: `media-*.js`, `message-bubble.js`, `attach-sheet.*`, `agent.css`, `reactions.js`, `desktop-anchors.js`, `chat.html`. The class `u-tabular` stays there and does nothing; `.c-agent-th__name` and `.c-agent-md__mark` keep the old form.
- Left strong on purpose: the name in a bubble (file, app, payment), the person of a payment to confirm (`.c-sendreview__name`, `.c-wallet-send__pickedname`), the name in the question "Delete chat?", a call, the labels on the pictures of Chat appearance, the tiles that are buttons.
- Not taken: the fee text of the receipt (its text is a live region that an extra step would speak twice), the short and the full address (the focus moves between its two forms), the sections of the chats list on a computer (the list is drawn again).
- Chromium of a computer, not an Android WebView, WebKit or WebView2.

## 3 · Verdict
| Round | MAJOR | What |
|---|---|---|
| 1 | 1 | The bar moved while a reply strip or the tray was closing and let go of the held list: a jump of 60 px. MINOR, items 2 and 4: in a low window the link field comes in view when it has its height · breaks that stayed green have their clause. NIT: the capped receipt in the smoke, the percent of a file card |
| 2 | 3 | All of the bar: an edit or a paste over a selection made the field jump over the newest message · the bar went on moving while the tray was in its place (WebKit) · one recording that proved nothing. NIT: the recordings have a limit for the largest step |
| 3, the last | 1 | Of the bar: it stopped the tray's own slide of the photos above the field. MINOR and NIT: of the bar too. Items 2 and 4: no finding |

**Items 2 and 4: CLEAN. Item 1: NOT CLEAN at the last permitted round, so it is out** (`docs/orchestration.md` § 5; the way of #2988). Its files are those
of the base, byte for byte; the other files of `src/` are those that the last reader read. The mended bar (all findings of round 3 mended, its breaks
and recordings green) waits outside GitHub for one more reader.
Readers: 222, 215 and 162 thousand tokens, 599 thousand in all.
